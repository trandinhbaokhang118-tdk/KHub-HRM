# Public experience — 07/10/2026

## Implemented surfaces

`frontend/src/pages/Public.tsx` exports `PublicPage({ page })`, where page is `landing`, `contact`, `about` or `help`. Its CSS is imported by the component, and selectors stay under `public-*`. Root routing connects `/welcome`, `/contact`, `/about`, `/help` and the authentication paths.

Landing uses an asymmetrical editorial hero with an explicitly illustrative weekly schedule and the team's lazy Three.js/GSAP `SpatialCoffee`. Four features cover existing scheduling, employee/branch organization, task/leave workflows and basic payroll from approved work. No fabricated testimonials, usage metrics or completed face/liveness claims.

Contact creates a local plain-text inquiry draft. Download and clipboard actions do not call an API, send email, persist personal information in storage or claim delivery. Required fields use native form validation; local errors and action statuses are announced. Help explains invitation-based employee registration, administrator-issued owner activation and mediated password recovery.

## Design decisions

- Main tokens: ivory `#f5f1e8`, forest `#123c32`, muted `#5e6d65` (darkened for body contrast), warm amber `#d8ac64`. These are designed tokens, not palette measurements from a screenshot.
- Self-hosted Be Vietnam Pro for Vietnamese UI; Lora italic for editorial emphasis. Full Vietnamese NFC/NFD glyph coverage verified in font manifest.
- Semantics: CalendarDays scheduling; UsersRound team; ClipboardCheck task operations; HandCoins basic payroll; Building2 branches; ShieldCheck permission protection; MessageSquareText contact; LifeBuoy recovery help. Decorative icons are hidden from assistive technology.
- Buttons do not jump or scale on hover. Keyboard links/buttons retain a visible focus outline. Input focus uses border + subtle halo. Responsive mobile navigation exposes expanded state and controlled navigation ID.
- Mobile menu closes on Escape and returns keyboard focus to the menu toggle; the document listener is removed on close/unmount. This navigation is a disclosure, not a modal, so it does not trap focus.
- Schedule card moves once; the cup's continuous movement has its own pause control. Reduced-motion disables decorative motion without hiding content. Three.js failure uses the SVG fallback.

## Checks and limits

TypeScript check and ESLint passed after implementation. Genjutsu audit was executed over `frontend` (32 source files detected); this is a static heuristic audit, not browser or accessibility certification.

Computed WCAG relative-luminance ratios: forest on ivory 10.84:1, white on forest 12.22:1, muted `#5e6d65` on ivory 4.84:1, success text/background 7.01:1 and error text/background 6.45:1. These checks cover principal body and action colors; tiny decorative schedule/eyebrow labels are not a certification of every pair.

Scoped findings reviewed: inherited link/button transitions make the hover-no-transition findings false positives. Input outline is replaced by a visible border/halo; the non-interactive programmatically focusable main has no outline. Conditional menu icon swaps require no exit choreography. The dot-separated role labels describe the actual three-role model. Existing unrelated application findings remain outside this public-page task.

Browser verification of routing, widths, keyboard navigation, contact draft and loading fallback is delegated to the integrating root agent. Real mobile/device UAT remains separate from viewport emulation.
