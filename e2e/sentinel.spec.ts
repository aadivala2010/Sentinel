import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.describe("public pages", () => {
  test("landing renders the flood introduction and opens the workspace", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("SENTINEL");
    await expect(page.locator(".cinematic-scene canvas, video.cinematic-film").first()).toBeVisible({ timeout: 20_000 });
    await page.getByRole("link", { name: /skip intro/i }).last().click();
    await expect(page).toHaveURL(/\/app$/);
    await expect(page.locator("canvas.maplibregl-canvas")).toBeVisible({ timeout: 45_000 });
  });

  test("methodology documents the full pipeline", async ({ page }) => {
    await page.goto("/methodology");
    await expect(page.locator("h1")).toContainText("measured extent");
    await expect(page.getByRole("heading", { name: "Water indices" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Known limitations" })).toBeVisible();
    await expect(page.getByText(/No independent validation/)).toBeVisible();
  });

  test("research separates computed results from planned validation", async ({ page }) => {
    await page.goto("/research");
    await expect(page.locator("h1")).toContainText("cannot claim");
    await expect(page.getByText("Planned evaluation")).toBeVisible();
    await expect(page.getByText("Not supported")).toBeVisible();
  });

  test("data sources lists imagery, basemaps and requests", async ({ page }) => {
    await page.goto("/data-sources");
    await expect(page.locator("h1")).toContainText("Public data");
    await expect(page.getByText("Sentinel-2 Level-2A")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Requests this app makes" })).toBeVisible();
  });

  test("case studies exposes three usable runs and one rejection", async ({ page }) => {
    await page.goto("/case-studies");
    await expect(page.locator("article")).toHaveCount(4);
    await expect(page.getByText("Emilia-Romagna floods — 2023", { exact: false })).toBeVisible();
    await expect(page.getByText(/Rejected by the 30% valid-observation/)).toBeVisible();
  });

  test("about is explicit about independence", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator("h1")).toContainText("not an oracle");
    await expect(page.getByText("Not affiliated with NASA, ESA").first()).toBeVisible();
  });

  test("unknown route returns a useful 404", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    await expect(page.locator("h1")).toContainText("Off the");
    await expect(page.getByRole("link", { name: /open workspace/i })).toBeVisible();
  });

  test("pages do not overflow horizontally at mobile width", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/", "/methodology", "/research", "/data-sources", "/case-studies", "/about"]) {
      await page.goto(route);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${route} overflows`).toBeLessThanOrEqual(1);
    }
  });
});

test("mobile workspace accepts coordinates and opens controls as a sheet", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app");
  await page.getByRole("button", { name: "Analysis controls" }).click();
  await page.getByRole("textbox", { name: "Latitude and longitude" }).fill("39.39, 22.03");
  await page.getByRole("button", { name: "Go to coordinates" }).click();
  await expect(page.getByText("Selected extent")).toBeVisible();
});

test("workspace imports a polygon GeoJSON region", async ({ page }) => {
  await page.goto("/app");
  await page.getByLabel("Import GeoJSON polygon").setInputFiles({
    name: "region.geojson",
    mimeType: "application/geo+json",
    buffer: Buffer.from(JSON.stringify({ type: "Polygon", coordinates: [[[22, 39], [22.05, 39], [22.05, 39.05], [22, 39.05], [22, 39]]] })),
  });
  await expect(page.getByText("Selected extent")).toBeVisible();
});

test("a deep-linked case runs the live Sentinel-2 pipeline", async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto("/app?case=thessaly-2023");
  await expect(page.getByText("Analysis grid 740 × 674 px")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText("NEWLY INUNDATED").first()).toBeVisible({ timeout: 240_000 });
  await expect(page.getByText("7.66 km²").first()).toBeVisible();
  await expect(page.getByText("100.0%", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("S2B_34SEJ_20230821_0_L2A", { exact: false }).first()).toBeVisible();
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Statistics CSV" }).click();
  const download = await downloadEvent;
  const csv = await readFile(await download.path(), "utf8");
  expect(csv).toContain("data_attribution");
  expect(csv).toContain("scientific_disclaimer");
});
