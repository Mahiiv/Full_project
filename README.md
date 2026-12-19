# Aura Engine

A warehouse inventory dashboard for 50,000 synthetic products. Find stockouts, check the selling value of goods on hand, and export an entire filtered selection without loading the catalogue into the browser.

[API checks](docs/Aura.postman_collection.json) · [Demo guide](docs/Demo.md) · [AI use](Prompts.md) · [Render configuration](render.yaml)

## Run locally

Use Node 22.13 or newer and a running MongoDB 7 or newer. Use an empty, dedicated demo database. In PowerShell, run the following from the project root.

```powershell
npm ci
Copy-Item .env.example .env
```

Edit the local .env file. The default URI points at local MongoDB. To use Atlas, put the driver URI in MONGODB_URI with a dedicated database name such as aura_demo before the query string. Use a database user limited to that database and allow only the network addresses that need access. Set ADMIN_KEY to a private random value of at least 24 characters for write access. Keep the file outside version control.

```powershell
npm run seed
npm run build
npm start
```

Open [the dashboard](http://localhost:4000). For development, run npm run dev in another terminal and open [Vite](http://localhost:5173). Vite proxies API requests to port 4000.

## How the dashboard works

- **Overview** shows the entire catalogue. Inventory value is selling price multiplied by stock on hand. Zero-stock products are counted separately from positive quantities at or below the reorder level.
- **Restock priority** ranks the ten lowest quantities. Select a bar to find a product or use View stock to order the grid by quantity.
- **Portfolio distribution** shows each category's share of inventory value. Hover for a dollar amount and select a category to drill down.
- **Inventory** loads 50 products per page. Search by word prefixes in the product name, category or SKU. Set a category, exclusive stock threshold and inclusive price range. Clicking Price first sorts high to low. Clear filters returns to the full list.
- **Export CSV** streams every matching row in the current sort order, then downloads a browser Blob. The export excludes pagination. Strings that could be interpreted as spreadsheet formulas are escaped.
- **Add and edit** require a manager key, supplied per operation. The browser never stores that key in local storage. SKU conflicts return 409. The editor includes the previous update timestamp to detect stale writes.

## API

| Route | Contract |
| --- | --- |
| GET /health | Returns 200 when MongoDB is connected, 503 otherwise |
| GET /api/inventory?page=1&limit=50&search=audio&category=electronics&sort=-price | Returns items, totalRecords, totalPages, currentPage and hasNextPage |
| GET /api/inventory/export | Same filters and sort as the grid. Returns a CSV attachment |
| GET /api/analytics | Returns totalSKUs, totalUnits, totalValue, outOfStock, lowStock, priority, distribution and asOf |
| POST /api/inventory | Create a product. Returns 201 |
| PUT /api/inventory/:id | Replace editable fields by MongoDB ID. Returns 200 |

The grid also accepts stockBelow, minPrice and maxPrice. Limit is capped at 50. Prefix a supported sort field with a minus sign for descending order. Ties use the document ID.

Writes require an Authorization header with the Bearer scheme and the manager key, plus application/json. Sample body for both write operations follows.

```json
{
  "productName": "Studio Wireless Headphones",
  "sku": "DEMO-AUDIO-01",
  "category": "Electronics",
  "price": 89.99,
  "cost": 56,
  "stockQuantity": 19,
  "reorderLevel": 20
}
```

Setting price to 49 or stockQuantity to -1 returns 400 for authenticated writes. The server derives lastUpdated and search terms. Supported categories are Electronics, Furniture, Apparel, Home, Sports and Office.

## Performance and checks

The standalone seeder uses deterministic SKU keys, Faker and batches of 1,000 upserts. Repeating the seed preserves existing records. Unique SKU, category, product name, search terms, stock and price indexes support server queries. Each search term is a normalized, anchored prefix. Analytics group inventory in MongoDB using integer cents. A parallel indexed query supplies the ten lowest quantities. A per-process 15-second cache is invalidated on writes. The visible page polls every 30 seconds. Use /api/analytics?fresh=1 to bypass the response cache. The single-process temporary demo computes category subtotals at startup and invalidates them on every successful API write. MongoDB aggregates these six subtotals on a fresh request and queries the live stock index for the lowest ten. The first request after a mutation rebuilds the subtotals and may take longer. Atlas mode runs the full product pipeline on each miss. X-Analytics-Source identifies which data was aggregated.

| Local test with 50,000 records | Observed result |
| --- | --- |
| Cold and repeat uncached analytics | 247 ms and 175 ms |
| Laptop search with limit 5 | 23 ms |
| Price sort on page 990 | 144 ms |
| Full CSV export | 50,000 records plus a header |
| Wireless Headphones CSV | 1,042 records, 50 visible on the first page |

These are sample local results. Repeat against the live deployment before making a latency claim.

- Run npm run lint and npm test. Set TEST_URI to a MongoDB server for integration tests. The test creates and drops only its own randomly named test database.
- With a running seeded server, run npm run benchmark. It checks the 500 ms threshold, ordering, pagination and export. Set BASE_URL for a remote instance.
- To run npm run test:browser, set CHROME_PATH to an installed Chrome or Chromium executable. The test checks pagination, debounce, export, empty states, chart filtering, the editor and mobile overflow on the original seed.
- Import the [Postman collection](docs/Aura.postman_collection.json), set baseUrl and run all three requests.

## Deployment

**Combined Render service.** Import this repo as a Blueprint using render.yaml. The configuration requests a free Node web service, builds Vite, serves the UI and API on one origin and generates a server-only manager key. The first deployment without MONGODB_URI prepares a temporary Linux x86-64 MongoDB instance with synthetic products. It is bound to loopback. This disposable demo resets on restart or redeploy. Use it only for evaluation. The [hosted demo](https://aura-engine-mahiiv-bycj.onrender.com/) and [API](https://aura-engine-mahiiv-bycj.onrender.com/api/analytics) share one Render service.

**Persistent Atlas demo.** Set MONGODB_URI in the Render environment before rebuilding. The startup script uses Atlas when this variable is present. To seed automatically, use a dedicated empty database named aura_demo and set SEED_DEMO=true for the initial run. Disable that flag afterward. Alternatively seed once from a local trusted machine. Check /health and /api/analytics after deployment. Only use mock data. Public GET and CSV routes make this demo unsuitable for confidential operational data.

**Separate Vercel frontend.** Optional when using the combined service. Import as a Vite app, run npm run build, use dist for the output directory and set VITE_API_URL to the HTTPS backend origin without /api. Set CLIENT_ORIGIN on Render to the exact frontend origin without a trailing slash. Rebuild the frontend after changing this variable. Keep database credentials and ADMIN_KEY exclusively on the backend.

Before production use, replace the shared manager key with individual identities and role-based controls, protect read access, enable persistent storage and backups, and load-test the actual hosting tier.
