import { fireEvent, render, screen, within } from "@testing-library/react";

import type { RecipeDetail } from "../api/client";
import { RecipeDetailPage } from "./recipe-detail";
import {
  catalogFacts,
  creatorFact,
  creatorVector,
  makeCreatorVectorCatalog,
  vocabularyFixture,
} from "../api/catalog-factory.fixture";
import { mapRecipe } from "../api/mappers";

const { getRecipe, getVocabulary, loadRecipeCatalog } = vi.hoisted(() => ({
  getRecipe: vi.fn(),
  getVocabulary: vi.fn(),
  loadRecipeCatalog: vi.fn(),
}));
vi.mock("../api/client", () => ({
  getRecipe,
  getVocabulary,
  loadRecipeCatalog,
  peekRecipe: () => null,
  peekRecipeCatalog: () => null,
  peekModel: () => null,
  peekModels: () => null,
  peekVocabulary: () => null,
}));

function recipe(publisher: string, sourceRepository: string, sourceOwner: string): RecipeDetail {
  return {
    publisher,
    slug: "qwen-fast",
    title: "Qwen Fast",
    official: publisher === "vonk-forge",
    content_sha256: "a".repeat(64),
    published_at: "2026-08-07",
    version: "1.0.0",
    runtime: { adapter: "vllm" },
    facts: { source_bundle_observed: true },
    catalog: catalogFacts({
      description: "A recipe.",
      tags: [],
      model_publisher: "m",
      model_slug: "qwen",
      model_title: "Qwen",
      model_version_publisher: "m",
      model_version_slug: "qwen",
      model_version_title: "Qwen",
      model_family: "Qwen",
      creator: creatorFact(sourceOwner),
      source_repository: sourceRepository,
      alignment: "standard",
      capabilities: [],
      qualification: "Not yet verified",
      qualification_reason: null,
      execution_readiness: "executable",
      runtime_distribution: "vllm",
      precision: null,
      quantizations: [],
      node_count: 1,
      expected_download_bytes: 0,
    }),
    evidence: null,
    served_names: [],
    credits: [],
    settings: {},
    license: {},
    latest_revision: { content_sha256: "a".repeat(64), document: {} },
  };
}

afterEach(() => vi.restoreAllMocks());

beforeEach(() => {
  getVocabulary.mockResolvedValue(vocabularyFixture);
  loadRecipeCatalog.mockResolvedValue([]);
});

test("a community recipe is not tagged official", async () => {
  getRecipe.mockResolvedValue(
    recipe("someone", "https://huggingface.co/someone/qwen-fast", "someone"),
  );
  render(<RecipeDetailPage publisher="someone" slug="qwen-fast" />);
  expect(await screen.findByText("Community recipe")).not.toHaveClass("official");
});

test("the creator is the catalog's, not the owner of the source the recipe was built from", async () => {
  const index = makeCreatorVectorCatalog();
  getRecipe.mockResolvedValue(mapRecipe(index.recipes[0]!, index));
  render(<RecipeDetailPage publisher="vonk-forge" slug="acme-chat-vllm-single" />);
  expect(await screen.findByRole("link", { name: creatorVector.creator.title })).toHaveAttribute(
    "href",
    creatorVector.creator.homepage,
  );
  expect(screen.queryByText("MiaAI-Lab")).toBeNull();
});

test("the evidence line names the Spark count only when the library recorded one", async () => {
  const verified = {
    ...recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme"),
    evidence: { tested_at: "2026-11-04T08:00:00Z" },
  };
  verified.catalog = { ...verified.catalog, qualification: "Working", verified: true };
  getRecipe.mockResolvedValue(verified);
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  expect(await screen.findByText("Passed hardware checks")).toBeVisible();
});

test("a verified recipe updated since its pass stays green and shows what changed, not the old pass's receipt", async () => {
  const updated = {
    ...recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme"),
    evidence: { tested_at: "2026-11-04T08:00:00Z", image_digest: `sha256:${"f".repeat(64)}` },
  };
  updated.catalog = {
    ...updated.catalog,
    qualification: "Re-check: worked before",
    verified: true,
    updated_since_test: ["image"],
  };
  getRecipe.mockResolvedValue(updated);
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  const status = within(await screen.findByLabelText("Hardware status"));
  expect(status.getByText("Re-check: worked before")).toHaveClass("status", "ok");
  expect(status.getByText(/\(image\)/)).toBeVisible();
  expect(screen.queryByLabelText("Hardware evidence")).toBeNull();
});

test("an official recipe carries the official tag", async () => {
  getRecipe.mockResolvedValue(recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme"));
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  expect(await screen.findByText("Official recipe")).toHaveClass("official");
});

const GIB = 1024 ** 3;

test("a verified recipe shows its receipt and the model across its Sparks, measured and declared", async () => {
  const verified: RecipeDetail = {
    ...recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme"),
    evidence: {
      tested_at: "2026-11-04T08:00:00Z",
      spark_count: 2,
      hardware_class: "GB10",
      evidence_ref: "e".repeat(64),
      image_digest: `sha256:${"f".repeat(64)}`,
    },
    capacity: {
      maximum_runtime_memory_bytes_per_node: 100 * GIB,
      measured_memory_bytes_per_node: 110 * GIB,
    },
    served_names: ["qwen-fast"],
    credits: ["Acme", "Qwen", "vLLM", "NVIDIA"],
    settings: { context_tokens: 262144, concurrency: 4 },
  };
  verified.catalog = {
    ...verified.catalog,
    qualification: "Working",
    verified: true,
    node_count: 2,
  };
  getRecipe.mockResolvedValue(verified);
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  const receipt = within(await screen.findByLabelText("Hardware evidence"));
  expect(receipt.getByText("Passed on 2 Sparks · 110.0 GiB per Spark, measured")).toBeVisible();
  expect(receipt.queryByRole("heading", { level: 3 })).toBeNull();
  const needs = within(screen.getByRole("region", { name: "What it needs" }));
  expect(needs.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual(
    ["Spark 1", "Spark 2"],
  );
  expect(needs.getAllByText("Declared")).toHaveLength(2);
  expect(needs.getByText("262,144")).toBeVisible();
  const can = within(screen.getByRole("region", { name: "What it can do" }));
  expect(can.getByText("qwen-fast")).toBeVisible();
  expect(can.getByText("Acme, Qwen, vLLM and 1 more")).toBeVisible();
  expect(can.getByText("Shown for information. Use is your call.")).toBeVisible();
});

test("a recipe without a pass shows the status meaning, no receipt and no measured word", async () => {
  getRecipe.mockResolvedValue({
    ...recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme"),
    capacity: { maximum_runtime_memory_bytes_per_node: 100 * GIB },
  });
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  const status = within(await screen.findByLabelText("Hardware status"));
  expect(status.getByText("Not yet verified")).toBeVisible();
  expect(status.getByText(/No hardware verdict yet/)).toBeVisible();
  expect(screen.queryByLabelText("Hardware evidence")).toBeNull();
  expect(screen.getByRole("region", { name: "What it needs" }).textContent).not.toContain(
    "easured",
  );
});

// jsdom does no layout: stand in for a description the clamp cuts (scrollHeight above clientHeight) or not.
function layout(scrollHeight: number, clientHeight: number) {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(scrollHeight);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(clientHeight);
}

test("a description the clamp cuts is clamped until Read all", async () => {
  layout(200, 100);
  getRecipe.mockResolvedValue(recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme"));
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  const button = await screen.findByRole("button", { name: "Read all" });
  expect(screen.getByText("A recipe.")).toHaveClass("clamped");
  fireEvent.click(button);
  expect(screen.getByText("A recipe.")).not.toHaveClass("clamped");
  expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
});

test("a short description has no Read all", async () => {
  layout(100, 100);
  getRecipe.mockResolvedValue(recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme"));
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  await screen.findByText("A recipe.");
  expect(screen.queryByRole("button", { name: /Read all|Show less/ })).toBeNull();
});

test("the family matrix lists the other recipes and marks this one", async () => {
  const mine = recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme");
  const other = {
    ...recipe("vonk-forge", "https://github.com/acme/qwen-slow", "acme"),
    slug: "qwen-slow",
    title: "Qwen Slow",
  };
  getRecipe.mockResolvedValue(mine);
  loadRecipeCatalog.mockResolvedValue([mine, other]);
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  const ways = within(
    await screen.findByRole("region", { name: "Every way to run Qwen: 2 recipes from 1 creator" }),
  );
  expect(ways.getByRole("link", { name: /^Qwen Fast/ })).toHaveAttribute("aria-current", "page");
  expect(ways.getByRole("link", { name: /^Qwen Slow/ })).toHaveAttribute(
    "href",
    "/recipes/vonk-forge/qwen-slow",
  );
});

const h3Job: RecipeDetail["job"] = {
  inputs: [
    {
      id: "prompt",
      label: "Generation prompt",
      description: "Required UTF-8 text.",
      media_types: ["text/plain"],
      extensions: [".txt"],
      min_files: 1,
      max_files: 1,
    },
    {
      id: "first-image",
      label: "First frame",
      description: "Optional image.",
      media_types: ["image/png"],
      extensions: [".png"],
      min_files: 0,
      max_files: 1,
    },
  ],
  outputs: [
    {
      id: "video",
      label: "Synchronized video",
      description: "MP4 with sound.",
      media_types: ["video/mp4"],
      extensions: [".mp4"],
      min_files: 1,
      max_files: 1,
    },
  ],
  options: [
    {
      key: "width",
      label: "Width",
      unit: "px",
      default: 960,
      minimum: 64,
      maximum: 2048,
      step: 32,
    },
  ],
};

test("a job recipe says what you send and get, has no token fields, and shows the job command and the regional notice", async () => {
  getRecipe.mockResolvedValue({
    ...recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme"),
    job: h3Job,
    license: { spdx: "LicenseRef-H3", notice: "Excludes the EU." },
  });
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  expect(await screen.findByText("What you send")).toBeVisible();
  expect(screen.getByText("Generation prompt")).toBeVisible();
  expect(screen.getByText("Synchronized video")).toBeVisible();
  expect(screen.getByText("Width")).toBeVisible();
  expect(screen.getByText(/default 960 px · 64 to 2048, step 32/)).toBeVisible();
  expect(screen.queryByText("Context")).not.toBeInTheDocument();
  expect(screen.queryByText("Concurrent requests")).not.toBeInTheDocument();
  expect(screen.getByText("Excludes the EU.")).toBeVisible();
  expect(screen.getByText(/vonkctl job run ALIAS/)).toHaveTextContent("--input prompt=prompt.txt");
});

test("a chat recipe keeps its context and concurrency fields and no job block", async () => {
  getRecipe.mockResolvedValue({
    ...recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme"),
    settings: { context_tokens: 262144, concurrency: 4 },
  });
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  expect(await screen.findByText("Concurrent requests")).toBeVisible();
  expect(screen.getByText("262,144")).toBeVisible();
  expect(screen.queryByText("What you send")).not.toBeInTheDocument();
});

test("a failed load offers Retry, which loads again, and a way back to Recipes", async () => {
  getRecipe
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue(recipe("someone", "https://huggingface.co/someone/qwen-fast", "someone"));
  render(<RecipeDetailPage publisher="someone" slug="qwen-fast" />);
  expect(await screen.findByRole("heading", { name: "Recipe unavailable" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Back to Recipes" })).toHaveAttribute("href", "/recipes");
  expect(document.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(await screen.findByRole("heading", { name: "Qwen Fast" })).toBeVisible();
  expect(document.querySelector('meta[name="robots"]')).toBeNull();
  expect(getRecipe).toHaveBeenCalledTimes(2);
});

test("the adapter license row links to the recipes NOTICE", async () => {
  const notice = "https://github.com/acme/recipes/blob/abc/NOTICE";
  getRecipe.mockResolvedValue({
    ...recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme"),
    source: { notice_url: notice },
  });
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  const row = (await screen.findByText("Adapter license")).closest("div");
  expect(row).not.toBeNull();
  expect(within(row as HTMLElement).getByRole("link")).toHaveAttribute("href", notice);
});

test("a recipe's options show each choice with its help, default marker and own memory", async () => {
  const base = recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme");
  getRecipe.mockResolvedValue({
    ...base,
    options: [
      {
        name: "kv-cache",
        label: "KV cache",
        help: "Trade accuracy for context.",
        choices: [
          { value: "fp8", label: "FP8", help: "Half the memory.", default: true, memory_peaks: [] },
          {
            value: "tight",
            label: "Tight",
            help: "Runs beside another model.",
            default: false,
            memory_peaks: [{ role: "main", bytes: 40 * 1024 ** 3 }],
          },
          {
            value: "auto",
            label: "Model default",
            help: "Full precision.",
            default: false,
            memory_peaks: [],
          },
        ],
      },
    ],
  });
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  const options = within(await screen.findByRole("region", { name: "Options" }));
  expect(options.getByText("KV cache")).toBeVisible();
  expect(options.getByText("Trade accuracy for context.")).toBeVisible();
  expect(options.getByText("Half the memory.")).toBeVisible();
  const fp8 = within(options.getByText("FP8").closest("li") as HTMLElement);
  expect(fp8.getByText("(default)")).toBeVisible();
  const tight = within(options.getByText("Tight").closest("li") as HTMLElement);
  expect(tight.queryByText("(default)")).not.toBeInTheDocument();
  expect(tight.getByText("main: 40 GiB peak")).toBeVisible();
  expect(options.getByText("Model default")).toBeVisible();
});

test("a recipe with a quick probe shows Vonk Forge's standard first, variants below and gap wording", async () => {
  const base = recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme");
  getRecipe.mockResolvedValue({
    ...base,
    quick_probe: {
      standard: {
        suite: "quick-1",
        measured_at: "2026-12-15T03:40:32.942454Z",
        cold_first_request_ms: 1064.6,
        lanes: [
          {
            lane: "decode-code",
            measure: {
              kind: "decode",
              output_tokens: 512,
              reasoning_tokens: 512,
              ttft_ms: 342.1,
              tokens_per_second: 85.36,
              last_token_ms: 6328.6,
              temperature: 0,
            },
          },
          { lane: "prefill-8k", gap: "busy" },
        ],
      },
      variants: [
        {
          choices: [{ name: "speculation", value: "off" }],
          probe: {
            suite: "quick-1",
            measured_at: "2026-12-15T04:10:00Z",
            lanes: [
              {
                lane: "decode-prose",
                measure: {
                  kind: "decode",
                  output_tokens: 512,
                  ttft_ms: 300.2,
                  tokens_per_second: 57.56,
                  last_token_ms: 9178.6,
                },
              },
            ],
          },
        },
      ],
    },
  });
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  const probe = within(await screen.findByRole("region", { name: "Quick probe" }));
  expect(probe.getByText(/Measured by Vonk Forge/)).toBeVisible();
  expect(probe.getByText("quick-1")).toBeVisible();
  expect(probe.getByText(/creator figures are the creator's own/)).toBeVisible();
  expect(probe.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual(
    ["Standard", "Variant"],
  );
  const standard = within(probe.getByRole("article", { name: /Standard/ }));
  expect(standard.getByText("all defaults")).toBeVisible();
  expect(standard.getByText("Cold first request: 1.06 s")).toBeVisible();
  expect(standard.getByText("Decode (code)")).toBeVisible();
  expect(standard.getByText(/time to first token and tokens per second/)).toBeVisible();
  expect(standard.getByText(/85.36 tok\/s/)).toBeVisible();
  expect(standard.getByText(/342.1 ms/)).toBeVisible();
  expect(standard.getByText("Output").closest("li")).toHaveTextContent("Output 512 tokens");
  expect(standard.getByText("Reasoning").closest("li")).toHaveTextContent("Reasoning 512 tokens");
  expect(standard.getByText(/6.33 s/)).toBeVisible();
  expect(standard.getByText(/Temperature/)).toBeVisible();
  expect(standard.getByText(/Prefill 8K/)).toBeVisible();
  expect(
    standard.getByText("Not measured: the route answered with a temporary HTTP error"),
  ).toBeVisible();
  const variant = within(probe.getByRole("article", { name: /Variant/ }));
  expect(variant.getByText("speculation: off")).toBeVisible();
  expect(variant.getByText("Decode (prose)")).toBeVisible();
  expect(variant.getByText(/57.56 tok\/s/)).toBeVisible();
  expect(
    probe
      .getByRole("article", { name: /Standard/ })
      .compareDocumentPosition(probe.getByRole("article", { name: /Variant/ })) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  // The creator stays named as the recipe's creator, separate from the measured probe.
  expect(screen.getByRole("link", { name: "acme" })).toHaveAttribute(
    "href",
    base.catalog.creator?.homepage,
  );
});

test("a recipe without a quick probe renders no quick probe block", async () => {
  getRecipe.mockResolvedValue(recipe("vonk-forge", "https://github.com/acme/qwen-fast", "acme"));
  render(<RecipeDetailPage publisher="vonk-forge" slug="qwen-fast" />);
  await screen.findByRole("heading", { level: 1, name: "Qwen Fast" });
  expect(screen.queryByRole("region", { name: "Quick probe" })).toBeNull();
  expect(screen.queryByText(/Measured by Vonk Forge/)).toBeNull();
});
