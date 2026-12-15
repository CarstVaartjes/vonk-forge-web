// The bottom layer of the catalog adapter (fetch-index.ts, then mappers.ts, then this module): the
// accepted index's model documents by reference and its hierarchy Models (the variants that share a
// lineage) as the pages show them.
import type {
  License,
  ModelRuns,
  ModelSummary,
  ModelVersionSummary,
  RecipeDetail,
  RecipeSummary,
} from "./client";

// The release build (web/scripts/recipe-release.mjs) loads this module under Node, so
// its runtime imports carry explicit .ts extensions.
import { isVerified } from "../qualification-status.ts";
import { typesOf } from "../vocabulary.ts";
import type { CatalogIndex, CatalogModelEntry, CatalogRecipeEntry } from "./catalog-types.ts";

// The index is read through the types generated from the schema the release ships
// (catalog-types.ts), so a field the contract does not have is a `tsc` error and a
// field it has is never defaulted. Only text the site itself defines is read loosely.
export type LibraryIndex = CatalogIndex;
export type RecipeDefinition = CatalogRecipeEntry["document"];
type ModelDefinition = CatalogModelEntry["document"];

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

// A display title with a dangling separator ("SkinTokens /") is a catalog
// typo, not information; the page shows the name without it.
export function displayTitle(value: unknown, fallback = ""): string {
  const trimmed = text(value)
    .replace(/[\s/|·:,-]+$/u, "")
    .trim();
  return trimmed || fallback;
}

// A recipe selects a model by kind, identity and content digest; the entity is that exact document.
function referenceKey(
  kind: string | undefined,
  publisher: string,
  slug: string,
  sha256: string,
): string {
  return `${kind}\0${publisher}\0${slug}\0${sha256}`;
}

// What is built from one index, once: its model documents by reference, its recipes as the pages show them
// (and by address), and its Models. A join through these maps is O(N+M), not a scan per recipe.
interface Derived {
  entities: Map<string, CatalogModelEntry>;
  creators: Map<string, { slug: string; title: string; homepage: string }>;
  recipes?: RecipeDetail[];
  recipesByAddress?: Map<string, RecipeDetail>;
  models?: ModelSummary[];
  modelsByAddress?: Map<string, ModelSummary>;
}
const derivedByIndex = new WeakMap<LibraryIndex, Derived>();

export function derived(index: LibraryIndex): Derived {
  let found = derivedByIndex.get(index);
  if (!found) {
    const entities = new Map<string, CatalogModelEntry>();
    for (const entity of index.catalog_entities) {
      const { identity } = entity.document;
      const key = referenceKey(
        entity.document.kind,
        identity.publisher,
        identity.slug,
        entity.content_sha256,
      );
      if (!entities.has(key)) entities.set(key, entity);
    }
    const creators = new Map(
      (index.creators ?? []).map(({ slug, title, homepage }) => [slug, { slug, title, homepage }]),
    );
    found = { entities, creators };
    derivedByIndex.set(index, found);
  }
  return found;
}

export function selectedEntity(
  document: RecipeDefinition,
  index: LibraryIndex,
  selection = document.models[0],
): CatalogModelEntry | undefined {
  if (!selection) return undefined;
  const { kind, publisher, slug, content_sha256: sha256 } = selection.model;
  return derived(index).entities.get(referenceKey(kind, publisher, slug, sha256));
}

// A Family's title comes from the index `families`, keyed by the Model display's lineage; a Model without lineage has none.
function familyTitle(index: LibraryIndex, display: CatalogModelEntry["display"]): string {
  const slug = display.lineage?.family;
  return displayTitle(index.families?.find((family) => family.slug === slug)?.title);
}

// One hierarchy Model: the variants that share a lineage (family, line, model), the unique triple of the contract
// (the slug pattern allows "--", but no published slug contains it). Its page address and the catalog `model`
// parameter are built from that key. A variant without lineage (a drafter, encoder or other helper) has no place in
// the hierarchy: it is in no Model and has no row.
interface ModelGroup {
  publisher: string;
  slug: string;
  title: string;
  entities: CatalogModelEntry[];
}

const groupsByIndex = new WeakMap<
  LibraryIndex,
  { groups: ModelGroup[]; byEntity: Map<CatalogModelEntry, ModelGroup> }
>();

function modelGroups(index: LibraryIndex): NonNullable<ReturnType<typeof groupsByIndex.get>> {
  const cached = groupsByIndex.get(index);
  if (cached) return cached;
  const keyed = new Map<string, CatalogModelEntry[]>();
  for (const entity of index.catalog_entities) {
    const { lineage } = entity.display;
    if (!lineage) continue;
    const key = `${lineage.family}\0${lineage.line}\0${lineage.model}`;
    keyed.set(key, [...(keyed.get(key) ?? []), entity]);
  }
  const groups = Array.from(keyed.values()).map((entities): ModelGroup => {
    const first = entities[0]!;
    const lineage = first.display.lineage!;
    const named = index.families
      ?.find((family) => family.slug === lineage.family)
      ?.lines.find((line) => line.slug === lineage.line)
      ?.models.find((model) => model.slug === lineage.model)?.title;
    return {
      publisher: lineage.family,
      slug: `${lineage.line}--${lineage.model}`,
      title: displayTitle(named || first.display.model_title, lineage.model),
      entities,
    };
  });
  const byEntity = new Map(
    groups.flatMap((group) => group.entities.map((entity) => [entity, group] as const)),
  );
  const built = { groups, byEntity };
  groupsByIndex.set(index, built);
  return built;
}

export function modelMetadata(
  document: RecipeDefinition,
  index: LibraryIndex,
): {
  publisher: string;
  slug: string;
  title: string;
  family: string;
  versionPublisher: string;
  versionSlug: string;
  versionTitle: string;
} {
  const entity = selectedEntity(document, index);
  const identity = entity?.document.identity;
  const versionSlug = identity?.slug ?? "unknown";
  const versionPublisher = identity?.publisher ?? "unknown";
  const group = entity && modelGroups(index).byEntity.get(entity);
  // A recipe's first model always has lineage (the recipe library's check-model-families); no other path.
  return {
    publisher: group?.publisher ?? "unknown",
    slug: group?.slug ?? "unknown",
    title: group?.title ?? "unknown",
    family: (entity && familyTitle(index, entity.display)) || group?.title || "unknown",
    versionPublisher,
    versionSlug,
    versionTitle: versionSlug,
  };
}

export function lowerTags(tags: string[]): string[] {
  return tags.map((value) => value.toLowerCase()).filter(Boolean);
}

// Contract major 4 keeps a model's capabilities and license in its display
// document, not its execution document. They are a plain list of names.
function declaredCapabilities(entity: CatalogModelEntry): string[] {
  return Array.from(new Set<string>(entity.display.capabilities));
}

function modelSize(document: ModelDefinition, deduplicate: boolean): number {
  const seen = new Set<string>();
  return document.files.reduce((total, file) => {
    if (deduplicate && seen.has(file.sha256)) return total;
    if (deduplicate) seen.add(file.sha256);
    return total + file.size_bytes;
  }, 0);
}

// An empty field is a missing one: the catalog writes "" where it has nothing to say.
export function licenseOf(display: CatalogModelEntry["display"]): License {
  return {
    spdx: display.license.spdx || undefined,
    url: display.license.url || undefined,
    notice: display.license.territorial_restrictions?.notice || undefined,
  };
}

// The literal "none" says the model is not quantized: no quantization, not one called NONE.
export function quantizationOf(quantization: string | undefined): string | undefined {
  return quantization && quantization !== "none" ? quantization : undefined;
}

function mapModelVersion(entity: CatalogModelEntry, recipeSlugs: string[]): ModelVersionSummary {
  const { document, display } = entity;
  const { identity, source, format } = document;
  return {
    publisher: identity.publisher,
    slug: identity.slug,
    title: identity.slug,
    version: identity.version,
    revision_id: entity.content_sha256,
    description: display.description,
    model_slug: identity.model.slug,
    variant: identity.variant || undefined,
    requires_token: document.requires_token ?? undefined,
    source_repository: source.repository || undefined,
    source_revision: ("revision" in source ? source.revision : "") || undefined,
    format: {
      precision: format.precision || undefined,
      quantization: quantizationOf(format.quantization),
    },
    sizes: {
      download_bytes: modelSize(document, true),
      installed_bytes: modelSize(document, false),
    },
    license: licenseOf(display),
    capabilities: declaredCapabilities(entity),
    recipe_slugs: recipeSlugs,
  };
}

function runsOf(own: RecipeSummary[]): ModelRuns {
  const unique = (values: Array<string | null>): string[] =>
    Array.from(new Set(values.filter((value): value is string => Boolean(value)))).sort();
  return {
    spark_counts: Array.from(new Set(own.map((recipe) => recipe.catalog.node_count))).sort(
      (left, right) => left - right,
    ),
    engines: unique(own.map((recipe) => recipe.catalog.runtime_distribution)),
    creators: unique(own.map((recipe) => recipe.catalog.creator?.title ?? null)),
  };
}

// The Models of an index; `byAddress` holds its recipes as the pages show them, by address.
export function mapModels(
  index: LibraryIndex,
  byAddress: Map<string, RecipeDetail>,
): ModelSummary[] {
  // A recipe runs its first model; a drafter or companion does not make it run that Model.
  const slugsByEntity = new Map<CatalogModelEntry, string[]>();
  for (const recipe of index.recipes) {
    const entity = selectedEntity(recipe.document, index);
    if (entity)
      slugsByEntity.set(entity, [
        ...(slugsByEntity.get(entity) ?? []),
        `${recipe.document.identity.publisher}/${recipe.document.identity.slug}`,
      ]);
  }
  return modelGroups(index)
    .groups.map(({ publisher, slug, title, entities }) => {
      const first = entities[0]!;
      const { display } = first;
      const versionRows = entities
        .map((version) => mapModelVersion(version, (slugsByEntity.get(version) ?? []).sort()))
        .sort((left, right) => left.title.localeCompare(right.title));
      const slugs = new Set(versionRows.flatMap((version) => version.recipe_slugs));
      const own = Array.from(slugs).flatMap((address) => byAddress.get(address) ?? []);
      const verifiedRecipes = own.filter(isVerified);
      return {
        publisher,
        slug,
        title,
        family: familyTitle(index, display) || undefined,
        runs: runsOf(own),
        verified_runs: runsOf(verifiedRecipes),
        verified_recipe_count: verifiedRecipes.length,
        tags: lowerTags(display.tags),
        types: typesOf(
          index.vocabulary,
          versionRows.flatMap((version) => version.capabilities),
        ),
        versions: versionRows,
        recipe_count: slugs.size,
      };
    })
    .sort((left, right) => left.title.localeCompare(right.title));
}
