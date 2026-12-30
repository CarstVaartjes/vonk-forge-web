import { afterEach, expect, test } from "vitest";

import type { RecipeSummary } from "./api/client";
import { saveMySparks } from "./my-sparks";
import {
  MIX_LIMIT,
  MIX_STORAGE_KEY,
  mixCommand,
  mixController,
  mixRecipeOf,
  mixSearch,
  mixShareLink,
  normalizeMixSlugs,
  packMix,
  parseMixSlugs,
  readMixTray,
  saveMixTray,
  shellQuote,
  type MixRecipe,
  type MixSelection,
} from "./mix-tray";

const GIB = 1024 ** 3;

afterEach(() => localStorage.clear());

function recipe(slug: string, sparks = 1, gib: number | null = 10, title = slug): MixRecipe {
  return {
    publisher: "vonk-forge",
    slug,
    title,
    sparks,
    peakBytes: gib === null ? null : gib * GIB,
    memoryBasis: gib === null ? null : "declared",
  };
}

test("slugs are trimmed, deduplicated and bounded to the mix limit", () => {
  expect(parseMixSlugs(" a , b , a ,, c ")).toEqual(["a", "b", "c"]);
  expect(parseMixSlugs(null)).toEqual([]);
  const many = Array.from({ length: MIX_LIMIT + 4 }, (_, index) => `slug-${index}`);
  expect(normalizeMixSlugs(many)).toHaveLength(MIX_LIMIT);
  expect(normalizeMixSlugs([...many, "slug-0"])[0]).toBe("slug-0");
});

test("the URL wins over localStorage, and the round trip preserves both", () => {
  expect(readMixTray("?sparks=2&mix=a,b,a")).toEqual({ sparks: "2", slugs: ["a", "b"] });
  saveMixTray(["b", "a", "b"]);
  expect(localStorage.getItem(MIX_STORAGE_KEY)).toBe("mix=b%2Ca");
  expect(readMixTray("")).toEqual({ sparks: "", slugs: ["b", "a"] });
  expect(readMixTray("?mix=c")).toEqual({ sparks: "", slugs: ["c"] });
  // My Sparks and the tray read the same Spark count.
  saveMySparks({ sparks: "3", type: "code" });
  expect(readMixTray("")).toEqual({ sparks: "3", slugs: ["b", "a"] });
  expect(readMixTray("?sparks=1")).toEqual({ sparks: "1", slugs: ["b", "a"] });
});

test("the share query keeps other parameters, writes readable commas, and drops an empty mix", () => {
  expect(mixSearch("", { sparks: "2", slugs: ["a", "b"] })).toBe("sparks=2&mix=a,b");
  expect(mixSearch("q=chat&sparks=1&mix=old", { sparks: "1", slugs: [] })).toBe("q=chat&sparks=1");
  expect(
    mixShareLink(
      { origin: "https://vonkforge.ai", pathname: "/recipes", search: "?runtime=vllm" },
      { sparks: "2", slugs: ["a"] },
    ),
  ).toBe("https://vonkforge.ai/recipes?runtime=vllm&sparks=2&mix=a");
});

test("single-Spark recipes pack by First-Fit Decreasing and co-locate when memory fits", () => {
  const a = recipe("a", 1, 70);
  const b = recipe("b", 1, 60);
  const c = recipe("c", 1, 40);
  const d = recipe("d", 1, 20);
  const plan = packMix([d, c, b, a], "2");
  expect(plan.sparksNeeded).toBe(2);
  expect(plan.fits).toBe(true);
  expect(plan.verdict).toBe("Fits 2 Sparks");
  expect(plan.slots.map((slot) => slot.items.map((item) => item.recipe.slug))).toEqual([
    ["a", "c"],
    ["b", "d"],
  ]);
  expect(plan.slots[0]!.usedBytes).toBe(110 * GIB);
  expect(plan.slots[0]!.items.map((item) => Math.round(item.share * 100))).toEqual([58, 33]);
  const placement = Object.fromEntries(
    plan.placements.map((item) => [item.recipe.slug, item.sparks]),
  );
  expect(placement).toEqual({ a: [1], b: [2], c: [1], d: [2] });
});

test("a Spark holds exactly 120 GiB, and unknown memory is not co-located", () => {
  const exact = packMix([recipe("left", 1, 60), recipe("right", 1, 60)], "1");
  expect(exact.sparksNeeded).toBe(1);
  expect(exact.fits).toBe(true);
  expect(exact.slots[0]!.usedBytes).toBe(120 * GIB);

  const spill = packMix([recipe("left", 1, 60), recipe("right", 1, 60), recipe("tiny", 1, 1)], "2");
  expect(spill.sparksNeeded).toBe(2);
  expect(spill.verdict).toBe("Fits 2 Sparks");

  const unknown = packMix([recipe("one", 1, null), recipe("two", 1, null)], "2");
  expect(unknown.sparksNeeded).toBe(2);
  expect(unknown.slots.map((slot) => slot.items.length)).toEqual([1, 1]);
});

test("multi-Spark recipes claim whole Sparks and the verdict names the overflow", () => {
  const big = recipe("big", 2, 10);
  const small = recipe("small", 1, 10);
  const plan = packMix([small, big], "2");
  expect(plan.sparksNeeded).toBe(3);
  expect(plan.fits).toBe(false);
  expect(plan.verdict).toBe("Needs 3 Sparks");
  expect(plan.slots.map((slot) => slot.items.map((item) => item.recipe.slug))).toEqual([
    ["big"],
    ["big"],
    ["small"],
  ]);
  expect(plan.placements.find((item) => item.recipe.slug === "big")?.sparks).toEqual([1, 2]);
  expect(packMix([big, small], "3")).toMatchObject({ fits: true, verdict: "Fits 3 Sparks" });
  expect(packMix([big, small], "4+")).toMatchObject({ fits: true, verdict: "Fits 3 Sparks" });
  expect(packMix([big, small], "").fits).toBe(false);
  expect(packMix([], "1")).toMatchObject({ sparksNeeded: 0, fits: true, verdict: "No recipes" });
});

test("the measured peak wins over declared memory for the mix footprint", () => {
  const measured = {
    publisher: "p",
    slug: "measured",
    title: "Measured",
    catalog: { node_count: 2 },
    capacity: {
      measured_memory_bytes_per_node: 80 * GIB,
      maximum_runtime_memory_bytes_per_node: 90 * GIB,
    },
  } as unknown as RecipeSummary;
  expect(mixRecipeOf(measured)).toMatchObject({
    sparks: 2,
    peakBytes: 80 * GIB,
    memoryBasis: "measured",
  });
  const declared = {
    ...measured,
    capacity: { maximum_runtime_memory_bytes_per_node: 90 * GIB },
  } as unknown as RecipeSummary;
  expect(mixRecipeOf(declared)).toMatchObject({
    peakBytes: 90 * GIB,
    memoryBasis: "declared",
  });
});

test("the profile command adds each recipe on its Sparks and reviews the load", () => {
  const big = recipe("big", 2, 10, 'Big "Model" $x');
  const small = recipe("small", 1, 10, "Small");
  const plan = packMix([big, small], "3");
  expect(mixCommand(plan)).toBe(
    [
      `vonkctl --profile 1 profile add 'Big "Model" $x' --spark Spark-1 --spark Spark-2`,
      'vonkctl --profile 1 profile add "Small" --spark Spark-3',
      "vonkctl --profile 1 profile load --review",
    ].join("\n"),
  );
  expect(mixCommand(plan, 2)).toContain("vonkctl --profile 2 profile add");
  expect(mixCommand(packMix([], "1"))).toBe("");
  expect(shellQuote("Plain title")).toBe('"Plain title"');
  expect(shellQuote("It's here")).toBe('"It\'s here"');
});

test("the controller toggles, removes, clears and changes the Spark count", () => {
  let selection: MixSelection = { sparks: "2", slugs: [] };
  const a = recipe("a", 1, 70);
  const b = recipe("b", 1, 60);
  const controller = () =>
    mixController({
      recipes: [a, b],
      selection,
      onChange: (next) => {
        selection = next;
      },
      location: { origin: "https://vonkforge.ai", pathname: "/recipes", search: "" },
    });

  controller().toggle(a);
  expect(selection.slugs).toEqual(["a"]);
  controller().toggle(b);
  expect(controller().plan.slots).toHaveLength(2);
  controller().remove("a");
  expect(selection.slugs).toEqual(["b"]);
  controller().setSparks("1");
  expect(selection.sparks).toBe("1");
  controller().clear();
  expect(selection.slugs).toEqual([]);
});
