import { useEffect, useState } from "react";

import { getCatalogSummary } from "../api/client";
import type { CatalogSummary } from "../catalog-stats";
import { CatalogWall } from "../catalog-wall";
import { fitsPick, useMySparks, type MySparks } from "../my-sparks";
import { FitAnswerView, FitResults, SparkSegments, TypeChips } from "../spark-picker";
import { CommandBlock } from "../command-block";
import { usePageMeta } from "../page-meta";
import { PAGE_META } from "../route-meta";
import { controllerInstallCommand } from "../install-command";
import { KeptCurrent, VerifiedOnHardware } from "../home-evidence";

// What the Controller does for a Spark owner, in one sentence each. The
// vonkctl calls that do the same things are the agent session below.
const number = new Intl.NumberFormat("en");

const points = [
  {
    title: "Know what fits",
    body: "Every recipe declares the memory, disk and number of Sparks it needs. Your Controller checks that against your live fleet and says exactly why the rest does not fit.",
  },
  {
    title: "Stay current",
    body: "The recipe library follows upstream releases and refreshes recipes in place. Your Controller syncs it on its own and marks a running install stale; you decide when to update.",
  },
  {
    title: "Run the mix you need",
    body: "A coding model on two Sparks, a vision model on the third. Save it as a profile, review the exact plan, load it, and load profiles when the job changes.",
  },
];

// One recipe followed through, in the order `vonkctl --help` lists under "Start here": see the
// Sparks, see what fits, run one, find the endpoint. Every command is carried from the vonk-forge
// vonkctl runbook (docs/runbooks/vonkctl.md); the story ends where a client can connect.
const agentSession = [
  { comment: "What does every Spark run, and what needs attention?", command: "vonkctl fleet" },
  {
    comment: "Which recipes fit my Sparks? Working ones come first.",
    command: "vonkctl recipe library --fits-fleet --limit 5",
  },
  {
    comment: "Put one in profile 2, review the plan, start it.",
    command: "vonkctl --profile 2 run RECIPE",
  },
  { comment: "API base and model name for your clients.", command: "vonkctl profile endpoint" },
];

function StateDot() {
  return <span className="state-dot" aria-hidden="true" />;
}

function ProductShot({
  src,
  alt,
  title,
  body,
}: {
  src: string;
  alt: string;
  title: string;
  body: string;
}) {
  return (
    <figure className="product-shot">
      <div className="product-shot-frame">
        <div className="product-shot-bar" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>https://vonk-forge.internal:8443/overview</span>
        </div>
        {(["dark", "light"] as const).map((theme) => (
          <picture key={theme} className={`shot-${theme}`}>
            <source
              media="(max-width: 30rem)"
              srcSet={`${src}-400-${theme}.webp 1x, ${src}-400-${theme}@2x.webp 2x`}
              width="400"
              height="800"
            />
            <img
              src={`${src}-1280-${theme}.webp`}
              alt={alt}
              width="1280"
              height="800"
              loading="lazy"
            />
          </picture>
        ))}
      </div>
      <figcaption>
        <strong>{title}</strong>
        <span>{body}</span>
      </figcaption>
    </figure>
  );
}

// A release with nothing verified yet is still ready: the picker and the wall count every recipe.
type CatalogState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; summary: CatalogSummary };

// Everything live on this page comes from catalog-summary.json, the small file
// the Pages build derived from the verified release (never the full index). A
// missing or malformed file is an error state, never zeros.
function useCatalogSummary(): [CatalogState, () => void] {
  const [state, setState] = useState<CatalogState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getCatalogSummary(controller.signal)
      .then((summary) => setState({ status: "ready", summary }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error" });
      });
    return () => controller.abort();
  }, [attempt]);
  return [
    state,
    () => {
      setState({ status: "loading" });
      setAttempt((value) => value + 1);
    },
  ];
}

function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

// The sentence leads (owner 2026-11-12); the counts follow as proof. All three
// counts are over recipes verified on a DGX Spark.
function Hero({
  state,
  pick,
  setPick,
}: {
  state: CatalogState;
  pick: MySparks;
  setPick: (next: Partial<MySparks>) => void;
}) {
  const summary = state.status === "ready" ? state.summary : null;
  const top = summary ? summary.topCreators.slice(0, 3).map((creator) => creator.name) : [];
  const showWall = state.status === "loading" || state.status === "ready";
  return (
    <section className={`home-hero${showWall ? " has-wall" : ""}`} aria-labelledby="home-title">
      <div className="home-hero-copy">
        <h1 id="home-title">The model catalog for DGX Spark</h1>
        <p className="home-definition">
          Vonk Forge is the open-source Controller for NVIDIA DGX Spark. It checks every model and
          recipe against the Sparks you actually have, keeps up with new models and recipe revisions
          for you, and runs the mix you need in a few clicks or one <code>vonkctl</code> command
          your agents can drive.
        </p>
        {showWall ? (
          <section className="card picker" aria-label="Which recipes fit your Sparks">
            <SparkSegments value={pick.sparks} onChange={(sparks) => setPick({ sparks })} />
            {summary ? (
              <FitAnswerView summary={summary} pick={pick} />
            ) : (
              <div className="answer-placeholder" aria-hidden="true" />
            )}
            <CommandBlock compact label="Ask your own Sparks">
              {agentSession[1]!.command}
            </CommandBlock>
          </section>
        ) : null}
        <div className="hero-actions">
          <a className="button primary" href="/install">
            Install
          </a>
          <a className="button secondary" href="/recipes">
            Browse what runs
          </a>
        </div>
        {top.length ? (
          <p className="home-creators">
            Recipes from {joinNames(top)} and more, each shown with whether it passed hardware
            checks on a DGX Spark.
          </p>
        ) : null}
        <p className="hero-cli">
          <a className="text-link" href="/control#local-cli">
            See the agent-friendly CLI
          </a>
        </p>
        <ul className="home-facts" aria-label="Product facts">
          <li>
            <StateDot /> Runs on infrastructure you own
          </li>
          <li>Web + CLI</li>
          <li>Open source · MIT</li>
        </ul>
      </div>
      {showWall ? (
        <div className="wall-slot">
          {summary ? (
            <CatalogWall
              summary={summary}
              match={(row) => fitsPick(row, pick)}
              before={
                <>
                  <p className="wall-lead">
                    Every recipe in the catalog is listed; the lit ones passed on a Spark.
                  </p>
                  <TypeChips summary={summary} pick={pick} onChange={(type) => setPick({ type })} />
                </>
              }
              after={<FitResults summary={summary} pick={pick} />}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function CatalogSections({ state, retry }: { state: CatalogState; retry: () => void }) {
  if (state.status === "loading")
    return (
      <div className="status-panel" role="status">
        Reading the verified recipe library…
      </div>
    );
  if (state.status === "error") {
    return (
      <div className="status-panel error" role="alert">
        <h2>The recipe library couldn&apos;t be read</h2>
        <p>
          The live numbers are not shown rather than guessed. Try again, or open the recipes
          directly.
        </p>
        <button className="button" type="button" onClick={retry}>
          Retry
        </button>
      </div>
    );
  }
  return null;
}

// Section 4: the same Controller from the browser and from a terminal (a scripted screenshot of the Overview), then the three things it does for you.
function RunTheMix() {
  return (
    <section className="home-section" aria-labelledby="mix-title">
      <div className="home-section-heading">
        <h2 id="mix-title">Website, CLI or agent</h2>
        <p>
          Use the same Controller from the browser, a terminal or an agent. The Controller shows
          what fits, what will change, what is running and what needs attention.{" "}
          <code>vonkctl</code> gives scripts and agents the same facts and the same actions, with
          nothing hidden behind a prompt.
        </p>
      </div>
      <div className="tour-grid">
        <ProductShot
          src="/product/controller-overview"
          alt="Controller Overview on an example fleet: Spark cards with memory use, running workloads, and what needs attention"
          title="Overview shows the fleet as it is, blockers included"
          body="Example fleet · scripted screenshot, no live data"
        />
        <figure className="agent-session">
          <div className="agent-session-frame">
            <span className="agent-session-label">
              vonkctl · the same Controller, from a terminal or an agent
            </span>
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable code block must be keyboard focusable so it can be scrolled */}
            <pre tabIndex={0}>
              <code>
                {agentSession.map((line) => (
                  <span key={line.command} className="agent-session-step">
                    <span className="agent-session-comment"># {line.comment}</span>
                    {"\n"}
                    <span className="agent-session-command">{line.command}</span>
                    {"\n\n"}
                  </span>
                ))}
                <span className="agent-session-command">
                  <i className="caret" aria-hidden="true" />
                </span>
              </code>
            </pre>
          </div>
          <figcaption>
            <strong>Built for scripts and AI agents</strong>
            <span>
              Stable JSON, a read-only review of every change, explicit consent, meaningful exit
              codes
            </span>
          </figcaption>
        </figure>
      </div>
      <ul className="tour-points">
        {points.map((point) => (
          <li key={point.title}>
            <h3>{point.title}</h3>
            <p>{point.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Section 5: credit is the product. The ten creators with the most recipes (whatever their status, so
// each count matches the catalog filtered to them, which the name links to), then how many more there are.
function Creators({ summary }: { summary: CatalogSummary }) {
  const most = Math.max(...summary.topCreators.map((creator) => creator.recipes));
  return (
    <section className="home-section" aria-labelledby="creators-title">
      <div className="home-section-heading">
        <h2 id="creators-title">Creators</h2>
        <p>
          {summary.creators === 1
            ? "1 creator who tunes models for DGX Spark publishes their recipes"
            : `${number.format(summary.creators)} creators who tune models for DGX Spark publish their recipes`}
          , {number.format(summary.verified)} of them proven on our Sparks, across{" "}
          {number.format(summary.families)} model families so far. Vonk Forge packages each one,
          tests it on DGX Sparks, shows the result, and keeps their name and source on it.
        </p>
      </div>
      <ul className="creators">
        {summary.topCreators.map((creator) => (
          <li key={creator.slug}>
            <a className="src" href={`/recipes?creator=${encodeURIComponent(creator.slug)}`}>
              {creator.name}
            </a>
            {/* biome-ignore lint/a11y/useSemanticElements: a styled span; a native meter element cannot take this bar's styling */}
            <span
              className="meter"
              role="meter"
              aria-label={`${creator.name}: recipes`}
              aria-valuenow={creator.recipes}
              aria-valuemin={0}
              aria-valuemax={most}
            >
              <i style={{ width: `${(creator.recipes / most) * 100}%` }} />
            </span>
            <span className="creator-count">{number.format(creator.recipes)}</span>
          </li>
        ))}
      </ul>
      {summary.creators > summary.topCreators.length ? (
        <p className="chart-sub">
          and {number.format(summary.creators - summary.topCreators.length)} more{" "}
          {summary.creators - summary.topCreators.length === 1 ? "creator" : "creators"}, each
          credited on every recipe with a link to their source.
        </p>
      ) : null}
    </section>
  );
}

export function HomePage() {
  usePageMeta(PAGE_META["/"]);
  const [state, retry] = useCatalogSummary();
  const [pick, setPick] = useMySparks();
  return (
    <main className="home-page">
      <Hero state={state} pick={pick} setPick={setPick} />
      <CatalogSections state={state} retry={retry} />
      <RunTheMix />
      {state.status === "ready" ? (
        <>
          <KeptCurrent summary={state.summary} />
          {/* The proof section is about verified recipes; with none yet it has nothing to show. */}
          {state.summary.verified > 0 ? <VerifiedOnHardware summary={state.summary} /> : null}
        </>
      ) : null}
      {state.status === "ready" ? <Creators summary={state.summary} /> : null}

      <section className="quickstart" aria-labelledby="quickstart-title">
        <div className="quickstart-heading">
          <h2 id="quickstart-title">Install</h2>
          <p>
            Start on the computer in front of you: one Controller on a laptop, a NAS or a local
            server (Docker Compose is enough), then each Spark enrolls with one command. Your
            Controller caches verified model files and images, and shows progress, recovery and the
            next action.
          </p>
        </div>
        <div className="quickstart-commands">
          <CommandBlock label="1 · Controller, on your workstation">
            {controllerInstallCommand}
          </CommandBlock>
          <p className="quickstart-note">
            <strong>2 · Each Spark.</strong> Choose <strong>Enroll Spark</strong> on the
            Controller&apos;s Overview; it shows the exact install command to copy and run on the
            Spark.
          </p>
        </div>
        <p className="quickstart-note">
          <a className="text-link" href="/install">
            Full install guide
          </a>{" "}
          ·{" "}
          <a className="text-link" href="/models#model-recipe-explainer">
            See how models, recipes, and your Controller fit together
          </a>
        </p>
      </section>

      <section className="security-section" aria-labelledby="security-title">
        <div className="home-section-heading">
          <h2 id="security-title">Security</h2>
          <p>
            Your models, prompts and keys stay on your own machines. The public site helps you
            discover and verify recipes. It never becomes your admin surface, and it never receives
            authority over your Sparks.
          </p>
        </div>
        <div className="security-map">
          <article className="source-zone">
            <span>Public source</span>
            <h3>Catalog + verified releases</h3>
            <p>Recipe metadata, verified source, installer and package identity.</p>
          </article>
          <div className="security-link">
            <span>verified inputs</span>
          </div>
          <article className="local-zone">
            <span>Your local authority</span>
            <h3>Vonk Forge controller</h3>
            <p>Policy, identity, state, secrets, previews, and operator confirmation.</p>
          </article>
          <div className="security-link">
            <span>policy + operations</span>
          </div>
          <article className="local-zone">
            <span>Your private compute</span>
            <h3>DGX Spark fleet</h3>
            <p>Native agents, node-local caches, runtime execution, and telemetry.</p>
          </article>
        </div>
        <div className="private-ledger">
          <strong>Never sent to this public website</strong>
          <ul>
            <li>
              <StateDot /> Runtime secrets
            </li>
            <li>
              <StateDot /> Fleet state
            </li>
            <li>
              <StateDot /> Controller authority
            </li>
            <li>
              <StateDot /> Model uploads
            </li>
          </ul>
          <a href="/architecture">Inspect the complete architecture</a>
        </div>
      </section>

      <section className="home-closing" aria-labelledby="home-closing-title">
        <div>
          <h2 id="home-closing-title">Install Vonk Forge</h2>
          <p>Install the local controller, add one Spark, and let it show you what fits.</p>
        </div>
        <div className="hero-actions">
          <a className="button" href="/install">
            Install Vonk Forge
          </a>
          <a className="button secondary" href="/models">
            Browse models and recipes
          </a>
        </div>
        <p className="home-about">
          <a className="text-link" href="/about">
            Who builds Vonk Forge
          </a>
        </p>
      </section>
    </main>
  );
}
