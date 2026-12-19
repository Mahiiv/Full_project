# Aura Engine · AI collaboration record

Codex worked from one project brief and a follow-up to start work. The excerpts below preserve the technical wording while omitting identifying information. No external client data was used.

## 1. Pagination and search

> You MUST implement a 500ms debounce so it doesn't make an API call for every single keystroke.

The search field maintains its immediate display value separately from the applied filter. A timer resets on each change. An AbortController cancels stale fetches. A browser test types a multiword search from page two and counts the search requests. One request was observed and pagination returned to the first page.

## 2. Aggregation

> Do NOT fetch all 50,000 records to calculate totals in JavaScript.

> This route must use $group, $match, and $project to return the data exactly as the Frontend needs it for their charts (e.g., grouping by category and summing the price * stockQuantity to get total valuation).

The design groups by category then rolls up the category totals. Currency is rounded to cents before multiplying by stock. A separate indexed query returns ten priority rows. A fresh-query switch distinguishes pipeline timing from a cache hit. The Postman collection checks that category totals match the reported portfolio total.

## 3. Validation and export

> A product's price cannot be lower than its cost. stockQuantity cannot be negative.

The same Zod payload schema protects creation and updates. Negative quantities and below-cost prices were tested on both routes. Export reuses the server query filters and sort, leaving out pagination. One browser check compared the number of rows in the download to the complete filtered count.

## 4. Execution and revisions

> go for it

The initial environment could not start MongoDB 8. A local MongoDB 7 process with a loopback TCP connection worked. The first frontend build referenced an unavailable font stylesheet. Importing the package entry point fixed the build. The chart bundle was loaded separately to reduce initial JavaScript. A browser capture found that a price label matched both the filter and the editor, so the recording targeted the editor field specifically.

The implementation and test results are in this repository. The narrated walkthrough uses local screen captures and the Postman collection executed via Newman. Final hosted timings and a desktop Postman recording remain separate review steps.

## Hosted performance follow-up

The first Render deployment exceeded the 500 ms target when grouping all products. In the single-process demo, MongoDB now groups products once at startup and again after API writes. The endpoint still runs the portfolio aggregation and indexed priority query on a response-cache miss. The response headers distinguish the data source and cache status. A fresh response does not imply a full collection scan. The test suite checks the valuation after both inserts and updates. The full product pipeline remains in use for external databases.
