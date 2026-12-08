import type { ModelSummary } from "./api/client";
import { nodeCountMatches, type SparkFilter } from "./catalog-filters";
import { readMySparks } from "./my-sparks";

// The Models page's filters (what it reads from the URL and how a Model matches them), and the
// version label its rows and the Model page share.

// A version the library names (1.0, 2512) stays; a bare commit hash reads as
// its first eight characters, like the identity codes beside it.
export function versionLabel(value: string): string {
  return /^[0-9a-f]{32,64}$/i.test(value) ? `${value.slice(0, 8)}…` : value;
}

export function modelCapabilities(model: ModelSummary): string[] {
  return Array.from(new Set(model.versions.flatMap((version) => version.capabilities)));
}

export type SetupFacet = "sparks" | "family" | "engine";
export type ModelFilters = ReturnType<typeof initialFilters>;

// With "Verified on Spark" on, a model's runs are those of its verified recipes only.
export function runsOf(model: ModelSummary, filters: { verified: boolean }) {
  return filters.verified ? model.verified_runs : model.runs;
}

// With "Verified on Spark" on, only verified recipes count.
export function recipeCount(model: ModelSummary, filters: { verified: boolean }): number {
  return filters.verified ? model.verified_recipe_count : model.recipe_count;
}

export function runsOn(model: ModelSummary, filters: ModelFilters, sparks: SparkFilter): boolean {
  return (
    !sparks || runsOf(model, filters).spark_counts.some((count) => nodeCountMatches(count, sparks))
  );
}

// The setup facets (Spark count, family, engine), with one left open for its own counts.
export function setupMatches(
  model: ModelSummary,
  filters: ModelFilters,
  omit: SetupFacet | null,
): boolean {
  const runs = runsOf(model, filters);
  return (
    (!filters.verified || model.verified_runs.spark_counts.length > 0) &&
    (omit === "sparks" || runsOn(model, filters, filters.sparks)) &&
    (omit === "family" || !filters.family || model.family === filters.family) &&
    (omit === "engine" || !filters.engine || runs.engines.includes(filters.engine))
  );
}

// The search-row filters, shared by the list and the setup counts.
export function baseMatches(
  model: ModelSummary,
  filters: ModelFilters,
  omit: "type" | null = null,
): boolean {
  const needle = filters.query.trim().toLowerCase();
  const capabilities = modelCapabilities(model);
  const matchesText =
    !needle ||
    [model.title, model.publisher, model.slug, model.family, ...model.tags]
      .join(" ")
      .toLowerCase()
      .includes(needle);
  const matchesRecipes =
    !filters.recipes ||
    filters.recipes === "all" ||
    (filters.recipes === "recipes"
      ? recipeCount(model, filters) > 0
      : recipeCount(model, filters) === 0);
  return (
    matchesText &&
    (omit === "type" || !filters.type || model.types.includes(filters.type)) &&
    (!filters.publisher || model.publisher === filters.publisher) &&
    (!filters.capability || capabilities.includes(filters.capability)) &&
    matchesRecipes
  );
}

export function initialFilters() {
  const params = new URLSearchParams(window.location.search);
  // The URL wins; without a Spark count or type in it, the pick remembered from the home page or the catalog fills them in.
  const { sparks, type } = readMySparks(window.location.search);
  return {
    type,
    verified: params.get("verified") === "1",
    query: params.get("q") ?? "",
    publisher: params.get("publisher") ?? "",
    capability: params.get("capability") ?? "",
    recipes: params.get("recipes") ?? "",
    family: params.get("family") ?? "",
    engine: params.get("engine") ?? "",
    sparks,
    sort: params.get("sort") ?? "name",
    page: Math.max(1, Number(params.get("page")) || 1),
  };
}
