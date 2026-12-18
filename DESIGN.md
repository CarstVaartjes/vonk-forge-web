---
name: "Vonk Forge"
description: "An operator-owned local workbench for one Spark or a fleet."
colors:
  forge-ivory: "#f2efe8"
  ash-muted: "#aaa396"
  ash-faint: "#958e80"
  workbench-black: "#090a09"
  recess-black: "#060706"
  iron-panel: "#121412"
  raised-iron: "#1a1d19"
  rule-dark: "#262924"
  rule-bright: "#3a3e36"
  rule-control: "#666b5f"
  action-green: "#76b900"
  ready-green: "#a3d93a"
  green-ink: "#0b0d08"
  green-dim: "#4a6b14"
  spark-gold: "#d9b56f"
  spark-gold-soft: "#eacf9a"
  gold-dim: "#5e4e2b"
  warning-amber: "#ffb347"
  danger-red: "#ff7a6b"
  info-blue: "#8fc4ff"
  meter-track: "#2a2e27"
  lane-public: "#9f8fff"
  lane-network: "#5cc8ff"
  role-coder: "#8ab4ff"
  role-image: "#f0a0d8"
  role-three-d: "#f2a65a"
  role-audio: "#62d6c4"
  role-video: "#c0a6ff"
typography:
  display:
    fontFamily: "Onest Variable, Helvetica Neue, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 5.2vw, 4.5rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.045em"
  headline:
    fontFamily: "Onest Variable, Helvetica Neue, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3vw, 2.5rem)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Onest Variable, Helvetica Neue, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "Onest Variable, Helvetica Neue, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.05rem, 1.4vw, 1.2rem)"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Onest Variable, Helvetica Neue, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  small:
    fontFamily: "Onest Variable, Helvetica Neue, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.6875rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0.05em"
rounded:
  square: "0"
  card: "1rem"
  inner: "0.625rem"
  control: "0.5rem"
  pill: "999px"
spacing:
  s1: "0.25rem"
  s2: "0.5rem"
  s3: "0.75rem"
  s4: "1rem"
  s5: "1.5rem"
  s6: "2rem"
  s7: "3rem"
  s8: "4rem"
  section: "clamp(3rem, 5.5vw, 4.75rem)"
components:
  button-primary:
    backgroundColor: "{colors.action-green}"
    textColor: "{colors.green-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 1.15rem"
    height: "2.75rem"
  button-primary-hover:
    backgroundColor: "{colors.ready-green}"
    textColor: "{colors.green-ink}"
    rounded: "{rounded.control}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.forge-ivory}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 1.15rem"
    height: "2.75rem"
  nav-install:
    backgroundColor: "transparent"
    textColor: "{colors.ready-green}"
    rounded: "{rounded.square}"
    padding: "0.55rem 0.8rem"
  workbench-card:
    backgroundColor: "{colors.iron-panel}"
    textColor: "{colors.forge-ivory}"
    rounded: "{rounded.card}"
    padding: "1.5rem"
  source-row:
    backgroundColor: "{colors.raised-iron}"
    textColor: "{colors.forge-ivory}"
    rounded: "{rounded.inner}"
    padding: "1.5rem"
---

# Design System: Vonk Forge

## Overview

**Creative North Star: "The Local Workbench"**

Vonk Forge should feel like one legible workbench for operator-owned infrastructure, built from the material of the hardware it runs: the DGX Spark's graphite near-black field and champagne-gold chassis, NVIDIA green for action, high-contrast ivory information, fine rules, and compact system readouts. The atmosphere is technical and controlled without becoming theatrical. Density comes from real relationships and operational facts, while generous section intervals keep the system understandable.

The visual grammar makes ownership visible. NVIDIA green marks actions, applied state, and infrastructure that is ready inside the operator's boundary. Spark gold is a deliberately narrow exception for public source, library facts, and the hardware's own material. Depth is restrained so hierarchy comes primarily from type, alignment, tonal surfaces, and precise borders.

Eyebrows and kickers, thick side-tab borders, generic Unicode icons, and Space Grotesk are not part of this system. Onest Variable is the self-hosted family and the source of typographic truth.

**Key Characteristics:**

- DGX Spark graphite near-black surfaces with warm ivory type.
- Bold, tightly set Onest headings and plain-spoken supporting copy.
- NVIDIA green for action, private readiness, and confirmed local state.
- Spark champagne gold only for public source, library facts, and hardware material.
- Fine one-pixel rules, rounded cards (the Controller dashboard's shape), and restrained depth.
- Real operational structure instead of decorative infrastructure imagery.

## Colors

The palette is taken from the DGX Spark itself: a graphite dark system with NVIDIA green as the one functional action voice and the chassis champagne gold as one tightly bounded public-source exception. The tokens are the Controller dashboard's, same names and values, so the site and the product are one family. Dark is the default; a designed light theme (warm paper `#f3f1ea`, white cards, near-black ink) follows `prefers-color-scheme` until the visitor picks with the header switch (see Navigation). Light is a selected theme, not an inversion: `green-text` and `gold-soft` darken for text, the model ink flips to near-black, and `styles.test.ts` measures every text and mark pair in both themes (4.5:1 for text, 3:1 for marks such as `--lit`, `--tile`, `--hollow` and the control rule; `--cool` is a dim state, exempt from 3:1, and only has to stay visible against the panel at 1.2:1).

The catalog wall adds these tokens: `--tile` (a verified wall cell: warm matte ivory at 78% in dark, never pure white; `--lit` stays the solid ink of the pips, the verified split and the creator meters), the existing `--gold-soft` accent for the hovered, focused or shown cell, `--hollow` (the dashed stroke of a cell with no pass yet), `--cool` (a dimmed cell) and the cell size and gap (`--cell`, `--cell-gap`). Every verified cell has the same weight in every Spark tier.

### Primary

- **Action Green** (`action-green`): Drives primary installation actions, selected local navigation, and ready-state markers.
- **Ready Green** (`ready-green`): Carries readable green text, hover states, command text, and confirmed local status on dark surfaces.

### Secondary

- **Spark Gold** (`spark-gold`): The DGX Spark chassis colour. Marks public-source provenance, library counts, the brand mark, and moments of forge heat; it is not a second call-to-action color.
- **Soft Spark Gold** (`spark-gold-soft`): Provides readable source labels and restrained gold highlights against the workbench ground.

### Neutral

- **Workbench Black** (`workbench-black`): The uninterrupted page ground and deepest controller surface.
- **Iron Panel** (`iron-panel`): The default card and operational-row surface.
- **Raised Iron** (`raised-iron`): A small tonal step for selected or exceptional rows.
- **Forge Ivory** (`forge-ivory`): Primary headings, high-priority values, and strong labels.
- **Ash Muted** (`ash-muted`): Supporting copy and secondary navigation.
- **Ash Faint** (`ash-faint`): Metadata that remains useful but should recede.
- **Dark Rule** (`rule-dark`): Default one-pixel division between regions.
- **Bright Rule** (`rule-bright`): Focused boundaries and secondary-control strokes.
- **Recess Black** (`recess-black`): Command blocks and inputs, one step below the page.
- **Control Rule** (`rule-control`): The one border that identifies a button or input (3:1 on every surface; Bright Rule is decorative only).
- **Green Ink** (`green-ink`): Text on an Action Green fill.
- **Green Dim** (`green-dim`) and **Gold Dim** (`gold-dim`): Quiet green and gold borders and fills for boundaries that carry state.
- **Warning Amber** (`warning-amber`): Warning status. It moved off the old pale yellow, which read as Spark gold.
- **Danger Red** (`danger-red`): Error state only; never decoration.
- **Info Blue** (`info-blue`): Informational status.
- **Meter Track** (`meter-track`): The empty part of a meter.

### Named Rules

**The Ownership Color Rule.** Green means the action or state belongs to the operator's local system. Spark gold means public source, library facts, or the hardware itself. Do not swap these roles or let both compete in one control.

**The Ivory Hierarchy Rule.** Keep large type warm ivory; create supporting hierarchy by moving through ash tones rather than lowering opacity unpredictably.

## Typography

**Display Font:** Onest Variable (with Helvetica Neue, UI sans-serif, and system sans-serif fallbacks)
**Body Font:** Onest Variable (with Helvetica Neue, UI sans-serif, and system sans-serif fallbacks)
**Label/Mono Font:** UI monospace (with SFMono-Regular, Menlo, and monospace fallbacks)

**Character:** Onest makes the system direct, dense, and contemporary without giving it a generic developer-tool voice. Bold headings compress into decisive blocks; neutral body text stays highly readable. Monospace is reserved for commands, numeric sequence, and machine-facing metadata.

### Hierarchy

The stylesheet uses these sizes and only these (`--t-display`, `--t-h2`, `--t-h3`, `--t-lead`, `--t-body`, `--t-small`, `--t-label`, `--t-code`, `--t-answer` for the picker's number), plus `2rem` for a large figure and `0.9em` for inline code.

- **Display** (700, `display`): The home hero sentence only.
- **Headline** (700, `headline`): Section headings and page titles, balanced into compact blocks.
- **Title** (700, `title`): Operational stages, cards, and system choices.
- **Lead** (400, `lead`): One lead paragraph per page.
- **Body** (400, `body`): Explanations and interface guidance; keep long copy near 65–68 characters per line.
- **Small** (400, `small`): Secondary lines and captions.
- **Label** (700, `label`, uppercase only where the implementation uses column or terminal metadata): Commands, row indices, table labels, and state metadata.

### Named Rules

**The Headings Rule.** Follow the pattern of Linear, Stripe and Tailscale. The hero is one confident sentence that names what the product is and who it is for; do not precede it with an eyebrow, kicker, or category slogan. Section headings are short labels in sentence case with no full stop ("Pricing", not "Simple, transparent pricing"). The claim moves into the sentence directly under the heading, with the live numbers from the build-time catalog summary where they exist. No slogan constructions: no "X. Y." fragment pairs, no "X, not Y" antithesis, no stacked fragments, and no "real" as an intensifier. On the home page the hero sentence is set in Display; the one live number in the hero is the picker's answer, set in Ready Green and painted as plain text from the first render. The definition sentence ("Vonk Forge is the open-source Controller for NVIDIA DGX Spark. …") stays directly under it, and the install and CLI paths stay in the first screen.

**The One Family Rule.** Onest Variable owns both display and body roles. Do not reintroduce Space Grotesk or use a novelty display face to manufacture personality.

## Where styles live

The stylesheet is `web/src/styles/`: `index.css` is the one entry (imported by `main.tsx`) and imports seven modules in cascade order: tokens, base, layout, components, guides, catalog, home. The shared modules come first and the page modules after them. Each module holds its own narrow-width and motion `@media` rules, next to the rules they override. A rule goes in the module of the page that renders it, after the rules it overrides there. When rules have equal specificity, the later one wins.

- `tokens.css`: both themes' tokens as `light-dark()` pairs under `color-scheme: dark` (dark is the default; `[data-theme=light]` sets `color-scheme: light`, plus the shadow and glow shapes that are not colours); `styles.test.ts` reads this module for the contrast checks.
- `base.css`: reset, typography, plain links, focus ring, skip link, textarea, and the site-wide reduced-motion rule.
- `layout.css`: site shell, header, brand, navigation, theme switch and menu button, and the narrow-width shell and header.
- `components.css`: the pieces every page shares: buttons, section headings, control-path and compact-path grids, catalog tabs, site footer, command block, status, tag, warning, status panel, visually hidden.
- `guides.css`: the guide pages: architecture, trust boundary, contract pipeline, control guide and CLI contract, guide jump, install lanes, preflight and verification, privacy, about, publishing path and boundary, and the example-setup showcase.
- `catalog.css`: the Recipes and Models pages, a recipe page and a Model page: page intro, toolbar, results table, readiness, Models index and Model page, public-contract explainer, Spark setup tiles and type tabs, status legend, recipe detail, run command, Spark unit rows, ways matrix.
- `home.css`: home hero, rolling numbers, product shot and tour, agent session, security map, private ledger, card, picker and answer, catalog wall, evidence pairs, meanings, receipt, creators, and the home motion under `prefers-reduced-motion: no-preference`.

A recipe page reuses home pieces (`.card`, `.receipt`, `.meter`, `.wall-key`). Its rules sit in `catalog.css`, which loads before `home.css`, so they restyle those pieces with a selector more specific than any home rule that sets the same property (`.way .wall-key`).

## Layout

The site sits in a centered maximum-width work area (1220px) with fluid horizontal gutters (`clamp(2rem, 5vw, 5rem)`). Pages use strong two-column relationships for definition plus evidence, heading plus explanation, or choice plus choice. Cards are rounded slabs; tables keep square shared rules.

Spacing follows a compact 1rem base rhythm inside components, with 1.5–2rem internal padding for primary structures and `section` spacing between major regions. The layout can be information-dense, but every dense block needs a clear alignment axis and a dominant reading order.

These are the only three widths a media query may use: `max-width` 1040px, 720px and 480px, and `min-width` 1041px or 721px for their complements. At 1040px, evidence-heavy two-column compositions stack. At 720px, paired headings, paths, and choices resolve to one column and secondary table data may collapse. At 480px, controls become full-width, complex previews simplify, and card grids become a single reading stream. The system remains usable at 320px.

**The Connected Grid Rule.** Inside a table or a grid of related cells, prefer shared rules and one-pixel gaps over isolated floating tiles; related items should visibly belong to one operating system.

## Elevation & Depth

Tonal changes and crisp one-pixel boundaries carry most depth. Cards take the one `--shadow` token (a 1px top highlight plus a soft drop in dark, a faint warm drop in light); the background may hold an extremely restrained heat atmosphere.

### Shadow Vocabulary

- **Card Shadow** (`--shadow`): Cards, the controller preview and the agent session.
- **Action Heat** (`0 0.85rem 2.5rem rgb(76 120 0 / 18%)`): A quiet green lift under the principal local action.

### Named Rules

**The One Shadow Rule.** Surfaces use `--shadow` or none; do not invent a third depth.

## Shapes

The form language is the Controller dashboard's: cards are rounded slabs (`card`, 1rem), inner wells are `inner` (0.625rem), controls and command blocks use `control` (0.5rem), wall cells are 4px, and pills are for status and the release label. Tables keep square shared rules. Circular geometry is also used for status dots and the established forge mark.

Borders are one pixel. Do not create thick side tabs, decorative rails, or oversized pills as substitutes for hierarchy. Clipping should reinforce a contained tool surface, not add ornamental silhouettes.

**The Tool, Not Toy Rule.** Radii come from the three shape tokens; do not add a one-off radius.

## Components

Components feel firm, precise, and ready for real operation.

### Buttons

- **Shape:** Compact functional corners (`control`) with a one-pixel stroke and a 2.75rem minimum height.
- **Primary:** Action Green with Green Ink text, strong weight, and `0 1.15rem` padding at a 2.75rem height.
- **Hover / Focus:** Shift to Ready Green and lift by 2px on hover. The default ring (component outlines remain) is the Controller's one ring, `outline: 3px solid var(--focus)` at a three-pixel offset (`--focus`: `#d9b56f` dark, `#7d5c12` light). Plain in-text links use `--link` (`#e8d8b0` dark, `#6b4a0a` light, the Controller's values) with a one-pixel underline, moving to `--link-hover` (the green text token) and a two-pixel underline on hover and focus. Ghost (`.button.quiet`) is for secondary row actions: muted text, no border, a tonal fill on hover, the same as the Controller's. Reduced-motion mode removes the movement.
- **Secondary:** Transparent with Forge Ivory text and a Bright Rule border; hover raises the surface by one subtle tonal step.

### Chips

- **Style:** Status is a small green dot plus plain text or a compact outlined label, not a decorative pill.
- **State:** Ready and applied use green; source provenance uses Spark gold; status text must always accompany color.

### Cards / Containers

- **Corner Style:** `card` for cards, `inner` for wells inside them; square only inside tables.
- **Background:** Iron Panel at rest, Raised Iron for selected or exceptional rows.
- **Shadow Strategy:** `--shadow` on cards; nothing else.
- **Border:** One-pixel Dark Rule, raised to Bright Rule or a quiet green-tinted boundary when state matters.
- **Internal Padding:** 1.5rem by default, rising to 2rem for major choice surfaces.

### Navigation

Navigation is compact Onest text on the workbench ground: Recipes, Models, Controller, How it works, Example setup, Publish, About. The footer repeats the same list in the same order and adds Install, Privacy and GitHub; `NAV_PAGES` in `web/src/app.tsx` is the one list. Default links use Ash Muted and become Forge Ivory on hover. On the right sit the theme switch and Install, the one persistent green-outlined exception. Links never wrap; below 1040px they collapse behind a Menu button. The catalog version, the first 12 characters of the index digest and the date live in the footer.

**The Theme Switch Rule.** The theme follows `prefers-color-scheme` until the visitor picks; the pick is remembered in `localStorage` (`vonk-theme`). `public/theme-init.js` sets `data-theme` (which sets `color-scheme`) before first paint (an external script, CSP stays `script-src 'self'`), and `src/theme.ts` owns the same rule in the app.

Moving between pages in the app does not reload the document, and a page that the loaded catalog can fill draws no loading panel (the first catalog page after a cold start still shows one while the index loads). `web/src/router.ts` is the one owner of in-app navigation: a plain click on a same-origin link to a route in `routes.ts` pushes history and swaps the page (Cmd/Ctrl/Shift/Alt/middle clicks, new tabs, downloads, other origins, unknown paths and same-page `#anchors` stay with the browser). The page's code chunk is loaded before it is shown; focus moves to the new page's heading (the content container holds it until a heading is visible); scroll goes to the top, or to the anchor, and Back restores the saved position; the tab title, description, canonical and noindex follow the page (home puts back the `index.html` ones). If a page chunk cannot be loaded (the site was redeployed) the browser loads that address itself, once; a render failure shows a Reload panel. A page opened after the catalog loaded starts from it (`peek*` in `api/client.ts`) and draws no loading panel.

### Command Strip

A command strip is a one-pixel green-bounded surface with the `control` radius. Its environment label is small neutral metadata; the command itself uses the monospace role in Ready Green and scrolls horizontally rather than wrapping into an invalid command. A shade at the edge that has more behind it shows that it scrolls.

### Controller Preview

The controller preview is the signature evidence component: a rounded window, explicit local-authority label, one connected internal grid, green applied/connected states, and the Card Shadow. It must look like a plausible operator surface, not dashboard decoration.

### Agent Session

The terminal counterpart of the controller preview: the same rounded frame and Card Shadow, a mono label, muted comment lines, and Ready Green commands behind a Spark gold prompt. It shows real `vonkctl` invocations only, never invented output.

### Catalog Wall

The home hero's signature: one mark per recipe from `catalog-summary.json`, in shelves by Spark count (a recipe on two Sparks is one focusable item drawn as two joined marks), newest release first. A mark has three states derived from two catalog facts only, the vocabulary's `verified` flag and whether a hardware pass is on record, never from a status word: filled (`--tile`), amber outline with a dot (passed before, not verified now), dashed hollow (no pass yet). Shape carries the state and the legend names it with counts; the exact status word is always in the details card under the wall. The wall is one tab stop with arrow-key movement; on touch a tap selects the nearest mark. Speed is never drawn: the wall shows what runs, not how fast.

### Spark Picker

The compact picker (Recipes and Models) is the same bar as the Controller Library's, aligned by values because the repos cannot share code: one group 50px high (1px `--line-strong` border, 2px padding on `--recess`, 44px segments at `--r-ctl`); each segment is its label (`--t-small`) with the count inline after it in `--muted` (`--t-label`), no numeral twice (the numeral is hidden when the label already carries it); the selected segment is `--raised` with `--ink` text and a 1px `--line-control` inset ring. The noun after the count is for screen readers only. Segments are 750 weight with a 400-weight count and sit 0.2rem apart, as on the Controller; segment width stays flexible here (the segments share the row), the one deliberate difference. At 720px and below it becomes five numeral segments.

"How many Sparks do you have?" is a segmented control with the catalog page's choices (1, 2, 3, 4+); type chips come from the summary. The pick means "needs that many Sparks or fewer" (4+ matches every recipe), in one function (`nodeCountMatches`) used by the home picker, the catalog and the models page. The answer (a rolling number, one sentence, a breakdown by Spark count) sits in an `aria-live="polite"` region and counts every recipe that fits, whatever its status, with how many of them are verified (so each count matches the catalog list it links to); the shortlists put verified recipes first. It counts recipes only: nothing on the page claims a memory fit, and the line says the Controller checks memory and disk. Non-matching wall marks are dimmed. The state lives in the URL (`?sparks=2&type=code`) and in `localStorage`, and the catalog link carries it. The catalog page opens with this same Spark picker as its first filter (My Sparks), pre-filled from the remembered pick when its URL has none, and its cards, tiles, chips and table take the dashboard radii.

The Models page uses the same compact picker as Recipes (one row, the rest behind "More filters"), so the first model starts on the first screen at 1440x900. The Install page's four step cards are one grid: four columns, two on a tablet, one on a phone. The enrollment snippet under "Add Sparks" carries an "Illustrative preview" note, because its Spark name and grant id are placeholders.

### Recipe Table

The catalog's recipe list is six columns: Recipe (the name, with a mono subtitle of creator, format and version), Sparks, Memory / Spark, Engine, Capabilities and Status. Hashes, slugs and the other facts live on the recipe page. The "Executable contract" badge is the default and is never drawn; only a row whose readiness deviates shows its readiness. The table header holds sort buttons only (press once for ascending, again for descending, a third time for newest). All filters sit in one toolbar: search plus a "More filters" disclosure (its badge counts only what is set inside it; the Models page uses the same toolbar, with Publisher, Capabilities, Recipe support and Sort inside the disclosure); Memory, Disk and Download there are "at most" capacity buckets. "Verified on Spark" is an opt-in filter inside the disclosure (off by default: every recipe is listed with its status), and "Reset filters" returns to the full catalog. A recipe updated since its last hardware test (the release's `qualification.changed`) carries one marker under its status, "Updated since its last test (image) · awaiting re-test", in the table and on the recipe page (`updatedSinceTest`); the badge colour stays the vocabulary's, so a recipe that worked before and awaits a re-test is green, and one never tested is a hollow grey circle. On a phone the table becomes cards, the lead paragraph is hidden (the one-line note that this is the public catalog and the Controller checks the fleet stays), the model types are one horizontally scrolling strip, the Spark choice is a five-segment control (1, 2, 3, 4+, Any; each segment's visible text starts its accessible name), More filters is a 44px button, and a Sort select appears in the disclosure.

### Bar Series

One small bar chart for a date series from the summary (`BarSeries`): a single series with no legend (the title names it), neutral bars with the newest in `--model-ink`, a direct label on the peak and the newest bar only, and a range-and-count tooltip on hover. The bars are drawn for the eye; the group's `aria-label` carries the totals and a visually hidden table carries every bar. Home uses it twice: recipes released per week and the most recent hardware pass per recipe by day.

### Evidence Receipt

The ticket for one hardware pass (`EvidenceReceipt`): status (shape and word), the evidence sentence, then only the fields the catalog holds for that pass (hardware class and Spark count, measured memory peak, recipe digest, runtime image digest, evidence record). A field the release does not carry is left out, never filled in. Home shows one, chosen by rule (the newest verified multi-Spark recipe with a measured peak and nothing changed since its pass); the recipe page uses the same component.

On the recipe page the receipt carries its status meaning as an inline "What this means" disclosure; nothing navigates away. The "Run it" command uses `--profile 1` (`vonkctl run` always needs `--profile`) with a note on choosing the number, and its strip scrolls sideways with end padding so long names never touch the border; its title command uses a slightly smaller mono size (`--t-code`) so a long name fits at desktop widths.

### Creators Ledger

The ten creators with the most recipes (whatever their status, so each count matches the catalog filtered to that creator), from the summary's `topCreators`: the creator's catalog title (gold, a link to the catalog filtered to that creator's slug), a `role="meter"` bar scaled to the largest count, the count, then "and N more creators". Credit is the product, so the ledger sits above the install commands. The home page runs in this order: hero (sentence, picker, wall), kept current, verified on hardware, run the mix (Controller screenshot beside the `vonkctl` session with a caret, then the three points), creators, install, security boundary, closing. The three hero count stats are gone: the picker's answer is the one number in the hero.

### Spark Unit

"What it needs" on the recipe page draws one model across its Sparks (`SparkUnit`): the model name over a bracket that joins one slab per Spark, each slab with the peak a hardware run measured and the memory the recipe declares, on one shared scale. Only what the catalog carries is drawn: a recipe with no measured peak shows the declared value and never the word "measured". The receipt on the right is shown only for a verified recipe with nothing changed since its pass (`provenAsPublished`: its digests are those of the recipe that passed); any other status shows its badge (green when the vocabulary counts it as verified), its vocabulary meaning and no receipt rows. Facts below the slabs: Sparks, disk per Spark, context, concurrent requests.

"Options" on the recipe page lists the recipe's declared options (`options` in the catalog document): each option's label and help, then each choice's label, help and a "(default)" marker. A choice that declares its own memory also shows each role's peak (`gibLabel`), as the Controller Library does. A choice's runtime args and environment are never shown. A job recipe's artifact-job options sit under "Request options" in its own block. The section is left out when the recipe declares none.

### Ways Matrix

"Every way to run {family}" (`WaysMatrix`), on the recipe page and the model page: creators as rows (most recipes first), Spark counts as columns, one chip per recipe with the wall's mark (filled, outlined dot, dashed) and its status word for assistive technology. The current recipe has a heavier outline and `aria-current`. The scope is the recipe's family as `modelFamilyTitle` gives it; a family with one recipe draws nothing. At 720px and below each creator becomes a block with the Spark count as a label. The page reads the full recipe list (already loaded for the recipe); if it cannot be read the matrix is not shown.

### Motion

All of it sits inside `prefers-reduced-motion: no-preference`; with reduced motion the page is in its final state on first paint. The wall has no ignition: every mark is lit on first paint. Rolling numbers are plain text on first paint and roll (digit slots exactly 1em tall, strips moved in whole ems) when the visitor changes the pick (Spark count or type); marks cool and relight in 240 ms when the picker changes; the wall's detail card fades in over 120 ms; the terminal caret blinks. There is no parallax, no scroll-driven animation and no autoplay.

### Role Colours

Five tokens in `:root`, `--role-coder`, `--role-image`, `--role-three-d`, `--role-audio` and `--role-video`, are used only by the example-setup page (`/example-setup`); the architecture diagram's two lane colours (`--lane-public`, `--lane-network`) are the same kind of identity token. They tell model roles apart, always sit beside a text role label and a legend, and are never status or action colours.

## Do's and Don'ts

### Do:

- **Do** use Onest Variable for all display and body hierarchy.
- **Do** make local actions and ready private state green, with a text label alongside any status dot.
- **Do** use Spark gold only to identify public source, library facts, or controlled forge heat.
- **Do** keep related cards on one alignment axis; join cells inside tables with shared one-pixel rules.
- **Do** preserve 320px usability, visible focus, and reduced-motion behavior.
- **Do** show real operational structures, commands, ownership labels, and states.

### Don't:

- **Don't** make a recipe catalog, recipe grid, or generic feature mosaic the default visual identity.
- **Don't** place eyebrows or kickers above primary definitions.
- **Don't** reintroduce Space Grotesk; Onest Variable is canonical.
- **Don't** use thick side-tab borders, generic Unicode icons, or ornamental pills.
- **Don't** turn gold into a general action color or let it compete with green.
- **Don't** add radii or shadows outside the tokens.
