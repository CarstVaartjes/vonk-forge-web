import { formatDate } from "../dates";
import { useState } from "react";

import {
  getRecipe,
  getVocabulary,
  loadRecipeCatalog,
  peekRecipe,
  peekRecipeCatalog,
  peekVocabulary,
} from "../api/client";
import { CommandBlock } from "../command-block";
import { MixToggle, MixTray } from "../components/mix-tray";
import { engineLabel, modelFamilyTitle, sourceLabel } from "../catalog-filters";
import { useCatalogQuery } from "../hooks/use-catalog-query";
import { gibLabel } from "../lib/format";
import { jobRunCommand, optionRange, optionType, slotCount } from "../job-recipe";
import { mixController, mixRecipeOf, shellQuote, useMixSelection } from "../mix-tray";
import { WaysMatrix } from "../ways-matrix";
import { receiptFacts } from "../catalog-stats";
import { EvidenceReceipt } from "../evidence-receipt";
import { provenAsPublished, updatedSinceTest } from "../qualification-status";
import { SparkUnit } from "../spark-unit";
import { useNoindex, usePageMeta } from "../page-meta";
import { QuickProbe } from "../quick-probe";
import { recipeAuthoringGuide } from "../repository";
import { recipeMeta } from "../route-meta";
import { capabilityLabel, statusMeaning } from "../vocabulary";

export function RecipeDetailPage({ publisher, slug }: { publisher: string; slug: string }) {
  const query = useCatalogQuery(
    (signal) => getRecipe(publisher, slug, signal),
    () => peekRecipe(publisher, slug),
    `${publisher}/${slug}`,
  );
  const recipe = query.data;
  const error = query.failure !== null;
  const [aboutOpen, setAboutOpen] = useState(false);
  // Every recipe, for the matrix of other ways to run this family. If it cannot be read the matrix is not shown.
  const allRecipes = useCatalogQuery(loadRecipeCatalog, peekRecipeCatalog).data ?? [];
  // "Read all" is offered only when the clamp actually hides text.
  const [aboutCut, setAboutCut] = useState(false);
  // The release words for capabilities and statuses. Without them the page still shows the raw names.
  const vocabulary = useCatalogQuery(getVocabulary, peekVocabulary).data;
  // The mix tray selection and its URL/localStorage persistence.
  const [mixSelection, updateMixSelection] = useMixSelection();
  usePageMeta(recipeMeta(recipe?.title));
  useNoindex(error);
  if (error)
    return (
      <main className="status-panel error">
        <h1>Recipe unavailable</h1>
        <p>It may be hidden, removed from listings, or the catalog may be offline.</p>
        <p className="status-actions">
          <button type="button" className="text-link" onClick={() => query.retry()}>
            Retry
          </button>{" "}
          ·{" "}
          <a className="text-link" href="/recipes">
            Back to Recipes
          </a>
        </p>
      </main>
    );
  if (!recipe)
    return (
      <main className="status-panel" role="status">
        Loading immutable recipe…
      </main>
    );
  const { catalog, capacity, chat_api: chat, settings, license, job } = recipe;
  const mixCatalog = allRecipes.some(
    (item) => item.publisher === recipe.publisher && item.slug === recipe.slug,
  )
    ? allRecipes
    : [recipe, ...allRecipes];
  const mix = mixController({
    recipes: mixCatalog.map(mixRecipeOf),
    selection: mixSelection,
    onChange: updateMixSelection,
    location: window.location,
  });
  // The options the recipe declares (a fixed set of named choices); the choices' args and env stay out of the page.
  const recipeOptions = recipe.options ?? [];
  const sparks = catalog.node_count;
  const receipt = receiptFacts(recipe, catalog.creator?.title ?? null);
  const sparksLabel = sparks === 1 ? "single Spark" : `${sparks} Sparks`;
  const meaning = vocabulary ? statusMeaning(vocabulary, catalog.qualification) : undefined;
  const updated = updatedSinceTest(catalog.updated_since_test);
  const capabilities = catalog.capabilities.map((name) =>
    vocabulary ? capabilityLabel(vocabulary, name) : name,
  );
  const model = [
    catalog.model_title,
    catalog.quantizations[0] ? `${catalog.quantizations[0]} quantization` : catalog.precision,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <main className="detail-page" itemScope itemType="https://schema.org/SoftwareApplication">
      <meta itemProp="name" content={recipe.title} />
      <meta itemProp="version" content={`sha256:${recipe.content_sha256}`} />
      <meta itemProp="applicationCategory" content="AIApplication" />
      <p className="crumb">
        <a href="/recipes">Recipes</a> /{" "}
        <a href={`/models/${catalog.model_publisher}/${catalog.model_slug}`}>
          {catalog.model_family || catalog.model_title}
        </a>{" "}
        / {engineLabel(catalog.runtime_distribution)}, {sparksLabel}
      </p>
      <header className="detail-head">
        <div>
          <h1>{recipe.title}</h1>
          <p className="byline">
            {catalog.creator ? (
              <span>
                Recipe by <a href={catalog.creator.homepage}>{catalog.creator.title}</a>
              </span>
            ) : null}
            <span className={`tag${recipe.official ? " official" : ""}`}>
              {recipe.official ? "Official recipe" : "Community recipe"}
            </span>
            {recipe.version ? <span className="tag">v{recipe.version}</span> : null}
            {recipe.published_at ? <span>released {formatDate(recipe.published_at)}</span> : null}
          </p>
          <div className="detail-mix">
            <MixToggle recipe={mixRecipeOf(recipe)} controller={mix} />
            <span className="detail-mix-note">
              Pack this recipe with others in the mix tray to see how they share your Sparks.
            </span>
          </div>
          <section className="run" aria-labelledby="run-title">
            <h2 id="run-title">Run it</h2>
            <CommandBlock
              label="Workstation terminal"
              small
            >{`vonkctl --profile 1 run ${shellQuote(recipe.title)}`}</CommandBlock>
            <div className="run-note">
              <p>
                Profile <code>1</code> is your first profile; <code>vonkctl profile list</code>{" "}
                shows the numbers of the others. <code>vonkctl run</code> always needs{" "}
                <code>--profile</code>.
              </p>
            </div>
            {job ? (
              <>
                <CommandBlock label="Then make one">{jobRunCommand(job)}</CommandBlock>
                <p className="run-note">
                  ALIAS is the name you gave this recipe in your profile;{" "}
                  <code>vonkctl profile endpoint</code> lists them. The results land in the{" "}
                  <code>results</code> folder.
                </p>
              </>
            ) : null}
            <div className="run-note">
              <p>
                Or open Library in your Controller and choose this recipe. Your Controller checks
                the memory and disk it needs against your Sparks before it runs anything.
              </p>
              <p>
                No Controller yet?{" "}
                <a className="text-link" href="/install">
                  Install a Controller
                </a>
              </p>
            </div>
          </section>
        </div>
        {receipt && provenAsPublished(recipe) ? (
          <EvidenceReceipt facts={receipt} verified showTitle={false} meaning={meaning} />
        ) : (
          <section className="card receipt" aria-label="Hardware status">
            <div className="receipt-top">
              <span className="receipt-label">Hardware status</span>
              <span className={`status ${catalog.verified ? "ok" : "off"}`}>
                {catalog.qualification}
              </span>
            </div>
            {updated ? <p className="receipt-lead">{updated}</p> : null}
            <p className="receipt-meaning">{meaning ?? catalog.qualification_reason ?? ""}</p>
          </section>
        )}
      </header>
      {recipe.moderation_warning ? (
        <div className="warning" role="alert">
          {recipe.moderation_warning}
        </div>
      ) : null}

      <div className="detail-columns">
        <div>
          <section className="card detail-block" aria-labelledby="needs-title">
            <h2 id="needs-title" className="receipt-label">
              What it needs
            </h2>
            <SparkUnit
              model={catalog.model_title}
              sparks={sparks}
              measuredBytes={capacity?.measured_memory_bytes_per_node ?? null}
              declaredBytes={capacity?.maximum_runtime_memory_bytes_per_node ?? null}
            />
            <dl className="facts">
              <div>
                <dt>Sparks</dt>
                <dd>
                  {sparks}
                  <small>{sparksLabel}</small>
                </dd>
              </div>
              <div>
                <dt>Disk per Spark</dt>
                <dd>
                  {gibLabel(capacity?.maximum_installed_bytes_per_node, 1)}
                  <small>
                    {gibLabel(catalog.expected_download_bytes || undefined, 1)} model files
                  </small>
                </dd>
              </div>
              {job ? null : (
                <>
                  <div>
                    <dt>Context</dt>
                    <dd>
                      {settings.context_tokens === undefined
                        ? "Not declared"
                        : settings.context_tokens.toLocaleString("en")}
                      <small>tokens, recipe default</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Concurrent requests</dt>
                    <dd>
                      {settings.concurrency === undefined ? "Not declared" : settings.concurrency}
                      <small>recipe default</small>
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </section>
          {recipe.quick_probe ? (
            <QuickProbe probe={recipe.quick_probe} vocabulary={vocabulary ?? undefined} />
          ) : null}
          {job ? (
            <section className="card detail-block job-contract" aria-labelledby="job-title">
              <h2 id="job-title" className="receipt-label">
                What you send / What you get
              </h2>
              <h3>What you send</h3>
              {job.inputs.length ? (
                <ul className="job-slots">
                  {job.inputs.map((slot) => (
                    <li key={slot.id}>
                      <strong>{slot.label}</strong> <code>{slot.id}</code> ·{" "}
                      {slot.min_files > 0 ? "required" : "optional"} · {slotCount(slot)} ·{" "}
                      {slot.media_types.join(", ")}
                      <small>{slot.description}</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Nothing: the recipe makes its output without an input file.</p>
              )}
              <h3>What you get</h3>
              <ul className="job-slots">
                {job.outputs.map((slot) => (
                  <li key={slot.id}>
                    <strong>{slot.label}</strong> <code>{slot.id}</code> · {slotCount(slot)} ·{" "}
                    {slot.media_types.join(", ")}
                    <small>{slot.description}</small>
                  </li>
                ))}
              </ul>
              {job.options.length ? (
                <>
                  <h3>Request options</h3>
                  <ul className="job-slots">
                    {job.options.map((option) => (
                      <li key={option.key}>
                        <strong>{option.label}</strong> <code>{option.key}</code> ·{" "}
                        {optionType(option)} · default {option.default}
                        {option.unit ? ` ${option.unit}` : ""}
                        {optionRange(option) ? ` · ${optionRange(option)}` : ""}
                        {option.description ? <small>{option.description}</small> : null}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>
          ) : null}
          {recipeOptions.length ? (
            <section className="card detail-block" aria-labelledby="options-title">
              <h2 id="options-title" className="receipt-label">
                Options
              </h2>
              <ul className="job-slots">
                {recipeOptions.map((option) => (
                  <li key={option.name}>
                    <strong>{option.label}</strong>
                    <small>{option.help}</small>
                    <ul className="option-choices">
                      {option.choices.map((choice) => (
                        <li key={choice.value}>
                          {choice.label}
                          {choice.default ? (
                            <span className="option-default"> (default)</span>
                          ) : null}
                          <small>{choice.help}</small>
                          {choice.memory_peaks.map(({ role, bytes }) => (
                            <small key={role}>
                              {role}: {gibLabel(bytes)} peak
                            </small>
                          ))}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="card detail-block" aria-labelledby="about-title">
            <h2 id="about-title" className="receipt-label">
              About this recipe
            </h2>
            <p
              className={`desc${aboutOpen ? "" : " clamped"}`}
              ref={(element) => {
                if (element && !aboutOpen) setAboutCut(element.scrollHeight > element.clientHeight);
              }}
            >
              {catalog.description}
            </p>
            {aboutCut ? (
              <button
                className="text-link"
                type="button"
                aria-expanded={aboutOpen}
                onClick={() => setAboutOpen(!aboutOpen)}
              >
                {aboutOpen ? "Show less" : "Read all"}
              </button>
            ) : null}
          </section>
        </div>
        <section className="card detail-block" aria-labelledby="can-do-title">
          <h2 id="can-do-title" className="receipt-label">
            What it can do
          </h2>
          <ul className="caps">
            {capabilities.map((label) => (
              <li key={label}>
                {check}
                {label}
              </li>
            ))}
            {chat?.streaming ? <li>{check}Streaming</li> : null}
            {chat?.structured_output ? <li>{check}Structured output</li> : null}
            {chat && !chat.image_input ? <li className="no">No image input</li> : null}
            {chat && !chat.audio_input ? <li className="no">No audio input</li> : null}
          </ul>
          <dl className="kv">
            <div>
              <dt>Model</dt>
              <dd>{model || "Not declared"}</dd>
            </div>
            <div>
              <dt>Engine</dt>
              <dd>{engineLabel(catalog.runtime_distribution)}</dd>
            </div>
            {chat ? (
              <div>
                <dt>API</dt>
                <dd>{chat.endpoints.join(" · ")}</dd>
              </div>
            ) : null}
            {recipe.served_names.length ? (
              <div>
                <dt>Served as</dt>
                <dd>{recipe.served_names.join(" · ")}</dd>
              </div>
            ) : null}
            <div>
              <dt>Model license</dt>
              <dd>
                {license.spdx ?? "Not declared"}
                {license.url ? (
                  <>
                    {" "}
                    · <a href={license.url}>read the license</a>
                  </>
                ) : null}
                {license.notice ? <span className="kv-note">{license.notice}</span> : null}
                <span className="kv-note">Shown for information. Use is your call.</span>
              </dd>
            </div>
            {recipe.source?.notice_url ? (
              <div>
                <dt>Adapter license</dt>
                <dd>
                  <a href={recipe.source.notice_url}>Third-party licenses</a>
                  <span className="kv-note">
                    Files an adapter copies from a creator keep the creator's license. Shown for
                    information.
                  </span>
                </dd>
              </div>
            ) : null}
            <div>
              <dt>Source</dt>
              <dd>
                {catalog.source_repository ? (
                  <a href={catalog.source_repository}>{sourceLabel(catalog.source_repository)}</a>
                ) : (
                  "Not declared"
                )}
              </dd>
            </div>
            {recipe.credits.length ? (
              <div>
                <dt>Credit</dt>
                <dd>{creditLine(recipe.credits)}</dd>
              </div>
            ) : null}
          </dl>
          <details className="provenance">
            <summary>Provenance</summary>
            <div className="provenance-body">
              <section>
                <h3>Trust</h3>
                <ul className="trust-list">
                  <li>Recipe fields: publisher declared</li>
                  <li>
                    Source:{" "}
                    {recipe.facts?.source_bundle_observed
                      ? "canonical bundle verified by Vonk"
                      : "source validation unavailable"}
                  </li>
                  <li>
                    Hardware qualification: {catalog.qualification}
                    {catalog.qualification_reason ? ` (${catalog.qualification_reason})` : ""}
                  </li>
                  <li>Vonk-certified execution: no</li>
                </ul>
              </section>
              <section>
                <h3>Download to your Controller</h3>
                <p>
                  Choose Download, Run, or Load in your local Controller for this exact recipe
                  package. The public site cannot see your Controller cache or running state.
                </p>
                <div className="hero-actions">
                  <a className="button" href="/control#library-import">
                    Open Controller instructions
                  </a>
                  {recipe.source?.recipe_url ? (
                    <a className="button" href={recipe.source.recipe_url}>
                      View source
                    </a>
                  ) : null}
                  {recipe.source?.bundle_url ? (
                    <a className="button" href={recipe.source.bundle_url}>
                      View adapter source
                    </a>
                  ) : null}
                  {recipe.source?.release_url ? (
                    <a className="button" href={recipe.source.release_url}>
                      Complete package (release)
                    </a>
                  ) : null}
                </div>
                <code>{recipe.import?.uri}</code>
                {recipe.package ? (
                  <small className="package-fact">
                    Package {recipe.package.member} · {recipe.package.media_type} ·{" "}
                    {recipe.package.bytes.toLocaleString("en")} bytes · sha256:
                    {recipe.package.sha256}
                  </small>
                ) : null}
              </section>
              <section>
                <h3>Author the next version</h3>
                <p>
                  Use the recipe repository to propose a reviewed update or a new recipe.
                  Attribution and exact source details stay with the repository.
                </p>
                <a className="button" href={recipe.source?.recipe_url ?? recipeAuthoringGuide}>
                  {recipe.source?.recipe_url ? "Inspect recipe source" : "Read the authoring guide"}
                </a>
              </section>
              <section>
                <h3>Immutable payload references</h3>
                {recipe.source?.recipe_url ? (
                  <>
                    <p>Recipe source</p>
                    <a href={recipe.source.recipe_url}>
                      <code>sha256:{recipe.content_sha256}</code>
                    </a>
                  </>
                ) : null}
                <p>Build source</p>
                {recipe.source?.bundle_url ? (
                  <a href={recipe.source.bundle_url}>
                    <code>Build source</code>
                  </a>
                ) : (
                  <span>Not declared</span>
                )}
                <p>Dockerfile</p>
                <code>{recipe.build?.dockerfile || "Not declared"}</code>
                <p>Weights</p>
                {recipe.artifacts?.map((artifact, index) => (
                  <code
                    // biome-ignore lint/suspicious/noArrayIndexKey: the index tells apart artifacts that repeat the same revision and size
                    key={`${artifact.repository}/${artifact.revision}/${artifact.download_bytes}/${index}`}
                  >
                    {artifact.repository}@{artifact.revision} · {artifact.download_bytes} bytes
                  </code>
                ))}
              </section>
              <details>
                <summary>Immutable recipe JSON</summary>
                <pre>{JSON.stringify(recipe.latest_revision.document, null, 2)}</pre>
              </details>
            </div>
          </details>
        </section>
      </div>
      <WaysMatrix
        recipes={allRecipes}
        family={modelFamilyTitle(recipe)}
        current={{ publisher, slug }}
      />
      <MixTray controller={mix} />
    </main>
  );
}

// The first three credits by name, then how many more.
function creditLine(credits: string[]): string {
  return credits.length <= 3
    ? credits.join(", ")
    : `${credits.slice(0, 3).join(", ")} and ${credits.length - 3} more`;
}

const check = (
  <svg
    viewBox="0 0 16 16"
    width="14"
    height="14"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M3 8.5l3.2 3L13 4.5" />
  </svg>
);
