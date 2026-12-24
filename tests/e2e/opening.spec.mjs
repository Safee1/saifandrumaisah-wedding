// The intro story and its envelope, as a browser actually draws and behaves.
import { test, expect } from "@playwright/test";
import { mockTreeFetch } from "./helpers.mjs";

// jump every animation to the moment the envelope has landed
const land = (page) => page.evaluate(() => {
  document.getAnimations().forEach((a) => { if (a.currentTime < 13400) { a.currentTime = 13400; } });
});
async function open(page, url = "/index.html") {
  await mockTreeFetch(page);
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
}
const inert = (page) => page.evaluate(() =>
  [...document.querySelectorAll("main, footer")].map((e) => e.hasAttribute("inert")));
const gone = (page) => expect(page.locator("#story")).toHaveCSS("display", "none", { timeout: 15000 });
const focused = (page) => page.evaluate(() => document.activeElement.tagName);

test("the opened envelope keeps its V while the card rises", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "the fault is Chromium's; a timed pixel is unreliable elsewhere");
  await open(page);
  // paint what lies behind the pocket green, so whatever shows through the V's
  // notch reads the same however far the card has risen on a busy machine
  // (and keep the story from fading out, so a slow screenshot still sees it)
  await page.addStyleTag({ content: ".mini-card, .env-back { background: #00ff00 !important; } .opened .story { animation: none !important; }" });
  await land(page);
  await page.waitForTimeout(300);
  await page.locator("#seal").click({ force: true });
  // real playback on purpose: pausing the animations hides the Chromium fault
  await page.waitForFunction(() => document.querySelector(".mini-card").getAnimations()
    .some((a) => a.animationName === "cardRise" && a.currentTime >= 1700));
  const env = await page.locator(".env-wrap").boundingBox();
  const shot = await page.screenshot({ clip: { x: env.x + env.width * 0.5, y: env.y + env.height * 0.3, width: 1, height: 1 }, scale: "css" });
  const [r, g, b] = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const c = document.createElement("canvas"); c.width = c.height = 1;
    const x = c.getContext("2d"); x.drawImage(img, 0, 0);
    return [...x.getImageData(0, 0, 1, 1).data];
  }, shot.toString("base64"));
  expect(g - Math.max(r, b), `pixel ${r},${g},${b}`).toBeGreaterThan(60);
});

test("the lining stays out of sight until the flap has turned over", async ({ page }) => {
  await open(page);
  await land(page);
  await expect(page.locator(".flap-liner")).toHaveCSS("visibility", "hidden");
  await page.locator("#seal").click({ force: true });
  await expect(page.locator(".flap-liner")).toHaveCSS("visibility", "visible");
});

test("once the story has faded it is removed and nothing in it keeps running", async ({ page }) => {
  await open(page);
  await land(page);
  await page.locator("#seal").click({ force: true });
  await gone(page);
  const running = await page.evaluate(() => document.getAnimations().filter((a) => {
    const t = a.effect && a.effect.target;
    return a.playState === "running" && t && (document.getElementById("story").contains(t) || !!t.closest("#dove-shape"));
  }).length);
  expect(running).toBe(0);
});

test("Tab never reaches the page behind the story, and the seal waits until it is seen", async ({ page, browserName }) => {
  await open(page);
  expect(await inert(page)).toEqual([true, true]);
  const stops = async () => {
    const seen = [];
    for (let i = 0; i < 8; i++) {
      // WebKit only tabs to every control with Option held, as Safari does
      await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
      seen.push(await page.evaluate(() => {
        const a = document.activeElement;
        return a.closest("main, footer") ? "BEHIND" : a.id;
      }));
    }
    return seen;
  };
  const early = await stops();
  expect(early).not.toContain("BEHIND");
  expect(early).not.toContain("seal");
  expect(early).not.toContain("openCaption");
  expect(early).toContain("skip");
  await land(page);
  const late = await stops();
  expect(late).not.toContain("BEHIND");
  expect(late).toContain("seal");
  expect(late).toContain("openCaption");
});

test("after opening, the page is usable and focus is on the names without a ring", async ({ page }) => {
  await open(page);
  await land(page);
  await page.locator("#seal").focus();
  await page.keyboard.press("Enter");
  await gone(page);
  expect(await inert(page)).toEqual([false, false]);
  expect(await focused(page)).toBe("H1");
  await expect(page.locator("h1")).toHaveCSS("outline-style", "none");
});

test("after skip, the page is usable and focus is on the names", async ({ page }) => {
  await open(page);
  await page.locator("#skip").click();
  expect(await inert(page)).toEqual([false, false]);
  expect(await focused(page)).toBe("H1");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("nothing is held back on a repeat visit, a #family link or with reduced motion", async ({ page }) => {
  await open(page, "/index.html#family");
  expect(await inert(page)).toEqual([false, false]);
  await page.evaluate(() => localStorage.setItem("introSeen", "1"));
  await page.goto("/index.html");
  expect(await inert(page)).toEqual([false, false]);
  await page.evaluate(() => localStorage.clear());
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/index.html");
  expect(await inert(page)).toEqual([false, false]);
});

test("reduced motion switched on mid-story frees the page", async ({ page }) => {
  await open(page);
  expect(await inert(page)).toEqual([true, true]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => inert(page)).toEqual([false, false]);
});

test("a name plays the opening once; a new name plays it again", async ({ page }) => {
  test.slow(); // eight page loads
  await open(page);
  await page.locator("#skip").click();
  const skips = (yes) => yes
    ? expect(page.locator("html")).toHaveClass(/no-intro/)
    : expect(page.locator("html")).not.toHaveClass(/no-intro/);
  await page.goto("/index.html?to=Ammi");
  await skips(false);
  await page.locator("#skip").click();
  expect(await page.evaluate(() => localStorage.getItem("introFor"))).toBe("Ammi");
  await page.goto("/index.html?to=Ammi");
  await skips(true);
  await page.goto("/index.html");
  await skips(true);
  await page.goto("/index.html?to=Abu");
  await skips(false);
  await land(page);
  await page.locator("#seal").click({ force: true });
  expect(await page.evaluate(() => localStorage.getItem("introFor"))).toBe("Abu");
  await page.goto("/index.html?to=Khala#family");
  await skips(true);
});

const LONG = "Uncle Muhammad Abdullah & Aunty Khadijah Rahman";
const SIZES = [[320, 568], [390, 844], [1280, 800], [568, 320], [664, 340], [740, 360], [844, 390]];

const boxes = (page, selectors) => page.evaluate((list) => list.map((s) => {
  const r = document.querySelector(s).getBoundingClientRect();
  return { s, left: r.left, right: r.right, top: r.top, bottom: r.bottom };
}), selectors);
const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

for (const [width, height] of SIZES) {
  test(`skip, doves and envelope keep to their own space at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, "/index.html?to=" + encodeURIComponent(LONG));
    await land(page);
    const [skip, ...others] = await boxes(page, ["#skip", ".fig-l svg", ".fig-r svg", ".env-wrap", "#envTo", "#seal", "#openCaption"]);
    expect(others.filter((o) => hit(skip, o)).map((o) => o.s)).toEqual([]);
    expect(skip.bottom - skip.top).toBeGreaterThanOrEqual(44);
    expect(skip.right).toBeLessThanOrEqual(width);
    expect(skip.bottom).toBeLessThanOrEqual(height);
    const [tap, env, ...doves] = await boxes(page, [".cap4 .tap", ".env-wrap", ".cdove-l > svg:first-child", ".cdove-r > svg:first-child"]);
    for (const d of doves) {
      expect(hit(d, tap), d.s + " over the tap line").toBe(false);
      expect(d.left).toBeGreaterThanOrEqual(0);
      expect(d.right).toBeLessThanOrEqual(width);
    }
    expect(env.bottom).toBeLessThanOrEqual(height - (height <= 500 ? 20 : 0));
  });
}

// wide capitals and many m's: the names that used to take a third line
const WIDE = [
  "Dr Muhammad Usman Mahmood and Mrs Hamna Mahmood",
  "Mohammed Muhammad Mahmood and Maryam Mahmood Ahmed"
];
// how many lines the name takes, and how far its box starts below the wax
// (layout offsets: the seal is centred on offsetTop and pulses to 105%)
const nameFit = (page) => page.evaluate(() => {
  const e = document.getElementById("envTo"), s = document.getElementById("seal"), c = getComputedStyle(e);
  return {
    lines: Math.round((e.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)) / parseFloat(c.lineHeight)),
    clear: e.offsetTop - (s.offsetTop + s.offsetHeight * 0.525),
    size: parseFloat(c.fontSize)
  };
});
async function fits(page, label) {
  const { lines, clear } = await nameFit(page);
  expect(lines, label).toBeLessThanOrEqual(2);
  expect(clear, label).toBeGreaterThanOrEqual(0);
}

const NAMES = ["Uncle Mohammed & family", "Rumaisah Mahmood Ahmed", ...WIDE];
for (const [width, height] of [[375, 548], [375, 667], [390, 844], [568, 320], [768, 1024]]) {
  test(`wide and mid-length names sit below the seal at ${width}x${height}`, async ({ page }) => {
    test.slow(); // four page loads
    await page.setViewportSize({ width, height });
    await mockTreeFetch(page);
    for (const name of NAMES) {
      await page.goto("/index.html?to=" + encodeURIComponent(name));
      await page.evaluate(() => document.fonts.ready);
      await fits(page, name);
    }
  });
}

test("the name is fitted again when the phone is turned, both ways", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await open(page, "/index.html?to=" + encodeURIComponent(WIDE[1]));
  const wide = (await nameFit(page)).size;
  await page.setViewportSize({ width: 320, height: 568 });
  await expect.poll(async () => (await nameFit(page)).lines).toBeLessThanOrEqual(2);
  await fits(page, "upright");
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(async () => (await nameFit(page)).size).toBe(wide);
  await fits(page, "sideways again");
});

test("real 45 to 50 character names stay in two lines on the paper, below the seal, at 320", async ({ page }) => {
  test.slow(); // four page loads
  await page.setViewportSize({ width: 320, height: 568 });
  await mockTreeFetch(page);
  for (const name of [
    "Auntie Nasreen and Uncle Mohammed and family!".slice(0, 44) + " too",
    LONG,
    "Grandma Mumtaz Begum and Grandad Mushtaq Ahmed",
    "Auntie Shabnam, Uncle Waqar and all the family",
    ...WIDE
  ]) {
    expect(name.length).toBeGreaterThanOrEqual(45);
    expect(name.length).toBeLessThanOrEqual(50);
    await page.goto("/index.html?to=" + encodeURIComponent(name));
    await page.evaluate(() => document.fonts.ready);
    await land(page);
    await expect(page.locator("#envTo")).toHaveText("for " + name);
    const [to, env, seal] = await boxes(page, ["#envTo", ".env-wrap", "#seal"]);
    const lines = await page.locator("#envTo").evaluate((e) => {
      const c = getComputedStyle(e);
      return Math.round((e.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)) / parseFloat(c.lineHeight));
    });
    expect(lines, name).toBeLessThanOrEqual(2);
    expect(to.top, name).toBeGreaterThanOrEqual(seal.bottom);
    expect(to.bottom).toBeLessThanOrEqual(env.bottom);
    expect(to.left).toBeGreaterThanOrEqual(env.left);
    expect(to.right).toBeLessThanOrEqual(env.right);
  }
});

for (const width of [320, 375, 390]) {
  test(`both doves are whole on a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await open(page);
    await land(page);
    for (const d of await boxes(page, [".cdove-l > svg:first-child", ".cdove-r > svg:first-child"])) {
      expect(d.left, d.s).toBeGreaterThanOrEqual(0);
      expect(d.right, d.s).toBeLessThanOrEqual(width);
    }
  });
}
