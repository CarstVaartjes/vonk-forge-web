import { useCallback, useMemo, useState } from "react";
import { usePageMeta } from "../page-meta";
import { recipesRepository } from "../repository";
import { PAGE_META } from "../route-meta";

import {
  getVocabulary,
  loadRecipeCatalog,
  peekRecipeCatalog,
  peekVocabulary,
  type RecipeSummary,
} from "../api/client";
import { capabilityLabel, typeLabel } from "../vocabulary";
import { CatalogTabs } from "../catalog-tabs";
import { readMySparks, saveMySparks } from "../my-sparks";
import { SparkPicker, TypeTabs } from "../catalog-setup";
import {
  READINESS_OPTIONS,
  SPARK_OPTIONS,
  capacityLabel,
  creatorsOf,
  filtersFromParameters,
  humanize,
  nodeCountMatches,
  modelFamilyTitle,
  modelKey,
  recipeMatches,
  sortRecipes,
  sourceLabel,
  sparksFewerLabel,
  type FilterFacet,
  type RecipeSort,
  type SortDirection,
} from "../catalog-filters";
import { CatalogPagination } from "../components/catalog-pagination";
import { MixTray } from "../components/mix-tray";
import { RecipeFilterDrawer } from "../components/recipe-filter-drawer";
import { RecipeTable } from "../components/recipe-table";
import { useCatalogQuery } from "../hooks/use-catalog-query";
import {
  mixController,
  mixRecipeOf,
  parseMixSlugs,
  readMixTray,
  saveMixTray,
  type MixSelection,
} from "../mix-tray";

const PAGE_SIZE = 24;

// The recipes and the words of the release they came from, loaded together.
const loadRecipes = (signal: AbortSignal) =>
  Promise.all([loadRecipeCatalog(signal), getVocabulary(signal)]).then(([recipes, vocabulary]) => ({
    recipes,
    vocabulary,
  }));
// Already loaded by an earlier page: start from it, no loading state.
const peekLoaded = () => {
  const recipes = peekRecipeCatalog();
  const vocabulary = peekVocabulary();
  return recipes && vocabulary ? { recipes, vocabulary } : null;
};

type ActiveFilter = { key: string; label: string; remove: () => void };

export function RecipesPage() {
  usePageMeta(PAGE_META["/recipes"]);
  // The URL wins; without a Spark count or type in it, the pick remembered from the home page fills them in.
  const [parameters, setParameters] = useState(() => {
    const start = new URLSearchParams(window.location.search);
    const mine = readMySparks(window.location.search);
    let changed = false;
    if (!start.has("sparks") && !start.has("type")) {
      if (mine.sparks) {
        start.set("sparks", mine.sparks);
        changed = true;
      }
      if (mine.type) {
        start.set("type", mine.type);
        changed = true;
      }
    }
    if (!start.has("mix")) {
      const remembered = readMixTray(window.location.search).slugs;
      if (remembered.length) {
        start.set("mix", remembered.join(","));
        changed = true;
      }
    }
    // The URL carries what the list and the mix show, so a share or bookmark reproduces them.
    if (changed)
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}?${start.toString().replaceAll("%2C", ",")}`,
      );
    return start;
  });
  const query = useCatalogQuery(loadRecipes, peekLoaded);
  const catalog = query.data?.recipes ?? null;
  const vocabulary = query.data?.vocabulary ?? null;
  const reason = query.failure?.reason;
  const error = !query.failure
    ? null
    : reason instanceof Error
      ? reason.message
      : "The public recipe index could not be loaded.";
  const filters = useMemo(() => filtersFromParameters(parameters), [parameters]);
  const offset = Math.max(0, Number.parseInt(parameters.get("cursor") ?? "0", 10) || 0);

  const available = useMemo(() => catalog ?? [], [catalog]);
  const filtered = useMemo(
    () =>
      sortRecipes(
        available.filter((recipe) => recipeMatches(recipe, filters)),
        filters.sort,
        filters.direction,
      ),
    [available, filters],
  );
  const pageItems = filtered.slice(offset, offset + PAGE_SIZE);

  function replace(next: URLSearchParams) {
    const suffix = next.toString().replaceAll("%2C", ",");
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${suffix ? `?${suffix}` : ""}`,
    );
    // A change to the Spark count or type is the visitor's pick: remember it for the home page.
    const after = filtersFromParameters(next);
    if (after.sparks !== filters.sparks || after.type !== filters.type) saveMySparks(after);
    saveMixTray(parseMixSlugs(next.get("mix")));
    setParameters(next);
  }

  function updateMix(next: MixSelection) {
    const updated = new URLSearchParams(parameters);
    if (next.sparks) updated.set("sparks", next.sparks);
    else updated.delete("sparks");
    if (next.slugs.length) updated.set("mix", next.slugs.join(","));
    else updated.delete("mix");
    if (next.sparks !== filters.sparks) updated.delete("cursor");
    replace(updated);
  }

  function update(name: string, value: string) {
    const next = new URLSearchParams(parameters);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== "cursor") next.delete("cursor");
    replace(next);
  }

  function updateSort(sort: RecipeSort, direction: SortDirection) {
    const next = new URLSearchParams(parameters);
    if (sort === "catalog") {
      next.delete("sort");
      next.delete("direction");
    } else {
      next.set("sort", sort);
      next.set("direction", direction);
    }
    next.delete("cursor");
    replace(next);
  }

  function toggleCapability(capability: string) {
    if (!capability) return;
    const next = new URLSearchParams(parameters);
    const values = next.getAll("capability");
    next.delete("capability");
    for (const value of values.includes(capability)
      ? values.filter((value) => value !== capability)
      : [...values, capability])
      next.append("capability", value);
    next.delete("cursor");
    replace(next);
  }

  function setVerified(on: boolean) {
    const next = new URLSearchParams(parameters);
    next.delete("qualification");
    if (on) next.set("verified", "1");
    else next.delete("verified");
    next.delete("cursor");
    replace(next);
  }

  const count = useCallback(
    (facet: FilterFacet, predicate: (recipe: RecipeSummary) => boolean): number =>
      available.filter((recipe) => recipeMatches(recipe, filters, facet) && predicate(recipe))
        .length,
    [available, filters],
  );

  function updateModelFamily(modelFamily: string) {
    const next = new URLSearchParams(parameters);
    if (modelFamily) next.set("model_family", modelFamily);
    else next.delete("model_family");
    if (
      filters.model &&
      !available.some(
        (recipe) =>
          (!modelFamily || modelFamilyTitle(recipe) === modelFamily) &&
          modelKey(recipe) === filters.model,
      )
    )
      next.delete("model");
    next.delete("cursor");
    replace(next);
  }

  const models = useMemo(() => {
    const identities = new Map<string, string>();
    for (const recipe of available.filter(
      (item) => !filters.modelFamily || modelFamilyTitle(item) === filters.modelFamily,
    ))
      identities.set(modelKey(recipe), recipe.catalog.model_title);
    const titleCounts = [...identities.values()].reduce(
      (counts, title) => counts.set(title, (counts.get(title) ?? 0) + 1),
      new Map<string, number>(),
    );
    return [...identities]
      .map(
        ([value, title]) =>
          [value, titleCounts.get(title) === 1 ? title : `${title} · ${value}`] as const,
      )
      .sort((left, right) => left[1].localeCompare(right[1]));
  }, [available, filters.modelFamily]);

  // Facet counts scan every recipe: they change only with the catalog, the words or the filters.
  const typeCounts = useMemo(
    () =>
      Object.fromEntries(
        (vocabulary?.categories ?? []).map((type) => [
          type.id,
          count("type", (recipe) => recipe.catalog.types.includes(type.id)),
        ]),
      ),
    [vocabulary, count],
  );
  const capabilityName = (name: string) =>
    vocabulary ? capabilityLabel(vocabulary, name) : humanize(name);
  const sparkCounts = useMemo(
    () =>
      Object.fromEntries(
        [...SPARK_OPTIONS.map((option) => option.value), ""].map((value) => [
          value,
          count("sparks", (recipe) =>
            nodeCountMatches(recipe.catalog.node_count, value as typeof filters.sparks),
          ),
        ]),
      ) as Record<typeof filters.sparks, number>,
    [count],
  );

  const applied: ActiveFilter[] = [];
  const addApplied = (key: string, label: string, parameter: string) =>
    applied.push({ key, label, remove: () => update(parameter, "") });
  if (filters.verified)
    applied.push({ key: "verified", label: "Verified on Spark", remove: () => setVerified(false) });
  if (filters.query) addApplied("query", `Search: ${filters.query}`, "q");
  if (filters.type)
    addApplied(
      "type",
      `Type: ${vocabulary ? typeLabel(vocabulary, filters.type) : filters.type}`,
      "type",
    );
  if (filters.modelFamily)
    addApplied("modelFamily", `Family: ${filters.modelFamily}`, "model_family");
  if (filters.model)
    addApplied(
      "model",
      `Model: ${models.find(([value]) => value === filters.model)?.[1] ?? filters.model}`,
      "model",
    );
  if (filters.quantization)
    addApplied("quantization", `Quantization: ${filters.quantization}`, "quantization");
  if (filters.abliterated)
    addApplied(
      "abliterated",
      `Abliterated: ${filters.abliterated === "true" ? "True" : "False"}`,
      "abliterated",
    );
  if (filters.sparks) addApplied("sparks", sparksFewerLabel(filters.sparks), "sparks");
  if (filters.uses)
    addApplied(
      "uses",
      `Uses exactly ${filters.uses} ${filters.uses === 1 ? "Spark" : "Sparks"}`,
      "uses",
    );
  if (filters.creator) {
    const creator = creatorsOf(catalog ?? []).find(({ slug }) => slug === filters.creator);
    addApplied("creator", `Creator: ${creator?.title ?? filters.creator}`, "creator");
  }
  if (filters.updated) addApplied("updated", `Updated: last ${filters.updated} days`, "updated");
  if (filters.readiness)
    addApplied(
      "readiness",
      `Readiness: ${READINESS_OPTIONS.find((option) => option.value === filters.readiness)?.label ?? filters.readiness}`,
      "readiness",
    );
  for (const capability of filters.capabilities)
    applied.push({
      key: `capability:${capability}`,
      label: `Capabilities: ${capabilityName(capability)}`,
      remove: () => toggleCapability(capability),
    });
  if (filters.qualification)
    addApplied("qualification", `Qualification: ${filters.qualification}`, "qualification");
  if (filters.repository)
    addApplied("repository", `Repository: ${sourceLabel(filters.repository)}`, "repository");
  if (filters.runtime) addApplied("runtime", `Runtime: ${humanize(filters.runtime)}`, "runtime");
  if (filters.download)
    addApplied("download", `Download: ${capacityLabel(filters.download)}`, "download");
  if (filters.disk) addApplied("disk", `Disk: ${capacityLabel(filters.disk)}`, "disk");
  if (filters.memory) addApplied("memory", `Memory: ${capacityLabel(filters.memory)}`, "memory");

  // Reset clears every filter, back to the full catalog; it is offered when a filter is set.
  const resettable = applied.length > 0;
  // The badge counts what is set inside the disclosure; search, type and Sparks sit outside it.
  const inMore = applied.filter(
    (item) => !["query", "type", "sparks", "uses"].includes(item.key),
  ).length;
  const resetFilters = () => {
    // The mix is not a catalog filter; resetting the list leaves the tray alone.
    const next = new URLSearchParams();
    const mix = parameters.get("mix");
    if (mix) next.set("mix", mix);
    replace(next);
  };

  const mixRecipes = useMemo(() => (catalog ?? []).map(mixRecipeOf), [catalog]);
  const mix = mixController({
    recipes: mixRecipes,
    selection: { sparks: filters.sparks, slugs: parseMixSlugs(parameters.get("mix")) },
    onChange: updateMix,
    location: window.location,
  });

  return (
    <main className="catalog-page recipes-page">
      <CatalogTabs current="recipes" />
      <header className="page-intro catalog-intro">
        <h1>Recipes</h1>
        <p>
          Compare immutable recipe facts, then open a recipe for its install contract. Your
          Controller shows this same library filtered to what fits your Sparks; local installation
          state stays there.
        </p>
      </header>

      {catalog && vocabulary ? (
        <section className="catalog-type" aria-labelledby="recipe-type-title">
          <h2 id="recipe-type-title" className="visually-hidden">
            What kind of model?
          </h2>
          <TypeTabs
            types={vocabulary.categories}
            value={filters.type}
            counts={typeCounts}
            total={count("type", () => true)}
            onChange={(value) => update("type", value)}
          />
        </section>
      ) : null}

      {catalog && vocabulary ? (
        <section
          className="catalog-setup catalog-setup-compact"
          aria-labelledby="recipe-setup-title"
        >
          <h2 id="recipe-setup-title" className="visually-hidden">
            Narrow to your setup
          </h2>
          <SparkPicker
            value={filters.sparks}
            noun="recipes"
            counts={sparkCounts}
            onChange={(value) => update("sparks", value)}
          />
        </section>
      ) : null}

      {error ? (
        <div className="status-panel error catalog-error" role="alert">
          <h2>Recipes can&apos;t be loaded right now</h2>
          <p>{error} Retry the public index, or inspect the version-controlled library directly.</p>
          <div className="hero-actions">
            <button className="button primary" type="button" onClick={() => query.retry()}>
              Try again
            </button>
            <a className="button" href={recipesRepository}>
              Open recipe library
            </a>
          </div>
        </div>
      ) : null}
      {!catalog && !error ? (
        <div className="status-panel" role="status">
          Loading the public recipe index…
        </div>
      ) : null}

      {catalog && vocabulary ? (
        <section className="catalog-browser" aria-label="Recipe results">
          <div className="catalog-toolbar">
            <input
              type="search"
              className="catalog-search"
              aria-label="Search recipes"
              value={filters.query}
              onChange={(event) => update("q", event.target.value)}
              placeholder="Search recipes…"
            />
            <RecipeFilterDrawer
              available={available}
              filters={filters}
              vocabulary={vocabulary}
              models={models}
              inMore={inMore}
              count={count}
              update={update}
              updateSort={updateSort}
              setVerified={setVerified}
              toggleCapability={toggleCapability}
              updateModelFamily={updateModelFamily}
            />
          </div>
          <div className="catalog-results-heading">
            <p aria-live="polite">
              <strong>{filtered.length}</strong> of {available.length} recipes
            </p>
            {resettable ? (
              <button type="button" className="catalog-clear" onClick={resetFilters}>
                Reset filters <small>to every recipe</small>
              </button>
            ) : null}
            <p className="catalog-local-note">
              Imported, current, and update status appear only in{" "}
              <a href="/control">your local Controller</a>.
            </p>
          </div>
          {applied.length ? (
            <fieldset className="catalog-applied setup-group" aria-label="Applied filters">
              {applied.map((item) => (
                <button type="button" key={item.key} onClick={item.remove}>
                  {item.label}
                  <span aria-hidden="true">×</span>
                  <span className="visually-hidden"> Remove filter</span>
                </button>
              ))}
            </fieldset>
          ) : null}

          <RecipeTable
            recipes={pageItems}
            activeSort={filters.sort}
            direction={filters.direction}
            onSort={updateSort}
            vocabulary={vocabulary}
            capabilityName={capabilityName}
            mix={mix}
          />
          {filtered.length === 0 ? (
            <div className="status-panel catalog-empty">
              <h2>No matching recipes</h2>
              <p>
                {filters.verified
                  ? "Verified on Spark is on, so recipes that have not passed hardware checks on a DGX Spark are hidden. "
                  : ""}
                Reset the filters to start again from every recipe.
              </p>
              {filters.verified ? (
                <button type="button" className="button" onClick={() => setVerified(false)}>
                  Include recipes not yet verified
                </button>
              ) : null}
              <button type="button" className="button" onClick={resetFilters}>
                Reset filters
              </button>
            </div>
          ) : null}
          {filtered.length > PAGE_SIZE ? (
            <CatalogPagination
              className="catalog-pagination"
              label="Recipe pages"
              previousLabel="Previous page"
              nextLabel="Next page"
              hasPrevious={offset !== 0}
              hasNext={offset + PAGE_SIZE < filtered.length}
              onPrevious={() => update("cursor", String(Math.max(0, offset - PAGE_SIZE)))}
              onNext={() => update("cursor", String(offset + PAGE_SIZE))}
            >
              <span>
                Showing {offset + 1}–{Math.min(offset + PAGE_SIZE, filtered.length)} of{" "}
                {filtered.length}
              </span>
            </CatalogPagination>
          ) : null}
        </section>
      ) : null}
      <MixTray controller={mix} />
    </main>
  );
}
