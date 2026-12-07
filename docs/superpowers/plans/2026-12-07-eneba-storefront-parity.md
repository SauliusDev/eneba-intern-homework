# Eneba Storefront Parity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkboxes for tracking.

**Goal:** Match the supplied Eneba homepage screenshot and live reference, fill gaps in the demo’s components and inventory, keep the named campaigns inside the demo, and verify every in-scope storefront section and interaction with recorded evidence.

**Architecture:** Extend the existing React routes, shared cards and shelves, Go catalog, and transactional seed data. Use the supplied screenshot for the genre order and section contrast; use the live site for actual artwork, layout measurements, responsive behavior, and motion. Compare real pages in Chrome at matched viewport sizes.

**Tech Stack:** React, TypeScript, Vite, CSS, Go, Postgres, Chromium/Playwright, Railway.

**Spec:** `_workspace/Eneba Internship Assignment.pdf` sets the submission requirements. The user’s screenshot and feedback, `DESIGN.md`, and `PRODUCT.md` guide the visual work. Reference pages: `https://www.eneba.com/`, `/promo/eneba-advent-calendar`, and `/promo/warhammer-game-keys` on the same origin.

## Release status

- [x] Implement and review Tasks 1–5 and the backend-driven homepage work in Task 6. Desktop and mobile browser checks passed; official visual comparisons remain partial where reference captures were unavailable.
- [x] Deploy the reviewed build, verify that Railway serves all 150 bundled images, and confirm anonymous GitHub access.
- [x] Export the session conversation to Markdown and JSON.
- [ ] Verify a signed-in public Stripe Sandbox checkout through order history and demo-key delivery.
- [ ] Confirm the deployment meets the assignment’s free-tier wording. Observed usage fits the Free allowance; the Railway workspace is on Hobby.

## Global Constraints

- Keep the real buyer journey, Clerk, Stripe Sandbox, and Railway deployment. Campaign deals and keys are simulated.
- Preserve a curated demo catalog. Add relevant listings wherever a default public shelf, category, or campaign is blank or visibly underfilled. Show counts for actual demo listings, not Eneba inventory totals.
- Interpret the navigation feedback as making Advent Calendar and Dawn of War IV first-party demo routes. Leave official reviews, newsletter, social, and support destinations as official links.
- Match the user’s screenshot when it differs from the current live locale. Record differences due to catalog, locale, and signed-in state.
- Use existing UI primitives and browser tooling; add no runtime dependency.
- Use Railway for the storefront, Go API, Postgres, and static images. Keep artwork in `frontend/public` and serve it with the Railway build. Measure transferred image bytes and total Railway usage after adding artwork. Clerk and Stripe Sandbox remain the authentication and test-payment providers.

## Review Focus

1. Genre cards with sparse inventory: every tile has purchasable results and its count matches the destination.
2. Keyboard and reduced motion: shortcut focus highlights both icon and text, and cards remain usable without animation.
3. Direct entry and existing databases: campaign routes work on reload and the seeded Advent link updates in place.
4. Mobile and intermediate widths: horizontally scrolling rails do not create document overflow or strand touch users.
5. Campaign offers and checkout: calendar demo states do not misrepresent real promo codes, and adding a campaign offer uses the existing cart.
6. Sparse shelves and missing sections: verify the default view of every section, add representative content where needed, and confirm intentionally empty filter combinations still show a useful empty state.

## Files and responsibilities

| Files | Responsibility |
|---|---|
| `frontend/src/home.tsx`, `frontend/src/home.css` | Shortcut feedback, full-bleed bands, responsive genre directory |
| `server/catalog.go`, `server/main.go`, `server/seed.sql` | Genre filters and counts; sparse genre and campaign demo data |
| `frontend/src/api.ts`, `frontend/src/shop.tsx`, `frontend/src/main.tsx` | Genre response type, category routes and filtered results, campaign entry points |
| `frontend/src/campaign.tsx`, `frontend/src/home.css`, `server/home_links.go`, `server/seed.sql` | Advent and Dawn campaigns; local nav, banner, and upcoming card links |
| `frontend/public/eneba-home/`, `frontend/public/category-covers/` | Verified reference assets and source attribution |
| `_workspace/` or the approved OpenCode temp directory | Browser scripts, paired captures, and verification results |

## Verification coverage

Create a row for **each visible section** at desktop and mobile widths, including sections discovered while scrolling or opening controls. For each row record the matching reference and demo URL, screenshot pair, expected and actual interactions, inventory count where relevant, and a verdict: **matched**, **fixed and retested**, or **documented difference**. A missing component or an unexplained empty section is a failed check. Inspect the full pages rather than stopping after the first screen.

| Surface | Minimum coverage |
|---|---|
| Shared storefront | Header and responsive navigation, search and suggestions, footer groups, Trustpilot, and external resource links |
| Homepage | Every hero panel, shortcut rail, Direct Top Ups, Recommended for you, Top games, both gift-card sections, Upcoming games, Categories and its expanded state, plus any additional live-reference section relevant to the demo |
| Catalog and genre pages | Games, Gaming eCards, eGift Cards, Eneba Gift Cards, Software, DLCs, and every rendered genre tile. Compare breadcrumb, title, filters, sort, result counts, cards, pagination when present, and empty states |
| Campaign pages | Cheap Games, Mobile games, GTA VI, Advent Calendar, and Dawn of War IV. Check each hero, content or feature block, product shelf, and CTA. Exercise trailer, calendar doors, and in-page anchors where present |
| Purchase flow | Product details and seller offers for representative games, gift cards, software, DLC and top-ups; cart add/remove, checkout entry, and order flow when a test session is available |

Review any additional first-party storefront routes exposed by the public navigation or cards during this pass. Record intentional external destinations separately so a link check cannot count an external page as a local recreation.

### Task 1: Match the homepage shortcut states and section bands

**Interfaces:** Consumes the existing `LinkRail`, `Shelf` and `Promotions`. Produces full-bleed Upcoming games and Categories backgrounds with unchanged inner gutters and icon/text highlight behavior.

- [ ] Write browser assertions for Games, Gaming eCards, eGift Cards, and E-money: default label and icon are white, hovering or keyboard focusing changes both to the same reference highlight, leaving restores white, and `prefers-reduced-motion: reduce` disables the transition. Confirm the icon assertion uses computed color on the rendered icon or a pixel sample, not just the link’s color.
- [ ] Capture the live and demo at 1512px and 375px. Record section boundaries, rail inset, measured hover color and duration, and the screenshot’s separate shelf and directory color bands. Run the assertions on the current demo; expect the static white SVGs and uniform background to fail.
- [ ] In `home.tsx`, use the original shortcut SVG art as CSS masks painted with `currentColor`. In `home.css`, set hover/focus in the rail without layout movement. Give Upcoming games and Categories distinct viewport-wide bands, with a centered 1200px inner column and 20px minimum gutters. Use the provided screenshot for the shelf/directory contrast where the current live version differs.
- [ ] Rerun the browser checks plus banner hover/click, recommended-card reveal, and eGift carousel checks. Expect distinct background samples across the viewport, unchanged banner/card behavior, and no document overflow. Commit `Match homepage shortcut states and section bands`.

### Task 2: Recreate the seven-tile Categories directory

**Interfaces:** Add `GET /api/home/genres` returning `{ slug: string; label: string; count: number }[]`; add `genre` to `/api/products` and `/category/:slug` for storefront results. Keep `/api/home/categories` for product types.

- [ ] Write API/browser assertions for the initial order `Adventure, Indie, Simulation, Strategy, Action, RPG, FPS / TPS`, seven equal desktop tiles with count above icon and label below, matching route totals, and a working `Load more`. Verify an unsupported genre produces a 404 or the existing explicit not-found state, never an unfiltered catalog. Expect these checks to fail on current code.
- [ ] In `server/catalog.go`, define the genre-to-catalog mapping once and use it for both counts and catalog filtering. Map FPS / TPS to existing Shooter games. Audit seeded titles and fill sparse required genres with accurately classified titles or a small sample addition; only expose additional genres with demo inventory. Confirm pre-existing databases receive any data adjustment without changing existing offer IDs or prices.
- [ ] Extract official genre SVG URLs from the live tiles and expanded list; save their artwork locally and list their source in `frontend/public/eneba-home/SOURCES.md`. Rebuild the directory in `home.tsx`: 1200px track, 20px desktop gap, seven tiles around 154×140 CSS pixels, 40px icons, square corners, and centered outlined `Load more`. Match ordering and the section contrast from the screenshot. Use responsive wrapping or scrolling based on the live mobile layout.
- [ ] Rerun the tests against seeded Postgres and in Chrome at 1512px, 768px and 375px. Check direct entry on a category, filter/sort preservation, and count equality with the same `/api/products?type=game&genre=…` response. Commit `Recreate the homepage genre directory`.

### Task 3: Implement Advent Calendar and Dawn of War IV routes

**Interfaces:** Register `/promo/eneba-advent-calendar` and `/promo/warhammer-game-keys`. Use `CampaignShelf`, `ProductGrid`, and `/api/products` for offer lists. Header, Advent promo panel, and Dawn upcoming tile use relative destinations.

- [ ] Write browser assertions: header and hero links land on the same demo origin; both routes render on direct reload; Advent has 24 doors and an operable featured-day offer; opening and dismissing a door works with keyboard and returns focus; Dawn’s CTA reaches its product shelf and a listing reaches seller offers and cart. Run against the current demo; expect these to fail or redirect to Eneba.
- [ ] Capture the two live references at desktop and mobile. Record hero artwork, headings, background, section spacing, calendar door states, and Dawn CTA destination. Download only displayed campaign artwork, validate its type, and record sources.
- [ ] In `campaign.tsx`, implement an Advent hero (`Advent drops:`), six-column desktop calendar, simulated active-day deal, and the gift-card and under-€10 shelves. Use a stable demo day, labeled as a demo, so the page stays usable outside December; keep unavailable doors inactive. Match Dawn’s `Lead your armies` hero, product shelf, feature section, and related games. Add a small set of relevant Dawn listings only as needed and label the offers as samples.
- [ ] Register both routes in `main.tsx` and update the local entry points in `main.tsx`, `server/home_links.go`, and `server/seed.sql`. Extend the existing promotion upsert to update the Advent URL on databases already serving it.
- [ ] Rerun the browser assertions at 1512px and 375px. Verify unavailable calendar doors do not open, CTA anchors work, the drawer focuses and closes, and adding a Dawn sample updates the real cart. Commit `Add local Advent and Dawn of War campaigns`.

### Task 4: Close missing component and inventory gaps

**Interfaces:** Consumes the coverage inventory from the preceding tasks and the existing catalog, seed, product cards, and offer APIs. Produces a populated, clickable default state for each storefront section.

- [ ] Walk the verification matrix and record missing components, mismatched section structures, partial shelves, broken art, and zero-result entry points. Write browser assertions that fail for each confirmed gap. Include expected headings, default item counts, and CTA destinations.
- [ ] Reuse existing rails, cards, filters, and page sections where they fit. Add a focused component wherever a relevant reference section cannot be represented by the existing primitives. Verify its first render, controls, and mobile behavior in the actual route.
- [ ] For each confirmed inventory gap, seed the minimum number of correctly classified products needed to make the screen representative. Match genre, platform, region, and any campaign price constraint; use the correct title and artwork, and include at least one sample seller offer. Aim to fill the first desktop row on general product shelves where the reference does. For naturally narrow sections, such as a single featured daily offer, match the section’s intended item count. Never pad a shelf with unrelated items or make a GTA or Dawn offer appear redeemable.
- [ ] Rerun the targeted checks. For every added listing, verify it appears under the intended filter, its image loads, its details and seller offers open, and its offer can be added to the cart. Verify upgrades on an existing database preserve prior IDs and prices, and that genuine no-match search/filter states still render correctly. Commit `Fill storefront layout and catalog gaps`.

### Task 5: Section-by-section regression and production verification

**Interfaces:** Consumes Tasks 1–4; produces completed coverage rows, paired screenshots, a route/interaction checklist, and deployment smoke evidence.

- [ ] Capture reference/demo pairs at the same width, scroll position, and state. Compare masthead, posters, shortcuts, Direct Top Ups, Recommended, Top games, eGift brand slider, gift cards, Upcoming games, Categories, and footer. Record section x/width and key box sizes, background colors, plus motion targets/durations for banner hover/selection, shortcut highlight, card reveal, and carousel. Capture reduced-motion and 375px touch states. Fix discrepancies that are reproducible and within scope, then replay the failed checks.
- [ ] Complete the verification matrix for every listed surface and every additional first-party storefront route discovered. Verify direct deep links, nav, images, controls, product details, seller offers, cart, and the signed-out checkout redirect. Track auth/order routes separately from public visual parity. Do not mark a surface complete until every row has evidence and failed rows have been fixed and retested.
- [ ] Run `TEST_DATABASE_URL="postgres://$(whoami)@127.0.0.1:55432/eneba?sslmode=disable" go test -count=1 -race ./...`, `go vet ./...`, `npm --prefix frontend run build` with the existing Clerk publishable key, and `git diff --check`. Expected: all exit 0. Run the 21st review on changed UI files; fix verifiable regressions, and record any findings left open.
- [ ] Have a fresh reviewer check the completed diff against the screenshots and Review Focus, then rerun the affected checks after fixes.

### Task 6: Close the assignment submission gates

**Interfaces:** Consumes the storefront changes and verification evidence. Produces a checked list of the PDF’s seven app requirements, three technical requirements, and three mandatory deliverables.

- [ ] Audit each homepage block against the PDF’s backend-content rule. Record its endpoint and move remaining block-specific headings, rail items, artwork references, counts, and link destinations into the backend response. React owns layout, controls, and generic UI copy. Verify by changing an API fixture and asserting that the heading, icon and destination update without a frontend change; verify loading, error and empty responses also render correctly.
- [ ] Once authorized to deploy, confirm the public URL serves the intended commit. With an authorized test account, verify signup and sign-in, signed-out access restrictions on checkout and order history, and the purchase path from homepage or search through product, seller offer, cart, Stripe Sandbox payment, order history, and demo-key delivery. If public authentication is unavailable, record the blocker and keep this gate open. Automated fulfillment tests and `/api/checkout/config` are supporting evidence.
- [ ] Verify the GitHub link is readable by reviewers. Keep the repository private unless visibility changes are authorized; confirm reviewer invitations or access separately. Verify the Railway workspace is on a qualifying free tier and inspect actual app, Postgres, volume, and network usage. If it is not eligible, record the gap and agree on a qualifying deployment before submission.
- [ ] Export the full assignment conversation, including user prompts and assistant responses through completion, to Markdown or a reviewer-accessible chat link. Verify the delivered artifact opens independently of the local `_workspace` directory. Collect the three verified links or attachments for the registration-email reply and check the seven-day deadline using the assignment receipt date.
