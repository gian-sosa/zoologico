# Navbar — scoped system documentation

## Scope and authority

Ordinary local extension of the confirmed green/lime system, not a replacement identity. The requested result is fixed navigation flush with the viewport top and spanning its full width, preserving existing destinations, CTA, logo and administrator-only controls.

Loaded the shipped documenter fallback definition at `.opencode/skills/impeccable/reference/degraded/documenter.md` and the full `reference/document.md`; applied its evidence-first documentation rules within the explicitly restricted write boundary. The fallback supplies role instructions, not a new identity. Reused the parent session's context result rather than rerunning it. No global design files, sidecar, source or assets were edited by this pass.

Checked `PRODUCT.md`, `DESIGN.md`, `.impeccable/surfaces/src-components-navbar-tsx.md`, `src/components/Navbar.tsx`, `src/components/Navbar.css`, `src/styles/fonts.css`, `src/index.css`, `src/app/RootLayout.tsx` and `src/pages/HomePage.css`. Sampled `src/components/Footer.tsx`, `src/pages/ClaimsPage.tsx` and `src/pages/TicketsPage.tsx` to distinguish remaining legacy styling. This is source/system reconciliation, not the independent finish review or a duplicate visual audit.

Rechecked after the finish review's two documentation-only corrections: reread `DESIGN.md`, the surface brief and `.impeccable/navbar-direction-contract.md`, plus navbar source/styles, shared font declarations and root layout. The implementation matches the previously checked source. The DESIGN frontmatter is unchanged from the initial documentation pass; the correction updates adoption/elevation/font/navigation prose, not palette, typography tokens, primitives or the visual identity. Both FORM statements now identify a local extension: concept-seed is not applicable and was not executed, rather than unavailable. No broader system replacement, legacy-page migration or sidecar repair occurred.

## Five-line system summary

1. Palette: opaque sign green (`#173f35`), lime (`#d7ef7e`), white, light green text (`#e0e9e3`) and green divider (`#6b8a7c`); hover colors match the existing documented palette.
2. Type: local Barlow for controls (600; desktop links 16px, mobile rows 18px), Barlow Semi Condensed for the two-line brand (600; 24px desktop, 22px below 1024px).
3. Contrast Rule: lime focus on green, green text on lime CTA; selection is locally restored. This records implementation, not a new contrast certification.
4. Hierarchy Rule: existing destination labels remain direct and semantic; no decorative labels, invented claims or new purchase flow.
5. Form/interaction: flat full-width band, thin rules, open rows and 6px controls; current-page indication, visible focus and reduced-motion support, without shadows, blur or entrance animation.

## Adopted in the navbar

- **Palette and material:** all seven navbar color variables equal the corresponding `DESIGN.md` colors. The former floating treatment is absent: `position: fixed; inset: 0 0 auto`, opaque green and a 1px bottom divider establish the continuous band. No shadow or backdrop filter is declared.
- **Typography loading:** `src/index.css` imports `src/styles/fonts.css`, which now owns all three local `@font-face` declarations with `font-display: swap`. `HomePage.css` no longer declares them. Direct internal-route loads therefore do not depend on visiting Home first. Shared availability does not switch the legacy global Fredoka/Nunito tokens to Barlow.
- **Shape and actions:** CTA and mobile toggle use the established 6px corner language. The original `/logo-zoo.png` remains unchanged, presented in a circular white logo frame; this is an asset treatment, not a pill-shaped navigation shell or a new system-wide shape rule. The existing SVG map-pin CTA remains “Planifica tu visita” and points to `/entradas`, not checkout.
- **Layout:** base bar plus divider measures 80px from 1024px and 72px below it. Horizontal padding is 32px, dropping to 20px below 640px. The navbar intentionally has no 1120px cap because the user requested full width. `RootLayout.tsx` reserves 72px/80px for non-home content; Home retains its existing hero reservation.
- **Responsive navigation:** inline destinations appear from 1024px. Below that, a 44px toggle controls a full-width, nonmodal disclosure with 58px minimum rows and its own scroll region bounded by `100dvh - 72px`. The CTA stays in the bar at 640–1023px and moves into the disclosure below 640px.
- **State and keyboard:** navigation is labelled; links expose `aria-current="page"`; toggle exposes `aria-expanded` and `aria-controls`. Escape closes and returns focus to the trigger when focus was inside the header. Route changes, same-route mobile link activation, outside pointer interaction and resizing to desktop close the menu. Local transitions last 180ms with ease-out and are removed for reduced motion. Text selection overrides the legacy global selection suppression within the navbar.
- **Scope/roles:** Inicio, Entradas, Explora and Blog remain. Explora includes map/croquis/fauna routes in its active match. Only `role === 'administrador'` adds Panel and logout controls. These UI conditions are not server authorization evidence.

## Local differences from generic system prose

These observed component details remain local variations against the generic home-derived paragraphs. The corrected Navigation paragraph records the navbar's behavior and measured bar sizes; it does not silently promote its dimensions to global tokens or authorize changes to other surfaces:

- Desktop links are underlined on hover/current state, not at rest as the general Links paragraph describes. Mobile current links are underlined; other rows use rule separation and hover background.
- Focus is 3px with a 4px offset, rather than the generic button paragraph's 5px offset. The lime CTA has 12px × 20px padding and a 12px icon gap, versus the home button's 12px × 22px and 20px gap. Navbar icons are 22px, versus the prose's 23px home icon treatment.
- Navigation uses a 1024px structural breakpoint and 640px gutter/CTA breakpoint rather than Home's 768px column breakpoint. Its full-width layout is surface-specific, not a replacement for the documented content container.

The palette, type families/weight, moderate controls, flat material and state/motion treatment follow the incumbent direction. The differences above are bounded implementation variations, not evidence that all component dimensions match the home primitives verbatim.

## Corrected status, remaining legacy surfaces and unresolved drift

- **Corrected:** `DESIGN.md:128` now includes `Navbar.tsx` / `Navbar.css` alongside Home as adopted surfaces and preserves the remaining legacy boundary. The initially reported obsolete navbar migration-status prose is resolved.
- **Corrected:** `DESIGN.md:158` identifies shared font declarations and their global import; `DESIGN.md:183` now describes the navbar as flat and opaque, without shadow or blur, matching the source.
- **Corrected:** `DESIGN.md:211–215` records fixed full-width geometry, measured 72px/80px heights, CTA placement, existing role-conditioned controls, current-page state, focus/Escape, scrolling, content offsets and the browser-only administrator fixture limitation. It separately leaves forms unmigrated. These are descriptions of the existing implementation, not new behavior requirements or authorization to change source.
- **Corrected:** FORM at `.impeccable/surfaces/src-components-navbar-tsx.md:23` and `.impeccable/navbar-direction-contract.md:16` consistently says local extension, not a new surface or identity, with concept-seed not applicable/not executed. No concept exploration or unavailable-tool claim remains in those statements.
- Footer still uses `font-heading`, old jungle colors and a cream pill CTA. Claims and ticket page samples retain old heading tokens, rounded containers and pill controls. `RootLayout.tsx` still applies the legacy `font-body`/background/foreground defaults outside locally migrated surfaces, and `src/index.css` still defines Fredoka/Nunito and the old palette. Forms, species pages, map and administration are not declared migrated by this work.
- **Unresolved, pre-existing:** the parent context command reported the DESIGN sidecar stale **before these navbar edits**. The narrow prose corrections do not repair that drift. `.impeccable/design.json` remains unchanged per the handoff; its navigation entry still says “pendiente de migración” and previews the old floating pill with shadow/blur (`:78–81`), so it is not synchronized with the corrected DESIGN prose or current navbar. This report does not regenerate the sidecar or treat that legacy preview as a normative new rule.

## Evidence and limits

- Read `.impeccable/review/navbar-checks.json`: all 11 records pass (public widths 320, 390, 640, 768, 1024, 1280, 1440 and 1600px; administrator fixtures at 390, 1024 and 1440px). Public records show top/left zero, viewport-width header, expected 72px/80px height, no horizontal overflow and no recorded runtime errors.
- Read `navbar-checks.cjs` to interpret the results: assertions cover fixed position after scroll, home heading clearance, public Panel absence, keyboard toggle/Escape/focus, outside click, same-route close, route/current state, desktop resize close, internal-route clearance, direct `/blog` font availability and short-height administrator menu scrolling/logout fixture invocation.
- Administrator checks substitute the auth module in the browser only. They do not verify real login/logout, membership, production permissions or backend security.
- Existing `navbar-*.png` captures are companion evidence for the separate finish reviewer; this pass did not re-audit their visual quality or generate imagery. No new raster assets or logo modifications were needed.
- Parent handoff reports `npm run build` passing and the changed-source detector returning `[]`; those commands were not rerun in this documentation-only pass. The inherited oxlint `setState-in-effect` warning remains at the navbar pathname effect. It is not canonized as a design rule or repaired outside scope.

Only `.impeccable/review/navbar-documentation.md` was written by this pass and its recheck. The finish review corrections were documentation-only, so the existing implementation evidence remains applicable; no fresh build/browser run is claimed. If later source changes are requested, recheck this report against the resulting source and evidence.
