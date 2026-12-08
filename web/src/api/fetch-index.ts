// The top layer of the catalog adapter (this module, then mappers.ts, then model-groups.ts): it reads
// the verified release from this site's origin, accepts its index, caches it per URL, and serves the
// pages' views of it (recipes, Models, one entry), each built once per index.
import type { LibraryRelease, ModelPage, ModelSummary, RecipeDetail } from "./client";

// The release build (web/scripts/recipe-release.mjs) loads this module under Node, so
// its runtime imports carry explicit .ts extensions.
import { parseCatalogSummary, type CatalogSummary } from "../catalog-stats.ts";
import type { Vocabulary } from "../vocabulary.ts";
import { mapRecipe } from "./mappers.ts";
import { derived, mapModels, type LibraryIndex } from "./model-groups.ts";

const cachedIndexes = new Map<string, Promise<LibraryIndex>>();
// The indexes that finished loading, so a page that opens after one can start from them and draw
// no loading state; every derived view is built once per index (see `derived`).
const loadedIndexes = new Map<string, LibraryIndex>();

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

interface ReleaseManifest {
  repository: string;
  tag: string;
  contract_version: string;
  updated_at: string;
  source_commit: string;
  catalog_index_sha256: string;
}

// The Pages build writes the verified release's index and a manifest naming
// that release beside it; both are read from this site's own origin.
async function readJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    ...(signal ? { signal } : {}),
  });
  if (!response.ok) throw new Error(`Recipe library returned ${response.status}`);
  return response.json();
}

function releaseUrl(indexUrl: string): string {
  return new URL("release.json", new URL(indexUrl, globalThis.location?.href)).toString();
}

function libraryRelease(value: unknown): LibraryRelease {
  const release = record(value) as Partial<ReleaseManifest>;
  if (
    typeof release.tag !== "string" ||
    !/^v\d+\.\d+\.\d+$/.test(release.tag) ||
    typeof release.updated_at !== "string" ||
    !/^[0-9a-f]{64}$/.test(release.catalog_index_sha256 ?? "")
  ) {
    throw new Error("Recipe library returned an unsupported release manifest");
  }
  return {
    version: release.tag,
    updated_at: release.updated_at,
    index_sha256: release.catalog_index_sha256!,
  };
}

async function readIndex(url: string, signal?: AbortSignal): Promise<LibraryIndex> {
  const [rawBody, rawRelease] = await Promise.all([
    readJson(url, signal),
    readJson(releaseUrl(url), signal),
  ]);
  return parseLibraryIndex(rawBody, rawRelease);
}

// Accepts an index only when it has the shape the pages need and belongs to the named
// release; anything else is refused rather than defaulted. The envelope's version and
// kind were checked against the release's own schema, and the index's contract version
// against the release tag, when the build verified the bundle (recipe-release.mjs). The build (which derives the home summary) and the browser both read
// through this.
export function parseLibraryIndex(rawBody: unknown, rawRelease: unknown): LibraryIndex {
  const body = rawBody as Partial<LibraryIndex>;
  const release = record(rawRelease) as Partial<ReleaseManifest>;
  if (
    !Array.isArray(body.catalog_entities) ||
    body.catalog_entities.length === 0 ||
    !Array.isArray(body.recipes) ||
    !body.package_contract ||
    !body.vocabulary
  ) {
    throw new Error("Recipe library returned an unsupported catalog index");
  }
  if (
    typeof release.tag !== "string" ||
    !/^v\d+\.\d+\.\d+$/.test(release.tag) ||
    release.repository !== body.repository ||
    release.source_commit !== body.source_commit
  ) {
    throw new Error("Recipe library returned an index that does not match its release");
  }
  return body as LibraryIndex;
}

// One fetch per URL, shared by every caller and never aborted: a caller's signal only ends that
// caller's wait, so one page leaving cannot cancel the load another page is still waiting for.
function loadIndex(url: string, signal?: AbortSignal): Promise<LibraryIndex> {
  let shared = cachedIndexes.get(url);
  if (!shared) {
    const pending: Promise<LibraryIndex> = readIndex(url).then(
      (index) => {
        loadedIndexes.set(url, index);
        return index;
      },
      (error: unknown) => {
        if (cachedIndexes.get(url) === pending) cachedIndexes.delete(url);
        throw error;
      },
    );
    cachedIndexes.set(url, pending);
    shared = pending;
  }
  return signal ? raceAbort(shared, signal) : shared;
}

function raceAbort<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
}

// The library version (its release tag, which is the contract version) and when
// its content last changed. Reads only the small release manifest.
export async function getStaticLibraryRelease(
  url: string,
  signal?: AbortSignal,
): Promise<LibraryRelease> {
  return libraryRelease(await readJson(releaseUrl(url), signal));
}

// The recipes of an accepted index, as the pages show them (mapped once per index).
export function recipesFromIndex(index: LibraryIndex): RecipeDetail[] {
  const built = derived(index);
  if (!built.recipes) {
    built.recipes = index.recipes.map((item) => mapRecipe(item, index));
    built.recipesByAddress = new Map();
    for (const recipe of built.recipes) {
      const address = `${recipe.publisher}/${recipe.slug}`;
      if (!built.recipesByAddress.has(address)) built.recipesByAddress.set(address, recipe);
    }
  }
  return built.recipes;
}

// The small summary the Pages build derived from the verified index
// (catalog-summary.json beside release.json). The home page reads only this.
export async function getStaticCatalogSummary(
  url: string,
  signal?: AbortSignal,
): Promise<CatalogSummary> {
  return parseCatalogSummary(
    await readJson(
      new URL("catalog-summary.json", new URL(url, globalThis.location?.href)).toString(),
      signal,
    ),
  );
}

// The words of the release the pages show, from the same index (one load).
export async function getStaticVocabulary(url: string, signal?: AbortSignal): Promise<Vocabulary> {
  return (await loadIndex(url, signal)).vocabulary;
}

export function modelsFromIndex(index: LibraryIndex): ModelSummary[] {
  const built = derived(index);
  if (!built.models) {
    recipesFromIndex(index);
    built.models = mapModels(index, built.recipesByAddress!);
    built.modelsByAddress = new Map(
      built.models.map((model) => [`${model.publisher}/${model.slug}`, model]),
    );
  }
  return built.models;
}

function recipeFromIndex(index: LibraryIndex, publisher: string, slug: string): RecipeDetail {
  recipesFromIndex(index);
  const recipe = derived(index).recipesByAddress!.get(`${publisher}/${slug}`);
  if (!recipe) throw new Error("Recipe not found in the public library");
  return recipe;
}

function modelFromIndex(index: LibraryIndex, publisher: string, slug: string): ModelSummary {
  modelsFromIndex(index);
  const model = derived(index).modelsByAddress!.get(`${publisher}/${slug}`);
  if (!model) throw new Error("Model not found in the public library");
  return model;
}

export async function listStaticRecipeCatalog(
  url: string,
  signal?: AbortSignal,
): Promise<RecipeDetail[]> {
  return recipesFromIndex(await loadIndex(url, signal));
}

export async function listStaticModels(url: string, signal?: AbortSignal): Promise<ModelPage> {
  return { items: modelsFromIndex(await loadIndex(url, signal)) };
}

// A miss is a miss: the cached index may belong to an older release than the entry asked for, so it is
// dropped before the error, and Retry or the next page reads the index again.
async function fromIndex<T>(
  url: string,
  signal: AbortSignal | undefined,
  pick: (index: LibraryIndex) => T,
): Promise<T> {
  const index = await loadIndex(url, signal);
  try {
    return pick(index);
  } catch (error) {
    if (loadedIndexes.get(url) === index) {
      loadedIndexes.delete(url);
      cachedIndexes.delete(url);
    }
    throw error;
  }
}

export function getStaticModel(
  url: string,
  publisher: string,
  slug: string,
  signal?: AbortSignal,
): Promise<ModelSummary> {
  return fromIndex(url, signal, (index) => modelFromIndex(index, publisher, slug));
}

export function getStaticRecipe(
  url: string,
  publisher: string,
  slug: string,
  signal?: AbortSignal,
): Promise<RecipeDetail> {
  return fromIndex(url, signal, (index) => recipeFromIndex(index, publisher, slug));
}

// What a page that opens after the index loaded starts from, so moving between pages draws no loading
// state and fetches nothing. Each is null until the index has loaded (or the entry is not in it).
export function peekStaticVocabulary(url: string): Vocabulary | null {
  return loadedIndexes.get(url)?.vocabulary ?? null;
}

export function peekStaticRecipeCatalog(url: string): RecipeDetail[] | null {
  const index = loadedIndexes.get(url);
  return index ? recipesFromIndex(index) : null;
}

export function peekStaticModels(url: string): ModelPage | null {
  const index = loadedIndexes.get(url);
  return index ? { items: modelsFromIndex(index) } : null;
}

export function peekStaticRecipe(
  url: string,
  publisher: string,
  slug: string,
): RecipeDetail | null {
  const index = loadedIndexes.get(url);
  try {
    return index ? recipeFromIndex(index, publisher, slug) : null;
  } catch {
    return null;
  }
}

export function peekStaticModel(url: string, publisher: string, slug: string): ModelSummary | null {
  const index = loadedIndexes.get(url);
  try {
    return index ? modelFromIndex(index, publisher, slug) : null;
  } catch {
    return null;
  }
}

export function resetStaticCatalogCacheForTests(): void {
  cachedIndexes.clear();
  loadedIndexes.clear();
}
