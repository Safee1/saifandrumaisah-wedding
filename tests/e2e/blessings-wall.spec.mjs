// The blessings wall and form: loading, failure, a new blessing appearing,
// layout, field errors, send failures and names. All Supabase calls are mocked.
import { test, expect } from "@playwright/test";
import { mockTreeFetch, watchConsole } from "./helpers.mjs";

const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
const rows = (n) => Array.from({ length: n }, (_, i) => ({ id: "b" + i, name: "Guest" + i, message: "May you both be very happy " + i }));
const THANKS = /Thank you — your words are on their way to us\. They usually appear here straight away, but now and then we read one first\./;

// GET answers come from list(n, posted); POSTs from post(route)
async function wall(page, { list = () => [], post } = {}) {
  const state = { gets: 0, posts: [] };
  await mockTreeFetch(page, {
    "GET /rest/v1/blessings": async (route) => {
      const answer = await list(++state.gets, state.posts);
      return route.fulfill(Array.isArray(answer) ? json(answer) : json({ message: "down" }, 500));
    },
    "POST /rest/v1/blessings": (route, req) => {
      state.posts.push(req.postDataJSON());
      return post ? post(route) : route.fulfill({ status: 201, body: "" });
    }
  });
  return state;
}

// move the bot gate's clock on instead of waiting it out
async function fillAndSend(page, name = "Auntie Nasreen Khan", message = "Every happiness to you both") {
  await page.locator("#bfName").fill(name);
  await page.locator("#bfMsg").fill(message);
  await page.evaluate(() => { const now = Date.now.bind(Date); Date.now = () => now() + 3000; });
  await page.locator("#bfSend").click();
}

test("loading shows at once, then a failure offers Try again that reloads only the wall", async ({ page }) => {
  let release;
  const held = new Promise((r) => { release = r; });
  const state = await wall(page, { list: async (n) => { if (n === 1) { await held; return null; } return rows(2); } });
  await page.goto("/index.html#blessings");
  await expect(page.locator('#blessWall [role="status"]')).toHaveText("Loading the blessings…");
  await page.locator("#bfName").fill("Kept words");
  release();
  await expect(page.locator('#blessWall [role="alert"]')).toHaveText("We couldn’t load the blessings just now.");
  const retry = page.getByRole("button", { name: "Try again" });
  expect((await retry.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await retry.click();
  await expect(page.locator(".bless-card")).toHaveCount(2);
  await expect(page.locator("#bfName")).toHaveValue("Kept words");
  expect(state.gets).toBe(2);
});

test("offline: the wall says so", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "onLine", { get: () => false }));
  await wall(page, { list: () => null });
  await page.goto("/index.html#blessings");
  await expect(page.locator('#blessWall [role="alert"]')).toHaveText("You seem to be offline. Tap again when you’re connected.");
});

test("an empty wall invites the first blessing by name", async ({ page }) => {
  await wall(page);
  await page.goto("/index.html#blessings");
  await expect(page.locator(".bless-empty")).toHaveText("be the first to leave Saif & Rumaisah a blessing…");
});

test("an approved blessing appears at the top, once, without a reload", async ({ page }) => {
  const console_ = watchConsole(page);
  const state = await wall(page, { list: (n, posted) => posted.map((p) => ({ id: p.id, name: p.name, message: p.message })) });
  await page.goto("/index.html#blessings");
  await expect(page.locator(".bless-empty")).toHaveCount(1);
  await fillAndSend(page);
  await expect(page.locator("#bfStatus")).toHaveText(THANKS);
  await expect(page.locator(".bless-card")).toHaveCount(1);
  await expect(page.locator(".bless-empty")).toHaveCount(0);
  await expect(page.locator("#blessSummary")).toHaveText("Auntie Nasreen sent their congratulations");
  await expect(page.locator(".bless-card").first()).toBeAttached();
  expect(state.gets).toBe(2);
  console_.assertClean();
});

test("found on the second look, it goes above the others", async ({ page }) => {
  await wall(page, { list: (n, posted) => (n >= 3 ? [{ id: posted[0].id, name: "Sam", message: "new" }, ...rows(13)] : rows(13)) });
  await page.goto("/index.html#blessings");
  await expect(page.locator(".bless-card")).toHaveCount(12);
  await fillAndSend(page, "Sam", "new");
  await expect(page.locator(".bless-card")).toHaveCount(13, { timeout: 8000 });
  await expect(page.locator(".bless-card").first()).toContainText("new");
  await page.getByRole("button", { name: "Read more blessings" }).click();
  await expect(page.locator(".bless-card")).toHaveCount(14);
});

for (const [label, list] of [["held", () => rows(1)], ["refetch failed", (n) => (n === 1 ? rows(1) : null)]]) {
  test(label + ": same words, no new card, two looks and no more", async ({ page }) => {
    const state = await wall(page, { list });
    await page.goto("/index.html#blessings");
    await expect(page.locator(".bless-card")).toHaveCount(1);
    await fillAndSend(page);
    await expect(page.locator("#bfStatus")).toHaveText(THANKS);
    await page.waitForTimeout(4500);
    expect(state.gets).toBe(3);
    await expect(page.locator(".bless-card")).toHaveCount(1);
    await expect(page.locator("#bfStatus")).toHaveText(THANKS);
  });
}

for (const n of [1, 2, 3, 12]) {
  test("layout: " + n + " cards sit centred with whole seals", async ({ page }) => {
    await wall(page, { list: () => rows(n) });
    await page.goto("/index.html#blessings");
    await expect(page.locator(".bless-card")).toHaveCount(n);
    const got = await page.evaluate(() => {
      const box = (el) => el.getBoundingClientRect();
      const wallBox = box(document.getElementById("blessWall"));
      const lines = {};
      const seals = [...document.querySelectorAll(".bless-card")].map((card) => {
        const c = box(card);
        const key = Math.round(card.offsetTop);
        const line = lines[key] || (lines[key] = { left: c.left, right: c.right });
        line.left = Math.min(line.left, c.left); line.right = Math.max(line.right, c.right);
        const s = box(card.querySelector(".bless-seal"));
        return { w: Math.round(card.querySelector(".bless-seal").clientWidth || s.width), inside: s.left >= c.left && s.right <= c.right };
      });
      return {
        seals,
        off: Object.values(lines).map((l) => Math.abs((l.left - wallBox.left) - (wallBox.right - l.right))),
        sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth
      };
    });
    for (const s of got.seals) { expect(s.inside).toBe(true); expect(s.w).toBeGreaterThanOrEqual(30); }
    for (const off of got.off) { expect(off).toBeLessThan(8); }
    expect(got.sideways).toBeLessThanOrEqual(0);
  });
}

test("an empty form names the missing box, not the time gate; typing clears the mark", async ({ page }) => {
  await wall(page);
  await page.goto("/index.html#blessings");
  await page.locator("#bfSend").click();
  await expect(page.locator("#bfStatus")).toHaveText("Please tell us your name.");
  await expect(page.locator("#bfName")).toBeFocused();
  await expect(page.locator("#bfName")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#bfName")).toHaveAttribute("aria-describedby", "bfStatus");
  await page.locator("#bfName").fill("Sam");
  await expect(page.locator("#bfName")).not.toHaveAttribute("aria-invalid", "true");
  await page.locator("#bfSend").click();
  await expect(page.locator("#bfMsg")).toBeFocused();
  await expect(page.locator("#bfMsg")).toHaveAttribute("aria-invalid", "true");
});

test("text put back without typing: counter refreshed on pageshow, and a second tap sends", async ({ page }) => {
  const state = await wall(page);
  await page.goto("/index.html#blessings");
  await page.evaluate(() => {
    document.getElementById("bfName").value = "Sam";
    document.getElementById("bfMsg").value = "Hello";
  });
  await page.locator("#bfSend").click();
  await expect(page.locator("#bfStatus")).toHaveText("Please wait a moment and try again.");
  await page.waitForTimeout(2100);
  await page.locator("#bfSend").click();
  await expect(page.locator("#bfStatus")).toHaveText(THANKS);
  expect(state.posts.length).toBe(1);
  await page.evaluate(() => {
    document.getElementById("bfMsg").value = "Hello";
    window.dispatchEvent(new Event("pageshow"));
  });
  await expect(page.locator("#bfCount")).toHaveText("275");
});

test("a slow send says Still sending, then the timeout words; focus returns; a retry keeps the id", async ({ page }) => {
  await page.clock.install();
  let hang = true;
  const state = await wall(page, { post: (route) => (hang ? undefined : route.fulfill({ status: 201, body: "" })) });
  await page.goto("/index.html#blessings");
  await page.locator("#bfName").fill("Sam");
  await page.locator("#bfMsg").fill("Hello");
  await page.clock.fastForward(3000);
  await page.locator("#bfSend").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#bfStatus")).toHaveText("Sending…");
  await page.clock.fastForward(5100);
  await expect(page.locator("#bfStatus")).toHaveText("Still sending…");
  await page.clock.fastForward(10100);
  await expect(page.locator("#bfStatus")).toHaveText("This is taking longer than usual. Your words are still here. Please wait a moment, then press Send blessing again. We will only keep one copy.");
  await expect(page.locator("#bfSend")).toBeFocused();
  await expect(page.locator("#bfMsg")).toHaveValue("Hello");
  hang = false;
  await page.locator("#bfSend").click();
  await expect(page.locator("#bfStatus")).toHaveText(THANKS);
  expect(state.posts[1].id).toBe(state.posts[0].id);
});

test("offline and other send failures keep the words and say which", async ({ page }) => {
  await wall(page, { post: (route) => route.fulfill(json({ message: "boom" }, 500)) });
  await page.goto("/index.html#blessings");
  await fillAndSend(page);
  await expect(page.locator("#bfStatus")).toHaveText("Something went wrong and that did not send. Your words are still here, so please try again.");
  await page.evaluate(() => Object.defineProperty(Navigator.prototype, "onLine", { get: () => false }));
  await page.locator("#bfSend").click();
  await expect(page.locator("#bfStatus")).toHaveText("You seem to be offline. Your words are still here. Press Send blessing when you’re back online.");
  await expect(page.locator("#bfName")).toHaveValue("Auntie Nasreen Khan");
});

test("Arabic reads right to left in the card and the boxes", async ({ page }) => {
  await wall(page, { list: () => [{ id: "a", name: "خالة فاطمة", message: "بارك الله لكما وبارك عليكما" }] });
  await page.goto("/index.html#blessings");
  await expect(page.locator(".bless-msg")).toHaveCSS("direction", "rtl");
  await expect(page.locator(".bless-name")).toHaveCSS("direction", "rtl");
  await expect(page.locator(".bless-name")).toHaveText("— خالة فاطمة");
  await page.locator("#bfName").fill("فاطمة");
  await page.locator("#bfMsg").fill("مبارك");
  await expect(page.locator("#bfName")).toHaveCSS("direction", "rtl");
  await expect(page.locator("#bfMsg")).toHaveCSS("direction", "rtl");
});

test("a name in the summary moves focus to its card, without smooth scroll when motion is reduced", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const real = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (o) { window.__scroll = o && o.behavior; real.call(this, o); };
  });
  await wall(page, { list: () => rows(3) });
  await page.goto("/index.html#blessings");
  await page.getByRole("button", { name: "Guest1" }).click();
  await expect(page.locator("#bless-b1")).toBeFocused();
  expect(await page.evaluate(() => window.__scroll)).toBe("auto");
});

test("the form note says what is shown, at a readable size", async ({ page }) => {
  await wall(page);
  await page.goto("/index.html#blessings");
  const note = page.locator("#blessForm .privacy-note");
  await expect(note).toHaveText("Your blessing and first name will be shown on this page, where anyone can read them. Your email is never shown. See our privacy note.");
  expect(parseFloat(await note.evaluate((el) => getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14.4);
});

test("a card arriving late does not move the card being read", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  let arrive = false;
  const state = await wall(page, { list: (n, posted) => (arrive ? [{ id: posted[0].id, name: "Sam", message: "new" }, ...rows(12)] : rows(12)) });
  await page.goto("/index.html#blessings");
  await expect(page.locator(".bless-card")).toHaveCount(12);
  await fillAndSend(page, "Sam", "new");
  await expect(page.locator("#bfStatus")).toHaveText(THANKS);
  // scroll up to read, with the form well off the screen
  const card = page.locator("#bless-b3");
  await card.evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().top - 40, behavior: "instant" }));
  const top = () => card.evaluate((el) => el.getBoundingClientRect().top);
  expect(await page.locator("#blessForm").evaluate((el) => el.getBoundingClientRect().top - window.innerHeight)).toBeGreaterThan(0);
  await page.waitForTimeout(800); // let the fade-in settle
  const before = await top();
  arrive = true;
  await expect(page.locator(".bless-card")).toHaveCount(13, { timeout: 8000 });
  expect(Math.abs((await top()) - before)).toBeLessThan(8);
  expect(state.gets).toBe(3);
});

for (const [width, height] of [[320, 568], [375, 548]]) {
  test("empty send on a short " + width + "x" + height + " phone leaves the name label in view", async ({ page }) => {
    await page.setViewportSize({ width, height });
    await wall(page);
    await page.goto("/index.html#blessings");
    await expect(page.locator(".bless-empty")).toHaveCount(1);
    await page.locator("#bfSend").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    await page.locator("#bfSend").click();
    await expect(page.locator("#bfName")).toBeFocused();
    await expect.poll(() => page.locator('label[for="bfName"]').evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
    await expect(page.locator("#bfName")).toBeInViewport({ ratio: 1 });
  });
}
