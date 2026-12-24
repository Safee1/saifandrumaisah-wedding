// The invitation card at its limits (narrow, very large text, short laptop),
// the "Good to know" lines, the footer, the closing picture and printing.
import { test, expect } from "@playwright/test";
import { mockTreeFetch } from "./helpers.mjs";

async function open(page, width, height, opts = {}) {
  await page.setViewportSize({ width, height });
  await mockTreeFetch(page);
  if (!opts.firstVisit) {
    await page.addInitScript(() => { try { localStorage.setItem("introSeen", "1"); } catch (e) {} });
  }
  if (opts.bigText) {
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => { document.documentElement.style.fontSize = "32px"; });
    });
  }
  await page.goto("/index.html");
  await page.evaluate(() => document.fonts.ready);
}

// boxes of the card, its frame and the sealed venue bar, plus the drawn text
// of the two names (their elements are as wide as the card; the letters may not be)
function measure(page) {
  return page.evaluate(() => {
    const box = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { left: b.left, right: b.right, width: b.width, bottom: b.bottom }; };
    const names = [...document.querySelectorAll(".names .name")].map((n) => {
      const r = document.createRange(); r.selectNodeContents(n);
      const b = r.getBoundingClientRect();
      return { left: b.left, right: b.right, size: parseFloat(getComputedStyle(n).fontSize) };
    });
    // offsetWidth ignores the card's rise-in scale
    return { card: box(".card"), frame: box(".border-svg"), bar: box("#revealVenue"), barWidth: document.getElementById("revealVenue").offsetWidth, names,
      spill: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
}

const cardAtRest = (page) => page.locator(".card").evaluate((el) =>
  Promise.all(el.getAnimations().map((a) => a.finished)));

test("320px: the sealed venue bar stays inside the card frame", async ({ page }) => {
  await open(page, 320, 568);
  await cardAtRest(page);
  const m = await measure(page);
  expect(m.bar.left).toBeGreaterThanOrEqual(m.frame.left);
  expect(m.bar.right).toBeLessThanOrEqual(m.frame.right);
});

for (const [w, h] of [[390, 844], [1280, 800]]) {
  test(`the venue bar is still 272px wide at ${w}px`, async ({ page }) => {
    await open(page, w, h);
    expect((await measure(page)).barWidth).toBe(272);
  });
}

for (const [w, h] of [[320, 568], [390, 844], [1024, 768], [1280, 700], [1280, 800], [1440, 900]]) {
  test(`text set twice as large: names and bar stay in the card at ${w}x${h}`, async ({ page }) => {
    await open(page, w, h, { bigText: true });
    await cardAtRest(page);
    const m = await measure(page);
    for (const n of [...m.names, m.bar]) {
      expect(n.left).toBeGreaterThanOrEqual(m.card.left);
      expect(n.right).toBeLessThanOrEqual(m.card.right);
    }
    for (const n of m.names) {
      expect(n.left).toBeGreaterThanOrEqual(m.frame.left);
      expect(n.right).toBeLessThanOrEqual(m.frame.right);
    }
    expect(m.spill).toBeLessThanOrEqual(0);
    // overflow-x is hidden on the body, so ask the elements themselves too
    const outside = await page.evaluate(() => [...document.querySelectorAll("main *:not(svg *)")]
      .filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
      .map((e) => e.tagName + "." + e.getAttribute("class")));
    expect(outside).toEqual([]);
  });
}

test("normal text keeps the names at the size they had", async ({ page }) => {
  for (const [w, h, size] of [[320, 800, 46.4], [320, 568, 37.6], [390, 844, 46.8], [768, 1024, 64]]) {
    await open(page, w, h);
    expect((await measure(page)).names[1].size).toBeCloseTo(size, 1);
  }
});

test("the bar's sweep moves with transform only, and stops for reduced motion", async ({ page }) => {
  await open(page, 390, 844);
  const read = () => page.evaluate(() => {
    const bar = document.getElementById("revealVenue");
    const frames = document.getAnimations()
      .filter((a) => a.animationName === "shimmer")
      .flatMap((a) => a.effect.getKeyframes())
      .flatMap((k) => Object.keys(k).filter((p) => !["offset", "computedOffset", "easing", "composite"].includes(p)));
    return { bar: getComputedStyle(bar).animationName, sweep: getComputedStyle(bar, "::before").animationName,
      clip: getComputedStyle(bar).overflow, props: [...new Set(frames)] };
  });
  const moving = await read();
  expect(moving.bar).toBe("none");
  expect(moving.sweep).toBe("shimmer");
  expect(moving.clip).toBe("hidden");
  expect(moving.props).toEqual(["transform"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await read()).sweep).toBe("none");
});

for (const [w, h] of [[320, 568], [320, 800], [390, 844], [768, 1024], [1280, 800]]) {
  test(`no short word is left alone on a last line at ${w}x${h}`, async ({ page }) => {
    await open(page, w, h);
    await cardAtRest(page);
    const stranded = await page.evaluate(() => [".pre", ".invite-line", "#revealTeaser", ".footer", ".facts li", ".close-line"]
      .flatMap((sel) => [...document.querySelectorAll(sel)])
      .map((el) => {
        const words = [];
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let node = walk.nextNode(); node; node = walk.nextNode()) {
          for (const m of node.data.matchAll(/\S+/g)) {
            const r = document.createRange();
            r.setStart(node, m.index); r.setEnd(node, m.index + m[0].length);
            const b = r.getClientRects()[0];
            if (b && b.width) words.push({ text: m[0], mid: b.top + b.height / 2 });
          }
        }
        const lastMid = Math.max(...words.map((x) => x.mid));
        const last = words.filter((x) => lastMid - x.mid < 8);
        return last.length === 1 && words.length > 1 && last[0].text.length < 7 && el.className !== "footer"
          ? el.className + ": " + last[0].text : null;
      }).filter(Boolean));
    expect(stranded).toEqual([]);
  });
}

test("a short laptop screen shows the whole card", async ({ page }) => {
  await open(page, 1280, 800);
  await cardAtRest(page);
  expect((await measure(page)).card.bottom).toBeLessThanOrEqual(800);
});

test("Good to know: three lines straight after the card, with a way to reply", async ({ page }) => {
  await open(page, 390, 844);
  await expect(page.locator(".hero + #facts h2")).toHaveText("Good to know");
  await expect(page.locator("#facts li")).toHaveCount(3);
  await expect(page.locator("#facts li").nth(2)).toBeVisible();
  await expect(page.locator("#facts a")).toHaveAttribute("href", "rsvp.html");
});

test("Good to know: the 'please wait' line goes once everything is revealed", async ({ page }) => {
  await page.route("**/js/config.js*", (route) => route.fulfill({
    contentType: "application/javascript",
    body: "window.WeddingConfig = " + JSON.stringify({
      date: "2099-01-15T12:00:00Z", travel: { show: false, destination: "", country: "" },
      reveal: { at: null, show: true, country: "Dummyland", month: "January 2099", day: "15", venue: "Dummy Hall" }
    }) + ";"
  }));
  await open(page, 390, 844);
  await expect(page.locator("#factWait")).toBeHidden();
  await expect(page.locator("#facts li:visible")).toHaveCount(2);
});

test("footer: privacy has its own line without the dot on a phone, and shares it on a laptop", async ({ page }) => {
  await open(page, 390, 844);
  await expect(page.locator(".foot-dot")).toBeHidden();
  await expect(page.locator(".footer a")).toHaveCSS("display", "block");
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator(".foot-dot")).toBeVisible();
  await expect(page.locator(".footer a")).toHaveCSS("display", "inline");
});

test("closing picture: the opening's paints, one ring and his hand closed around her finger", async ({ page }) => {
  await open(page, 390, 844);
  await expect(page.getByRole("img", { name: "Saif placing a ring on Rumaisah's finger" })).toHaveCount(1);
  await expect(page.locator(".moment .mo-ring")).toHaveCount(1);
  const drawn = await page.evaluate(() => {
    const fills = [".mo-coat", ".mo-gown"].map((s) => getComputedStyle(document.querySelector(".moment " + s)).fill);
    const paints = ["g-coat", "g-gown"].map((id) => document.querySelectorAll("#" + id + " stop").length);
    const hand = document.querySelector(".moment .mo-hand");
    const at = (x, y) => hand.isPointInFill(Object.assign(hand.ownerSVGElement.createSVGPoint(), { x, y }));
    // the notch that used to sit between two prongs, and her finger's tip
    const solid = [[190, 102], [194, 97], [195, 102], [197, 107], [202, 105]].every(([x, y]) => at(x, y));
    return { fills, paints, solid, pieces: (hand.getAttribute("d").match(/M/gi) || []).length };
  });
  expect(drawn.fills[0]).toMatch(/#g-coat/);
  expect(drawn.fills[1]).toMatch(/#g-gown/);
  expect(drawn.paints).toEqual([2, 2]);
  expect(drawn.solid).toBe(true);
  expect(drawn.pieces).toBe(1);
});

for (const firstVisit of [true, false]) {
  test(`printing on a ${firstVisit ? "first" : "return"} visit gives the card, the facts and the address`, async ({ page }) => {
    await open(page, 768, 1024, { firstVisit });
    await page.emulateMedia({ media: "print" });
    for (const sel of [".story", ".family-section", ".bless-section", "#travel", ".replay-wrap"]) {
      await expect(page.locator(sel)).toBeHidden();
    }
    for (const sel of [".petal"]) {
      for (const el of await page.locator(sel).all()) await expect(el).toBeHidden();
    }
    for (const sel of [".card", ".names .name >> nth=1", "#revealTeaser", ".rsvp-cta", "#facts", ".moment"]) {
      await expect(page.locator(sel)).toBeVisible();
    }
    const look = await page.evaluate(() => {
      const css = (s, p) => getComputedStyle(document.querySelector(s))[p];
      const faded = [...document.querySelectorAll(".card, .st, .floral, .floral .bud, .moment")]
        .filter((e) => !e.hidden && getComputedStyle(e).opacity !== "1").length;
      const moving = [...document.querySelectorAll(".card, .st, .floral, .floral path, .border-svg rect")]
        .filter((e) => getComputedStyle(e).animationName !== "none").length;
      return { faded, moving, border: css(".border-svg rect", "strokeDashoffset"), flower: css(".floral path", "strokeDashoffset"),
        ink: css(".rsvp-cta", "color"), line: css(".rsvp-cta", "borderTopStyle"), shadow: css(".rsvp-cta", "boxShadow"),
        address: getComputedStyle(document.querySelector(".rsvp-cta"), "::after").content };
    });
    expect(look).toEqual({ faded: 0, moving: 0, border: "0px", flower: "0px", ink: "rgb(34, 48, 73)",
      line: "solid", shadow: "none", address: '"saifandrumaisah.com/rsvp.html"' });
  });
}
