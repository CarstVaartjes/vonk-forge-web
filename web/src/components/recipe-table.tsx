import type { RecipeSummary } from "../api/client";
import {
  READINESS_OPTIONS,
  engineLabel,
  humanize,
  type RecipeSort,
  type SortDirection,
} from "../catalog-filters";
import { gibLabel } from "../lib/format";
import { mixRecipeOf, type MixTrayController } from "../mix-tray";
import { updatedSinceTest } from "../qualification-status";
import { MixToggle } from "./mix-tray";
import { STATUS_LEGEND_ID } from "../status-legend";
import { statusMeaning, type Vocabulary } from "../vocabulary";

// One sort control per header: first press ascending, second descending, third back to newest.
function SortHeader({
  label,
  sort,
  activeSort,
  direction,
  onSort,
}: {
  label: string;
  sort: RecipeSort;
  activeSort: RecipeSort;
  direction: SortDirection;
  onSort: (sort: RecipeSort, direction: SortDirection) => void;
}) {
  const active = activeSort === sort;
  const next = !active ? "ascending" : direction === "asc" ? "descending" : "newest first";
  return (
    <th
      scope="col"
      aria-sort={active ? (direction === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        className="catalog-sort"
        title={`Sort ${label}, ${next}`}
        onClick={() =>
          onSort(
            ...((!active
              ? [sort, "asc"]
              : direction === "asc"
                ? [sort, "desc"]
                : ["catalog", "desc"]) as [RecipeSort, SortDirection]),
          )
        }
      >
        {label}
        <span aria-hidden="true">{active ? (direction === "asc" ? "↑" : "↓") : ""}</span>
      </button>
    </th>
  );
}

// One page of recipes as a table: a sortable header per fact, and on narrow screens each cell
// carries its label (`data-label`).
export function RecipeTable({
  recipes,
  activeSort,
  direction,
  onSort,
  vocabulary,
  capabilityName,
  mix,
}: {
  recipes: RecipeSummary[];
  activeSort: RecipeSort;
  direction: SortDirection;
  onSort: (sort: RecipeSort, direction: SortDirection) => void;
  vocabulary: Vocabulary | null;
  capabilityName: (name: string) => string;
  mix: MixTrayController;
}) {
  const columnProps = { activeSort, direction, onSort };
  return (
    <div className="catalog-table-scroll">
      <table id="catalog-table" className="catalog-table">
        <caption className="visually-hidden">
          Publisher-submitted evidence is not a Vonk endorsement.
        </caption>
        <thead>
          <tr>
            <SortHeader label="Recipe" sort="recipe" {...columnProps} />
            <SortHeader label="Sparks" sort="sparks" {...columnProps} />
            <SortHeader label="Memory / Spark" sort="memory" {...columnProps} />
            <SortHeader label="Engine" sort="runtime" {...columnProps} />
            <th scope="col">
              <span className="catalog-sort">Capabilities</span>
            </th>
            <SortHeader label="Status" sort="qualification" {...columnProps} />
          </tr>
        </thead>
        <tbody>
          {recipes.map((recipe) => {
            const facts = recipe.catalog;
            const updated = updatedSinceTest(facts.updated_since_test);
            const counts = recipe.capacity?.profile_node_counts ?? [];
            const meta = [
              facts.creator?.title,
              facts.quantizations.join(" · "),
              recipe.version ? `v${recipe.version}` : null,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <tr key={`${recipe.publisher}/${recipe.slug}`}>
                <td className="catalog-table-recipe">
                  <a href={`/recipes/${recipe.publisher}/${recipe.slug}`}>{recipe.title}</a>
                  {meta ? <span>{meta}</span> : null}
                  <MixToggle recipe={mixRecipeOf(recipe)} controller={mix} />
                </td>
                <td className="catalog-table-number" data-label="Sparks">
                  {counts.length ? counts.join(" / ") : facts.node_count}
                </td>
                <td className="catalog-table-number" data-label="Memory / Spark">
                  {gibLabel(recipe.capacity?.maximum_runtime_memory_bytes_per_node)}
                </td>
                <td data-label="Engine">{engineLabel(facts.runtime_distribution)}</td>
                <td className="catalog-table-capabilities" data-label="Capabilities">
                  {facts.capabilities.length
                    ? facts.capabilities.map(capabilityName).join(" · ")
                    : "—"}
                </td>
                <td className="catalog-table-status">
                  <a
                    className="badge-link"
                    href={`#${STATUS_LEGEND_ID}`}
                    title={vocabulary ? statusMeaning(vocabulary, facts.qualification) : undefined}
                  >
                    <span className={`status ${facts.verified ? "ok" : "off"}`}>
                      {facts.qualification}
                    </span>
                  </a>
                  {facts.execution_readiness !== "executable" ? (
                    <span className={`catalog-readiness readiness-${facts.execution_readiness}`}>
                      {READINESS_OPTIONS.find(
                        (option) => option.value === facts.execution_readiness,
                      )?.label ?? humanize(facts.execution_readiness)}
                    </span>
                  ) : null}
                  <span className="catalog-table-substatus">
                    {recipe.facts?.source_bundle_observed ? "Source verified" : "Source pending"}
                    {facts.qualification_reason ? ` · ${facts.qualification_reason}` : ""}
                  </span>
                  {updated ? <span className="catalog-table-substatus">{updated}</span> : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
