import type { ModelSummary } from "../api/client";
import { engineLabel } from "../catalog-filters";
import { versionLabel } from "../lib/format";
import { modelCapabilities, recipeCount, runsOf } from "../model-filters";
import { capabilityLabel, type Vocabulary } from "../vocabulary";

// One version reads as itself; several read as a count, and the detail page
// lists each. A version that repeats the model's own name ("SkinTokens /
// TokenRig" under SkinTokens) reads as what it adds, and one that adds
// nothing reads as the count.
function versionsLabel(model: ModelSummary): string {
  if (model.versions.length !== 1) return `${model.versions.length} variants`;
  const version = model.versions[0]!.version;
  const own = version.toLowerCase().startsWith(model.title.toLowerCase())
    ? version
        .slice(model.title.length)
        .replace(/^[\s/|·:,-]+/u, "")
        .trim()
    : version;
  return own ? versionLabel(own) : "1 variant";
}

// One aligned fact cell; long values keep one line and show in full on hover.
function RowFact({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <small>{label}</small>
      <span title={value}>{value}</span>
    </span>
  );
}

// One Model in the Models list: its name and address, where and how its recipes run, its variants
// and capabilities, and how many recipes run it.
export function ModelCard({
  model,
  vocabulary,
  verified,
}: {
  model: ModelSummary;
  vocabulary: Vocabulary | null;
  verified: boolean;
}) {
  const filters = { verified };
  const capabilities = modelCapabilities(model);
  const runs = runsOf(model, filters);
  return (
    <li>
      <a className="model-row" href={`/models/${model.publisher}/${model.slug}`}>
        <span className="model-row-main">
          <strong>{model.title}</strong>
          {model.family && model.family !== model.title ? (
            <span className="model-meta">Family · {model.family}</span>
          ) : null}
          <code>
            {model.publisher}/{model.slug}
          </code>
        </span>
        <span className="model-row-facts">
          <RowFact
            label="Runs on"
            value={
              runs.spark_counts.length
                ? runs.spark_counts
                    .map((count) => `${count} Spark${count === 1 ? "" : "s"}`)
                    .join(" · ")
                : "No public recipe"
            }
          />
          <RowFact
            label="Engines"
            value={runs.engines.length ? runs.engines.map(engineLabel).join(" · ") : "—"}
          />
          <RowFact
            label={model.versions.length === 1 ? "Version" : "Variants"}
            value={versionsLabel(model)}
          />
        </span>
        <span className="model-row-capabilities">
          {model.versions.some((item) => item.requires_token) ? (
            <span className="model-row-token">Token required</span>
          ) : null}
          {capabilities.slice(0, 3).map((capability) => (
            <span key={capability}>
              {vocabulary ? capabilityLabel(vocabulary, capability) : capability}
            </span>
          ))}
          {!capabilities.length ? <span>No capabilities declared</span> : null}
        </span>
        <span className="model-row-action">
          <span>
            {recipeCount(model, filters)} {verified ? "verified " : ""}
            {recipeCount(model, filters) === 1 ? "recipe" : "recipes"}
          </span>
          <span className="button quiet">View variants</span>
        </span>
      </a>
    </li>
  );
}
