# Phase 2 Analytics and Monetization

## Status and scope

Source changes are complete for the duplicate direct GA4 configuration and AdSense loading behavior. No Google account settings were changed. The live site still needs a deployment before the source changes take effect.

The work preserves all six ad slot IDs and their current placements. It does not add ad units, emit student data, or change login and student workflows.

## 1. GA4 and GTM audit

### Source and production observations

| Area | Finding |
|---|---|
| Direct GA4 | The deployed `client/index.html` contained two `gtag('config', 'G-2T1MX5SQRQ')` calls and two `gtag('js', ...)` commands. One redundant direct configuration was removed in source. One direct GA4 config remains. |
| GTM | The page loads container `GTM-TQDDS8JH`. The container's tags and triggers are account-side configuration and are not visible in this repository. |
| Browser observation | The live page's data layer contained `gtm.historyChange-v2` after an internal navigation. That proves GTM observes history changes, but does not prove a GA4 page-view tag fired for each route. |
| Measurement IDs | Browser events showed page-view request attempts for `G-2T1MX5SQRQ` and `G-SHQ3JPXP8L`. The browser reported those requests as `ERR_ABORTED`, so successful delivery and final event counts could not be verified. The two IDs may represent separate properties or tags; do not merge or remove either without account-owner confirmation. |
| React Router | `App.jsx` uses `useLocation()` for metadata and route access decisions. No explicit React Router `page_view` tracker was found. |
| Other analytics | The served HTML also included a Cloudflare Insights beacon. Its account configuration is outside the source tree. |

Two direct GA4 configurations for the same measurement ID were present in the deployed HTML, so duplicate initial page views were a confirmed risk. The source now has one direct GA4 configuration. The GTM container may still send page views, so exactly-once tracking is not yet verified.

### Why a React page-view tracker was not added

The account configuration could not be inspected. GTM already emits a history-change event, and GA4 Enhanced Measurement may also be configured to track browser history changes. Adding a React Router tracker now could create another page-view mechanism. The code therefore does not add a page-view effect until the account owner confirms which mechanism is authoritative.

### Manual GA4 and GTM verification

Perform these checks in GTM Preview, Tag Assistant, and GA4 DebugView after deploying the source change:

1. Confirm which GA4 measurement ID is the reporting property and whether both observed IDs are intentional.
2. On the initial page load, identify every GA4 configuration and page-view tag that fires. There should be one page view for the intended property.
3. In GA4 Admin, inspect Enhanced Measurement and determine whether browser-history page changes are enabled.
4. In GTM Preview, inspect `gtm.historyChange-v2` events and determine whether any tag sends `page_view` on those events.
5. Select exactly one SPA page-view mechanism: GA4 Enhanced Measurement history tracking, a GTM History Change page-view tag, or an application-level tracker. Do not enable more than one for the same property.
6. Navigate from `/` to `/features` without reloading. Confirm one page view for each route, and verify that `page_location` changes to the destination route. Repeat with browser back and forward.
7. Confirm that page paths omit query strings unless an approved, non-sensitive parameter is necessary. Normalize identifier-bearing paths such as `/student-report/:id`.
8. Exclude register numbers, student names, email addresses, marks, academic records, and other personal identifiers from all analytics parameters. Exclude admin routes from public page comparisons.

If an application-level tracker is later selected, disable automatic page views for that GA4 configuration and remove competing history-based page-view triggers first. The tracker should use `useLocation()`, send the initial route and subsequent route changes once, and send only a normalized path, safe page title, and canonical location without query parameters.

## 2. AdSense placement inventory

The following inventory is based on the client source. The current routes below are React routes where the components are mounted. Protected pages require an authenticated session to inspect in the live site.

| Slot ID | Component and routes | Visibility and loading | Repeat-request and layout assessment |
|---|---|---|---|
| `1739341970` | First desktop slot in `PageBottomAd`. Appears on every route listed below that renders `PageBottomAd`. | Desktop breakpoint is 1024px and above. Loaded only when the slot is within 300px of the viewport. The slot is reserved with a 250px minimum height. | Previously unmounted when switching to the mobile layout, so repeated viewport changes could recreate it. It now remains mounted while inactive and is not pushed until active. A new route mount can request a new impression, which is expected. |
| `4812373661` | Second desktop slot in `PageBottomAd`, beside `1739341970` on desktop routes. | Desktop breakpoint is 1024px and above. Same near-viewport loading and reserved dimensions as the first desktop slot. | Same viewport-switch behavior as the first desktop slot. The two desktop units are intentional separate placements. |
| `8057338318` | Mobile slot in `PageBottomAd`. Appears on the same routes as the desktop bottom slots. | Below 1024px, one bottom unit is shown. Loaded near the viewport and reserves 250px minimum height. | It now remains mounted while the desktop pair is active, preventing another push if the viewport switches back and forth during the same route. |
| `7753092731` | `DesktopSideAd`, normally supplied by `PageWithDesktopAd`. Routes: `/home`, `/dashboard`, `/support-dev`, `/rpsite`, `/profile`, `/pcdp`, `/mess`, `/faq`, `/leavedetails`, `/disclaimer`, `/developer`, `/contact`, `/terms`, `/faculty-directory`, `/about`, `/guides`, `/privacy-policy`, `/exam-hall`, `/exam-hall-manual`, `/exam-hall/members`, `/features`, and admin routes under `/admin/*`. `GuideDetail` also renders this slot in its sidebar with a 320px height. | Standard page wrapper is hidden below 1280px and only eligible at 1280px and above. `GuideDetail` overrides the hide class with `!block`; its sidebar can stack below the guide on narrow screens. The standard wrapper reserves a 240px width and a viewport-based maximum height. | The existing per-instance ref prevents duplicate pushes during rerenders. It is now requested when eligible and near the viewport. When AdSense reports unfilled, the component collapses, which can cause a small layout shift. |
| `1109848676` | `HomeAdCard` in the `/home` resource grid, inserted after the twelfth resource card when that many cards are present. | Visible on mobile and desktop. The card frame has fixed responsive heights. It is now requested only near the viewport. | A ref prevents rerender pushes. Navigating away and back creates a new route instance, which may request a new impression. The fixed card frame limits layout shift. |
| `1164626905` | `AdSenseUnit` below Logout in the mobile navigation drawer, available on authenticated routes using `ProtectedLayout`. | Mobile drawer only, after the user opens the menu. The wrapper reserves at least 220px. | Previously, closing and reopening the drawer unmounted and recreated the unit. It now remains mounted after the first open, offscreen, `aria-hidden`, and inert while closed. Reopening no longer initializes another ad for that drawer instance. |

`PageBottomAd` is used on `/`, `/about`, `/developer`, `/features`, `/faq`, `/contact`, `/privacy-policy`, `/terms`, `/disclaimer`, `/guides`, `/guides/:slug`, `/wifi-details`, `/home`, `/dashboard`, `/profile`, `/faculty-directory`, `/rpsite`, `/pcdp`, `/exam-hall`, `/exam-hall-manual`, `/exam-hall/members`, `/leavedetails`, `/mess`, `/support-dev`, and admin routes under `/admin/*`.

The drawer placement appears on protected routes: `/home`, `/faq-questions`, `/dashboard`, `/profile`, `/faculty-directory`, `/rpsite`, `/pcdp`, `/exam-hall`, `/exam-hall-manual`, `/exam-hall/members`, `/leavedetails`, `/mess`, `/support-dev`, and `/admin/*`.

## 3. Ad loading and layout work

- The AdSense library is no longer requested from the initial HTML. A shared loader injects it asynchronously once, when an eligible ad is within 300px of the viewport. Pages without a visible ad do not immediately request the AdSense script.
- `useAdSensePush` protects each mounted unit from repeated pushes and defers offscreen units with `IntersectionObserver`. Browsers without `IntersectionObserver` retain the short delayed push fallback.
- Responsive bottom slots remain mounted across breakpoint changes. Only active slots are eligible to load.
- The mobile drawer ad remains mounted after the first open, preventing a new request on each close and reopen.
- The side ad, bottom ad, home card, and drawer preserve their existing positions, IDs, labels, and reserved dimensions.
- The ad script remains asynchronous and does not block the initial render.
- Unfilled units can still collapse after the ad response, so a small layout shift remains possible. Preserving blank space after an unfilled response would change current layout behavior and was not done.
- No request-count, fill-rate, viewability, or revenue improvement is claimed without production measurement.

## 4. Revenue reporting requirements

The supplied AdSense CSV contains aggregate metrics but no page URL or ad-unit dimension. The current account's report-builder options could not be inspected, so URL, ad-unit, device, and country metric availability remains unverified.

In AdSense Reports, check whether the account offers the following dimensions and export separate reports for the same date range:

| Decision | Dimensions to request | Metrics |
|---|---|---|
| Earnings by URL and page RPM | Page URL or URL channel | Estimated earnings, AdSense page views, impressions |
| Impressions by URL | Page URL or URL channel | Impressions, ad requests, coverage if available |
| Performance by ad unit | Ad unit | Estimated earnings, impressions, clicks |
| Device-level revenue | Platform or device category | Estimated earnings, impressions, page views |
| Country-level revenue | Country | Estimated earnings, impressions, page views |

If URL reporting is not offered, ask the AdSense account owner whether URL channels can be created for non-sensitive, high-value route groups. Do not assume a new channel backfills historical data. Do not create channels for URLs containing student or account identifiers.

Calculate:

- Page RPM = estimated earnings / AdSense page views x 1,000.
- Impression RPM = estimated earnings / ad impressions x 1,000.

Use GA4 for traffic and engagement, and AdSense for earnings and ad impressions. Align the date range before joining reports by normalized page path. GA4 revenue is not a substitute for AdSense earnings. Until URL-level AdSense data is available, page-level revenue rankings and traffic-versus-revenue classifications remain pending.

## 5. Remaining manual account tasks

1. Deploy the source change that removes the duplicate direct GA4 config and makes AdSense loading on demand.
2. Confirm which of the two observed GA4 IDs is the canonical reporting property and whether the second property is intentional.
3. Use GTM Preview and GA4 DebugView to verify exactly one page view per route and determine whether Enhanced Measurement or GTM owns SPA tracking.
4. If neither mechanism tracks route changes, authorize one owner and then add the single `useLocation()` tracker described above.
5. Check the AdSense report builder for URL, ad-unit, platform, and country dimensions. Configure URL channels if needed and account-approved.
6. Export matched GA4 and AdSense reports. Recompute page rankings only from those measured exports.

## 6. Testing results

- Targeted ESLint on the changed ad and navigation components: passed.
- Client tests: passed, 3 tests.
- Production client build: passed. Vite reported the existing `auth.js` dynamic and static import chunking warning.
- Focused admin analytics Go test `go test ./handlers/admin -run TestGetAnalyticsReturnsUnavailableWithoutDatabases`: passed.
- Live-site inspection: confirmed the deployed duplicate source configuration and observed GTM history-change events. Browser measurement requests were aborted in the inspection environment, so successful GA4 receipt was not verified.

The production build validates compilation and bundling. It does not replace the required production GTM Preview, GA4 DebugView, or AdSense report checks.
