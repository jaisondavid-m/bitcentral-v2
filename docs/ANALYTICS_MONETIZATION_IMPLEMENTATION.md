# Analytics and Monetization Implementation

## Status

This document records the initial admin analytics cleanup. The follow-up GA4/GTM audit and current AdSense loading behavior are documented in [Phase 2 Analytics and Monetization](./PHASE_2_ANALYTICS_MONETIZATION.md).

Source changes are complete for the admin analytics dashboard. GA4, Google Tag Manager, AdSense, and Search Console account configuration was not changed because account access is unavailable.

## Admin analytics behavior

The admin dashboard reports aggregate application database metrics. It is not a GA4 page traffic report and it does not report AdSense revenue.

- Registered accounts come from the `users` table.
- Active accounts today and over 30 days are derived from distinct audit log accounts and same-day `last_seen_at` data.
- Historical activity and logged-event counts come from `audit_logs`; the observed daily peak also considers `daily_active_user_stats`.
- Registration history uses recorded `users.created_at` values only.
- An empty, successfully queried interval may display zero. Missing database connections, query failures, or unavailable historical records are not replaced with estimates. The API responds with an unavailable status on required query failures, and the dashboard displays an explicit unavailable state.
- The displayed 30-day share is active accounts divided by registered accounts. It is not a retention metric. It is unavailable when the registered-account denominator is zero.
- Daily snapshot persistence is best effort. A failure is logged and does not replace query results with synthetic data.

The dashboard change does not add personal identifiers to analytics output. It returns aggregated counts only.

## Ad placements

No AdSense placements, slot IDs, or component dimensions changed during the initial analytics cleanup. That phase did not alter ad loading behavior. Phase 2 now defers the shared script and ad push until an eligible slot nears the viewport, while preserving the original placements and IDs. See the Phase 2 report for the full inventory and loading details.

The supplied AdSense export did not include a page URL dimension, so page-level revenue, page RPM, and revenue rankings remain unavailable. GA4 revenue must not be used as a substitute for AdSense earnings.

## Existing web analytics and unresolved account checks

The source inspection found both the Google Tag Manager container and direct GA4 configuration in [client/index.html](../client/index.html). The React route tree in [App.jsx](../client/src/layouts/App.jsx) does not contain explicit route-change page-view tracking. GA4 Enhanced Measurement or a GTM History Change trigger may already handle SPA navigation, but the account configuration could not be inspected. No tracking script was added or removed because changing ownership without that information could create missing or duplicate events.

### GA4 and GTM validation steps

1. In GTM, Preview the production container and identify whether the GA4 configuration tag or the direct `gtag` snippet owns page-view tracking.
2. Choose one owner for the GA4 configuration and one mechanism for SPA route changes. Do not enable both GA4 history-based page views and a GTM History Change page-view tag for the same navigation.
3. Use Tag Assistant and GA4 DebugView to check the initial page load and several client-side navigations. Each should produce exactly one `page_view`.
4. Ensure the reported page path omits query parameters unless a specific parameter is known to be non-sensitive and analytically necessary.
5. Normalize identifier-bearing paths such as `/student-report/:id` to a route template. Do not send student IDs, names, email addresses, register numbers, marks, or academic records to Google Analytics. Exclude admin paths from public page-performance comparisons.

Do not remove either source tag until the production container's current behavior has been confirmed.

## Reports needed for page-level revenue decisions

Export both sources for the same date range and property:

1. **GA4 Pages and screens:** Include page path and screen class, views, active users, sessions, views per session, average engagement time, engaged sessions or engagement rate, and relevant device category and traffic source dimensions. Do not include user-level identifiers.
2. **AdSense report:** Check whether the account's report builder offers a page URL dimension. If available, export page URL, estimated earnings, AdSense page views, ad impressions, clicks, and device category for the same dates. If URL-level reporting is not available, page-level revenue analysis cannot be completed from that account export.
3. **Optional Search Console report:** Export page-level clicks and impressions separately when organic search demand is part of the prioritization. Search Console data is not AdSense revenue.

Page RPM should be calculated as estimated earnings divided by page views, multiplied by 1,000. Impression RPM should use ad impressions as the denominator. Keep AdSense page views separate from GA4 views, and do not compare exports with different date ranges as if they were a matched page-level dataset.

Until URL-level AdSense data is available, all page revenue rankings and traffic-versus-revenue classifications remain pending. No new ad placements are recommended from the current aggregate export.

## Changed files

- [analytics_handler.go](../server/handlers/admin/analytics_handler.go): removed synthetic user, activity, chart, and request-count values; query failures now return an unavailable response and are logged.
- [analytics_handler_test.go](../server/handlers/admin/analytics_handler_test.go): verifies that an unconfigured database does not produce successful or fabricated analytics.
- [AdminAnalyticsSection.jsx](../client/src/components/admin/sections/AdminAnalyticsSection.jsx): removed display fallbacks, clarified metric labels, and added unavailable and no-history states.
- [README.md](../README.md): describes the database-backed admin analytics and links to this document.
- [.gitignore](../.gitignore): retained project rules and added missing standard exclusions for secrets, generated output, temporary files, tests, and agent tooling.

## Verification

Run the focused checks from the respective project directories:

```powershell
cd server
go test ./handlers/admin -run TestGetAnalyticsReturnsUnavailableWithoutDatabases
```

```powershell
cd client
npm run lint
npm run build
```

These checks validate source behavior only. They do not verify production GTM ownership, GA4 event counts, AdSense URL reporting availability, or live ad performance.
