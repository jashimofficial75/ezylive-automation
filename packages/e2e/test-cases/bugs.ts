export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';
export type Kind = 'defect' | 'improvement';

export interface Bug {
  id: string;
  title: string;
  module: string;
  kind: Kind;
  severity: Severity;
  foundVia: 'static-review' | 'live-run';
  /** Numbered steps a reader can follow to see the issue for themselves. */
  stepsToReproduce: string[];
  expected: string;
  actual: string;
  /** Console/network/log evidence, or an honest "N/A" for static-review findings with no runtime to log. */
  devLogs: string;
  /** Repo-relative path (and line, if useful) for a static-review finding. */
  file?: string;
  /** Live URL this was reproduced against, if any (in place of `file` for live-run findings). */
  url?: string;
  /** Paths (relative to packages/e2e) to screenshots proving a live-run finding. */
  evidence?: string[];
  /** Path (relative to packages/e2e) to a captured console/network dev-log JSON file, if any. */
  devLogFile?: string;
}

// Populated by the defect-hunting pass (static code review + a local live run where possible) and
// consumed by scripts/build-report.ts -> scripts/notify-discord.ts (one Trello-card-style Discord
// embed per entry: module/URL, steps to reproduce, expected, actual, dev logs, evidence screenshot).
//
// 2026-11-11 pass: static review of all four apps (Docker was unavailable in that session, so the
// live-run half was skipped against the local stack; the framework and scripts are ready to run
// once a stack is up). LAND-006 was instead found by driving the live production site
// (ezylive.ai) directly with Playwright — no local stack needed for a public marketing page.
export const bugs: Bug[] = [
  {
    id: 'DASH-001',
    title:
      'Logout silently no-ops if /auth/logout errors (e.g. an already-expired session) — the stale display cookie and UI keep showing the user as signed in',
    module: 'dashboard/auth',
    kind: 'defect',
    severity: 'High',
    foundVia: 'static-review',
    file: 'apps/dashboard/app/components/providers/AuthProvider.tsx:145',
    stepsToReproduce: [
      'Sign in to the dashboard.',
      'Let the session idle-expire, or have it revoked server-side, while a dashboard tab stays open.',
      'Open the user menu and click "Sign out".',
    ],
    expected:
      'The auth cookie is cleared and the user is redirected to /login, regardless of whether the API call succeeds — matching the admin panel\'s try/finally behavior in AdminShell.signOut().',
    actual:
      "logout() awaits POST /auth/logout with no try/catch/finally; Header.tsx:63's click handler doesn't catch it either. When the API call throws (most concretely a 401 because the session already expired server-side), neither clearAuthCookie() nor router.push('/login') ever runs — the dropdown closes and nothing else visibly happens, while the stale ezylive-auth display cookie keeps rendering the user as signed in.",
    devLogs: 'Static code review finding — no runtime captured (not driven live).',
  },
  {
    id: 'LAND-001',
    title:
      'JSON-LD is built with unescaped JSON.stringify while admin-controlled plan/FAQ text flows into it — stored XSS risk on every page',
    module: 'landing/seo',
    kind: 'defect',
    severity: 'High',
    foundVia: 'static-review',
    file: 'apps/landing/src/layouts/BaseLayout.astro:108',
    stepsToReproduce: [
      "In the dashboard admin panel, set a plan's name/description (or FAQ copy) to a value containing `</script><script>...</script>`.",
      'Wait for the next landing build to pick up the new plan/FAQ data (softwareLd(plans) / faqLd(...) in src/lib/seo.ts).',
      'Load any page that renders JSON-LD — home, pricing, FAQ, or blog.',
    ],
    expected:
      'The admin-entered text is escaped before being embedded in the JSON-LD <script> tag, the same way special-ltd-deal.astro:54 already guards the identical risk with `.replace(/</g, "\\u003c")`.',
    actual:
      '`<script type="application/ld+json" set:html={JSON.stringify(obj)} />` embeds the object with no "<" escaping. The crafted value breaks out of the JSON-LD script tag and executes as a new inline script on every visitor\'s page.',
    devLogs:
      'Static code review finding — not exploited against production (would require writing a malicious plan/FAQ value via the real admin panel). No runtime logs captured.',
  },
  {
    id: 'API-001',
    title: 'recordingUploadThrottle is defined but never applied to the asset-upload route',
    module: 'api/studio',
    kind: 'defect',
    severity: 'Medium',
    foundVia: 'static-review',
    file: 'apps/api/start/limiter.ts:432',
    stepsToReproduce: [
      'As a signed-in host/co-host, call POST /studios/assets/upload repeatedly (more than ~20 times within 15 minutes).',
    ],
    expected:
      'Requests beyond the dedicated recordingUploadThrottle (20 req/15min, sized for multi-GB uploads) are rejected with 429.',
    actual:
      "The throttle is defined in limiter.ts but referenced nowhere else in the codebase. The route only inherits the route group's 60/min studioPublicThrottle (sized for cheap polling), allowing far more upload attempts than intended and driving excess storage/bandwidth cost.",
    devLogs: 'Static code review finding — confirmed via grep that the throttle has no other references. No runtime captured.',
  },
  {
    id: 'API-002',
    title: 'Twitch refresh-token rotation has a race across concurrent Go-Lives sharing one destination',
    module: 'api/destination',
    kind: 'defect',
    severity: 'Medium',
    foundVia: 'static-review',
    file: 'apps/api/app/Modules/Destination/destination_service.ts:751',
    stepsToReproduce: [
      'Attach the same Twitch channel/destination to two different studio rooms in one studio.',
      'Start a Go-Live on both rooms at close to the same time, so resolveTwitchRtmp runs concurrently for both.',
    ],
    expected:
      'Token refresh for a given destination is mutually exclusive (row lock or Redis mutex), so concurrent Go-Lives serialize instead of racing.',
    actual:
      'resolveTwitchRtmp reads the StudioDestination row unlocked, refreshes the single-use Twitch token, then saves — both calls can read the same stale refresh token; the second rotation is rejected by Twitch, leaving the destination with an invalid token pair until the host manually reconnects.',
    devLogs: 'Static code review finding — no runtime captured (would require two real Twitch-connected destinations to trigger).',
  },
  {
    id: 'STUDIO-001',
    title:
      'Host can disconnect from a live/recording session via the generic Control Bar button without the session being properly ended',
    module: 'studio/control-bar',
    kind: 'defect',
    severity: 'Medium',
    foundVia: 'static-review',
    file: 'apps/studio/app/studio/components/ControlBar/ControlBar.tsx:108',
    stepsToReproduce: [
      'As the host, go live with real destinations connected, with both local recording (default off) and cloud recording off.',
      "Click the Control Bar's red \"Leave studio\" button instead of the Header's dedicated \"End Stream\"/\"Stop recording\" button.",
    ],
    expected:
      "A confirmation dialog appears and the backend is told to stop the stream (roomData.status marked completed), the same as the Header's \"End Stream\" flow.",
    actual:
      'The shared leave/disconnect handler only warns if the local participant has their own local-recording tracks in progress (ownUpload != null) — no host-specific or isLive check. room.disconnect() fires immediately with zero confirmation; the backend is never notified, and the stream keeps broadcasting to real destinations unattended until the server-side 3-minute heartbeat timeout kicks in.',
    devLogs: 'Static code review finding — no runtime captured (would require a live LiveKit session with real destinations to observe end to end).',
  },
  {
    id: 'API-003',
    title: 'POST /billing/portal-session has no billingThrottle despite calling a live Stripe API on every hit',
    module: 'api/billing',
    kind: 'defect',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/api/app/Modules/Billing/routes.ts:41',
    stepsToReproduce: ['As a signed-in user, call POST /billing/portal-session repeatedly in a short window.'],
    expected: 'The route applies billingThrottle (10 req/15min), like change-plan/upgrade/cancel/resume/lifetime/confirm.',
    actual:
      'The route only inherits group-level auth with no billingThrottle, despite calling createBillingPortalSession (a live Stripe API call) on every hit — a compromised session could hammer it with no rate limit.',
    devLogs: 'Static code review finding — no runtime captured.',
  },
  {
    id: 'API-004',
    title: "Host-side OAuth initiate validator's redirectTo has no maxLength (guest equivalent caps at 2000 chars)",
    module: 'api/destination',
    kind: 'defect',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/api/app/Modules/Destination/destination_validator.ts:16',
    stepsToReproduce: ['Submit the host OAuth-initiate request with an extremely long redirectTo value.'],
    expected: 'The validator rejects an oversized redirectTo, like the guest-side validator does (2000-char cap).',
    actual:
      'No cap exists on the host-side validator. Not an open-redirect (still validated against an allowlisted origin server-side), but an oversized value can be embedded in the encrypted OAuth state blob, risking provider URL-length limits.',
    devLogs: 'Static code review finding — no runtime captured.',
  },
  {
    id: 'API-005',
    title: 'Signup password policy requires no symbol/entropy, only length + 1 letter + 1 digit',
    module: 'api/auth',
    kind: 'defect',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/api/app/Modules/Auth/auth_validator.ts:34',
    stepsToReproduce: ["Sign up with a password like 'aaaaaaa1' (8 chars, 1 letter, 1 digit, no symbol)."],
    expected: 'Team to confirm whether a symbol/entropy requirement is intended, or whether length-only is deliberate.',
    actual: '8-128 chars, >=1 letter, >=1 digit only — accepted as-is, no symbol requirement.',
    devLogs:
      'Static code review finding, flagged as debatable (NIST guidance favors length over complexity) — for the team to confirm intent rather than treat as a confirmed defect.',
  },
  {
    id: 'API-006',
    title: 'planSlug/couponCode/inviteToken have no maxLength on the signup validators',
    module: 'api/auth',
    kind: 'defect',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/api/app/Modules/Auth/auth_validator.ts:75',
    stepsToReproduce: ['Submit a signup request with an extremely long planSlug, couponCode, or inviteToken value.'],
    expected: 'These fields are capped like sibling string fields in the same validator.',
    actual:
      'No explicit maxLength. Bounded in practice by the global body-size limit and couponCode being sliced to 50 chars before DB insert, so real-world impact is low — still inconsistent with the rest of the validator.',
    devLogs: 'Static code review finding — no runtime captured.',
  },
  {
    id: 'LAND-006',
    title:
      'Site-wide: a stale ghost overlay of the previous section stays stuck below the sticky header after scrolling, on every page type tested (12/12)',
    module: 'landing/shared-layout',
    kind: 'defect',
    severity: 'High',
    foundVia: 'live-run',
    url: 'https://ezylive.ai/',
    evidence: [
      'reports/evidence/LAND-006-home-ghost-overlay.png',
      'reports/evidence/LAND-006-06-features-ghost.png',
      'reports/evidence/LAND-006-07-compare-ghost.png',
      'reports/evidence/LAND-006-08-terms-ghost.png',
      'reports/evidence/LAND-006-09-wheel-scroll-proof.png',
    ],
    devLogFile: 'reports/evidence/LAND-006-sitewide-sweep.json',
    stepsToReproduce: [
      'Open any page on https://ezylive.ai/ in a fresh browser tab — no login required (reproduced on /, /features, /use-cases(+detail), /compare(+detail), /blog(+detail), /special-ltd-deal, /privacy, /terms, /refund — 12/12 pages checked).',
      'Scroll down normally (confirmed with both instant jumps and real page.mouse.wheel() input, i.e. actual trackpad/wheel-style scrolling, not just a synthetic test artifact).',
      'Watch the strip directly below the sticky header as you pass a section boundary — roughly every 800-1600px of scroll produces at least one occurrence.',
      'The overlay does not clear on its own (confirmed pixel-identical after a 4s settle and a 1px scroll nudge); it only clears once you scroll past the next section boundary, where a new one can then appear.',
    ],
    expected: 'A clean transition between sections while scrolling, with no leftover content from a previous section, on every page.',
    actual:
      'A semi-transparent duplicate of whatever was in that header-adjacent band from the previous scroll position stays frozen there, overlapping the current section\'s content — observed on every single page type checked (12/12), including plain-text pages like /terms and /privacy that have no dark "demo mockup" imagery and no .reveal-animated elements at all. This rules out the two most obvious hypotheses: it is not specific to the dark studio-demo mockups (home/features screenshots in the evidence show mockup content ghosted, but terms/privacy show plain paragraph text ghosted instead), and it is not the .reveal/IntersectionObserver reveal-on-scroll script in BaseLayout.astro:119-137 (that script only targets 2 elements, both on the home page, yet the bug reproduces on pages that never reference .reveal at all). The common factor across every affected page is apps/landing/src/layouts/BaseLayout.astro\'s shared <Header /> (sticky nav) rendered alongside <ClientRouter /> (Astro\'s View Transitions integration) — the most likely implicated code, though the exact mechanism (a stale GPU compositor layer from the sticky header\'s repaint, most likely) would need a repaint/layer trace to confirm definitively. Reproduced identically across 4 independent conditions: headless Chromium, headed Chromium on a real display, instant programmatic scrolling, and real wheel-event scrolling — and with zero console errors, zero page errors, and zero failed/4xx/5xx network requests on any of the 12 pages (see devLogFile), which rules out a JS exception or a failed request as the cause.',
    devLogs:
      'Full 12-page sweep captured in LAND-006-sitewide-sweep.json: per-page scroll height, every scroll position the ghost was observed at, and console/network results (0 console messages, 0 page errors, 0 failed requests, 0 4xx/5xx responses — on all 12 pages). Also includes the real-wheel-scroll control test (page.mouse.wheel x40) that still reproduced the bug, ruling out "only happens with synthetic instant scrollTo jumps".',
  },
  {
    id: 'LAND-002',
    title: "Dead CampaignDeal.path/safePath parsing contradicts apps/landing/CLAUDE.md's documented CTA behavior",
    module: 'landing/deals',
    kind: 'defect',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/landing/src/lib/deals-core.ts:48',
    stepsToReproduce: [
      'Read parseCampaign() in deals-core.ts (computes path: safePath(d.url, slug) for every deal).',
      'Grep the codebase for any reader of CampaignDeal.path.',
      'Compare cta() (always builds a fixed /signup?deal=<slug> URL) against CLAUDE.md line 94 ("Tier CTAs -> ${APP_URL}${deal.url}").',
    ],
    expected: 'The documented CTA behavior (CLAUDE.md) matches what the code actually does.',
    actual:
      'cta() never reads the parsed path field — current behavior is probably intentional (a comment explains the /signup?deal= design), but the unused field and stale doc risk a future "fix" that silently changes CTA behavior.',
    devLogs: 'Static code review / documentation-vs-code mismatch — no runtime involved.',
  },
  {
    id: 'LAND-003',
    title: 'check-links.mjs (the build gate) never validates OG/Twitter image URLs, only href/src',
    module: 'landing/build-gate',
    kind: 'defect',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/landing/scripts/check-links.mjs:54',
    stepsToReproduce: ['Publish a page whose per-page OG image is missing or misnamed (e.g. a new blog post).', 'Run `pnpm --filter ezylive-landing run build`.'],
    expected: 'The build gate fails when a page\'s OG/Twitter image is missing.',
    actual:
      'The link-checker regex only matches href/src, not `<meta content="...">` (og:image / twitter:image). The required-files check only verifies one fixed image (/og/home.png), not each page\'s own per-page OG image — a broken image ships to production undetected, breaking social-share previews.',
    devLogs: 'Static code review finding — no runtime captured.',
  },
  {
    id: 'LAND-004',
    title:
      'Client-side live-data fetches (/api/plans, /api/deals/campaign) have no timeout, unlike their build-time equivalents',
    module: 'landing/live-data',
    kind: 'defect',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/landing/src/scripts/live.ts:23',
    stepsToReproduce: ['Simulate a slow/hanging response from /api/plans or /api/deals/campaign in the browser (e.g. network throttling to a stalled connection).'],
    expected: 'The fetch aborts after a bounded timeout (5s, matching the build-time fetch) and falls back to build-time content.',
    actual:
      'Both browser fetches are wrapped in .catch(() => null) so nothing throws, but neither sets an AbortSignal.timeout like the 5s-timeout build-time fetches in src/lib/plans.ts/campaign.ts do — a connection that hangs rather than fails outright can stall far longer than the 60s cache TTL implies before falling back.',
    devLogs: 'Static code review finding — no runtime captured.',
  },
  {
    id: 'LAND-005',
    title: 'A few computed live facts (lifetime prices, lowest:nobrand, lowest:rtmp) are never rendered anywhere',
    module: 'landing/live-facts',
    kind: 'defect',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/landing/src/lib/live-facts.ts:52',
    stepsToReproduce: [
      'Grep src/pages, src/components, and src/data for consumers of price:<slug>:lifetime, lifetime:list, lowest:nobrand, and lowest:rtmp.',
    ],
    expected: "Every computed fact in live-facts.ts has a renderer, per the file's own invariant.",
    actual: 'These four keys are computed by computeFacts() but have no <Live k="..."> consumer anywhere in the codebase.',
    devLogs: 'Static code review finding — dead-code finding, not user-visible. No runtime captured.',
  },

  // Improvement scan (2026-11-11) — not defects: things that already work but could be better.
  {
    id: 'DASH-IMP-001',
    title: 'Zero automated test coverage anywhere in apps/dashboard',
    module: 'dashboard/testing',
    kind: 'improvement',
    severity: 'Medium',
    foundVia: 'static-review',
    file: 'apps/dashboard/package.json',
    stepsToReproduce: [
      'Check apps/dashboard/package.json for a test script.',
      'Search the repo for *.test.*/*.spec.* files under apps/dashboard.',
    ],
    expected:
      'At least the auth flows (signup\'s 3 payment branches, coupon logic, 3DS, card-less email verification) and the middleware auth gate have automated coverage, since they guard every protected route.',
    actual:
      "No test script and no test files exist anywhere in apps/dashboard. Suggested starting points: app/(auth)/signup/offer.ts (pure logic, easy to unit test) and middleware.ts/proxy.ts (guards every protected route and the admin elevation flow).",
    devLogs: 'N/A — improvement suggestion from code review, not a runtime defect.',
  },
  {
    id: 'DASH-IMP-002',
    title: 'Repeated manual fetch/loading/error boilerplate instead of the existing React Query setup',
    module: 'dashboard/data-fetching',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/dashboard/app/(dashboard)/destinations/page.tsx:92',
    stepsToReproduce: [
      'Compare destinations/page.tsx:92-125, team/page.tsx:19-59, analytics/page.tsx, recordings/page.tsx, RecordingSessions.tsx, and RecordingsTrash.tsx.',
    ],
    expected:
      'A shared useApiQuery hook (or consistent use of the existing lib/query-client.ts + QueryProvider) handles loading/error/retry/caching once.',
    actual:
      'Each page hand-rolls the same useState(loading/error/data) + useCallback fetcher + useEffect pattern; only ~3 components actually use useQuery/useMutation despite the React Query setup already existing in the app.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'DASH-IMP-003',
    title: 'destinations/page.tsx is a 660-line single component doing too much',
    module: 'dashboard/destinations',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/dashboard/app/(dashboard)/destinations/page.tsx',
    stepsToReproduce: [
      'Open destinations/page.tsx and note it mixes data fetching, OAuth callback handling, a 4-state modal wizard, and Facebook profile-warning copy in one file.',
    ],
    expected: 'The modal views (facebook-choices, facebook-profile-warning, custom-rtmp) are split into their own components.',
    actual: '660 lines in a single component — harder to test, and a larger re-render surface when destinations state changes.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'DASH-IMP-004',
    title: 'Admin shell may flash before the auth check resolves',
    module: 'dashboard/admin',
    kind: 'improvement',
    severity: 'Medium',
    foundVia: 'static-review',
    file: 'apps/dashboard/app/admin/AdminShell.tsx',
    stepsToReproduce: [
      'Review app/admin/layout.tsx (presentation-only by design, relies on the backend geo-fence/role check) and AdminShell.tsx for a loading/redirect guard during the window between mount and the first session check.',
    ],
    expected: 'No admin shell content renders before the session check resolves, even briefly.',
    actual:
      'No explicit loading/redirect guard was found protecting that window — worth confirming there is no content flash before the API 403s an unauthorized session.',
    devLogs: 'N/A — improvement suggestion, not independently confirmed live (flagged for follow-up verification).',
  },
  {
    id: 'DASH-IMP-005',
    title: 'broadcasts/page.tsx and clips/page.tsx are unlinked placeholder stubs shipping as live routes',
    module: 'dashboard/placeholder-pages',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/dashboard/app/(dashboard)/broadcasts/page.tsx',
    stepsToReproduce: ['Navigate to /broadcasts or /clips as a signed-in user.'],
    expected: 'A "Coming soon" state consistent with the pattern already used in plan-helpers.ts/destination gating.',
    actual:
      'Both are static "Manage your..." stubs per CLAUDE.md\'s "Not Yet Built" list, but are live routes today with no indication they are unfinished.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'STUDIO-IMP-001',
    title: 'No unit tests for the host-detection / stage-sync trust logic',
    module: 'studio/testing',
    kind: 'improvement',
    severity: 'Medium',
    foundVia: 'static-review',
    file: 'apps/studio/lib/flexible-stage/hooks/useHostDetection.ts',
    stepsToReproduce: [
      'Check for spec files alongside useHostDetection.ts and useStageManager.ts (708 lines) — note stageSync.ts and useStageStore.ts do have dedicated specs.',
    ],
    expected:
      'The actual trust boundary (who the UI treats as host, and how synced state is applied) has unit test coverage, since a regression here (e.g. forged metadata being accepted) would be silent and security-relevant.',
    actual: 'useHostDetection/useHostInfo and useStageManager have no spec files.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'STUDIO-IMP-002',
    title: '172 inline icon components duplicated near-verbatim across 27 files',
    module: 'studio/components',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/studio/app/studio/components/RightPanel/RightPanel.tsx',
    stepsToReproduce: ['Grep for inline `function XIcon()` SVG definitions across app/studio/components/.'],
    expected: 'A shared lib/components/icons/ module most icons are imported from.',
    actual:
      'Icons like EyeIcon, TrashIcon, PencilIcon, and KebabIcon recur near-verbatim across many files (RightPanel.tsx, Header.tsx, ControlBar.tsx, etc.), with no shared module.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'STUDIO-IMP-003',
    title: 'RightPanel.tsx is a 2,898-line god-file with zero test coverage',
    module: 'studio/components',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/studio/app/studio/components/RightPanel/RightPanel.tsx',
    stepsToReproduce: [
      'Open RightPanel.tsx and note it inlines CommentsTab, BannersTab, QrCodeTab, and a dozen icon helpers, unlike RecordingTab/ClipsTab which were already split out.',
    ],
    expected: 'The remaining tabs are split into their own files, matching the RecordingTab/ClipsTab precedent.',
    actual: '2,898 lines in one file — the most complex component in app/studio/components, untested.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'STUDIO-IMP-004',
    title: 'Header.tsx is a 1,533-line god-file mixing several responsibilities',
    module: 'studio/components',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/studio/app/studio/components/Header/Header.tsx',
    stepsToReproduce: ['Open Header.tsx and note it mixes session-state, Go Live/Record flows, and modal triggers in one file.'],
    expected: "Split by responsibility, the same way RightPanel's tabs should be.",
    actual: 'Second-largest component in the app, untested.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'STUDIO-IMP-005',
    title: 'useLayoutCalculator pure logic is untested despite real branching complexity',
    module: 'studio/layout',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/studio/lib/flexible-stage/hooks/useLayoutCalculator.ts',
    stepsToReproduce: [
      'Open useLayoutCalculator.ts (264 lines, pure CSS-grid math — grid/spotlight/pip/side-by-side sizing, last-row centering formulas) and check for a spec file.',
    ],
    expected:
      'Given it has no React dependency, it is cheap to unit test directly and should have coverage for its branching complexity (thumbnail count buckets, layout mode combinations).',
    actual: 'No spec file, like most of lib/flexible-stage/hooks/.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'API-IMP-001',
    title: 'Studio module has outgrown a single module (12.7k lines)',
    module: 'api/studio',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/api/app/Modules/Studio/studio_service.ts',
    stepsToReproduce: [
      'Check line counts: apps/api/app/Modules/Studio/ totals 12.7k lines; studio_service.ts alone is 3,370 lines, studio_controller.ts 1,693.',
    ],
    expected:
      'Settings persistence, streaming, recording, invites, and asset management are split into sub-services/sub-modules (already partially done for recording/stream-limits).',
    actual: "Several times larger than any other module's service/controller — a maintainability risk for onboarding new contributors.",
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'API-IMP-002',
    title: 'Duplicated owner/admin role-check boilerplate across 6 controllers',
    module: 'api/auth',
    kind: 'improvement',
    severity: 'Medium',
    foundVia: 'static-review',
    file: 'apps/api/app/Modules/Billing/billing_controller.ts',
    stepsToReproduce: [
      "Grep for the pattern `if (!userContext || (userContext.role !== 'admin' && userContext.role !== 'owner'))` and its BILLING_ADMIN_ROLES.includes(...) sibling across Billing, Destination, Studio, StudioLayout, Deal, and Team controllers.",
    ],
    expected: 'A shared guard helper, e.g. requireOwnerOrAdmin(userContext) in app/services/, used everywhere instead.',
    actual:
      "The same role-check pattern is repeated dozens of times across 6 controllers — given CLAUDE.md's mandatory authorization rules, a missed update across all copies if the role set ever changes is a real correctness risk, not just duplication.",
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'API-IMP-003',
    title: 'Deal module (real revenue path) lacks a happy-path functional test',
    module: 'api/deal',
    kind: 'improvement',
    severity: 'Medium',
    foundVia: 'static-review',
    file: 'apps/api/app/Modules/Deal/',
    stepsToReproduce: [
      'Check apps/api/tests/ for Deal module coverage: only tests/unit/deal_rewardful.spec.ts, plus incidental coverage via zz_attack_billing.spec.ts and admin.spec.ts.',
    ],
    expected:
      'A tests/functional/deal.spec.ts exercising the normal public checkout -> redemption flow end to end, given this module handles real revenue (checkout, redemption codes, Rewardful tracking).',
    actual: 'No such functional test exists.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'API-IMP-004',
    title: 'Sequential await loop for RTMP URL validation serializes save latency',
    module: 'api/studio',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/api/app/Modules/Studio/studio_controller.ts',
    stepsToReproduce: [
      "Open checkDestinationTargets() in studio_controller.ts and note the for...of loop awaiting assertPublicRtmpUrl(d.rtmpUrl) one destination at a time.",
    ],
    expected: 'Promise.all runs the DNS/SSRF validation for all destinations concurrently, with no behavior change.',
    actual: 'Saving a room with multiple custom RTMP destinations pays that validation latency serially.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'LAND-IMP-001',
    title: 'No test tooling existed for the landing site before this framework',
    module: 'landing/testing',
    kind: 'improvement',
    severity: 'Medium',
    foundVia: 'static-review',
    file: 'apps/landing',
    stepsToReproduce: [
      'Check for Playwright/Vitest config or test files anywhere in apps/landing before packages/e2e existed — only scripts/check-links.mjs (link/anchor/sitemap integrity) ran inside astro build.',
    ],
    expected:
      'A cheap smoke test hitting /, /pricing, and /compare/[slug] — asserts the page loads, one <h1> exists, and the pricing live facts actually populate.',
    actual:
      "Before this pass, nothing caught a live-pricing or visual regression on the marketing site — which is exactly how LAND-006 (the home-page ghost overlay) went unnoticed. packages/e2e/tests/landing/pricing.spec.ts now covers part of this gap.",
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'LAND-IMP-002',
    title: 'Landing deploy workflow skips typecheck and lint before shipping to production',
    module: 'landing/ci',
    kind: 'improvement',
    severity: 'Medium',
    foundVia: 'static-review',
    file: '.github/workflows/ezylive-landing-deploy.yml',
    stepsToReproduce: ['Read ezylive-landing-deploy.yml — the build step only runs `pnpm --filter ezylive-landing run build` (astro build + check-links).'],
    expected: 'An `astro check` step (the package already defines a check/typecheck script) runs before deploy.',
    actual: 'A type error in .astro/.ts files can ship straight to production — nothing in CI catches it.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'LAND-IMP-003',
    title: 'No automated accessibility check despite documented a11y rules',
    module: 'landing/a11y',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/landing/CLAUDE.md',
    stepsToReproduce: [
      'CLAUDE.md mandates one <h1>, labelled landmarks, visible focus, aria-hidden on decorative SVG, and prefers-reduced-motion — check for any automated enforcement of these.',
    ],
    expected: 'An axe-core or Lighthouse-CI pass over 3-4 key pages (in e2e-tests.yml or a landing-specific job).',
    actual: 'Currently enforced only by eyeballing PRs.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'LAND-IMP-004',
    title: 'Page-specific CSS for one component ships globally on every page',
    module: 'landing/css',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/landing/src/styles/global.css:784',
    stepsToReproduce: ['Grep for .frame/.frame-bar/.frame-url/.frame-body usage — only src/components/Shot.astro references them.'],
    expected: 'These ~70 lines (incl. mobile overrides) live in a scoped <style> block inside Shot.astro instead.',
    actual: 'They ship in the global stylesheet on every page, including blog posts, legal pages, and the 404 page that never render a screenshot.',
    devLogs: 'N/A — improvement suggestion.',
  },
  {
    id: 'LAND-IMP-005',
    title: 'StudioMock.astro is an 837-line outlier likely duplicating markup other mocks share',
    module: 'landing/components',
    kind: 'improvement',
    severity: 'Low',
    foundVia: 'static-review',
    file: 'apps/landing/src/components/mock/StudioMock.astro',
    stepsToReproduce: [
      'Compare file sizes under src/components/mock/ — the next largest is 222 lines.',
      'Check whether DestinationsMock.astro, AnalyticsMock.astro, and LayoutsMock.astro duplicate markup that Tile.astro/Platform.astro already cover (some mocks already factor shared bits into those; these three do not import Tile at all).',
    ],
    expected: 'Shared panel/badge markup factored into Tile.astro/Platform.astro, consistent with other mocks.',
    actual: '837 lines, by far the largest component in the app, with likely duplicated markup.',
    devLogs: 'N/A — improvement suggestion.',
  },
];
