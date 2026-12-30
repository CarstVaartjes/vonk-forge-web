import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { saveMySparks } from "../my-sparks";
import {
  MIX_STORAGE_KEY,
  mixController,
  mixSearch,
  useMixSelection,
  type MixRecipe,
  type MixSelection,
} from "../mix-tray";
import { MixToggle, MixTray } from "./mix-tray";

const GIB = 1024 ** 3;

function recipe(slug: string, title: string, sparks = 1, gib = 10): MixRecipe {
  return {
    publisher: "vonk-forge",
    slug,
    title,
    sparks,
    peakBytes: gib * GIB,
    memoryBasis: "measured",
  };
}

const first = recipe("a", "Recipe A", 1, 70);
const second = recipe("b", "Recipe B", 1, 60);

function Harness({ recipes }: { recipes: MixRecipe[] }) {
  const [selection, update] = useMixSelection();
  const controller = mixController({
    recipes,
    selection,
    onChange: (next: MixSelection) => {
      const query = mixSearch(window.location.search, next);
      window.history.replaceState(null, "", `/recipes${query ? `?${query}` : ""}`);
      update(next);
    },
    location: window.location,
  });
  return (
    <>
      <ul>
        {recipes.map((item) => (
          <li key={item.slug}>
            <MixToggle recipe={item} controller={controller} />
          </li>
        ))}
      </ul>
      <MixTray controller={controller} />
    </>
  );
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/recipes");
  saveMySparks({ sparks: "2", type: "" });
});

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

test("is completely hidden until a recipe is added, then shows count and verdict", () => {
  render(<Harness recipes={[first, second]} />);
  expect(screen.queryByRole("region", { name: "Recipe mix" })).toBeNull();
  expect(screen.queryByLabelText("Recipe mix")).toBeNull();

  fireEvent.click(screen.getAllByRole("button", { name: "+ Mix" })[0]!);
  const tray = screen.getByLabelText("Recipe mix");
  expect(within(tray).getByText("1 recipe")).toBeVisible();
  expect(within(tray).getByText("Fits 1 Spark")).toBeVisible();
  expect(screen.getAllByRole("button", { name: "In mix ✓" })[0]).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(window.location.search).toBe("?sparks=2&mix=a");
  expect(localStorage.getItem(MIX_STORAGE_KEY)).toBe("mix=a");

  fireEvent.click(screen.getAllByRole("button", { name: "+ Mix" })[0]!);
  expect(within(tray).getByText("2 recipes")).toBeVisible();
  expect(within(tray).getByText("Fits 2 Sparks")).toBeVisible();
  expect(window.location.search).toBe("?sparks=2&mix=a,b");
});

test("expands to per-Spark memory bars, removes a recipe, and clears the tray", () => {
  render(<Harness recipes={[first, second]} />);
  fireEvent.click(screen.getAllByRole("button", { name: "+ Mix" })[0]!);
  fireEvent.click(screen.getAllByRole("button", { name: "+ Mix" })[0]!);

  const expand = screen.getByRole("button", { name: "View mix" });
  expect(expand).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(expand);
  expect(expand).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("heading", { name: "Your mix" })).toBeVisible();

  const slots = [...document.querySelectorAll<HTMLElement>(".mix-slot")];
  expect(slots).toHaveLength(2);
  expect(within(slots[0]!).getByRole("heading", { name: "Spark 1" })).toBeVisible();
  expect(within(slots[1]!).getByRole("heading", { name: "Spark 2" })).toBeVisible();
  expect(within(slots[0]!).getByText("70.0 GiB of 120 GiB")).toBeVisible();
  expect(screen.getAllByText("70.0 GiB per Spark, measured")).toHaveLength(1);

  fireEvent.click(screen.getByRole("button", { name: "Remove Recipe A from mix" }));
  expect(window.location.search).toBe("?sparks=2&mix=b");
  expect(screen.getByText("1 recipe")).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: "Clear" }));
  expect(window.location.search).toBe("?sparks=2");
  expect(localStorage.getItem(MIX_STORAGE_KEY)).toBe("");
  expect(screen.queryByLabelText("Recipe mix")).toBeNull();
});

test("the Spark selector stays in sync with My Sparks and copies the share link and command", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  render(<Harness recipes={[first, second]} />);
  fireEvent.click(screen.getAllByRole("button", { name: "+ Mix" })[0]!);
  fireEvent.click(screen.getAllByRole("button", { name: "+ Mix" })[0]!);
  fireEvent.click(screen.getByRole("button", { name: "View mix" }));

  const sparks = screen.getByRole("group", { name: "My Sparks" });
  expect(within(sparks).getByRole("button", { name: "2 Sparks" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  fireEvent.click(within(sparks).getByRole("button", { name: "3 Sparks" }));
  expect(within(sparks).getByRole("button", { name: "3 Sparks" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(window.location.search).toContain("sparks=3");

  const command = screen.getByText(/vonkctl --profile 1 profile add "Recipe A"/);
  expect(command).toHaveTextContent("--spark Spark-1");
  expect(command).toHaveTextContent("vonkctl --profile 1 profile load --review");
  expect(screen.getByText("Spark-1 and Spark-2 are placeholders", { exact: false })).toBeVisible();

  fireEvent.click(screen.getByRole("button", { name: "Copy shareable link" }));
  expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/\/recipes\?sparks=3&mix=a,b$/));
  expect(await screen.findByRole("button", { name: "Link copied" })).toBeVisible();
  expect(screen.getByText("Share link copied")).toBeInTheDocument();
});

test("a multi-Spark recipe claims whole Sparks, removes once, and Escape folds the tray", () => {
  const big = recipe("big", "Big Model", 2, 10);
  const small = recipe("small", "Small Model", 1, 10);
  render(<Harness recipes={[big, small]} />);
  fireEvent.click(screen.getAllByRole("button", { name: "+ Mix" })[0]!);
  fireEvent.click(screen.getAllByRole("button", { name: "+ Mix" })[0]!);
  const expand = screen.getByRole("button", { name: "View mix" });
  fireEvent.click(expand);

  const slots = [...document.querySelectorAll<HTMLElement>(".mix-slot")];
  expect(slots).toHaveLength(3);
  expect(within(slots[0]!).getByText("Big Model")).toBeVisible();
  expect(within(slots[1]!).getByText("Big Model")).toBeVisible();
  expect(within(slots[2]!).getByText("Small Model")).toBeVisible();
  expect(screen.getAllByRole("button", { name: /Remove .* from mix/ })).toHaveLength(2);
  expect(screen.getByText("Needs 3 Sparks")).toBeVisible();

  fireEvent.keyDown(document, { key: "Escape" });
  const collapsed = screen.getByRole("button", { name: "View mix" });
  expect(collapsed).toHaveAttribute("aria-expanded", "false");
  expect(collapsed).toHaveFocus();
});

test("a full mix refuses a new recipe until one is removed", () => {
  const recipes = Array.from({ length: 13 }, (_, index) =>
    recipe(`r-${index}`, `Recipe ${index}`, 1, 1),
  );
  render(<Harness recipes={recipes} />);
  const choices = screen.getAllByRole("button", { name: "+ Mix" });
  for (const button of choices.slice(0, 12)) fireEvent.click(button);
  expect(screen.getAllByRole("button", { name: "In mix ✓" })).toHaveLength(12);
  const remaining = screen.getByRole("button", { name: "+ Mix" });
  expect(remaining).toBeDisabled();
  fireEvent.click(remaining);
  expect(screen.getAllByRole("button", { name: "In mix ✓" })).toHaveLength(12);
});
