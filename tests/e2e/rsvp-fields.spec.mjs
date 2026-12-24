// rsvp.html: the where-and-when line, and messages beside the field at fault.
import { test, expect } from "@playwright/test";
import { mockSupabase } from "./helpers.mjs";

async function gotoReady(page) {
  await mockSupabase(page, { "POST /rest/v1/rpc/rsvp_headcount": 5 });
  await page.goto("/rsvp.html");
  await page.waitForTimeout(2100); // clear bot time-gate
}

test("country and month show under the heading", async ({ page }) => {
  await gotoReady(page);
  await expect(page.locator("#whenWhere")).toHaveText("Egypt, July 2027. The exact day and venue are coming soon.");
});

test("day and venue filled in early are not printed while the reveal is off", async ({ page }) => {
  await page.route("**/js/config.js*", (route) => route.fulfill({
    contentType: "application/javascript",
    body: "window.WeddingConfig = " + JSON.stringify({
      date: "", travel: { show: false, destination: "", country: "" },
      reveal: { at: null, show: false, country: "Dummyland", month: "January 2099", day: "15", venue: "Dummy Hall" }
    }) + ";"
  }));
  await gotoReady(page);
  await expect(page.locator("#whenWhere")).toHaveText("Dummyland, January 2099. The exact day and venue are coming soon.");
  expect(await page.locator("body").innerText()).not.toContain("Dummy Hall");
});

test("an empty form: the name box is focused, marked, and explained beside it", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 548 });
  await gotoReady(page);
  await page.locator("#submitBtn").click();
  await expect(page.locator("#name")).toBeFocused();
  await expect(page.locator("#name")).toBeInViewport();
  await expect(page.locator("#name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#name + #nameErr")).toHaveText("Please tell us your name.");
  await page.locator("#name").fill("Sana Ali");
  await expect(page.locator("#name")).not.toHaveAttribute("aria-invalid", /.*/);
  await expect(page.locator("#nameErr")).toHaveCount(0);
  await expect(page.locator("#statusMsg")).toHaveText("");
});

test("no choice made, then an impossible number: each is marked in turn and cleared", async ({ page }) => {
  await gotoReady(page);
  await page.locator("#name").fill("Sana Ali");
  await page.locator("#contact").fill("sana@example.com");
  await page.locator("#submitBtn").click();
  await expect(page.locator("#likDefinitely")).toBeFocused();
  await expect(page.getByRole("radiogroup", { name: "Can you come?" })).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#likelihoodField #likelihoodFieldErr")).toContainText("how likely");
  await page.locator('label[for="likDefinitely"]').click();
  await expect(page.locator("#likelihoodFieldErr")).toHaveCount(0);
  await page.locator("#adults").fill("99");
  await page.locator("#submitBtn").click();
  await expect(page.locator("#adults")).toBeFocused();
  await expect(page.locator("#adultsErr")).toContainText("between 1 and 20");
  await page.locator("#adults").fill("2");
  await expect(page.locator("#adultsErr")).toHaveCount(0);
});

test("the two number boxes stay level at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await gotoReady(page);
  const a = await page.locator("#adults").boundingBox();
  const c = await page.locator("#children").boundingBox();
  expect(Math.abs(a.y - c.y)).toBeLessThan(1);
});
