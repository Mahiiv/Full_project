import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox", "--disable-gpu"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
page.setDefaultTimeout(8000);
const errors = [],
  requests = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
page.on("request", (r) => {
  if (r.url().includes("/api/inventory?")) requests.push(r.url());
});
const button = (name) => page.getByRole("button", { name, exact: true });
const shot = async (name) => {
  if (process.env.SHOTS)
    await page.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
};
try {
  await page.goto(process.env.BASE_URL || "http://localhost:4000");
  await page.waitForSelector("tbody tr");
  await page.waitForSelector(".donut path");
  await page.waitForTimeout(350);
  await shot("desktop");
  assert.equal(await page.locator("tbody tr").count(), 50);
  await button("Next page").click();
  await page.waitForSelector("text=AUR-000051");
  await shot("page2");
  await button("Inventory").click();
  const search = page.getByRole("searchbox");
  const n = requests.length;
  await search.pressSequentially("Wireless Headphones", { delay: 30 });
  await page.waitForTimeout(850);
  assert.equal(
    requests.slice(n).filter((s) => s.includes("search=")).length,
    1,
  );
  assert.ok(
    (await page.locator("tbody tr").first().innerText()).includes(
      "Wireless Headphones",
    ),
  );
  await button("Price").click();
  await page.waitForSelector("th[aria-sort=descending]");
  await page.waitForTimeout(300);
  await shot("search");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    button("Export CSV").click(),
  ]);
  const csv = fs
    .readFileSync(await download.path(), "utf8")
    .trim()
    .split("\r\n");
  assert.equal(
    csv.length - 1,
    Number((await page.locator(".count").innerText()).replaceAll(",", "")),
  );
  await search.fill("nosuchproductz");
  await page
    .getByText(/No data found/)
    .first()
    .waitFor();
  await button("Clear filters").click();
  await button("Overview").click();
  await page.locator(".legend button").first().click();
  assert.ok(await page.getByLabel("Category", { exact: true }).inputValue());
  await button("Clear filters").click();
  await button("Add product").click();
  await page.getByLabel("Product name").fill("Sample");
  await page.getByLabel("SKU", { exact: true }).fill("EXAMPLE-1");
  await shot("dialog");
  await button("Close").click();
  await button("Overview").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(450);
  await shot("mobile");
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log("Browser flows passed. Filtered rows exported:", csv.length - 1);
} finally {
  await browser.close();
}
