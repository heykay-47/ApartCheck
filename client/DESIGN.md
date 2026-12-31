---
name: ApartCheck
description: A calm, warm-neutral record system for physical Asset identity, Tickets, and accountable maintenance history.
colors:
  text-strong: '#342F2C'
  text-sub: '#4C4744'
  text-disabled: '#C7C3C1'
  text-inverse: '#FFFFFF'
  bg-weak: '#FFFFFF'
  bg-soft: '#F8F6F6'
  bg-sub: '#E0DDDC'
  bg-surface: '#4C4744'
  bg-strong: '#292421'
  stroke-strong: '#342F2C'
  stroke-sub: '#67625F'
  stroke-soft: '#E0DDDC'
  stroke-white: '#FFFFFF'
  brand-color: '#1B0624'
  error-text: '#88071E'
  error-border: '#C83440'
  error-bg: '#FFF4F3'
  warning-text: '#614000'
  warning-border: '#A27736'
  warning-bg: '#FFF5E8'
  success-text: '#14543B'
  success-border: '#578E74'
  success-bg: '#EDFBF3'
  information-text: '#1E5057'
  information-border: '#47848D'
  information-bg: '#EBFAFC'
typography:
  hero:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '72px'
    fontWeight: 400
    lineHeight: 1
    letterSpacing: '-4.3px'
  headline:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '44px'
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: '-2.2px'
  title:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '32px'
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: '-1px'
  section-title:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '22px'
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: '-0.4px'
  landing-lead:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '24px'
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: '-0.7px'
  lead:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '20px'
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: '-0.4px'
  wordmark:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '20px'
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: '-0.4px'
  subsection:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '18px'
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: '-0.2px'
  body:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '16px'
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: '-0.2px'
  body-emphasis:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '16px'
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: '-0.2px'
  identifier:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '16px'
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: '-0.2px'
    fontFeature: "'tnum', 'ss02'"
  button:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '16px'
    fontWeight: 400
    lineHeight: 1
    letterSpacing: '-0.2px'
  label:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '14px'
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: '0px'
  caption:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '12px'
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: '0.2px'
  metric:
    fontFamily: 'GT America, Inter, system-ui, -apple-system, Arial, sans-serif'
    fontSize: '80px'
    fontWeight: 500
    lineHeight: 1
    letterSpacing: '0px'
rounded:
  none: '0px'
  small: '8px'
  card: '16px'
  large: '24px'
  pill: '9999px'
spacing:
  space-4: '4px'
  space-8: '8px'
  space-12: '12px'
  space-16: '16px'
  space-24: '24px'
  space-32: '32px'
  space-48: '48px'
  space-64: '64px'
  space-96: '96px'
  space-120: '120px'
  panel-padding: '24px'
  element-gap: '16px'
  section-gap: '96px'
  mobile-gutter: '16px'
  mobile-section-gap: '48px'
components:
  button-primary:
    backgroundColor: '{colors.bg-strong}'
    textColor: '{colors.text-inverse}'
    typography: '{typography.button}'
    rounded: '{rounded.pill}'
    padding: '8px 24px'
    height: '44px'
  button-primary-hover:
    backgroundColor: '{colors.bg-surface}'
    textColor: '{colors.text-inverse}'
  button-primary-active:
    backgroundColor: '{colors.bg-strong}'
    textColor: '{colors.text-inverse}'
  button-secondary:
    backgroundColor: '{colors.bg-weak}'
    textColor: '{colors.text-strong}'
    typography: '{typography.button}'
    rounded: '{rounded.pill}'
    padding: '8px 16px'
    height: '44px'
  button-secondary-hover:
    backgroundColor: '{colors.bg-soft}'
    textColor: '{colors.text-strong}'
  button-secondary-active:
    backgroundColor: '{colors.bg-sub}'
    textColor: '{colors.text-strong}'
  field:
    backgroundColor: '{colors.bg-sub}'
    textColor: '{colors.text-strong}'
    typography: '{typography.body}'
    rounded: '{rounded.small}'
    padding: '8px 12px'
    height: '44px'
  nav-link:
    backgroundColor: 'transparent'
    textColor: '{colors.text-sub}'
    typography: '{typography.body}'
    rounded: '{rounded.pill}'
    padding: '8px 16px'
    height: '44px'
  nav-link-active:
    backgroundColor: '{colors.bg-sub}'
    textColor: '{colors.text-strong}'
    typography: '{typography.body-emphasis}'
  status-badge:
    backgroundColor: '{colors.bg-weak}'
    textColor: '{colors.text-strong}'
    typography: '{typography.label}'
    rounded: '{rounded.pill}'
    padding: '2px 12px'
  panel:
    backgroundColor: '{colors.bg-soft}'
    textColor: '{colors.text-strong}'
    rounded: '{rounded.card}'
    padding: '24px'
  identity-plate:
    backgroundColor: '{colors.bg-soft}'
    textColor: '{colors.text-strong}'
    rounded: '{rounded.large}'
    padding: '24px'
  dialog:
    backgroundColor: '{colors.bg-weak}'
    textColor: '{colors.text-strong}'
    rounded: '{rounded.large}'
    padding: '32px'
  landing-preview:
    backgroundColor: '{colors.bg-weak}'
    textColor: '{colors.text-strong}'
    rounded: '{rounded.small}'
    padding: '24px'
  workflow-tab:
    backgroundColor: '{colors.bg-soft}'
    textColor: '{colors.text-sub}'
    rounded: '{rounded.card}'
    padding: '24px 16px 16px'
  workflow-tab-selected:
    backgroundColor: '{colors.bg-weak}'
    textColor: '{colors.text-strong}'
---

# Design System: ApartCheck

## Overview

**Creative North Star: "The Calm Record"**

ApartCheck reads as a quiet, trustworthy maintenance record: white reading surfaces, soft warm-gray panels, dark pill actions, and regular-weight type that never shouts. Hierarchy comes from size, tone, and hairline rules rather than heavy weight, color, or shadow. The system is an independent implementation inspired by the Duna website's visual language (warm neutrals, plum identity detail, pill actions, calm regular type); ApartCheck keeps its own name, copy, and product content, and copies no source branding or assets.

The authenticated product is an Operate surface. Ledgers, identity plates, Ticket records, and evidence lists stay dense and scannable, built from ruled rows on white with soft-gray panels for grouped content. The public landing uses the same tokens with more air: a large regular-weight hero, a synthetic Ticket preview in a contained window, alternating soft and dark benefit panels, and a workflow tour whose progress trace is the one place the plum brand tone moves.

The previous system (condensed display type, monospace labels, hard offset shadows, square geometry, and a marigold accent) is removed. Nothing replaces marigold as an action color: actions are neutral and dark.

**Key Characteristics:**

- Warm neutral surfaces separated by tone and 1px rules; flat at rest.
- One family in two weights (400 and 500); emphasis comes from size and tone.
- Dark pill primary actions, outlined pill secondary actions, underlined text actions.
- Rounded geometry by role: square navigation, 8px controls and windows, 16px cards and tiles, 24px large panels and dialogs.
- Plum brand tone limited to the wordmark and a few progress highlights.
- Feedback colors appear only with written state, never as decoration.

## Colors

A warm-gray neutral ramp carries almost everything; one deep plum names the brand; four feedback families explain state. The frontmatter values are normative and resolve the `--duna-color-*` semantic roles in `client/src/styles/duna.css`.

### Primary

- **Deep Plum** (brand-color): The ApartCheck wordmark and key highlights only, such as the landing workflow progress trace, the selected workflow tab's 4px edge, and the 2px top rule on reached preview history rows. `brand-text` resolves to the same plum-950 value. It is never a button fill or a body-text color.

### Neutral

- **Warm Ink** (text-strong): Primary text, headings, and values.
- **Muted Ink** (text-sub): Secondary text, lead copy, labels, column headers, timestamps, inactive navigation.
- **Disabled Ink** (text-disabled): Reserved for disabled text where opacity is not used.
- **Inverse White** (text-inverse): Text on `bg-strong` and `bg-surface`. `text-white` resolves to the same value.
- **Paper White** (bg-weak): The page canvas, work surface, dialogs, and the landing preview window.
- **Soft Panel** (bg-soft): Grouped content, the authenticated navigation spine, dashboard tiles, ruled panels, the identity plate, row hover, and secondary-button hover.
- **Field Gray** (bg-sub): Form fields, the active navigation item, and the pressed secondary button.
- **Hover Umber** (bg-surface): Primary-button hover.
- **Deep Umber** (bg-strong): Primary actions, the skip link, and deliberate dark contrast sections on the landing (evidence strip, second benefit panel, scope boundary).
- **Strong Edge** (stroke-strong): Focus outline, secondary-button border, field hover border, selected workflow tab.
- **Sub Edge** (stroke-sub): Field borders, ledger top rules, section-heading rules, status badge border, history note rule.
- **Soft Edge** (stroke-soft): Row separators, spine and header dividers, landing section dividers.
- **White Edge** (stroke-white): The preview window border on dark panels.

### Feedback

Each family is ordered text / border / background: error, warning, success, information. These palettes are recommended application feedback, not values observed on the source website. Error is in active use (field errors, destructive text actions, invalid-field borders, and the `feedback-error` block); warning, success, and information are defined and available but not yet used by a screen.

### Named Rules

**The Neutral Action Rule.** Actions are dark or outlined neutrals. A brand or feedback color never becomes a button fill.

**The Plum Signature Rule.** Deep Plum appears only on the wordmark and on small progress highlights. If plum covers an area larger than a 4px edge or a 2px rule, it is misused.

**The State-Is-Redundant Rule.** Error, archived, active, verified, and lifecycle meaning must remain available in text or semantics, never color alone.

## Typography

**Display Font:** GT America (with Inter, system-ui, -apple-system, Arial, sans-serif)
**Body Font:** GT America (same stack)
**Label/Mono Font:** none; identifiers use tabular and disambiguation features instead of a monospace family.

**Character:** One grotesque family at regular weight across every role, so the page feels composed rather than loud. GT America is the specified licensed family and is not loaded in this build; Inter 400 and 500 from `@fontsource/inter` are the documented fallback that actually renders. Only weights 400 and 500 exist in the system.

### Hierarchy

Desktop sizes are in the frontmatter. At 767px and below the same role keeps its name and swaps to the mobile value from `duna.css`.

- **Hero** (hero-4; 400, 72px, mobile 44px): The landing H1 only.
- **Headline** (headings-7; 400, 44px, mobile 36px): Authenticated page titles and landing section H2s.
- **Title** (headings-11; 400, 32px, mobile 22px): The Asset name on its identity plate, landing benefit titles, and the preview Ticket title.
- **Section title** (body-15; 400, 22px, mobile 18px): Section, panel, history, and dialog titles, and the Ticket status heading.
- **Landing lead** (body-5; 400, 24px, mobile 18px): The landing hero's supporting sentence.
- **Lead** (body-10; 400, 20px): Page lede and landing section intros; the 500 weight of the same style is the wordmark in the app shell. The landing masthead wordmark uses the 18px 500 style, which also titles evidence subsections.
- **Body** (body-1; 400, 16px, line-height 1.5): All reading text and form values. The 500 weight marks field labels, search labels, short row emphasis, and the active navigation item. Long measures stop near 70ch.
- **Button** (body-2; 400, 16px, line-height 1): Every button and action label. body-6 (20px) is the defined large variant; no screen uses it yet.
- **Label** (other-12; 400, 14px, line-height 1.7): Eyebrows, column headers, record counts, definition terms, timestamps, status badges, pagination, field errors, and responsive row labels.
- **Caption** (other-16; 400, 12px): Landing preview history timestamps only.
- **Metric** (body-8; 500, 80px, mobile 32px): Dashboard counts.

### Named Rules

**The Whole-Style Rule.** Family, size, weight, line height, and tracking move together as one named style. Layout rules never set fonts; the type-role registry at the top of `global.css` is the single place a selector gains a style.

**The Identifier Rule.** Asset Codes, QR tokens, and temporary passwords keep the body style and add `font-feature-settings: 'tnum', 'ss02'` for tabular figures and I/l/1, O/0 disambiguation. Do not reintroduce a monospace family.

**The Direct-Heading Rule.** Headings choose a style by purpose; HTML heading levels follow page structure. Generic eyebrow text above a headline is not a substitute for a real heading.

## Layout

Content is capped at 1280px (`--duna-layout-content-max`). Panels use a 24px inset (16px on mobile), related items a 16px gap, and stories a 96px section gap (48px on mobile). Mobile gutters are 16px. Spacing comes from the 4 to 120px scale in the frontmatter.

The authenticated shell is a 248px soft-gray navigation spine beside a white work surface with a ruled header strip. Pages pad 64px by 48px and stay within the content maximum; titles cap at 780px and ledes at 620px. Ticket detail pages keep the current status, the linked record definition, role-valid actions, completion evidence, and immutable history in that reading order.

At 700px and below the spine becomes a white mobile bar with a disclosure menu, pages pad 48px by the 16px gutter, multi-column ledgers become labeled stacked records, toolbars, Ticket actions, and dialog actions stack to full width, and the identity plate stacks. The Duna mobile type swap happens independently at 767px.

The public landing uses a gutter that grows from `clamp(1.5rem, 4vw, 4.75rem)` to center content at the 1280px maximum, a 96px section rhythm, a sticky masthead that turns solid over the first 120px of scroll (CSS scroll timeline, solid white fallback), and 8rem anchor offsets. The desktop hero is an asymmetric copy and preview split. At 1099px the hero becomes one column; between 761px and 840px the scope boundary becomes one column; at 760px the masthead navigation becomes a full second row, compositions stack, and the workflow trace turns vertical; at 600px the gutter drops to 16px and the preview spans the viewport width minus both gutters.

The minimum supported width is 320px (`html { min-width: 320px }`). No content may force horizontal scrolling, and every navigation and control target keeps at least 44px.

**The Ledger-First Rule.** Repeated records use ruled rows and explicit columns on wide screens, then labeled stacked records on narrow screens. Do not convert the same information into unrelated card tiles.

**The Boundary Rule.** The landing's synthetic preview, section pacing, dark contrast panels, and workflow tour explain the shipped Ticket lifecycle. They are not templates for authenticated screens.

**The Owned-Region Rule.** A feature stylesheet stays loaded after its route closes, so `<feature>.css` selects only inside `.<feature>-page` and prefixes its keyframes with `<feature>-`. A component nested in a panel owns its own text: the panel styles its copy through a named class such as `benefit-copy`, never through a bare `p` or `h3`. The app shell and the landing have separate wordmark classes, `brand-mark` and `landing-wordmark`. `client/src/styles/scope.test.tsx` enforces the scope and the preview boundary. Print rules are exempt because they hide the shell on paper.

## Elevation & Depth

The system is flat. Tone (white canvas, soft-gray panels, field-gray controls, dark contrast sections) and 1px rules carry depth. Buttons, inputs, cards, tiles, windows, navigation, and sections all resolve to `shadow.flat` (none). Only surfaces that float above the page take the floating shadow.

### Shadow Vocabulary

- **Floating** (`rgba(45, 32, 50, 0.08) 0px 1px 2px -1px, rgba(45, 32, 50, 0.09) 0px 2px 7px -1px, rgba(45, 32, 50, 0.12) 0px 10px 30px -2px`): Credential and confirmation dialogs, and the mobile navigation popover.
- **Pressed edge** (`inset 0 0 0 1px currentColor`): The pressed state of dark pill actions; a state mark, not elevation.

Modal backdrops are neutral-900 (#292421) at 60% opacity, a value derived from `bg-strong` rather than a source token.

### Named Rules

**The Flat-By-Default Rule.** Resting surfaces separate by tone and rules. A shadow means the surface floats over the page and can be dismissed.

## Shapes

Radius is assigned by component role, not by taste:

- **Navigation:** square (0). The landing masthead and its divided links are unboxed. Authenticated spine and mobile-menu links are the exception: they use the pill so the active item reads as a selected control.
- **Buttons and badges:** pill (9999px), including the skip link and the Ticket status badge.
- **Inputs and windows:** 8px. Fields, the QR substrate, evidence thumbnails and placeholders, the photo viewer image, the landing preview window, and feedback blocks.
- **Cards and tiles:** 16px. Dashboard tiles, ruled panels, the mobile navigation popover, and landing workflow tabs.
- **Modals and large panels:** 24px. Dialogs, the confirmation panel, the Asset identity plate, and landing benefit panels.

Rules are 1px, with 2px reserved for the landing progress trace, reached-history marks, and the history note rule. QR images stay square inside their rounded substrate.

**The Identity-Plate Rule.** An identity plate must visibly bind an Asset Code, Asset name, location or state metadata, and a square QR region inside one panel. It is not a generic content card.

## Components

### Buttons

- **Shape:** Pill (9999px), 44px minimum height, `body-2` label.
- **Primary:** Deep Umber fill, inverse text, 8px by 24px padding, transparent 1px border. Hover shifts to Hover Umber; pressed returns to Deep Umber with a 1px inset edge. Transitions run 160ms on background color.
- **Secondary:** White fill, Warm Ink text, 1px Strong Edge border, 8px by 16px padding. Hover moves to Soft Panel; pressed to Field Gray. Evidence actions, the photo viewer close, and the mobile menu trigger use it. A section keeps one dark primary; the photo-requirement save stays dark as that section's main action.
- **Text actions:** Inherit the surrounding text, underlined with a Soft Edge underline at 4px offset that darkens to the text color on hover. Destructive text actions use `error-text` and name the consequence in words.
- **Focus:** Every focusable element gets a 2px Strong Edge outline at 3px offset, kept while hovering.
- **Disabled:** Native disabled at 0.4 opacity with a not-allowed cursor; the reason is explained outside the control.

### Navigation

- **Authenticated spine:** Soft Panel column with a Soft Edge right divider. The wordmark sits at the top in Deep Plum. Links are 44px pills in Muted Ink; hover moves to white with Warm Ink; the active link sits on Field Gray at weight 500.
- **Mobile (700px and below):** A white bar with the wordmark and an outlined pill menu trigger. The menu is a 16px-radius white popover with the floating shadow, anchored to the trigger's top-right edge.
- **Landing masthead:** Sticky, square, transparent over the hero until it turns solid white with a Soft Edge rule. Links use the label style, divided by Soft Edge rules, and become a full-width second row at 760px. All targets stay at least 44px.
- **Skip links:** A dark pill that moves into view only on keyboard focus.

### Inputs / Fields

- **Style:** Field Gray fill, 1px Sub Edge border, 8px radius, 8px by 12px padding, 44px minimum height, body type. Placeholder text uses Muted Ink.
- **Labels:** Persistent labels sit above the control in body 500 with an 8px gap.
- **Hover / Focus:** Hover strengthens the border to Strong Edge over 160ms; keyboard focus adds the shared outline.
- **Error:** `aria-invalid="true"` switches the border to `error-border`. The error message uses `error-text` in the label style, is connected with `aria-describedby`, and names the field and the correction ("Enter the unit number.", "Enter a valid email address."). Server schemas carry these messages on each user-facing field, and the browser-validated auth forms use the same wording.
- **Disabled:** 0.4 opacity; read-only stays focusable and copyable.

### Ledgers / Record Rows

- **Structure:** A 1px Sub Edge top rule, then rows separated by 1px Soft Edge rules with 16px vertical padding. Column widths follow the record's information hierarchy.
- **Labels:** Column headers, counts, and pagination use the label style in Muted Ink; counts and times use tabular figures. Asset Codes use the identifier treatment.
- **State:** Row hover tints to Soft Panel; boundaries and text remain readable without hover.
- **Responsive:** At 700px and below, Asset and Ticket rows become single-column records, headers hide, and each value gains a visible `data-label` prefix.

### Ticket Lifecycle Record

- **Ledger:** Ticket rows expose title, Unit, optional Asset, lifecycle status, assignee, and update time in one ruled record.
- **Status:** A neutral pill badge (white, Sub Edge border, label style) with the status written in full. The badge never takes a feedback or brand color; the word carries the meaning.
- **Detail hierarchy:** The title in the headline style, then the status heading, then a three-column definition list (one column on mobile) of Unit, Asset, Reporter, Assignee, and timestamps.
- **Actions:** A ruled strip of role-valid controls. The main lifecycle action is the dark pill; return, cancel, and archive are text actions with destructive meaning in words as well as color.
- **History:** Each lifecycle event is a ruled row naming actor, action, status transition, optional assignee or note, and a tabular timestamp. Notes sit behind a 2px Sub Edge left rule.

### Ticket Completion Evidence

- **Placement:** Completion evidence follows Ticket actions and precedes immutable history, so readiness and proof are read before the audit trail.
- **Active state:** The assigned Technician sees a dark pill file picker (the native input is visually hidden; focus shows on the pill), an explicit active-photo count, readiness text in Muted Ink, 56px rounded thumbnails, contextual Remove actions as secondary pills, and retryable per-file feedback while work is upload-legal.
- **Immutable state:** Submitted photos render as ordered attempt records with textual Awaiting verification, Returned, or Verified outcomes, in a grid of 8px-radius placeholders (two columns on mobile). View controls name the photo and attempt; on activation the image is streamed from the same-origin evidence endpoint and shown in a 24px-radius dialog. Provider IDs and URLs never appear in the interface.
- **Responsive:** Evidence rows wrap and controls go full width at 700px; nothing scrolls horizontally at 320px.

### Asset Identity Plate

- **Structure:** A Soft Panel with 24px radius and 24px padding (16px on mobile), in a two-column copy and 220px QR layout that stacks at 700px.
- **Identity:** The Asset Code uses the identifier treatment; the Asset name uses the title style; category, location, and state sit in a definition list with label-style terms.
- **QR:** A white 8px-radius substrate up to 220px (240px wide on mobile) with pixelated image rendering. Alt text names the Asset Code; loading and download keep readable labels.

### Landing Ticket Preview

- **Pattern:** A static synthetic Ticket record in a white 8px-radius window with a Soft Edge border and no shadow: a label-style kicker, the Ticket title in the title style with an outlined pill status, ruled facts (Unit, Asset, Reporter, Owner, latest note), and a four-step Reported, Assigned, Submitted, Verified history.
- **States:** `data-step` changes the written lifecycle state. Reached history rows gain a 2px Deep Plum top rule and darker text; pending rows keep a Soft Edge rule. Meaning is always in the text.
- **Compact form:** Inside benefit panels the title drops to the section-title style and history becomes two columns. On the dark benefit panel the window border turns white.

### Workflow Tour

- **Pattern:** Four Report, Assign, Complete, and Verify tabs synchronize one preview inside a labeled tablist and tabpanel. Tabs are 16px-radius Soft Panel tiles in Muted Ink; hover, focus, and selection move to white with a Strong Edge border, and the selected tab adds a 4px Deep Plum left edge.
- **Interaction:** Pointer selection and ArrowLeft/ArrowRight/ArrowUp/ArrowDown/Home/End select and focus the same step; only one tab is in the tab order.
- **Playback:** The preview advances once from Report to Verify when the steps enter the viewport, with a 1400ms dwell per step from `--workflow-step-duration`. It pauses offscreen or in a hidden document, stops permanently on pointer or focus interaction, and never moves focus. Without IntersectionObserver the controls stay manual.
- **Motion:** A 2px Deep Plum trace scales across a Soft Edge track with the selected step (vertical at 760px and below). Page reveals use opacity and a 24px rise over 700ms on `cubic-bezier(0.16, 1, 0.3, 1)` with 70ms reading-order offsets; hero copy precedes the preview frame, whose title, facts, and history enter in sequence. Hover nudges are 180ms.

### State and Feedback

- **Error / Destructive:** `error-text` marks error copy and destructive actions, always with words. Per-file upload failures use the `feedback-error` block (error text, border, and background, 8px radius, 16px padding).
- **Load failure:** A failed read never renders as an empty state. `useRead` types its data only after the loading and failed states are handled. `Lookup` states loading, failure, and no match above a select. The options stay when a refresh of the same search fails; a failed new search leaves only the record already chosen, where the form keeps one. Ledgers, lookups, the admin setup counts, Society settings, and unavailable records show `LoadError`: the `feedback-error` block with what is missing and a Retry text action that reads "Retrying…" with `aria-busy` while it refetches.
- **Pending:** Every submit and destructive action is disabled while its request runs, sets `aria-busy`, and swaps its label for a present-progressive one ("Creating unit…"). When rows share a request, only the row that sent it changes its label.
- **Failed action:** `useAction` and `ActionButton` own the pending and failed states of every action except photo upload. The reason appears in an announced `feedback-error` block beside the control that sent the request. A confirmation stays open so it can be retried. While the User row that sent the request is not on screen, including while the list loads, `ActionFailure` announces the reason above the list and names the account.
- **Photo upload:** Upload and retry keep a state for each file. The file's row reads "Uploading…" with `aria-busy`, then shows the reason and a Retry button if the upload fails. An announced notice above the files names the file that failed.
- **Positive / Archived / Active:** Written as canonical text on the identity plate, the status badge, and in records. Confirmed creates use one `feedback-success` status ("North lift created as LFT-K4JJWD.") with the next actions beside it; ordinary navigation gets no confirmation. Warning and information palettes are available for future feedback blocks.
- **Overlays:** Credential dialogs are centered, white, 24px radius, 32px padding (24px by 16px on mobile), with the floating shadow over the 60% neutral-900 backdrop. The confirmation panel uses the same surface fixed at the bottom-right corner (full width minus 16px insets on mobile).
- **Operate motion:** The transitions.dev scale in `tokens.css` is unchanged. Dialogs scale from 96% while fading in over 250ms and close over 150ms; the mobile menu scales from 97% at its top-right trigger edge; scan results fade and rise 8px over 250ms, all on `cubic-bezier(0.22, 1, 0.36, 1)`. Control state transitions use the 160ms interaction token.
- **Reduced motion:** The app deliberately has no reduced-motion overrides; the one rule in the vendored `duna.css` targets `.button` and `.input` classes the app does not use. The reference guide recommends honoring reduced motion, so this is an open difference, recorded rather than resolved.
- **Headings:** Every route has one page-level H1. The Asset identity plate titles the Asset with an H1 on its detail and scan pages and an H2 when it sits under another page title.

## Do's and Don'ts

### Do:

- **Do** build hierarchy from size, tone, and 1px rules on white and Soft Panel surfaces, using only the named type styles at weights 400 and 500.
- **Do** use the dark pill for a section's one main action, the outlined pill for supporting actions, and underlined text for low-emphasis and destructive actions.
- **Do** assign radius by role: 0 navigation, pill buttons and badges, 8px inputs and windows, 16px cards and tiles, 24px dialogs and large panels.
- **Do** give identifiers `font-feature-settings: 'tnum', 'ss02'` instead of a monospace family.
- **Do** preserve canonical terms including Society, Member, Administrator, Resident, Technician, Unit, Asset, Asset Code, QR Token, and Archive.
- **Do** keep controls keyboard operable with the 2px Strong Edge outline at 3px offset and 44px minimum targets.
- **Do** stack grids and ledgers deliberately at the documented breakpoints and verify the full 320px width without horizontal overflow.
- **Do** keep QR marks square, high contrast, textually identified, and attached to the relevant Asset record.
- **Do** present Ticket status, assignment, actions, evidence, and immutable history as one accountable record with a stable reading order.

### Don't:

- **Don't** reintroduce the removed system: condensed display type, monospace labels, hard offset shadows, square buttons, or a marigold accent.
- **Don't** use Deep Plum or any feedback color as a button fill, a broad surface, or decoration.
- **Don't** add shadows to resting surfaces, or use gradients, glassmorphism, or background imagery in the product UI.
- **Don't** add bold (600+) weights; use the 500 weight for short emphasis only.
- **Don't** use a generic centered SaaS hero, feature-card grid, ornamental eyebrow, or decorative illustration in place of an implemented record form.
- **Don't** promote the landing page's synthetic Ticket preview, workflow tour, dark contrast panels, or section sequence into a system-wide layout requirement.
- **Don't** communicate error, archive, active, verified, or lifecycle state through color alone, or color the status badge by state.
- **Don't** visualize vendors, costs, PDFs, comments, richer uploads/media beyond Ticket completion photos, SLAs, notifications, analytics, integrations, or multi-Society administration as shipped behavior.
- **Don't** copy source branding, imagery, or copy from the design reference; ApartCheck keeps its own name and content.
- **Don't** remove semantic landmarks, labels, skip links, programmatic errors, expected dialog focus/Escape behavior, or the single-main-landmark contract for visual cleanliness.
