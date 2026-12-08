import { useMemo, type ReactNode } from "react";

import type { RecipeSummary } from "../api/client";
import { FacetStrip, MoreFiltersSummary, VerifiedToggle } from "../catalog-setup";
import {
  READINESS_OPTIONS,
  SORT_CHOICES,
  capacityBucketMatches,
  capacityBuckets,
  capacityLabel,
  engineLabel,
  foldCreators,
  modelFamilyTitle,
  modelKey,
  recipeIsAbliterated,
  recipeMatches,
  sameCreator,
  sourceLabel,
  updatedMatches,
  type CatalogFilters,
  type FilterFacet,
  type RecipeSort,
  type SortDirection,
  type UpdatedFilter,
} from "../catalog-filters";
import { StatusLegend } from "../status-legend";
import type { Vocabulary } from "../vocabulary";

const downloadOf = (recipe: RecipeSummary) => recipe.catalog.expected_download_bytes;
const diskOf = (recipe: RecipeSummary) => recipe.capacity?.maximum_installed_bytes_per_node;
const memoryOf = (recipe: RecipeSummary) => recipe.capacity?.maximum_runtime_memory_bytes_per_node;

// The "More filters" drawer of the Recipes page: the facets and selects beyond search, type and
// Sparks, each option with the number of recipes it would leave.
export function RecipeFilterDrawer({
  available,
  filters,
  vocabulary,
  models,
  inMore,
  count,
  update,
  updateSort,
  setVerified,
  toggleCapability,
  updateModelFamily,
}: {
  available: RecipeSummary[];
  filters: CatalogFilters;
  vocabulary: Vocabulary;
  models: ReadonlyArray<readonly [string, string]>;
  inMore: number;
  count: (facet: FilterFacet, predicate: (recipe: RecipeSummary) => boolean) => number;
  update: (name: string, value: string) => void;
  updateSort: (sort: RecipeSort, direction: SortDirection) => void;
  setVerified: (on: boolean) => void;
  toggleCapability: (capability: string) => void;
  updateModelFamily: (modelFamily: string) => void;
}) {
  function capabilityCount(capability: string): number {
    const otherCapabilities = filters.capabilities.filter((value) => value !== capability);
    return available.filter((recipe) => {
      const facts = recipe.catalog;
      return (
        recipeMatches(recipe, filters, "capability") &&
        otherCapabilities.every((value) => facts.capabilities.includes(value)) &&
        facts.capabilities.includes(capability)
      );
    }).length;
  }

  const modelFamilies = useMemo(
    () => Array.from(new Set(available.map(modelFamilyTitle))).sort(),
    [available],
  );
  const sourceOwners = useMemo(
    () =>
      foldCreators(available.map((recipe) => recipe.catalog.source_owner))
        .map((creator) => creator.name)
        .sort((left, right) => left.localeCompare(right, undefined, { sensitivity: "base" })),
    [available],
  );
  const repositories = useMemo(
    () =>
      Array.from(
        new Set(
          available.flatMap((recipe) =>
            recipe.catalog.source_repository ? [recipe.catalog.source_repository as string] : [],
          ),
        ),
      ).sort(),
    [available],
  );
  const qualifications = useMemo(
    () => Array.from(new Set(available.map((recipe) => recipe.catalog.qualification))).sort(),
    [available],
  );
  const runtimes = useMemo(
    () =>
      Array.from(new Set(available.map((recipe) => recipe.catalog.runtime_distribution))).sort(),
    [available],
  );
  const quantizations = useMemo(
    () => Array.from(new Set(available.flatMap((recipe) => recipe.catalog.quantizations))).sort(),
    [available],
  );
  const downloads = useMemo(() => capacityBuckets(available.map(downloadOf)), [available]);
  const disks = useMemo(() => capacityBuckets(available.map(diskOf)), [available]);
  const memories = useMemo(() => capacityBuckets(available.map(memoryOf)), [available]);
  const bucketOptions = (
    facet: FilterFacet,
    buckets: string[],
    measure: (recipe: RecipeSummary) => number | undefined,
  ) =>
    buckets
      .map((bucket) => ({
        bucket,
        count: count(facet, (recipe) => capacityBucketMatches(measure(recipe), bucket)),
      }))
      .filter(
        (option) =>
          option.count > 0 || option.bucket === filters[facet as "memory" | "disk" | "download"],
      )
      .map((option) => (
        <option key={option.bucket} value={option.bucket}>
          {capacityLabel(option.bucket)} ({option.count})
        </option>
      ));

  const select = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    options: ReactNode,
    anyLabel = "Any",
  ) => (
    <label className="catalog-more-field">
      <span>{label}</span>
      <select
        aria-label={`Filter by ${label.toLowerCase()}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{anyLabel}</option>
        {options}
      </select>
    </label>
  );

  return (
    <details className="catalog-more">
      <MoreFiltersSummary active={inMore} />
      <p className="catalog-more-note">
        My Sparks: pick how many you have and the list narrows to recipes that need that many or
        fewer. The pick is remembered on this device and shared with the home page. Your Controller
        makes the same check against the live capacity of your Sparks.
      </p>
      <VerifiedToggle checked={filters.verified} onChange={setVerified} />
      <div className="catalog-setup-facets">
        <FacetStrip
          label="Family"
          value={filters.modelFamily}
          onChange={updateModelFamily}
          options={modelFamilies.map((value) => ({
            value,
            label: value,
            count: count("modelFamily", (recipe) => modelFamilyTitle(recipe) === value),
          }))}
        />
        <FacetStrip
          label="Engine"
          value={filters.runtime}
          onChange={(value) => update("runtime", value)}
          options={runtimes.map((value) => ({
            value,
            label: engineLabel(value),
            count: count("runtime", (recipe) => recipe.catalog.runtime_distribution === value),
          }))}
        />
        <FacetStrip
          label="Creator"
          value={filters.sourceOwner}
          onChange={(value) => update("creator", value)}
          options={sourceOwners.map((value) => ({
            value,
            label: value,
            count: count("sourceOwner", (recipe) =>
              sameCreator(recipe.catalog.source_owner, value),
            ),
          }))}
        />
        <FacetStrip
          label="Quantization"
          value={filters.quantization}
          onChange={(value) => update("quantization", value)}
          options={quantizations.map((value) => ({
            value,
            label: value,
            count: count("quantization", (recipe) => recipe.catalog.quantizations.includes(value)),
          }))}
        />
        <fieldset className="setup-facet setup-group" aria-label="Capabilities">
          <span className="setup-facet-label">Capabilities</span>
          <div className="setup-chips">
            {vocabulary.capabilities.map((option) => {
              const on = filters.capabilities.includes(option.name);
              return (
                <button
                  key={option.name}
                  type="button"
                  aria-pressed={on}
                  title={option.description}
                  disabled={capabilityCount(option.name) === 0 && !on}
                  onClick={() => toggleCapability(option.name)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>
      <div className="catalog-more-fields">
        {select(
          "Memory per Spark",
          filters.memory,
          (value) => update("memory", value),
          bucketOptions("memory", memories, memoryOf),
        )}
        {select(
          "Disk per Spark",
          filters.disk,
          (value) => update("disk", value),
          bucketOptions("disk", disks, diskOf),
        )}
        {select(
          "Download size",
          filters.download,
          (value) => update("download", value),
          bucketOptions("download", downloads, downloadOf),
        )}
        {select(
          "Updated date",
          filters.updated,
          (value) => update("updated", value),
          (["7", "30", "90", "365"] as UpdatedFilter[]).map((value) => (
            <option
              key={value}
              value={value}
              disabled={count("updated", (recipe) => updatedMatches(recipe, value)) === 0}
            >
              Last {value} days
            </option>
          )),
        )}
        {select(
          "Execution readiness",
          filters.readiness,
          (value) => update("readiness", value),
          READINESS_OPTIONS.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={
                count(
                  "readiness",
                  (recipe) => recipe.catalog.execution_readiness === option.value,
                ) === 0
              }
            >
              {option.label}
            </option>
          )),
        )}
        {select(
          "Qualification",
          filters.qualification,
          (value) => update("qualification", value),
          qualifications.map((status) => (
            <option
              key={status}
              value={status}
              disabled={
                count("qualification", (recipe) => recipe.catalog.qualification === status) === 0
              }
            >
              {status}
            </option>
          )),
        )}
        {select("Abliterated", filters.abliterated, (value) => update("abliterated", value), [
          <option
            key="true"
            value="true"
            disabled={count("abliterated", recipeIsAbliterated) === 0}
          >
            True
          </option>,
          <option
            key="false"
            value="false"
            disabled={count("abliterated", (recipe) => !recipeIsAbliterated(recipe)) === 0}
          >
            False
          </option>,
        ])}
        {select(
          "Model",
          filters.model,
          (value) => update("model", value),
          models.map(([value, label]) => (
            <option
              key={value}
              value={value}
              disabled={count("model", (recipe) => modelKey(recipe) === value) === 0}
            >
              {label}
            </option>
          )),
          "All",
        )}
        {select(
          "Original repository",
          filters.repository,
          (value) => update("repository", value),
          repositories.map((value) => (
            <option
              key={value}
              value={value}
              disabled={
                count("repository", (recipe) => recipe.catalog.source_repository === value) === 0
              }
            >
              {sourceLabel(value)}
            </option>
          )),
          "All",
        )}
        <label className="catalog-more-field catalog-sort-field">
          <span>Sort by</span>
          <select
            aria-label="Sort by"
            value={
              filters.sort === "catalog" ? "catalog:desc" : `${filters.sort}:${filters.direction}`
            }
            onChange={(event) => {
              const [sort, direction] = event.target.value.split(":") as [
                RecipeSort,
                SortDirection,
              ];
              updateSort(sort, direction);
            }}
          >
            {SORT_CHOICES.map((choice) => (
              <option key={choice.value} value={choice.value}>
                {choice.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <StatusLegend statuses={qualifications} vocabulary={vocabulary} />
    </details>
  );
}
