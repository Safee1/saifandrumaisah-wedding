// An opened family wraps onto as many rows as it needs: nothing scrolls
// sideways, nothing is cut off at the edge, and the connectors follow.
import { test, expect } from "@playwright/test";
import { mockSupabase, mockTreeFetch, watchConsole } from "./helpers.mjs";
import { BIG_PEOPLE, BIG_RELATIONSHIPS } from "./big-family.mjs";

async function openBigTree(page) {
  await mockSupabase(page, {
    "POST /rest/v1/rpc/public_tree": { people: BIG_PEOPLE, relationships: BIG_RELATIONSHIPS },
    "POST /rest/v1/rpc/rsvp_headcount": 12,
    "GET /rest/v1/blessings": []
  });
  await page.goto("/index.html#family");
  await page.locator("#unlockFamily").click();
  await expect(page.locator("#treeContainer .sides")).toBeVisible();
  await page.waitForTimeout(500);
}

// body hides horizontal overflow, so measure every box and line themselves
function problems(page) {
  return page.evaluate(() => {
    const out = [];
    const vw = document.documentElement.clientWidth;
    const shown = (el) => el.getClientRects().length > 0;
    const rect = (el) => el.getBoundingClientRect();
    const all = (sel, root = document) => [...root.querySelectorAll(sel)].filter(shown);
    all("#treeContainer .k-node, #treeContainer .p-node, #treeContainer .fold-card, #treeContainer svg.lines path").forEach((el) => {
      const r = rect(el);
      if (r.left < -0.5 || r.right > vw + 0.5) { out.push("off screen: " + el.getAttribute("class") + " " + el.textContent); }
    });
    all("#treeContainer .chart, #treeContainer .chart-scroll, #treeContainer .fold-card").forEach((el) => {
      if (el.scrollWidth > el.clientWidth + 2) { out.push("scrolls sideways: " + el.className); }
    });
    all("#treeContainer .chart").forEach((chart) => {
      const boxes = all(".k-node, .p-node", chart);
      const names = (el) => el.textContent;
      // no two boxes collide
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
        const p = rect(a), q = rect(b);
        if (p.left < q.right - 0.5 && p.right > q.left + 0.5 && p.top < q.bottom - 0.5 && p.bottom > q.top + 0.5) {
          out.push("boxes overlap: " + names(a) + " / " + names(b));
        }
      }));
      const lines = [...chart.querySelectorAll("svg.lines path")].map((path) => {
        const [x1, y1, x2, y2] = path.getAttribute("d").match(/-?\d+(\.\d+)?/g).map(Number);
        const o = rect(chart.querySelector("svg.lines"));
        return { cls: path.getAttribute("class"), x1: x1 + o.left, y1: y1 + o.top, x2: x2 + o.left, y2: y2 + o.top };
      });
      // no connector runs through a box (2.5px spare: a box under the pointer lifts by 2px)
      lines.filter((l) => l.cls !== "ln-marriage").forEach((l) => {
        boxes.forEach((b) => {
          const r = rect(b);
          if (Math.max(l.x1, l.x2) > r.left + 1.5 && Math.min(l.x1, l.x2) < r.right - 1.5 &&
              Math.max(l.y1, l.y2) > r.top + 2.5 && Math.min(l.y1, l.y2) < r.bottom - 2.5) {
            out.push(l.cls + " crosses " + names(b));
          }
        });
      });
      // every child has a tick that lands on the top middle of its box
      all(".fu-kids > .k-node, .fu-kids > .fu > .fu-couple > .k-node:first-child", chart).forEach((kid) => {
        const r = rect(kid);
        const met = lines.some((l) => l.cls === "ln-tick" && Math.abs(l.x2 - (r.left + r.width / 2)) < 2 && Math.abs(l.y2 - r.top) < 3);
        if (!met) { out.push("no tick to " + names(kid)); }
      });
    });
    return out.slice(0, 12);
  });
}

const SIZES = [[320, 568], [375, 548], [375, 667], [768, 1024], [1280, 800]];

for (const [width, height] of SIZES) {
  test(`a large family fits at ${width}x${height}, folded, opened and whole`, async ({ page }) => {
    const con = watchConsole(page);
    await page.setViewportSize({ width, height });
    await openBigTree(page);
    await expect.poll(() => problems(page)).toEqual([]);

    const folds = page.locator(".has-fold");
    for (let i = 0; i < await folds.count(); i++) {
      const node = folds.nth(i);
      if (await node.getAttribute("aria-expanded") === "true") { continue; }
      await node.evaluate((el) => el.click());
      await page.waitForTimeout(200);
      await expect.poll(() => problems(page)).toEqual([]);
      await node.evaluate((el) => el.click());
    }

    await page.locator("#viewToggle").click();
    await page.waitForTimeout(500);
    await expect.poll(() => problems(page)).toEqual([]);
    con.assertClean();
  });
}

test("lines are redrawn when the phone is turned, and turned back", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await openBigTree(page);
  await page.locator("#viewToggle").click();
  for (const [width, height] of [[667, 375], [1280, 800], [320, 568], [375, 667]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(400);
    await expect.poll(() => problems(page), { message: `${width}x${height}` }).toEqual([]);
  }
});

test("relationship labels are at least 11px and names about 15px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await openBigTree(page);
  await page.locator("#viewToggle").click();
  const sizes = await page.evaluate(() => {
    const px = (sel) => [...document.querySelectorAll(sel)].map((el) => parseFloat(getComputedStyle(el).fontSize));
    return { tags: px("#treeContainer .tag"), names: px("#treeContainer .node-name:not(.is-long)"), long: px("#treeContainer .node-name.is-long") };
  });
  expect(Math.min(...sizes.tags)).toBeGreaterThanOrEqual(11);
  expect(Math.min(...sizes.names)).toBeGreaterThanOrEqual(15);
  expect(Math.min(...sizes.long)).toBeGreaterThanOrEqual(12.5);
});

test("the button, the hint above the chart and the one main action", async ({ page }) => {
  await mockTreeFetch(page);
  await page.goto("/index.html#family");
  await expect(page.locator("#unlockFamily .unlock-label")).toHaveText("see our family tree");
  await expect(page.locator("#treeHint")).toBeHidden();
  await page.locator("#unlockFamily").click();
  await expect(page.locator("#treeHint")).toHaveText(/tap a name to meet their family/);
  await expect(page.locator(".legend")).not.toContainText("tap a name");
  expect(await page.evaluate(() => document.querySelector("#treeHint").getBoundingClientRect().bottom <=
    document.querySelector("#treeContainer").getBoundingClientRect().top + 1)).toBe(true);
  await expect(page.locator(".tree-actions .is-main")).toHaveCount(1);
  await expect(page.locator(".tree-actions .is-main")).toHaveId("viewToggle");
  await expect(page.locator(".tree-actions .is-quiet")).toHaveCount(2);
  // measured in one go: the page is still gliding to the hint after the tap
  const below = await page.evaluate(() => {
    const main = document.querySelector("#viewToggle").getBoundingClientRect();
    return [...document.querySelectorAll(".tree-actions .is-quiet")].every((a) => a.getBoundingClientRect().top >= main.bottom);
  });
  expect(below).toBe(true);
});

// what an opened card covers beyond its own side of the tree
function spill(page) {
  return page.evaluate(() => {
    const out = [];
    const hits = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    document.querySelectorAll("#treeContainer .fold:not([hidden])").forEach((fold) => {
      const side = fold.closest(".side");
      const r = fold.getBoundingClientRect();
      if (r.bottom > side.getBoundingClientRect().bottom + 1) { out.push("runs past its side"); }
      const outside = [...document.querySelectorAll(".side, .tree-actions .add-link, #familyCode, #blessings")]
        .filter((el) => el !== side && el.getClientRects().length);
      outside.forEach((el) => { if (hits(r, el.getBoundingClientRect())) { out.push("covers " + (el.id || el.className)); } });
    });
    return out;
  });
}

for (const [width, height] of SIZES) {
  test(`an opened family never covers what follows its side at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openBigTree(page);
    const folds = page.locator(".has-fold");
    for (let i = 0; i < await folds.count(); i++) {
      const node = folds.nth(i);
      if (await node.getAttribute("aria-expanded") === "true") { continue; }
      await node.evaluate((el) => el.click());
      await page.waitForTimeout(150);
      await expect.poll(() => spill(page)).toEqual([]);
      await node.evaluate((el) => el.click());
      await expect(node).toHaveAttribute("aria-expanded", "false");
    }
  });
}

test("a tall family sits in the page, says whose it is, and the buttons below still work", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await openBigTree(page);
  const dad = page.locator(".p-node.has-fold", { hasText: "Abdurrahman" });
  await dad.evaluate((el) => el.click());
  const card = page.locator('.fold-twigs[data-inflow="1"]:not([hidden])');
  await expect(card).toBeVisible();
  await expect(card.locator(".tw-title")).toHaveText("Abdurrahman's brothers & sisters");
  await expect.poll(() => card.evaluate((el) => {
    const top = el.getBoundingClientRect().top;
    return top > -5 && top <= window.innerHeight * 0.6;
  })).toBe(true);
  // tapping elsewhere leaves it, so nothing moves under the finger
  await page.locator(".legend").click();
  await expect(card).toBeVisible();
  await page.locator("#viewToggle").click();
  await expect(page.locator("#viewToggle")).toHaveText("back to the picture");
});

test("hovering never opens a family too tall to float", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openBigTree(page);
  const dad = page.locator(".p-node.has-fold", { hasText: "Abdurrahman" });
  await dad.dispatchEvent("pointerenter", { pointerType: "mouse" });
  await expect(dad).toHaveAttribute("aria-expanded", "false");
  await dad.evaluate((el) => el.click());
  await expect(page.locator('.fold-twigs[data-inflow="1"]:not([hidden])')).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dad).toHaveAttribute("aria-expanded", "false");
});
