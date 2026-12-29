// The middle layer of the catalog adapter (fetch-index.ts, then this module, then model-groups.ts):
// one index recipe entry as the pages show it.
import type {
  JobSlot,
  QuickProbeLaneView,
  QuickProbeMeasureView,
  QuickProbeResultView,
  QuickProbeView,
  RecipeDetail,
  RecipeOptionView,
  RecipeSummary,
} from "./client";

// The release build (web/scripts/recipe-release.mjs) loads this module under Node, so
// its runtime imports carry explicit .ts extensions.
import { isVerifiedStatus, typesOf } from "../vocabulary.ts";
import type {
  CatalogRecipeEntry,
  QuickProbeLaneResult,
  QuickProbeMeasure,
  QuickProbeResult,
} from "./catalog-types.ts";
import {
  licenseOf,
  lowerTags,
  modelMetadata,
  quantizationOf,
  derived,
  selectedEntity,
  type LibraryIndex,
  type RecipeDefinition,
} from "./model-groups.ts";

type RoleResources = {
  memory: RecipeDefinition["topology"]["roles"][number]["resources"]["memory"];
  disk: Record<string, number>;
};

// The largest disk and memory need over the given roles: the single reader of the memory contract.
function nodeResources(roles: { resources: RoleResources }[]): { disk: number; memory: number } {
  return roles.reduce<{ disk: number; memory: number }>(
    (maximum, role) => {
      const { disk, memory } = role.resources;
      const diskBytes = Object.values(disk).reduce((total, value) => total + value, 0);
      // Controller resource planning defines reserve_bytes as informational:
      // peak_bytes already describes the complete runtime memory requirement.
      const runtimeBytes = memory.peak_bytes;
      return {
        disk: Math.max(maximum.disk, diskBytes),
        memory: Math.max(maximum.memory, runtimeBytes),
      };
    },
    { disk: 0, memory: 0 },
  );
}

// Each option with, per choice, the peak of the roles whose memory that choice replaces.
function optionViews(document: RecipeDefinition): RecipeOptionView[] {
  return (document.options ?? []).map((option) => ({
    name: option.name,
    label: option.label,
    help: option.help,
    choices: option.choices.map((choice) => ({
      value: choice.value,
      label: choice.label,
      help: choice.help,
      default: choice.default === true,
      memory_peaks: Object.entries(choice.memory ?? {}).map(([role, memory]) => ({
        role,
        bytes: nodeResources([{ resources: { disk: {}, memory } }]).memory,
      })),
    })),
  }));
}

function runtimeAdapter(document: RecipeDefinition): string {
  const { engine, entrypoint } = document.runtime;
  const haystack = [engine, ...entrypoint].join(" ").toLowerCase();
  if (haystack.includes("vllm")) return "vllm";
  if (haystack.includes("sglang")) return "sglang";
  if (haystack.includes("llama")) return "llama.cpp";
  if (haystack.includes("ds4")) return "ds4";
  return engine || "custom";
}

function executionReadiness(
  recipeTags: string[],
): "executable" | "integration-required" | "not-executable" | "not-declared" {
  const executable = recipeTags.includes("executable");
  const notExecutable = recipeTags.some((value) =>
    ["non-executable", "metadata-only"].includes(value),
  );
  const integrationRequired = recipeTags.includes("integration-required");
  const declarations = Number(executable) + Number(notExecutable) + Number(integrationRequired);
  if (declarations > 1) return notExecutable ? "not-executable" : "integration-required";
  if (executable) return "executable";
  if (notExecutable) return "not-executable";
  if (integrationRequired) return "integration-required";
  return "not-declared";
}

function canonicalSourceRepository(sourceReference: string): string | null {
  try {
    const source = new URL(sourceReference);
    if (
      source.protocol !== "https:" ||
      source.username ||
      source.password ||
      (source.port && source.port !== "443") ||
      source.search
    )
      return null;
    const segments = source.pathname.split("/").filter(Boolean);
    let host = source.hostname.toLowerCase().replace(/^www\./, "");
    let canonical: string[];
    let ownerOffset = 0;
    if (host === "github.com" || host === "raw.githubusercontent.com") {
      host = "github.com";
      canonical = segments.slice(0, 2);
    } else if (host === "huggingface.co") {
      ownerOffset = segments[0] && ["datasets", "spaces"].includes(segments[0]) ? 1 : 0;
      canonical = segments.slice(0, ownerOffset + 2);
    } else if (host === "gitlab.com") {
      const separator = segments.indexOf("-");
      canonical = segments.slice(0, separator >= 0 ? separator : 2);
    } else return null;
    if (canonical.length < ownerOffset + 2) return null;
    const repositoryName = canonical.at(-1);
    if (!repositoryName) return null;
    canonical[canonical.length - 1] = repositoryName.replace(/\.git$/, "");
    return `https://${host}/${canonical.join("/")}`;
  } catch {
    return null;
  }
}

// A job recipe's contract: its job interface's slots and its typed options, labelled by the display file.
function jobContractOf(
  document: RecipeDefinition,
  display: CatalogRecipeEntry["display"],
): RecipeDetail["job"] {
  const { settings } = document;
  if (settings.kind !== "job") return undefined;
  const job = document.interfaces.find((entry) => entry.adapter !== "openai");
  const slot = ({
    id,
    label,
    description,
    media_types,
    extensions,
    min_files,
    max_files,
  }: JobSlot): JobSlot => ({
    id,
    label,
    description,
    media_types,
    extensions,
    min_files,
    max_files,
  });
  return {
    inputs: (job?.input?.slots ?? []).map(slot),
    outputs: (job?.output.slots ?? []).map(slot),
    options: Object.entries(settings.knobs ?? {}).map(([key, knob]) => ({
      key,
      label: display.knobs?.[key]?.label || key,
      description: display.knobs?.[key]?.description || undefined,
      unit: display.knobs?.[key]?.unit || undefined,
      default: knob.value,
      minimum: knob.minimum ?? undefined,
      maximum: knob.maximum ?? undefined,
      step: knob.step ?? undefined,
      allowed_values: knob.allowed_values ?? undefined,
    })),
  };
}

function publicMetadata(
  item: CatalogRecipeEntry,
  index: LibraryIndex,
  artifacts: RecipeSummary["artifacts"],
): NonNullable<RecipeSummary["catalog"]> {
  const { document, display } = item;
  const recipeTags = lowerTags(display.tags);
  const model = modelMetadata(document, index);
  const sourceRepository = canonicalSourceRepository(document.provenance.source_reference ?? "");
  // The creator is the catalog's own: the index names its slug per recipe and shows it in `creators`.
  const creator = item.creator ? (derived(index).creators.get(item.creator) ?? null) : null;
  const modelEntity = selectedEntity(document, index);
  const quantization = quantizationOf(modelEntity?.document.format.quantization);
  // What the launch serves: the library publishes it per recipe (the model's capabilities where
  // the recipe has no API document), so the site derives nothing.
  const capabilities = item.served_capabilities ?? [];
  return {
    description: display.description,
    tags: recipeTags,
    model_publisher: model.publisher,
    model_slug: model.slug,
    model_title: model.title,
    model_version_publisher: model.versionPublisher,
    model_version_slug: model.versionSlug,
    model_version_title: model.versionTitle,
    model_family: model.family,
    creator,
    source_repository: sourceRepository,
    alignment: display.alignment ?? "unspecified",
    capabilities,
    types: typesOf(index.vocabulary, capabilities),
    qualification: item.qualification.status,
    verified: isVerifiedStatus(index.vocabulary, item.qualification.status),
    qualification_reason: item.qualification.reason ?? null,
    updated_since_test: [...(item.qualification.changed ?? [])],
    execution_readiness: executionReadiness(recipeTags),
    runtime_distribution: document.runtime.engine || "unknown",
    precision: modelEntity?.document.format.precision || null,
    quantizations: quantization ? [quantization.toUpperCase()] : [],
    node_count: Math.max(1, document.topology.node_count),
    expected_download_bytes: (artifacts ?? []).reduce(
      (total, artifact) => total + (artifact.download_bytes ?? 0),
      0,
    ),
  };
}

function quickProbeMeasureView(measure: QuickProbeMeasure): QuickProbeMeasureView {
  switch (measure.kind) {
    case "decode":
      return {
        kind: "decode",
        output_tokens: measure.output_tokens,
        reasoning_tokens: measure.reasoning_tokens ?? undefined,
        ttft_ms: measure.ttft_ms,
        tokens_per_second: measure.tokens_per_second ?? undefined,
        last_token_ms: measure.last_token_ms,
        temperature: measure.temperature ?? undefined,
      };
    case "prefill":
      return {
        kind: "prefill",
        prompt_tokens: measure.prompt_tokens ?? undefined,
        ttft_ms: measure.ttft_ms,
        prefill_tokens_per_second: measure.prefill_tokens_per_second ?? undefined,
        replay_ttft_ms: measure.replay_ttft_ms ?? undefined,
        replay_speedup: measure.replay_speedup ?? undefined,
      };
    case "burst":
      return {
        kind: "burst",
        requests: measure.requests,
        output_tokens: measure.output_tokens,
        aggregate_tokens_per_second: measure.aggregate_tokens_per_second ?? undefined,
        max_gap_ms: measure.max_gap_ms,
        last_token_ms: measure.last_token_ms,
      };
    case "check":
      return { kind: "check", passed: measure.passed, latency_ms: measure.latency_ms };
    case "throughput":
      return {
        kind: "throughput",
        items: measure.items,
        items_per_second: measure.items_per_second,
        latency_ms: measure.latency_ms,
      };
    case "real-time":
      return {
        kind: "real-time",
        audio_seconds: measure.audio_seconds,
        latency_ms: measure.latency_ms,
        real_time_factor: measure.real_time_factor,
      };
    case "latency":
      return {
        kind: "latency",
        latency_ms: measure.latency_ms,
        output_tokens: measure.output_tokens ?? undefined,
      };
  }
}

function quickProbeLaneView(lane: QuickProbeLaneResult): QuickProbeLaneView {
  return {
    lane: lane.lane,
    measure: lane.measure ? quickProbeMeasureView(lane.measure) : undefined,
    gap: lane.gap ?? undefined,
  };
}

function quickProbeResultView(result: QuickProbeResult): QuickProbeResultView {
  return {
    suite: result.suite,
    measured_at: result.measured_at,
    cold_first_request_ms: result.cold_first_request_ms ?? undefined,
    lanes: result.lanes.map(quickProbeLaneView),
  };
}

function quickProbeView(probe: NonNullable<CatalogRecipeEntry["quick_probe"]>): QuickProbeView {
  return {
    standard: probe.standard ? quickProbeResultView(probe.standard) : undefined,
    variants: (probe.variants ?? []).map((variant) => ({
      choices: Object.entries(variant.non_default_choices)
        .map(([name, value]) => ({ name, value }))
        .sort((left, right) => left.name.localeCompare(right.name)),
      probe: quickProbeResultView(variant.probe),
    })),
  };
}

export function mapRecipe(item: CatalogRecipeEntry, index: LibraryIndex): RecipeDetail {
  const { document, display } = item;
  const { publisher, slug } = document.identity;
  const { build } = document.execution;
  const nodeCount = Math.max(1, document.topology.node_count);
  const resources = nodeResources(document.topology.roles);
  const artifacts = document.models.flatMap((selection) => {
    const entity = selectedEntity(document, index, selection);
    const selectedFiles = new Set(selection.files.map((file) => file.file_id));
    return entity
      ? entity.document.files
          .filter((file) => selectedFiles.has(file.id))
          .map((file) => ({
            repository: entity.document.source.repository,
            revision: "revision" in entity.document.source ? entity.document.source.revision : "",
            download_bytes: file.size_bytes,
          }))
      : [];
  });
  const sourceUrl = `https://github.com/${index.repository}/blob/${index.source_commit}/${item.source_path}`;
  const packageName = item.package.path.startsWith(index.package_contract.path_prefix)
    ? item.package.path.slice(index.package_contract.path_prefix.length)
    : item.package.path;
  const contextPath = build.context.path;
  const lastPass = item.qualification.last_pass;
  const api = item.api?.api;
  // Only a chat-shaped API has endpoints and streaming facts.
  const chat = api && "endpoints" in api ? api : null;
  const settings = document.settings;
  const modelEntity = selectedEntity(document, index);

  return {
    publisher,
    slug,
    title: display.title,
    official: publisher === "vonk-forge",
    content_sha256: item.content_sha256,
    published_at: item.release.released_at,
    version: item.release.version || undefined,
    runtime: { adapter: runtimeAdapter(document) },
    build: {
      dockerfile: build.dockerfile,
    },
    artifacts,
    capacity: {
      profile_node_counts: [nodeCount],
      maximum_installed_bytes_per_node: resources.disk || undefined,
      maximum_runtime_memory_bytes_per_node: resources.memory || undefined,
      measured_memory_bytes_per_node: item.measured_memory
        ? Math.max(...item.measured_memory.roles.map((role) => role.measured_peak_bytes))
        : undefined,
    },
    moderation_warning: null,
    facts: {
      // The build context ships inside the package the Pages build verified.
      source_bundle_observed: Boolean(contextPath),
    },
    import: {
      uri: `vonk://catalog/${publisher}/${slug}@sha256:${item.content_sha256}`,
      instruction: "Use this exact recipe in your local Controller.",
    },
    source: {
      recipe_url: sourceUrl,
      bundle_url: contextPath
        ? `https://github.com/${index.repository}/tree/${index.source_commit}/${contextPath}`
        : undefined,
      // The release holds the complete package, including shared files (LICENSE, launchers)
      // that are placed at build time and are absent from the adapter folder.
      release_url: `https://github.com/${index.repository}/releases/tag/v${index.contract_version}`,
      // Third-party licences of the files adapters copy (recipes NOTICE at this commit).
      notice_url: `https://github.com/${index.repository}/blob/${index.source_commit}/NOTICE`,
    },
    package: {
      member: packageName,
      sha256: item.package.sha256,
      bytes: item.package.expected_bytes,
      media_type: item.package.media_type,
    },
    catalog: publicMetadata(item, index, artifacts),
    evidence: lastPass
      ? {
          tested_at: lastPass.tested_at,
          spark_count: lastPass.platform.spark_count ?? undefined,
          hardware_class: lastPass.platform.hardware_class,
          evidence_ref: lastPass.evidence_refs?.[0],
          image_digest: lastPass.identity.runtime_image?.image_digest,
        }
      : null,
    ...(item.quick_probe ? { quick_probe: quickProbeView(item.quick_probe) } : {}),
    ...(chat
      ? {
          chat_api: {
            endpoints: chat.endpoints,
            streaming: chat.streaming,
            structured_output: chat.structured_output,
            image_input: chat.input_modalities.image,
            audio_input: chat.input_modalities.audio,
          },
        }
      : {}),
    served_names: document.interfaces.flatMap((entry) =>
      entry.adapter === "openai" ? entry.model_aliases : [],
    ),
    credits: document.provenance.attribution,
    job: jobContractOf(document, display),
    options: optionViews(document),
    settings: {
      context_tokens: "context_tokens" in settings ? settings.context_tokens.value : undefined,
      concurrency: "concurrency" in settings ? settings.concurrency?.value : undefined,
    },
    license: modelEntity ? licenseOf(modelEntity.display) : {},
    latest_revision: {
      content_sha256: item.content_sha256,
      document,
    },
  };
}
