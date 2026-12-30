import { useNoindex, usePageMeta } from "../page-meta";
import { modelMeta } from "../route-meta";

import {
  getModel,
  getVocabulary,
  loadRecipeCatalog,
  peekModel,
  peekRecipeCatalog,
  peekVocabulary,
  type ModelSummary,
  type ModelVersionSummary,
  type RecipeDetail,
} from "../api/client";
import {
  EMPTY_FILTERS,
  SPARK_OPTIONS,
  engineLabel,
  recipeMatches,
  sortRecipes,
} from "../catalog-filters";
import { MixToggle, MixTray } from "../components/mix-tray";
import { useCatalogQuery } from "../hooks/use-catalog-query";
import { mixController, mixRecipeOf, useMixSelection, type MixTrayController } from "../mix-tray";
import { modelCapabilities, versionLabel } from "../model-filters";
import { readMySparks } from "../my-sparks";
import { capabilityLabel, type Vocabulary } from "../vocabulary";
import { WaysMatrix } from "../ways-matrix";

// A size in the largest binary unit that keeps it at 1 or more (a model variant's download and
// installed weights).
function formatBytes(value?: number | null): string {
  if (!value) return "Not declared";
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let amount = value;
  let unit = 0;
  while (amount >= 1024 && unit < units.length - 1) {
    amount /= 1024;
    unit += 1;
  }
  return `${amount >= 10 || unit === 0 ? Math.round(amount) : amount.toFixed(1)} ${units[unit]}`;
}

// A content digest or source revision reads as its first eight characters.
function compactRevision(value: string): string {
  return /^[0-9a-f]{40,64}$/i.test(value) ? `${value.slice(0, 8)}…` : value;
}

// `requires_token` is retired in the recipe library: newer catalogs leave it
// out, so access is shown only when a catalog still declares it.
function accessLabel(requiresToken: boolean): string {
  return requiresToken ? "Token required" : "Public access";
}

function CapabilityFacts({
  version,
  vocabulary,
}: {
  version: ModelVersionSummary;
  vocabulary: Vocabulary;
}) {
  if (!version.capabilities.length) {
    return <p className="model-unknown">No capabilities declared for this variant.</p>;
  }
  return (
    <ul className="model-capability-facts" aria-label="Declared capabilities">
      {version.capabilities.map((name) => (
        <li key={name}>
          <strong>{capabilityLabel(vocabulary, name)}</strong>
        </li>
      ))}
    </ul>
  );
}

function VersionRow({
  version,
  vocabulary,
}: {
  version: ModelVersionSummary;
  vocabulary: Vocabulary;
}) {
  return (
    <article
      className="model-version"
      aria-labelledby={`version-${version.publisher}-${version.slug}`}
    >
      <div className="model-version-heading">
        <div>
          <h3 id={`version-${version.publisher}-${version.slug}`}>{version.title}</h3>
          <span className="model-meta">Model variant</span>
          <code>
            {version.publisher}/{version.slug}
          </code>
        </div>
      </div>
      {version.description ? (
        <p className="model-version-description">{version.description}</p>
      ) : null}
      <dl className="model-fact-grid">
        <div>
          <dt>Identity</dt>
          <dd>
            <code title={version.revision_id}>{compactRevision(version.revision_id)}</code>
          </dd>
        </div>
        <div>
          <dt>Version</dt>
          <dd>{versionLabel(version.version)}</dd>
        </div>
        <div>
          <dt>Variant</dt>
          <dd>{version.variant || "Not declared"}</dd>
        </div>
        {version.requires_token === undefined ? null : (
          <div>
            <dt>Access</dt>
            <dd>{accessLabel(version.requires_token)}</dd>
          </div>
        )}
        <div>
          <dt>Format</dt>
          <dd>
            {[version.format?.precision, version.format?.quantization]
              .filter(Boolean)
              .join(" · ") || "Not declared"}
          </dd>
        </div>
        <div>
          <dt>Weights</dt>
          <dd>
            {formatBytes(version.sizes?.download_bytes)} download ·{" "}
            {formatBytes(version.sizes?.installed_bytes)} installed
          </dd>
        </div>
        <div>
          <dt>Source</dt>
          <dd>
            {version.source_repository ? (
              <a href={version.source_repository}>Pinned source repository</a>
            ) : (
              "Not declared"
            )}
            {version.source_revision ? (
              <code title={version.source_revision}>
                {compactRevision(version.source_revision)}
              </code>
            ) : null}
          </dd>
        </div>
        <div>
          <dt>Recipes</dt>
          <dd>
            {version.recipe_slugs.length ? (
              <span className="model-recipe-links">
                {version.recipe_slugs.map((path) => (
                  <a key={path} href={`/recipes/${path}`}>
                    {path}
                  </a>
                ))}
              </span>
            ) : (
              "No public recipe"
            )}
          </dd>
        </div>
      </dl>
      <div className="model-version-capabilities">
        <strong>Capabilities</strong>
        <CapabilityFacts version={version} vocabulary={vocabulary} />
      </div>
      {version.license?.spdx ? (
        <p className="model-license">
          License:{" "}
          {version.license.url ? (
            <a href={version.license.url}>{version.license.spdx}</a>
          ) : (
            version.license.spdx
          )}
          {version.license.notice ? (
            <span className="kv-note">
              {version.license.notice} Shown for information. Use is your call.
            </span>
          ) : null}
        </p>
      ) : null}
    </article>
  );
}

// The recipes that run exactly this Model (any of its variants), narrowed to the visitor's remembered
// Spark pick. Untested recipes stay in the list; the status word says what is known.
function ModelRecipes({
  model,
  recipes,
  mix,
}: {
  model: ModelSummary;
  recipes: RecipeDetail[];
  mix: MixTrayController;
}) {
  const key = `${model.publisher}/${model.slug}`;
  const { sparks } = readMySparks(window.location.search);
  const own = recipes.filter((recipe) => recipeMatches(recipe, { ...EMPTY_FILTERS, model: key }));
  const shown = sortRecipes(
    own.filter((recipe) => recipeMatches(recipe, { ...EMPTY_FILTERS, model: key, sparks })),
    "catalog",
  );
  const compare = new URLSearchParams({ model: key });
  if (sparks) compare.set("sparks", sparks);
  const pick = SPARK_OPTIONS.find((option) => option.value === sparks);
  if (!own.length)
    return (
      <section className="model-recipes" aria-labelledby="model-recipes-title">
        <h2 id="model-recipes-title">Recipes that run this model</h2>
        <p className="model-unknown">No public recipe runs this model yet.</p>
      </section>
    );
  return (
    <section className="model-recipes" aria-labelledby="model-recipes-title">
      <h2 id="model-recipes-title">Recipes that run this model</h2>
      <p>
        {shown.length
          ? `${shown.length} of ${own.length} ${own.length === 1 ? "recipe" : "recipes"}${pick && sparks !== "4+" ? `, fitting ${pick.label}` : ""}.`
          : `None of the ${own.length} ${own.length === 1 ? "recipe" : "recipes"} fits ${pick ? pick.label : "your Sparks"}.`}
      </p>
      {shown.length ? (
        <ul className="model-recipe-list">
          {shown.map((recipe) => (
            <li key={`${recipe.publisher}/${recipe.slug}`}>
              <a href={`/recipes/${recipe.publisher}/${recipe.slug}`}>
                <strong>{recipe.title}</strong>
              </a>
              <span>{recipe.catalog.creator?.title ?? "Creator not named"}</span>
              <span>{engineLabel(recipe.catalog.runtime_distribution)}</span>
              <span>
                {recipe.catalog.node_count === 1
                  ? "1 Spark"
                  : `${recipe.catalog.node_count} Sparks`}
              </span>
              <span>{recipe.catalog.qualification}</span>
              <MixToggle recipe={mixRecipeOf(recipe)} controller={mix} />
            </li>
          ))}
        </ul>
      ) : null}
      <a className="button" href={`/recipes?${compare.toString()}`}>
        Compare recipes
      </a>
    </section>
  );
}

export function ModelDetailPage({ publisher, slug }: { publisher: string; slug: string }) {
  // The Model and the words of the release it came from, loaded together.
  const detail = useCatalogQuery(
    (signal) =>
      Promise.all([getModel(publisher, slug, signal), getVocabulary(signal)]).then(
        ([model, vocabulary]) => ({ model, vocabulary }),
      ),
    () => {
      const model = peekModel(publisher, slug);
      const vocabulary = peekVocabulary();
      return model && vocabulary ? { model, vocabulary } : null;
    },
    `${publisher}/${slug}`,
  );
  const model = detail.data?.model ?? null;
  const detailVocabulary = detail.data?.vocabulary ?? null;
  const reason = detail.failure?.reason;
  const error = !detail.failure
    ? null
    : reason instanceof Error && reason.message.startsWith("Model not found")
      ? "missing"
      : "failed";
  // Every recipe, for the matrix of every way to run this model's family; if it cannot be read the matrix is not shown.
  const allRecipes = useCatalogQuery(loadRecipeCatalog, peekRecipeCatalog).data ?? [];
  const [mixSelection, updateMixSelection] = useMixSelection();
  usePageMeta(modelMeta(model?.title));
  useNoindex(error !== null);
  if (error)
    return (
      <main className="status-panel error">
        <h1>Model unavailable</h1>
        <p>This model is not present in the published index.</p>
        {error === "failed" ? (
          <button className="button" type="button" onClick={() => detail.retry(true)}>
            Retry
          </button>
        ) : (
          <a className="button" href="/models">
            All models
          </a>
        )}
      </main>
    );
  if (!model || !detailVocabulary)
    return (
      <main className="status-panel" role="status">
        Loading immutable model…
      </main>
    );
  const capabilities = modelCapabilities(model);
  const mix = mixController({
    recipes: allRecipes.map(mixRecipeOf),
    selection: mixSelection,
    onChange: updateMixSelection,
    location: window.location,
  });
  return (
    <main className="model-detail-page">
      <header className="page-intro">
        <h1>{model.title}</h1>
        {model.family ? <p className="model-meta">{`Family · ${model.family}`}</p> : null}
        <p className="recipe-path">
          {model.publisher}/{model.slug}
        </p>
        <p>
          {model.versions.length === 1 ? "1 variant" : `${model.versions.length} variants`}
          {capabilities.length
            ? ` · ${capabilities.map((name) => capabilityLabel(detailVocabulary, name)).join(", ")}`
            : ""}
        </p>
      </header>
      <ModelRecipes model={model} recipes={allRecipes} mix={mix} />
      <div className="model-detail-actions">
        <a className="button" href="/models">
          All models
        </a>
        <a className="button primary" href="/control#library-import">
          Open Controller instructions
        </a>
      </div>
      <section className="model-detail-boundary">
        <div>
          <h2>Variants</h2>
          <p>
            Each row is a published variant, with its own identity and description. Download size,
            source revision, format, license, access, and capabilities appear when the catalog
            declares them.
          </p>
        </div>
        <div className="model-version-list">
          {model.versions.map((version) => (
            <VersionRow
              key={`${version.publisher}/${version.slug}-${version.revision_id}`}
              version={version}
              vocabulary={detailVocabulary}
            />
          ))}
        </div>
      </section>
      {model.family ? <WaysMatrix recipes={allRecipes} family={model.family} /> : null}
      <MixTray controller={mix} />
    </main>
  );
}
