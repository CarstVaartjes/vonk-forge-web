import type { QuickProbeMeasureView, QuickProbeResultView, QuickProbeView } from "./api/client";
import { formatDate } from "./dates";
import { quickProbeLane, quickProbeSuiteMeaning, type Vocabulary } from "./vocabulary";

const number = new Intl.NumberFormat("en", { maximumFractionDigits: 3 });

function formatMs(value: number): string {
  return value >= 1000
    ? `${(value / 1000).toLocaleString("en", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} s`
    : `${number.format(value)} ms`;
}

type Metric = { label: string; value: string };

function measureMetrics(measure: QuickProbeMeasureView): Metric[] {
  switch (measure.kind) {
    case "decode": {
      const metrics: Metric[] = [];
      if (measure.tokens_per_second !== undefined)
        metrics.push({
          label: "Decode",
          value: `${number.format(measure.tokens_per_second)} tok/s`,
        });
      metrics.push({ label: "First token", value: formatMs(measure.ttft_ms) });
      metrics.push({ label: "Last token", value: formatMs(measure.last_token_ms) });
      metrics.push({ label: "Output", value: `${number.format(measure.output_tokens)} tokens` });
      if (measure.reasoning_tokens !== undefined)
        metrics.push({
          label: "Reasoning",
          value: `${number.format(measure.reasoning_tokens)} tokens`,
        });
      if (measure.temperature !== undefined)
        metrics.push({ label: "Temperature", value: number.format(measure.temperature) });
      return metrics;
    }
    case "prefill": {
      const metrics: Metric[] = [];
      if (measure.prefill_tokens_per_second !== undefined)
        metrics.push({
          label: "Prefill",
          value: `${number.format(measure.prefill_tokens_per_second)} tok/s`,
        });
      metrics.push({ label: "First token", value: formatMs(measure.ttft_ms) });
      if (measure.prompt_tokens !== undefined)
        metrics.push({ label: "Prompt", value: `${number.format(measure.prompt_tokens)} tokens` });
      if (measure.replay_ttft_ms !== undefined)
        metrics.push({ label: "Replay first token", value: formatMs(measure.replay_ttft_ms) });
      if (measure.replay_speedup !== undefined)
        metrics.push({
          label: "Replay speedup",
          value: `${number.format(measure.replay_speedup)}×`,
        });
      return metrics;
    }
    case "burst": {
      const metrics: Metric[] = [];
      if (measure.aggregate_tokens_per_second !== undefined)
        metrics.push({
          label: "Together",
          value: `${number.format(measure.aggregate_tokens_per_second)} tok/s`,
        });
      metrics.push({ label: "Requests", value: number.format(measure.requests) });
      metrics.push({ label: "Output", value: `${number.format(measure.output_tokens)} tokens` });
      metrics.push({ label: "Longest pause", value: formatMs(measure.max_gap_ms) });
      metrics.push({ label: "Last token", value: formatMs(measure.last_token_ms) });
      return metrics;
    }
    case "check":
      return [
        { label: "Result", value: measure.passed ? "passed" : "not passed" },
        { label: "Latency", value: formatMs(measure.latency_ms) },
      ];
    case "throughput":
      return [
        {
          label: "Throughput",
          value: `${number.format(measure.items_per_second)} items/s`,
        },
        { label: "Batch", value: `${number.format(measure.items)} items` },
        { label: "Latency", value: formatMs(measure.latency_ms) },
      ];
    case "real-time":
      return [
        {
          label: "Real-time factor",
          value: `${number.format(measure.real_time_factor)}×`,
        },
        { label: "Audio", value: `${number.format(measure.audio_seconds)} s` },
        { label: "Latency", value: formatMs(measure.latency_ms) },
      ];
    case "latency": {
      const metrics: Metric[] = [{ label: "Latency", value: formatMs(measure.latency_ms) }];
      if (measure.output_tokens !== undefined)
        metrics.push({
          label: "Output",
          value: `${number.format(measure.output_tokens)} tokens`,
        });
      return metrics;
    }
  }
}

// Why a lane has no measure: these words explain the published gap state, never judge the recipe.
function gapLabel(gap: string | undefined): string {
  switch (gap) {
    case "budget":
      return "Not measured: the probe's time ran out before this lane finished";
    case "refused":
      return "Not measured: the route answered with a final HTTP error";
    case "busy":
      return "Not measured: the route answered with a temporary HTTP error";
    case "no-answer":
      return "Not measured: no answer (transport error or timeout)";
    case "no-output":
      return "Not measured: the answer had no output this lane measures";
    case "invalid-reply":
      return "Not measured: the route answered in an unexpected shape";
    case "ended":
      return "Not measured: the run ended before this lane finished";
    default:
      return `Not measured: ${gap ? gap.replaceAll("-", " ") : "no measure"}`;
  }
}

function ProbeResult({
  title,
  note,
  result,
  vocabulary,
}: {
  title: string;
  note?: string | undefined;
  result: QuickProbeResultView;
  vocabulary?: Vocabulary | undefined;
}) {
  return (
    <article className="quick-probe-result" aria-label={`${title}${note ? ` (${note})` : ""}`}>
      <header className="quick-probe-result-head">
        <h3>{title}</h3>
        {note ? <span className="quick-probe-note">{note}</span> : null}
        <span className="quick-probe-date">Measured {formatDate(result.measured_at)}</span>
      </header>
      {result.cold_first_request_ms !== undefined ? (
        <p className="quick-probe-cold">
          Cold first request: {formatMs(result.cold_first_request_ms)}
        </p>
      ) : null}
      <dl className="quick-probe-lanes">
        {result.lanes.map((lane) => {
          const label = quickProbeLane(vocabulary, lane.lane);
          return (
            <div key={lane.lane} className={`quick-probe-lane${lane.gap ? " gap" : ""}`}>
              <dt>
                <strong>{label.label}</strong>
                {label.description ? <small>{label.description}</small> : null}
              </dt>
              <dd>
                {lane.measure ? (
                  <ul className="quick-probe-metrics">
                    {measureMetrics(lane.measure).map((metric) => (
                      <li key={metric.label}>
                        <span>{metric.label}</span> {metric.value}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="quick-probe-gap">{gapLabel(lane.gap)}</p>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </article>
  );
}

// The quick probe card of a recipe detail page. Nothing is shown when the release published no probe.
export function QuickProbe({
  probe,
  vocabulary,
}: {
  probe: QuickProbeView;
  vocabulary?: Vocabulary | undefined;
}) {
  if (!probe.standard && !probe.variants.length) return null;
  const suite = probe.standard?.suite ?? probe.variants[0]?.probe.suite;
  const meaning = vocabulary && suite ? quickProbeSuiteMeaning(vocabulary, suite) : undefined;
  return (
    <section className="card detail-block quick-probe" aria-labelledby="quick-probe-title">
      <h2 id="quick-probe-title" className="receipt-label">
        Quick probe
      </h2>
      <p className="quick-probe-origin">
        Measured by Vonk Forge
        {suite ? (
          <>
            {" "}
            with probe suite <code>{suite}</code>
          </>
        ) : null}
      </p>
      {meaning ? <p className="quick-probe-meaning">{meaning}</p> : null}
      <div className="quick-probe-results">
        {probe.standard ? (
          <ProbeResult
            key="standard"
            title="Standard"
            note="all defaults"
            result={probe.standard}
            vocabulary={vocabulary}
          />
        ) : null}
        {probe.variants.map((variant) => {
          const choices = variant.choices.map((choice) => `${choice.name}: ${choice.value}`);
          return (
            <ProbeResult
              key={choices.join(" · ")}
              title="Variant"
              note={choices.join(" · ")}
              result={variant.probe}
              vocabulary={vocabulary}
            />
          );
        })}
      </div>
    </section>
  );
}
