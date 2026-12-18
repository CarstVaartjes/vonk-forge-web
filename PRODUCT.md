# Vonk Forge Product Context
<!-- impeccable:product-schema 1 -->

## Platform

Web. This repository is the public Vonk Forge website, recipe catalog, publishing surface, and installation documentation.

## Users

- Primary: NVIDIA DGX Spark owners and operators evaluating a private, self-hosted way to discover, install, and operate AI workloads.
- Secondary: teams operating several Sparks from one local controller, automation-oriented operators using `vonkctl`, and recipe publishers sharing reproducible runtime definitions.

## Product Purpose

Make Vonk Forge immediately understandable and give a new operator a safe, credible path from evaluation to their first local installation. The first screen must make four things instantly clear: Vonk Forge tells you which models fit the Sparks you have, keeps up with the continuous stream of model and recipe updates for you, makes it easy to run the mix of models you need, and works in a few clicks or through an agent-friendly `vonkctl` CLI. The site should then show what operating it feels like and expose the exact installer and trust boundaries without implying a hosted control plane.

## Positioning

Vonk Forge is an open-source local control plane for DGX Spark. It combines a public catalog of reproducible recipes with an operator-owned local controller and Spark-native execution. The controller can run on any local computer that supports Docker Compose, including the operator's laptop, a NAS, or an always-on server. Catalog metadata may be public; runtime authority, secrets, model caches, and fleet state remain on infrastructure the operator controls.

## Operating Context

A macOS or Linux workstation retrieves the signed installer. That same laptop—or another local computer with Docker Compose and durable storage—can host the controller and database, while one or more Ubuntu 24.04 aarch64 DGX Sparks run workloads. Operators use the private Web Controller for guided work or the local `vonkctl` CLI for the same API-backed operations.

## Capabilities and Constraints

- Browse typed, immutable recipe revisions with source, capacity, compatibility, and evidence facts.
- Install the local control plane on a laptop, NAS, or other Docker Compose host and enroll Sparks through signed, auditable installers.
- Inspect Fleet state, find and compare recipes in Library, preview changes, apply operations, and review Activity.
- Keep model weights at immutable upstream revisions or in node-local caches rather than uploading them to this public site.
- This static public website does not control customer Sparks, execute workloads, accept model uploads, store runtime secrets, or replace the operator-owned local controller.
- Do not invent adoption numbers, testimonials, performance claims, hardware support, or certification status.

## Brand Commitments

- Keep the established forge visual world, tuned to the DGX Spark hardware and shared with the Controller dashboard: graphite near-black surfaces (dark by default) with a designed light theme the visitor can pick, warm ivory type, rounded cards, NVIDIA green for actions and local readiness, and the Spark chassis champagne gold reserved for public source and material accents.
- The promise is that every recipe is incredibly easy to run. The site carries no speed figures and no creator speed claims.
- Sound precise, capable, and plain-spoken. Prefer concrete system behavior over infrastructure theater.
- “Open source,” “local,” and “operator owned” are product facts, not decoration.

## Evidence on Hand

- Repository README and architecture, install, control, recipe, publishing, privacy, and about pages.
- Public source and MIT license on GitHub.
- Exact controller and Spark installer commands documented in this repository.
- No approved customer logos, testimonials, usage metrics, benchmark comparisons, or broad hardware compatibility claims.

## Product Principles

1. Explain the product before explaining the architecture. The home headline states what the product is ("The model catalog and Controller for DGX Spark"), with the definition sentence directly under it and the CLI path in the first screen; every live number on the page (the picker's answer in the hero, the charts and the receipt below it) comes only from the build-time catalog summary, never from typed-in numbers.
2. Make installation the primary action for an evaluating operator.
3. Demonstrate ease with the real operating loop, not vague “simple” claims.
4. Keep the public catalog and private authority boundary unmistakable.
5. Reveal advanced trust and release details progressively rather than front-loading them.
6. Preserve a complete browser and CLI path without making both compete in the first decision.

## Accessibility

Target WCAG 2.2 AA contrast and keyboard operation, preserve visible focus, support 320 px layouts, respect reduced-motion preferences, use semantic landmarks, and never make color the only carrier of status.
