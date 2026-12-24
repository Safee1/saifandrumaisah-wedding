// The invitation card on short phones: the RSVP button is on the first screen.
import { test, expect } from "@playwright/test";
import { mockTreeFetch } from "./helpers.mjs";

for (const height of [548, 667]) {
  test(`RSVP button is visible without scrolling at 375x${height}`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height });
    await mockTreeFetch(page);
    await page.addInitScript(() => { try { localStorage.setItem("introSeen", "1"); sessionStorage.setItem("introSeen", "1"); } catch (e) {} });
    await page.goto("/index.html");
    // wait out the card's rise-in, then measure where the button rests
    await expect.poll(async () => {
      const box = await page.locator("a.rsvp-cta").boundingBox();
      return box ? Math.round(box.y + box.height) : 9999;
    }, { timeout: 8000 }).toBeLessThanOrEqual(height);
    await expect(page.locator("#revealText")).toHaveText("The rest is still sealed");
  });
}

test("the countdown cells still fit a 320px phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mockTreeFetch(page);
  await page.route("**/js/config.js*", (route) => route.fulfill({
    contentType: "application/javascript",
    body: "window.WeddingConfig = " + JSON.stringify({
      date: "", travel: { show: false, destination: "", country: "" },
      reveal: { at: "2098-12-01T00:00:00Z", show: false, country: "Dummyland", month: "January 2099", day: null, venue: null }
    }) + ";"
  }));
  await page.goto("/index.html#family");
  await expect(page.locator("#revealCountdown")).toBeVisible();
  const spill = await page.evaluate(() => {
    const card = document.querySelector(".card").getBoundingClientRect();
    const cd = document.getElementById("revealCountdown");
    const cells = [...cd.children].map((c) => c.getBoundingClientRect());
    return Math.max(card.left - Math.min(...cells.map((c) => c.left)), Math.max(...cells.map((c) => c.right)) - card.right);
  });
  expect(spill).toBeLessThanOrEqual(0);
});
