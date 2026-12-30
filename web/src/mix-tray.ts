import { useState } from "react";

import type { RecipeSummary } from "./api/client";
import type { SparkFilter } from "./catalog-filters";
import { readMySparks, saveMySparks } from "./my-sparks";

// The mix tray remembers the recipes a visitor wants to run together. It lives in the URL
// (`?sparks=2&mix=slug-a,slug-b`, so a mix can be shared) and in localStorage, bounded and
// deduplicated, the same way My Sparks is remembered.
export const MIX_STORAGE_KEY = "vonk-mix-tray";
export const MIX_LIMIT = 12;
// The usable runtime memory of one DGX Spark (128 GB unified memory, ~120 GiB for workloads).
export const SPARK_USABLE_MEMORY_BYTES = 120 * 1024 ** 3;

export interface MixRecipe {
  publisher: string;
  slug: string;
  title: string;
  // How many whole Sparks the recipe claims.
  sparks: number;
  // The per-Spark peak a hardware run measured, or the memory the recipe declares; null when
  // the catalog carries neither.
  peakBytes: number | null;
  memoryBasis: "measured" | "declared" | null;
}

export interface MixSelection {
  sparks: SparkFilter;
  slugs: string[];
}

export interface MixSlotItem {
  recipe: MixRecipe;
  // The item's share of one Spark's usable memory, 0..1.
  share: number;
}

export interface MixSlot {
  // 1-based Spark number in the packed plan.
  index: number;
  items: MixSlotItem[];
  // Memory claimed on this Spark by its known items.
  usedBytes: number;
  // Total share of the Spark's usable memory, 0..1.
  share: number;
}

export interface MixPlacement {
  recipe: MixRecipe;
  // The 1-based Spark numbers the recipe occupies.
  sparks: number[];
}

export interface MixPlan {
  // One entry per Spark the mix needs; multi-Spark recipes claim whole Sparks of their own.
  slots: MixSlot[];
  placements: MixPlacement[];
  sparksNeeded: number;
  // True when the plan fits the visitor's Spark count. An empty Spark pick cannot fit anything.
  fits: boolean;
  // "Fits N Sparks" or "Needs N Sparks".
  verdict: string;
}

export interface MixLocation {
  origin?: string | undefined;
  pathname: string;
  search: string;
}

// One recipe's mix facts, read from the catalog. Measured peak wins over declared memory,
// because it is what the hardware actually needed.
export function mixRecipeOf(recipe: RecipeSummary): MixRecipe {
  const measured = recipe.capacity?.measured_memory_bytes_per_node;
  const declared = recipe.capacity?.maximum_runtime_memory_bytes_per_node;
  return {
    publisher: recipe.publisher,
    slug: recipe.slug,
    title: recipe.title,
    sparks: Math.max(1, recipe.catalog.node_count),
    peakBytes: measured ?? declared ?? null,
    memoryBasis: measured !== undefined ? "measured" : declared !== undefined ? "declared" : null,
  };
}

export function normalizeMixSlugs(slugs: readonly string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const value of slugs) {
    const slug = value.trim();
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    normalized.push(slug);
    if (normalized.length === MIX_LIMIT) break;
  }
  return normalized;
}

export function parseMixSlugs(value: string | null | undefined): string[] {
  return normalizeMixSlugs((value ?? "").split(","));
}

function storedMixSlugs(): string[] {
  try {
    const parameters = new URLSearchParams(localStorage.getItem(MIX_STORAGE_KEY) ?? "");
    return parseMixSlugs(parameters.get("mix"));
  } catch {
    return [];
  }
}

// The URL wins; otherwise what was remembered; otherwise an empty mix. My Sparks owns the
// Spark count, so the tray and the picker always agree.
export function readMixTray(search: string): MixSelection {
  const parameters = new URLSearchParams(search);
  const { sparks } = readMySparks(search);
  const slugs = parameters.has("mix") ? parseMixSlugs(parameters.get("mix")) : storedMixSlugs();
  return { sparks, slugs };
}

// Remember the selected slugs on this device, for the next visit and the other pages.
export function saveMixTray(slugs: readonly string[]): void {
  const parameters = new URLSearchParams();
  const normalized = normalizeMixSlugs(slugs);
  if (normalized.length) parameters.set("mix", normalized.join(","));
  try {
    localStorage.setItem(MIX_STORAGE_KEY, parameters.toString());
  } catch {
    // Blocked storage: the URL still carries the mix.
  }
}

// The current query with the Spark count and mix set (commas stay readable in the address).
export function mixSearch(search: string, selection: MixSelection): string {
  const parameters = new URLSearchParams(search);
  if (selection.sparks) parameters.set("sparks", selection.sparks);
  else parameters.delete("sparks");
  const slugs = normalizeMixSlugs(selection.slugs);
  if (slugs.length) parameters.set("mix", slugs.join(","));
  else parameters.delete("mix");
  return parameters.toString().replaceAll("%2C", ",");
}

export function mixShareLink(location: MixLocation, selection: MixSelection): string {
  const query = mixSearch(location.search, selection);
  const origin = location.origin ?? "";
  return `${origin}${location.pathname}${query ? `?${query}` : ""}`;
}

function availableSparks(sparkCount: SparkFilter): number | null {
  if (sparkCount === "4+") return Infinity;
  if (sparkCount === "1" || sparkCount === "2" || sparkCount === "3") return Number(sparkCount);
  return null;
}

const shareOfSpark = (bytes: number): number =>
  bytes <= 0 ? 0 : Math.min(1, bytes / SPARK_USABLE_MEMORY_BYTES);

const memorySort = (left: MixRecipe, right: MixRecipe): number => {
  if (left.peakBytes === null && right.peakBytes === null)
    return left.title.localeCompare(right.title) || left.slug.localeCompare(right.slug);
  if (left.peakBytes === null) return 1;
  if (right.peakBytes === null) return -1;
  return (
    right.peakBytes - left.peakBytes ||
    left.title.localeCompare(right.title) ||
    left.slug.localeCompare(right.slug)
  );
};

// Pack a mix onto Sparks: multi-Spark recipes claim whole Sparks of their own, and single-Spark
// recipes are First-Fit Decreasing by memory footprint onto the remaining Sparks, co-locating
// when their combined memory fits in the usable Spark budget. A recipe with no declared memory
// is never co-located, because its fit cannot be proven.
export function packMix(recipes: readonly MixRecipe[], sparkCount: SparkFilter): MixPlan {
  const unique: MixRecipe[] = [];
  const seen = new Set<string>();
  for (const recipe of recipes) {
    if (seen.has(recipe.slug)) continue;
    seen.add(recipe.slug);
    unique.push(recipe);
    if (unique.length === MIX_LIMIT) break;
  }

  const built: Array<{
    index: number;
    items: MixSlotItem[];
    usedBytes: number;
    dedicated: boolean;
  }> = [];
  const placement = new Map<string, number[]>();
  const add = (recipe: MixRecipe, dedicated: boolean): number => {
    const slotIndex = built.length + 1;
    const item = { recipe, share: shareOfSpark(recipe.peakBytes ?? 0) };
    built.push({
      index: slotIndex,
      items: [item],
      usedBytes: recipe.peakBytes ?? 0,
      dedicated,
    });
    return slotIndex;
  };

  const multi = unique.filter((recipe) => recipe.sparks > 1);
  const single = unique.filter((recipe) => recipe.sparks <= 1).sort(memorySort);

  for (const recipe of multi) {
    const sparks: number[] = [];
    for (let count = 0; count < recipe.sparks; count += 1) {
      // Each claimed Spark carries the recipe's per-Spark footprint, not its total across Sparks.
      const index = add(recipe, true);
      sparks.push(index);
    }
    placement.set(recipe.slug, sparks);
  }

  for (const recipe of single) {
    const peak = recipe.peakBytes;
    let placed = false;
    if (peak !== null) {
      const target = built.find(
        (slot) =>
          !slot.dedicated &&
          slot.items.every((item) => item.recipe.peakBytes !== null) &&
          slot.usedBytes + peak <= SPARK_USABLE_MEMORY_BYTES,
      );
      if (target) {
        target.items.push({ recipe, share: shareOfSpark(peak) });
        target.usedBytes += peak;
        placement.set(recipe.slug, [target.index]);
        placed = true;
      }
    }
    if (!placed) {
      const index = add(recipe, false);
      placement.set(recipe.slug, [index]);
    }
  }

  const slots: MixSlot[] = built.map((slot) => ({
    index: slot.index,
    items: slot.items,
    usedBytes: slot.usedBytes,
    share: shareOfSpark(slot.usedBytes),
  }));
  const placements: MixPlacement[] = unique.map((recipe) => ({
    recipe,
    sparks: placement.get(recipe.slug) ?? [],
  }));
  const sparksNeeded = slots.length;
  const available = availableSparks(sparkCount);
  const fits = sparksNeeded === 0 ? true : available !== null && sparksNeeded <= available;
  const label = `${sparksNeeded} ${sparksNeeded === 1 ? "Spark" : "Sparks"}`;
  return {
    slots,
    placements,
    sparksNeeded,
    fits,
    verdict: sparksNeeded === 0 ? "No recipes" : fits ? `Fits ${label}` : `Needs ${label}`,
  };
}

// The recipe title is the selector `vonkctl --profile N run` takes (runbook form); quote it so any
// title pastes as one argument.
export function shellQuote(title: string): string {
  return /["$`\\!]/.test(title) ? `'${title.replaceAll("'", "'\\''")}'` : `"${title}"`;
}

const sparkPlaceholder = (index: number): string => `Spark-${index}`;

// The profile commands for a packed mix. Spark names are placeholders: the operator replaces them
// with the names from `vonkctl fleet`.
export function mixCommand(plan: MixPlan, profile = 1): string {
  if (!plan.placements.length) return "";
  const lines = plan.placements.map(
    ({ recipe, sparks }) =>
      `vonkctl --profile ${profile} profile add ${shellQuote(recipe.title)} ${sparks
        .map((index) => `--spark ${sparkPlaceholder(index)}`)
        .join(" ")}`,
  );
  lines.push(`vonkctl --profile ${profile} profile load --review`);
  return lines.join("\n");
}

export interface MixTrayController {
  selection: MixSelection;
  recipes: MixRecipe[];
  plan: MixPlan;
  command: string;
  shareLink: string;
  full: boolean;
  isSelected(slug: string): boolean;
  toggle(recipe: MixRecipe): void;
  remove(slug: string): void;
  clear(): void;
  setSparks(sparks: SparkFilter): void;
}

export function mixController({
  recipes,
  selection,
  onChange,
  location,
}: {
  recipes: readonly MixRecipe[];
  selection: MixSelection;
  onChange: (next: MixSelection) => void;
  location: MixLocation;
}): MixTrayController {
  const bySlug = new Map(recipes.map((recipe) => [recipe.slug, recipe]));
  const selected: MixRecipe[] = [];
  for (const slug of selection.slugs) {
    const recipe = bySlug.get(slug);
    if (recipe) selected.push(recipe);
  }
  const plan = packMix(selected, selection.sparks);
  return {
    selection,
    recipes: selected,
    plan,
    command: mixCommand(plan),
    shareLink: mixShareLink(location, selection),
    full: selection.slugs.length >= MIX_LIMIT,
    isSelected: (slug) => selection.slugs.includes(slug),
    toggle: (recipe) => {
      if (selection.slugs.includes(recipe.slug)) {
        onChange({ ...selection, slugs: selection.slugs.filter((slug) => slug !== recipe.slug) });
      } else if (selection.slugs.length < MIX_LIMIT) {
        onChange({
          ...selection,
          slugs: normalizeMixSlugs([...selection.slugs, recipe.slug]),
        });
      }
    },
    remove: (slug) =>
      onChange({ ...selection, slugs: selection.slugs.filter((item) => item !== slug) }),
    clear: () => onChange({ ...selection, slugs: [] }),
    setSparks: (sparks) => onChange({ ...selection, sparks }),
  };
}

// The page-owned mix selection: read from the address or remembered, write both back on a change.
export function useMixSelection(): [MixSelection, (next: MixSelection) => void] {
  const [value, setValue] = useState(() => readMixTray(window.location.search));
  const update = (next: MixSelection) => {
    const normalized: MixSelection = {
      sparks: next.sparks,
      slugs: normalizeMixSlugs(next.slugs),
    };
    const query = mixSearch(window.location.search, normalized);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
    );
    saveMixTray(normalized.slugs);
    const mine = readMySparks(window.location.search);
    saveMySparks({ sparks: normalized.sparks, type: mine.type });
    setValue(normalized);
  };
  return [value, update];
}
