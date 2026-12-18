# Aura Engine demonstration

Allow about four minutes. Use a seeded mock database. Hide credentials, private tabs and environment settings. Use the live URL in the final recording once hosting is confirmed.

| Time | What to show | Business point |
| --- | --- | --- |
| 0:00–0:35 | Overview, total SKUs and out-of-stock count | Separate immediate stockouts from upcoming replenishment |
| 0:35–1:05 | Hover over a restock bar. Select View stock. Return to Overview and select Electronics in the donut legend | Move from portfolio totals to individual products |
| 1:05–1:45 | Clear filters. Search Wireless Headphones. Sort Price high to low. Click Export CSV and open the file | A buyer receives every match, even those on later pages |
| 1:45–2:15 | Clear search. Set stock below 20 and prices from 10 to 100. Scroll the table and open a product | Narrow the exceptions and demonstrate sticky headers |
| 2:15–2:45 | Clear filters. Open DevTools Network, filter to Fetch/XHR and move to page 2. Open the inventory request and expand items in Preview | Confirm limit 50, 50 returned rows, 1,000 pages and 50,000 total records |
| 2:45–3:35 | Import Aura.postman_collection.json in Postman. Set the collection variable baseUrl to the service origin. Send the laptop request, then the fresh analytics request. Keep the response time and JSON visible | Show five relevant matches and the actual time to calculate inventory value |
| 3:35–3:55 | Return to the dashboard and refresh | Summarize how a manager can identify and act on shortages |

The supplied video uses synthetic narration and edited browser captures. Its timing evidence comes from Newman running the same collection locally. To comply literally with the desktop Postman demonstration, record the last API segment in Postman against the hosted service. If a cold start exceeds 500 ms, disclose that result and show a separate warm-server run with fresh=1.
