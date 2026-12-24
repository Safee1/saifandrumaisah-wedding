// rsvp.html: changing a sent reply, replies that will not send, and the small
// traps of the form. Every Supabase call is mocked.
import { test, expect } from "@playwright/test";
import { mockSupabase } from "./helpers.mjs";

const saved = (route) => route.fulfill({ status: 201, body: "" });

async function open(page, handlers = {}) {
  await mockSupabase(page, { "POST /rest/v1/rpc/rsvp_headcount": 5, ...handlers });
  await page.goto("/rsvp.html");
  await page.waitForTimeout(2100); // clear bot time-gate
}
async function fill(page) {
  await page.locator("#name").fill("Sana Ali");
  await page.locator("#contact").fill("sana@example.com");
  await page.locator('label[for="likDefinitely"]').click();
}
const send = (page) => page.locator("#submitBtn").click();

test("send, change the adults, send again: a second reply with a new id and number", async ({ page }) => {
  const sent = [];
  await open(page, { "POST /rest/v1/rsvps": (route) => { sent.push(route.request().postDataJSON()); saved(route); } });
  await fill(page);
  await page.locator("#adults").fill("2");
  await send(page);
  await expect(page.locator("#confirmBox")).toBeFocused();
  await expect(page.locator("#confirmBox")).toBeInViewport();
  await expect(page.locator("#intro")).toBeHidden();
  await expect(page.locator("#bookingNote")).toBeHidden();
  const change = page.getByRole("button", { name: "Change my reply" });
  expect((await change.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await change.click();
  await expect(page.locator("#confirmBox")).toBeHidden();
  await expect(page.locator("#intro")).toBeVisible();
  await expect(page.locator("#bookingNote")).toBeVisible();
  await expect(page.locator("#name")).toBeFocused();
  await expect(page.locator("#name")).toHaveValue("Sana Ali");
  await expect(page.locator("#statusMsg")).toHaveText("");
  await expect(page.locator("#submitBtn")).toBeEnabled();
  await page.locator("#adults").fill("3");
  await page.waitForTimeout(2100); // the time-gate starts again
  await send(page);
  await expect(page.locator("#confirmBox")).toBeVisible();
  expect(sent.map((r) => r.adults)).toEqual([2, 3]);
  expect(sent[1].id).not.toBe(sent[0].id);
});

test("after a failed try then a send, Change my reply shows no help panel and the time-gate starts again", async ({ page }) => {
  let posts = 0;
  await open(page, { "POST /rest/v1/rsvps": (route) => {
    posts++;
    if (posts === 1) { route.fulfill({ status: 500, body: "down" }); } else { saved(route); }
  } });
  await fill(page);
  await send(page);
  await expect(page.locator("#helpPanel")).toBeVisible();
  await send(page);
  await expect(page.locator("#confirmBox")).toBeVisible();
  // hold the clock so a slow machine cannot run past the 2 second gate
  await page.evaluate(() => { const t = Date.now(); Date.now = () => t; });
  await page.locator("#changeBtn").click();
  await expect(page.locator("#submitBtn")).toBeVisible();
  await expect(page.locator("#helpPanel")).toBeHidden();
  await send(page);
  await expect(page.locator("#statusMsg")).toHaveText("Please wait a moment and try again.");
  expect(posts).toBe(2);
});

test("short screen: a confirmation that lands off screen is scrolled into view", async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 280 });
  await open(page, { "POST /rest/v1/rsvps": saved });
  await fill(page);
  await send(page);
  await expect(page.locator("#confirmBox")).toBeFocused();
  // its top, where the thank you starts, is on the screen
  await expect.poll(() => page.locator("#confirmBox").evaluate((el) => {
    const top = el.getBoundingClientRect().top;
    return top >= -1 && top < innerHeight;
  })).toBe(true);
});

test("the honeypot confirmation takes focus and offers no change button", async ({ page }) => {
  await open(page);
  await page.locator("#fx_extra").fill("spam");
  await send(page);
  await expect(page.locator("#confirmBox")).toBeFocused();
  await expect(page.locator("#changeBtn")).toBeHidden();
  await expect(page.locator("#changeNote")).toBeHidden();
});

test("timeout: 'Still sending', the answers stay, and the retry reuses the id", async ({ page }) => {
  const ids = [];
  await page.clock.install();
  await mockSupabase(page, {
    "POST /rest/v1/rpc/rsvp_headcount": 5,
    "POST /rest/v1/rsvps": (route) => {
      ids.push(route.request().postDataJSON().id);
      if (ids.length > 1) { saved(route); } // the first try is never answered
    }
  });
  await page.goto("/rsvp.html");
  await page.clock.runFor(2100);
  await fill(page);
  await send(page);
  await expect.poll(() => ids.length).toBe(1);
  await page.clock.runFor(5100);
  await expect(page.locator("#statusMsg")).toHaveText("Still sending…");
  await page.clock.runFor(11000);
  await expect(page.locator("#statusMsg")).toHaveText("This is taking longer than usual. Your answers are still here. Please press Send again. Sending twice is safe, we only keep one.");
  await expect(page.locator("#name")).toHaveValue("Sana Ali");
  await expect(page.locator("#helpPanel")).toBeVisible();
  await send(page);
  await expect(page.locator("#confirmBox")).toBeVisible();
  await expect(page.locator("#helpPanel")).toBeHidden();
  expect(ids[1]).toBe(ids[0]);
});

test("offline: says so and keeps the answers", async ({ page, context }) => {
  await open(page);
  await fill(page);
  await context.setOffline(true);
  await page.evaluate(() => Object.defineProperty(navigator, "onLine", { get: () => false, configurable: true }));
  await page.route("**/rest/v1/rsvps", (route) => route.abort("internetdisconnected"));
  await send(page);
  await expect(page.locator("#statusMsg")).toHaveText("You seem to be offline. Your answers are still here. Press Send when you're back online.");
  await expect(page.locator("#contact")).toHaveValue("sana@example.com");
  await expect(page.locator("#helpPanel")).toBeVisible();
});

const down = { "POST /rest/v1/rsvps": (route) => route.fulfill({ status: 500, body: "down" }) };

test("500: the new message, and Copy my reply copies everything typed", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {
    configurable: true, value: { writeText: (t) => { window.__copied = t; return Promise.resolve(); } }
  }));
  await open(page, down);
  await fill(page);
  await page.locator("#children").fill("1");
  await page.locator("#childrenAges").fill("7");
  await page.locator("#note").fill("See you there");
  await send(page);
  await expect(page.locator("#statusMsg")).toHaveText("Something went wrong and your reply did not reach us. Your answers are still here, so please try again.");
  await page.getByRole("button", { name: "Copy my reply" }).click();
  await expect(page.locator("#copyResult")).toHaveText("Copied. Paste it in a message to Saif or Rumaisah.");
  const text = await page.evaluate(() => window.__copied);
  for (const part of ["Sana Ali", "sana@example.com", "Definitely coming", "Adults: 1", "Children: 1", "ages: 7", "See you there"]) {
    expect(text).toContain(part);
  }
  await expect(page.locator("#copyText")).toBeHidden();
  // the clipboard now holds old answers, so "Copied" must not stay
  await page.locator("#note").fill("See you all there");
  await expect(page.locator("#copyResult")).toHaveText("");
  await page.locator("#copyBtn").click();
  await expect(page.locator("#copyResult")).toHaveText("Copied. Paste it in a message to Saif or Rumaisah.");
  await page.locator('label[for="likVeryLikely"]').click();
  await expect(page.locator("#copyResult")).toHaveText("");
});

test("clipboard refused: the reply is shown in a read-only box", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {
    configurable: true, value: { writeText: () => Promise.reject(new Error("no")) }
  }));
  await open(page, down);
  await fill(page);
  await send(page);
  await page.locator("#copyBtn").click();
  await expect(page.locator("#copyResult")).toHaveText("Press and hold the text below to copy it.");
  await expect(page.locator("#copyText")).toBeVisible();
  await expect(page.locator("#copyText")).toHaveAttribute("readonly", "");
  await expect(page.locator("#copyText")).toHaveValue(/Name: Sana Ali/);
  expect(await page.locator("#copyText").evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await page.locator("#name").fill("Sana A");
  await expect(page.locator("#copyText")).toHaveValue(/Name: Sana A\n/);
  // the box follows the edit, so the line that says what to do with it stays
  await expect(page.locator("#copyResult")).toHaveText("Press and hold the text below to copy it.");
});

test("tap a number box and type: the old number is replaced", async ({ page, hasTouch }) => {
  await open(page);
  for (const [id, typed] of [["#adults", "2"], ["#children", "3"]]) {
    const box = page.locator(id);
    if (hasTouch) { await box.tap(); } else { await box.click(); }
    await page.waitForTimeout(100);
    await page.keyboard.type(typed);
    await expect(box).toHaveValue(typed);
  }
});

test("values put back without an input event still show the tick box", async ({ page }) => {
  await open(page);
  await fill(page);
  await page.evaluate(() => { document.getElementById("dietary").value = "No nuts"; });
  await expect(page.locator("#consentRow")).toBeHidden();
  await send(page);
  await expect(page.locator("#dietaryConsent")).toBeVisible();
  await expect(page.locator("#dietaryConsentErr")).toBeVisible();
  await page.evaluate(() => { document.getElementById("children").value = "2"; window.dispatchEvent(new Event("pageshow")); });
  await expect(page.locator("#agesField")).toBeVisible();
});

test("children typed as a word is not recorded as none", async ({ page }) => {
  let posts = 0;
  await open(page, { "POST /rest/v1/rsvps": (route) => { posts++; saved(route); } });
  await fill(page);
  await page.locator("#children").fill("");
  await page.locator("#children").pressSequentially("two");
  // Chromium refuses the letters, so there is nothing to catch there
  const bad = await page.locator("#children").evaluate((el) => el.validity.badInput);
  await send(page);
  if (bad) {
    await expect(page.locator("#childrenErr")).toHaveText("Please type the number of children, for example 2.");
    await expect(page.locator("#children")).toHaveAttribute("aria-describedby", "countsHint childrenErr");
    expect(posts).toBe(0);
    await page.locator("#children").fill("2");
    await expect(page.locator("#children")).toHaveAttribute("aria-describedby", "countsHint");
  } else {
    await expect(page.locator("#confirmBox")).toBeVisible();
  }
});

test("a field's hint stays linked through an error", async ({ page }) => {
  await open(page);
  await page.locator("#name").fill("Sana Ali");
  await expect(page.locator("#contact")).toHaveAccessibleDescription("So we can reach you if plans change");
  await send(page);
  await expect(page.locator("#contact")).toHaveAttribute("aria-describedby", "contactHint contactErr");
  await page.locator("#contact").fill("sana@example.com");
  await expect(page.locator("#contact")).toHaveAttribute("aria-describedby", "contactHint");
  await expect(page.locator("#childrenAges")).toHaveAttribute("aria-describedby", "agesHint");
});

test("the data script missing: the page says so and Send is off", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/js/rsvp-data.js*", (route) => route.abort());
  await mockSupabase(page);
  await page.goto("/rsvp.html");
  await expect(page.locator("#loadError")).toHaveText("This page did not load properly. Please refresh it.");
  await expect(page.locator("#submitBtn")).toBeDisabled();
  expect(errors).toEqual([]);
});

test("an 80 letter name does not widen the page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, { "POST /rest/v1/rsvps": saved });
  await fill(page);
  await page.locator("#name").fill("W".repeat(80));
  await send(page);
  await expect(page.locator("#confirmBox")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

for (const width of [320, 390, 425, 426, 1280]) {
  test(`the date line's space is held before the script runs, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    await page.evaluate(() => document.fonts.ready);
    const filled = (await page.locator("#whenWhere").boundingBox()).height;
    const held = await page.evaluate(() => {
      const el = document.getElementById("whenWhere");
      el.textContent = "";
      el.style.visibility = "";
      return el.getBoundingClientRect().height;
    });
    expect(Math.abs(held - filled)).toBeLessThan(1);
  });
}

test("no country in the settings: no gap is left for the date line", async ({ page }) => {
  await page.route("**/js/config.js*", (route) => route.fulfill({
    contentType: "application/javascript",
    body: 'window.WeddingConfig = {date:"",travel:{show:false},reveal:{show:false,country:"",month:""}};'
  }));
  await open(page);
  await expect(page.locator("#whenWhere")).toHaveCSS("display", "none");
});

test.describe("JavaScript off", () => {
  test.use({ javaScriptEnabled: false });
  test("no gap is held for the date line", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await mockSupabase(page);
    await page.goto("/rsvp.html");
    await expect(page.locator("#whenWhere")).toHaveCSS("display", "none");
  });
});

test("a late headcount does not move the form", async ({ page }) => {
  let answer;
  const wait = new Promise((r) => { answer = r; });
  await open(page, { "POST /rest/v1/rpc/rsvp_headcount": async (route) => { await wait; route.fulfill({ status: 200, contentType: "application/json", body: "7" }); } });
  const before = await page.locator("#rsvpForm").boundingBox();
  answer();
  await expect(page.locator("#headcount")).toBeVisible();
  expect((await page.locator("#rsvpForm").boundingBox()).y).toBe(before.y);
});

test("tall screen: choosing 'can't make it' does not slide the page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1600 });
  await open(page);
  const top = () => page.locator("h1").evaluate((el) => el.getBoundingClientRect().top);
  const before = await top();
  await page.locator('label[for="likNo"]').click();
  await expect(page.locator("#countsRow")).toBeHidden();
  expect(Math.abs((await top()) - before)).toBeLessThan(2);
});
