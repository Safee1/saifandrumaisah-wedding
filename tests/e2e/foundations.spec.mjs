// What only a browser can show about the shared foundations: real weights,
// lining figures, a visible keyboard focus ring and visible field edges.
import { test, expect } from "@playwright/test";
import { mockSupabase, mockTreeFetch } from "./helpers.mjs";

const FORMS = ["/rsvp.html", "/add-to-tree.html"];

async function open(page, url) {
  if (url === "/rsvp.html") await mockSupabase(page, { "POST /rest/v1/rpc/rsvp_headcount": 11 });
  else await mockTreeFetch(page);
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
}

test("weights 500, 600 and 700 are three different real weights", async ({ page }) => {
  await open(page, "/rsvp.html");
  const widths = await page.evaluate(async () => {
    const out = [];
    for (const weight of [500, 600, 700]) {
      await document.fonts.load(weight + " 100px 'Cormorant Garamond'");
      const span = document.createElement("span");
      span.textContent = "Muhammad Rumaisah MMMMMMMM";
      span.style.cssText = "position:absolute;white-space:nowrap;font:" + weight + " 100px 'Cormorant Garamond'";
      document.body.appendChild(span);
      out.push(span.getBoundingClientRect().width);
      span.remove();
    }
    return out;
  });
  expect(widths[1]).toBeGreaterThan(widths[0] + 1);
  expect(widths[2]).toBeGreaterThan(widths[1] + 1);
});

test("number boxes, headcount and typing fields use lining figures", async ({ page }) => {
  await open(page, "/rsvp.html");
  for (const sel of ["#adults", "#children", "#headcountNum", "#name", "#note"]) {
    await expect(page.locator(sel)).toHaveCSS("font-variant-numeric", "lining-nums");
  }
});

async function tabTo(page, selector, key) {
  for (let i = 0; i < 40; i++) {
    if (await page.evaluate((s) => document.activeElement.matches(s), selector)) return;
    await page.keyboard.press(key);
  }
  throw new Error("could not tab to " + selector);
}

async function expectRing(locator) {
  await expect(locator).toHaveCSS("outline-style", "solid");
  await expect(locator).toHaveCSS("outline-width", "2px");
  await expect(locator).toHaveCSS("outline-offset", "2px");
}

// WebKit only tabs to radios and tick boxes with Option held, as Safari does.
const tabKey = (browserName) => (browserName === "webkit" ? "Alt+Tab" : "Tab");

test("keyboard focus: a solid 2px ring on a text field and a radio choice", async ({ page, browserName }) => {
  await open(page, "/rsvp.html");
  await tabTo(page, "#name", tabKey(browserName));
  await expectRing(page.locator("#name"));
  await tabTo(page, "#likDefinitely", tabKey(browserName));
  await expectRing(page.locator('label[for="likDefinitely"]'));
});

test("keyboard focus: a solid 2px ring on a tick box and a select", async ({ page, browserName }) => {
  await open(page, "/add-to-tree.html");
  await expect(page.locator("#submitBtn")).toBeEnabled();
  await tabTo(page, "#linkTo", tabKey(browserName));
  await expectRing(page.locator("#linkTo"));
  await tabTo(page, "#isKid", tabKey(browserName));
  await expectRing(page.locator("#isKid"));
});

test("keyboard focus: the blessing box on the invitation has the ring too", async ({ page }) => {
  // the section link skips the story, which keeps the page behind it out of reach
  await open(page, "/index.html#blessings");
  await page.locator("#bfName").evaluate((el) => el.focus());
  await page.keyboard.press("Shift");
  await expectRing(page.locator("#bfName"));
});

// contrast of the (see-through) border colour once laid over the card behind it
async function edgeContrast(page, selector) {
  return page.locator(selector).first().evaluate((el) => {
    const nums = (c) => c.match(/[\d.]+/g).map(Number);
    let box = el.parentElement;
    while (box && (nums(getComputedStyle(box).backgroundColor)[3] === 0)) box = box.parentElement;
    const under = nums(getComputedStyle(box || document.body).backgroundColor);
    const edge = nums(getComputedStyle(el).borderTopColor);
    const a = edge.length > 3 ? edge[3] : 1;
    const lum = (rgb) => rgb.slice(0, 3).map((v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const seen = [0, 1, 2].map((i) => a * edge[i] + (1 - a) * under[i]);
    const [hi, lo] = [lum(seen), lum(under)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  });
}

test("idle field edges are at least 3:1 against the card", async ({ page }) => {
  const fields = {
    "/rsvp.html": ["#name", "#adults", "#note", 'label[for="likDefinitely"]'],
    "/add-to-tree.html": ["#name", "#linkTo", "#note"],
    "/index.html": ["#bfName", "#bfMsg", "#familyCodeInput"]
  };
  for (const url of [...FORMS, "/index.html"]) {
    await open(page, url);
    for (const sel of fields[url]) {
      expect(await edgeContrast(page, sel), url + " " + sel).toBeGreaterThanOrEqual(3);
    }
  }
});
