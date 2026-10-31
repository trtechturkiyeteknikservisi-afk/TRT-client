# Service areas SEO verification — 30 October 2026

## Current public deployment

Read-only HTTP checks returned 404 for `https://www.trtservis.com/tr/hizmet-bolgelerimiz` and the equivalent non-www URL. The published sitemap responded 200 but did not contain the service-areas route. The public robots file allows crawling `/`. These results describe the deployment observed during this review, not Google indexing status. The local changes have not been deployed.

## Local production-build checks

- Arabic, Turkish and English localized URLs return 200 with all 81 published province cards present in initial HTML, before browser JavaScript. A disposable fixture publishes all 17 Bursa districts to prove that names after the eighth district also exist in initial HTML. It does not publish prototype districts in real stored content.
- Canonical, all language alternates and x-default resolve to the intended localized URLs. `Service.areaServed` matches the 81 visible provinces and the fixture's published district names.
- The sitemap contains the three localized routes. Home-page links are present in server HTML. The internal Turkish route permanently redirects to the localized public route with 301.
- An unauthenticated cache refresh returns 401. Authorized content save followed by cache invalidation makes the new heading visible immediately.
- During a simulated API outage, warm and expired cached content remains available with HTTP 200. After explicit cache expiry with no successful content available, Googlebot, Bingbot and normal browser requests each return 500. The outage does not replace saved content with defaults or publish an empty 200/noindex page. Recovery returns 200.
- Browser QA confirmed expanding/collapsing districts and searching for Yenişehir, a district after the first eight names; the matching province and district remain visible.

The frontend build and TypeScript check passed using one worker and the existing cached Almarai font assets because Google Fonts DNS was unavailable locally. The temporary memory settings and offline font hook are QA-only and are not part of deployment configuration.

## Interpretation

This verifies technical discoverability, not a ranking increase or confirmed Google indexing. After deployment, verify the actual public URLs again, submit the sitemap and inspect the localized pages in Search Console. Compare impressions/clicks over time. Keep coverage claims factual and add useful, original regional information rather than repetitive city pages.

Google references: [lazy-loaded content](https://developers.google.com/search/docs/crawling-indexing/javascript/lazy-loading), [structured-data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies), [localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions).
