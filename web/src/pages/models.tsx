import { useCallback, useMemo, useState } from "react";
import { usePageMeta } from "../page-meta";
import { PAGE_META } from "../route-meta";

import {
  getVocabulary,
  listModels,
  peekModels,
  peekVocabulary,
  type ModelSummary,
} from "../api/client";
import {
  FacetStrip,
  MoreFiltersSummary,
  SparkPicker,
  TypeTabs,
  VerifiedToggle,
} from "../catalog-setup";
import { SPARK_OPTIONS, engineLabel, type SparkFilter } from "../catalog-filters";
import { CatalogPagination } from "../components/catalog-pagination";
import { ModelCard } from "../components/model-card";
import { PublicCatalogExplainer } from "../components/public-catalog-explainer";
import { useCatalogQuery } from "../hooks/use-catalog-query";
import {
  baseMatches,
  initialFilters,
  recipeCount,
  runsOf,
  runsOn,
  setupMatches,
  type SetupFacet,
} from "../model-filters";
import { saveMySparks } from "../my-sparks";
import { CatalogTabs } from "../catalog-tabs";

const PAGE_SIZE = 12;

// The Models and the words of the release they came from, loaded together.
const loadModels = (signal: AbortSignal) =>
  Promise.all([listModels(signal), getVocabulary(signal)]).then(([page, vocabulary]) => ({
    models: page.items,
    vocabulary,
  }));
// Both come from the one loaded index: either both are there or neither is.
const peekLoaded = () => {
  const models = peekModels();
  const vocabulary = peekVocabulary();
  return models && vocabulary ? { models, vocabulary } : null;
};

export function ModelsPage() {
  usePageMeta(PAGE_META["/models"]);
  const query = useCatalogQuery(loadModels, peekLoaded);
  const models = query.data?.models ?? null;
  const vocabulary = query.data?.vocabulary ?? null;
  const error = query.failure !== null;
  const [filters, setFilters] = useState(initialFilters);
  const publishers = useMemo(
    () => Array.from(new Set((models ?? []).map((model) => model.publisher))).sort(),
    [models],
  );
  const filtered = useMemo(() => {
    const result = (models ?? []).filter(
      (model) => baseMatches(model, filters) && setupMatches(model, filters, null),
    );
    return result.sort((left, right) =>
      filters.sort === "recipes"
        ? recipeCount(right, filters) - recipeCount(left, filters) ||
          left.title.localeCompare(right.title, undefined, { numeric: true })
        : filters.sort === "versions"
          ? right.versions.length - left.versions.length ||
            left.title.localeCompare(right.title, undefined, { numeric: true })
          : left.title.localeCompare(right.title, undefined, { numeric: true }),
    );
  }, [filters, models]);
  // Counts for the setup picker: every other filter applied, the picked facet left open.
  const facetCount = useCallback(
    (omit: SetupFacet, predicate: (model: ModelSummary) => boolean) =>
      (models ?? []).filter(
        (model) =>
          predicate(model) && baseMatches(model, filters) && setupMatches(model, filters, omit),
      ).length,
    [models, filters],
  );
  const typeCount = useCallback(
    (predicate: (model: ModelSummary) => boolean) =>
      (models ?? []).filter(
        (model) =>
          predicate(model) &&
          baseMatches(model, filters, "type") &&
          setupMatches(model, filters, null),
      ).length,
    [models, filters],
  );
  const typeCounts = useMemo(
    () =>
      Object.fromEntries(
        (vocabulary?.categories ?? []).map((type) => [
          type.id,
          typeCount((model) => model.types.includes(type.id)),
        ]),
      ),
    [vocabulary, typeCount],
  );
  const sparkCounts = useMemo(
    () =>
      Object.fromEntries(
        [...SPARK_OPTIONS.map((option) => option.value), ""].map((value) => [
          value,
          facetCount("sparks", (model) => runsOn(model, filters, value as SparkFilter)),
        ]),
      ) as Record<SparkFilter, number>,
    [filters, facetCount],
  );
  const families = useMemo(
    () =>
      Array.from(
        new Set((models ?? []).flatMap((model) => (model.family ? [model.family] : []))),
      ).sort(),
    [models],
  );
  const engines = useMemo(
    () => Array.from(new Set((models ?? []).flatMap((model) => model.runs.engines))).sort(),
    [models],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(filters.page, pageCount);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  function updateFilters(next: Partial<typeof filters>) {
    const updated = { ...filters, ...next, page: next.page ?? 1 };
    setFilters(updated);
    if (updated.sparks !== filters.sparks || updated.type !== filters.type)
      saveMySparks({ sparks: updated.sparks, type: updated.type });
    const params = new URLSearchParams();
    if (updated.type) params.set("type", updated.type);
    if (updated.verified) params.set("verified", "1");
    if (updated.query) params.set("q", updated.query);
    if (updated.publisher) params.set("publisher", updated.publisher);
    if (updated.capability) params.set("capability", updated.capability);
    if (updated.recipes) params.set("recipes", updated.recipes);
    if (updated.family) params.set("family", updated.family);
    if (updated.engine) params.set("engine", updated.engine);
    if (updated.sparks) params.set("sparks", updated.sparks);
    if (updated.sort !== "name") params.set("sort", updated.sort);
    if (updated.page > 1) params.set("page", String(updated.page));
    window.history.replaceState({}, "", `/models${params.toString() ? `?${params}` : ""}`);
  }
  function clearFilters() {
    updateFilters({
      type: "",
      verified: false,
      query: "",
      publisher: "",
      capability: "",
      recipes: "",
      family: "",
      engine: "",
      sparks: "",
      sort: "name",
    });
  }
  return (
    <main className="models-page">
      <CatalogTabs current="models" />
      <header className="page-intro models-intro">
        <div>
          <h1>Models, with their variants.</h1>
        </div>
        <p>
          Start with a model, then inspect its variants and the recipes that bind them. Details come
          from the published catalog; local cache and running state stay in your Controller.
        </p>
      </header>
      {models ? (
        <section className="catalog-type" aria-labelledby="model-type-title">
          <h2 id="model-type-title" className="visually-hidden">
            What kind of model?
          </h2>
          <TypeTabs
            types={vocabulary?.categories ?? []}
            value={filters.type}
            counts={typeCounts}
            total={typeCount(() => true)}
            onChange={(value) => updateFilters({ type: value })}
          />
        </section>
      ) : null}
      {models ? (
        <section
          className="catalog-setup catalog-setup-compact"
          aria-labelledby="model-setup-title"
        >
          <h2 id="model-setup-title" className="visually-hidden">
            Then narrow it to your setup.
          </h2>
          <SparkPicker
            value={filters.sparks}
            noun="models"
            counts={sparkCounts}
            onChange={(value) => updateFilters({ sparks: value })}
          />
        </section>
      ) : null}
      <section className="model-index-tools" aria-label="Model index controls">
        <div className="catalog-toolbar">
          <input
            id="model-search"
            type="search"
            className="catalog-search"
            aria-label="Search models"
            value={filters.query}
            onChange={(event) => updateFilters({ query: event.target.value })}
            placeholder="Search models…"
          />
          <details className="catalog-more">
            <MoreFiltersSummary
              active={
                [
                  filters.family,
                  filters.engine,
                  filters.publisher,
                  filters.capability,
                  filters.recipes,
                ].filter(Boolean).length +
                (filters.verified ? 1 : 0) +
                (filters.sort !== "name" ? 1 : 0)
              }
            />
            <p className="catalog-more-note">
              Pick how many Sparks you have. A model stays in the list while at least one of its
              public recipes runs on that many Sparks or fewer, with that engine.
            </p>
            <VerifiedToggle
              checked={filters.verified}
              onChange={(checked) => updateFilters({ verified: checked })}
            />
            <div className="catalog-setup-facets">
              <FacetStrip
                label="Family"
                value={filters.family}
                onChange={(value) => updateFilters({ family: value })}
                options={families.map((value) => ({
                  value,
                  label: value,
                  count: facetCount("family", (model) => model.family === value),
                }))}
              />
              <FacetStrip
                label="Engine"
                value={filters.engine}
                onChange={(value) => updateFilters({ engine: value })}
                options={engines.map((value) => ({
                  value,
                  label: engineLabel(value),
                  count: facetCount("engine", (model) =>
                    runsOf(model, filters).engines.includes(value),
                  ),
                }))}
              />
            </div>
            <div className="catalog-more-fields">
              <div className="catalog-more-field">
                <label htmlFor="model-publisher">Publisher</label>
                <select
                  id="model-publisher"
                  value={filters.publisher}
                  onChange={(event) => updateFilters({ publisher: event.target.value })}
                >
                  <option value="">All publishers</option>
                  {publishers.map((publisher) => (
                    <option key={publisher} value={publisher}>
                      {publisher}
                    </option>
                  ))}
                </select>
              </div>
              <div className="catalog-more-field">
                <label htmlFor="model-capability">Capabilities</label>
                <select
                  id="model-capability"
                  value={filters.capability}
                  onChange={(event) => updateFilters({ capability: event.target.value })}
                >
                  <option value="">All declared capabilities</option>
                  {(vocabulary?.capabilities ?? []).map((option) => (
                    <option key={option.name} value={option.name} title={option.description}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="catalog-more-field">
                <label htmlFor="model-recipes">Recipe support</label>
                <select
                  id="model-recipes"
                  value={filters.recipes}
                  onChange={(event) =>
                    updateFilters({
                      recipes: event.target.value,
                      ...(event.target.value === "none" ? { verified: false } : {}),
                    })
                  }
                >
                  <option value="">All models</option>
                  <option value="recipes">Has public recipes</option>
                  <option value="none">No public recipes</option>
                </select>
              </div>
              <div className="catalog-more-field">
                <label htmlFor="model-sort">Sort</label>
                <select
                  id="model-sort"
                  value={filters.sort}
                  onChange={(event) => updateFilters({ sort: event.target.value })}
                >
                  <option value="name">Name</option>
                  <option value="versions">Most variants</option>
                  <option value="recipes">Most recipes</option>
                </select>
              </div>
            </div>
          </details>
          <p className="model-index-count">
            <span aria-live="polite">
              {models
                ? `${filtered.length} of ${models.length} models`
                : error
                  ? "Model index unavailable"
                  : "Loading models…"}
            </span>
            {filters.type ||
            filters.query ||
            filters.publisher ||
            filters.capability ||
            filters.recipes ||
            filters.family ||
            filters.engine ||
            filters.sparks ||
            filters.verified ||
            filters.sort !== "name" ? (
              <button className="text-button" type="button" onClick={clearFilters}>
                Clear filters
              </button>
            ) : null}
          </p>
        </div>
      </section>
      <PublicCatalogExplainer />
      {error ? (
        <div className="status-panel error" role="alert">
          <h2>Models are temporarily unavailable.</h2>
          <p>
            The public model index could not be loaded. Try again when the catalog source is
            reachable.
          </p>
          <button className="button" type="button" onClick={() => query.retry(true)}>
            Retry
          </button>
        </div>
      ) : null}
      {!models && !error ? (
        <div className="status-panel" role="status">
          Loading immutable model index…
        </div>
      ) : null}
      {models && filtered.length === 0 ? (
        <div className="status-panel">
          <h2>No matching models.</h2>
          <p>
            {filters.verified
              ? "Verified on Spark is on, so models without a recipe that passed hardware checks on a DGX Spark are hidden. "
              : ""}
            Try a broader family, publisher, or capability.
          </p>
          {filters.verified ? (
            <button
              className="button"
              type="button"
              onClick={() => updateFilters({ verified: false })}
            >
              Include models not yet verified
            </button>
          ) : null}
          <button className="button" type="button" onClick={clearFilters}>
            Show all models
          </button>
        </div>
      ) : null}
      {models && visible.length ? (
        <ul className="model-list" aria-label="Models">
          {visible.map((model) => (
            <ModelCard
              key={`${model.publisher}/${model.slug}`}
              model={model}
              vocabulary={vocabulary}
              verified={filters.verified}
            />
          ))}
        </ul>
      ) : null}
      {models && filtered.length > PAGE_SIZE ? (
        <CatalogPagination
          className="model-pagination"
          label="Model pages"
          previousLabel="Previous"
          nextLabel="Next"
          hasPrevious={page > 1}
          hasNext={page < pageCount}
          onPrevious={() => updateFilters({ page: page - 1 })}
          onNext={() => updateFilters({ page: page + 1 })}
        >
          <span aria-live="polite">
            Page {page} of {pageCount}
          </span>
        </CatalogPagination>
      ) : null}
    </main>
  );
}
