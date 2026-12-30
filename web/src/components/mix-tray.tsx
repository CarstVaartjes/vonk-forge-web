import { useEffect, useRef, useState } from "react";

import { SPARK_OPTIONS } from "../catalog-filters";
import { CommandBlock } from "../command-block";
import { gibLabel } from "../lib/format";
import {
  MIX_LIMIT,
  SPARK_USABLE_MEMORY_BYTES,
  type MixRecipe,
  type MixTrayController,
} from "../mix-tray";

// The one add/remove control: "+ Mix" adds the recipe to the tray, "In mix ✓" removes it.
export function MixToggle({
  recipe,
  controller,
}: {
  recipe: MixRecipe;
  controller: MixTrayController;
}) {
  const active = controller.isSelected(recipe.slug);
  const blocked = !active && controller.full;
  return (
    <button
      type="button"
      className="mix-toggle"
      aria-pressed={active}
      disabled={blocked}
      title={blocked ? `A mix holds up to ${MIX_LIMIT} recipes` : undefined}
      onClick={() => controller.toggle(recipe)}
    >
      {active ? "In mix ✓" : "+ Mix"}
    </button>
  );
}

const memoryLine = (bytes: number | null, basis: "measured" | "declared" | null): string => {
  if (bytes === null) return "Memory not declared";
  return `${gibLabel(bytes, 1)} per Spark${basis ? `, ${basis}` : ""}`;
};

const placeholderLead = (sparks: number): string => {
  if (sparks <= 1) return "Spark-1 is a placeholder; use the name from ";
  const names =
    sparks === 2
      ? "Spark-1 and Spark-2 are placeholders"
      : `Spark-1 through Spark-${sparks} are placeholders`;
  return `${names}; use the names from `;
};

// The mix tray: hidden when empty; a compact fixed bar when collapsed; per-Spark packing,
// memory bars, My Sparks, share link and the vonkctl profile commands when expanded.
export function MixTray({ controller }: { controller: MixTrayController }) {
  const { plan, recipes, selection } = controller;
  const [expanded, setExpanded] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const expandButton = useRef<HTMLButtonElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);
  const empty = recipes.length === 0;
  const count = recipes.length;
  const effort = `${count} ${count === 1 ? "recipe" : "recipes"}`;

  useEffect(() => {
    if (empty) setExpanded(false);
  }, [empty]);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  // Escape folds the tray and hands focus back to its expand button.
  useEffect(() => {
    if (!expanded) return undefined;
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setExpanded(false);
      expandButton.current?.focus();
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [expanded]);

  if (empty) return null;

  const firstSpark = new Map<string, number>();
  for (const placement of plan.placements) {
    const first = placement.sparks[0];
    if (first !== undefined) firstSpark.set(placement.recipe.slug, first);
  }

  const copyLink = () => {
    navigator.clipboard
      .writeText(controller.shareLink)
      .then(() => {
        setLinkCopied(true);
        window.clearTimeout(copyTimer.current);
        copyTimer.current = window.setTimeout(() => setLinkCopied(false), 2000);
      })
      .catch(() => setLinkCopied(false));
  };

  return (
    <section className="mix-tray" aria-label="Recipe mix">
      <div id="mix-tray-panel" className="mix-tray-panel" hidden={!expanded}>
        <div className="mix-tray-head">
          <div>
            <h2>Your mix</h2>
            <p>
              {plan.verdict} · {gibLabel(SPARK_USABLE_MEMORY_BYTES, 0)} usable memory per Spark
            </p>
          </div>
          <fieldset className="seg mix-sparks" aria-label="My Sparks">
            {SPARK_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-label={option.label}
                aria-pressed={selection.sparks === option.value}
                onClick={() =>
                  controller.setSparks(selection.sparks === option.value ? "" : option.value)
                }
              >
                {option.numeral}
              </button>
            ))}
          </fieldset>
        </div>

        <ol className="mix-slots" aria-label="Sparks in this mix">
          {plan.slots.map((slot) => {
            const unknown = slot.items.every((item) => item.recipe.peakBytes === null);
            return (
              <li key={slot.index} className="mix-slot">
                <div className="mix-slot-head">
                  <h3>Spark {slot.index}</h3>
                  <span className="mix-slot-memory">
                    {unknown
                      ? "Memory not declared"
                      : `${gibLabel(slot.usedBytes, 1)} of ${gibLabel(SPARK_USABLE_MEMORY_BYTES, 0)}`}
                  </span>
                </div>
                <span className="meter" aria-hidden="true">
                  <i style={{ width: `${Math.round(slot.share * 100)}%` }} />
                </span>
                <ul className="mix-slot-items">
                  {slot.items.map((item) => {
                    const first = firstSpark.get(item.recipe.slug) === slot.index;
                    return (
                      <li key={item.recipe.slug} className="mix-slot-item">
                        <div className="mix-slot-item-head">
                          <a href={`/recipes/${item.recipe.publisher}/${item.recipe.slug}`}>
                            {item.recipe.title}
                          </a>
                          {first ? (
                            <button
                              type="button"
                              className="mix-remove"
                              aria-label={`Remove ${item.recipe.title} from mix`}
                              onClick={() => controller.remove(item.recipe.slug)}
                            >
                              Remove
                            </button>
                          ) : null}
                        </div>
                        <span className="mix-slot-item-meta">
                          {memoryLine(item.recipe.peakBytes, item.recipe.memoryBasis)}
                          {item.recipe.sparks > 1 ? ` · ${item.recipe.sparks} Sparks` : ""}
                        </span>
                        {item.recipe.peakBytes === null ? null : (
                          <span className="meter" aria-hidden="true">
                            <i style={{ width: `${Math.round(item.share * 100)}%` }} />
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ol>

        <div className="mix-tray-actions">
          <button className="button" type="button" onClick={copyLink}>
            {linkCopied ? "Link copied" : "Copy shareable link"}
          </button>
          <span className="visually-hidden" role="status">
            {linkCopied ? "Share link copied" : ""}
          </span>
        </div>
        <div className="mix-command">
          <CommandBlock label="vonkctl profile" small>
            {controller.command}
          </CommandBlock>
          <p className="mix-command-note">
            {placeholderLead(plan.sparksNeeded)}
            <code>vonkctl fleet</code>.
          </p>
        </div>
      </div>

      <div className="mix-tray-bar">
        <p className="mix-tray-summary">
          <strong>{effort}</strong>
          <span className="mix-verdict" data-fit={plan.fits ? "yes" : "no"}>
            {plan.verdict}
          </span>
        </p>
        <div className="mix-tray-buttons">
          <button
            ref={expandButton}
            type="button"
            className="button quiet"
            aria-expanded={expanded}
            aria-controls="mix-tray-panel"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Hide mix" : "View mix"}
          </button>
          <button
            type="button"
            className="button quiet"
            onClick={() => {
              setExpanded(false);
              controller.clear();
            }}
          >
            Clear
          </button>
        </div>
      </div>
    </section>
  );
}
