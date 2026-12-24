// How the family tree is drawn: the couple's two branches, closing a card that
// sits in the page, what an opened card may cover, how boxes are named for
// screen readers, and the open-state helpers.
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mockSupabase, mockTreeFetch, watchConsole, TREE_PEOPLE, TREE_RELATIONSHIPS } from "./helpers.mjs";
import { BIG_PEOPLE, BIG_RELATIONSHIPS } from "./big-family.mjs";

async function unlock(page) {
  await page.goto("/index.html#family");
  await page.locator("#unlockFamily").click();
  await expect(page.locator("#treeContainer .sides")).toBeVisible();
  await page.waitForTimeout(500);
}
async function openMock(page, extra) {
  await mockTreeFetch(page, extra);
  await unlock(page);
}
async function openBig(page) {
  await mockSupabase(page, {
    "POST /rest/v1/rpc/public_tree": { people: BIG_PEOPLE, relationships: BIG_RELATIONSHIPS },
    "GET /rest/v1/blessings": []
  });
  await unlock(page);
}
const box = (page, name) => page.locator("#treeContainer .has-fold", { hasText: name }).first();
const onScreen = (locator) => locator.evaluate((el) => {
  const r = el.getBoundingClientRect();
  return r.top >= 0 && r.bottom <= window.innerHeight;
});

// where each drawn leg ends, and where it should: over its side, above the heading
function legs(page) {
  return page.evaluate(() => [...document.querySelectorAll("#treeContainer .flow-link path")]
    .filter((p) => p.style.display !== "none")
    .map((p) => {
      const side = p.getAttribute("class").replace("leg-", "");
      const end = p.getPointAtLength(p.getTotalLength()).matrixTransform(p.getScreenCTM());
      const col = document.querySelector("#treeContainer .side-" + side);
      const r = col.getBoundingClientRect();
      const headTop = r.top + col.querySelector(".side-label").offsetTop;
      return { side, offCentre: Math.abs(end.x - (r.left + r.width / 2)), gap: headTop - end.y };
    }));
}
async function expectLegs(page, sides) {
  await expect.poll(async () => (await legs(page)).map((l) => l.side)).toEqual(sides);
  await expect.poll(async () => (await legs(page))
    .every((l) => l.offCentre <= 4 && l.gap >= 0 && l.gap <= 16)).toBe(true);
}

for (const width of [768, 1024, 1280, 1920]) {
  test(`each branch ends over its own side at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openBig(page);
    await expectLegs(page, ["saif", "rumaisah"]);
  });
}

test("stacked sides get one short stem, and turning the screen redraws it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openBig(page);
  await expectLegs(page, ["saif"]);
  expect(await page.locator("#treeContainer .flow-link").evaluate((el) => el.getBoundingClientRect().height)).toBeLessThanOrEqual(40);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expectLegs(page, ["saif", "rumaisah"]);
  await page.locator("#viewToggle").click();   // the whole family stacks the sides
  await expectLegs(page, ["saif"]);
});

test("a card in the page has a close button that goes back to its owner", async ({ page }) => {
  const con = watchConsole(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await openBig(page);
  const dad = box(page, "Abdurrahman");
  await dad.evaluate((el) => el.click());
  const close = page.locator("#treeContainer .fold-twigs:not([hidden]) .fold-close").first();
  await expect(close).toBeVisible();
  await expect(close).toHaveText("Close this family");
  const size = await close.boundingBox();
  expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(44);
  await close.scrollIntoViewIfNeeded();
  await close.click();
  await expect(dad).toHaveAttribute("aria-expanded", "false");
  await expect(dad).toBeFocused();
  expect(await onScreen(dad)).toBe(true);
  con.assertClean();
});

test("the close button is hidden on floating cards and in the whole-family view", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openBig(page);
  const shown = await page.evaluate(() => [...document.querySelectorAll("#treeContainer .fold")].map((f) => {
    f.hidden = false;
    f.removeAttribute("data-inflow");
    return getComputedStyle(f.querySelector(".fold-close")).display;
  }));
  expect(shown.every((d) => d === "none")).toBe(true);
  await page.locator("#viewToggle").click();
  await expect(page.locator("#treeContainer .fold-close:visible")).toHaveCount(0);
});

test("Escape deep inside a tall card lands back on its owner", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await openBig(page);
  const dad = box(page, "Abdurrahman");
  await dad.focus();
  await page.keyboard.press("Enter");
  const card = page.locator('#treeContainer .fold-twigs[data-inflow="1"]:not([hidden])');
  await expect(card).toBeVisible();
  await page.waitForTimeout(700);
  await card.evaluate((el) => {
    window.scrollBy({ top: el.getBoundingClientRect().top + el.offsetHeight * 0.75, behavior: "instant" });
  });
  expect(await onScreen(dad)).toBe(false);
  await page.keyboard.press("Escape");
  await expect(dad).toHaveAttribute("aria-expanded", "false");
  await expect(dad).toBeFocused();
  expect(await onScreen(dad)).toBe(true);   // at once: no animated travel
});

test("own-family cards say whose they are, and groups are named", async ({ page }) => {
  await openMock(page);
  const card = page.getByRole("group", { name: "Arisha's family", exact: true });
  await expect(card.locator(".tw-title")).toHaveText("Arisha's family");
  await expect(card.locator(".tw-title")).toBeVisible();
  await expect(page.getByRole("group", { name: "Children of Abu (Saif's Father) and Ammi (Saif's Mother)" })).toBeVisible();
  await expect(card.getByRole("group", { name: "Arisha and Arisha's Husband" })).toBeVisible();
});

test("boxes are named starting with the words on them", async ({ page }) => {
  await openMock(page);
  const arisha = box(page, "Arisha");
  await expect(arisha).toHaveAttribute("aria-label", "Arisha, sibling, own family");
  await expect(arisha).toHaveAttribute("title", "Arisha's own family");
});

test("the unlocked tree passes axe, including names that match what is shown", async ({ page }) => {
  await openBig(page);
  await page.waitForTimeout(800);
  const named = await new AxeBuilder({ page }).include("#treeContainer")
    .withRules(["label-content-name-mismatch"]).analyze();
  expect(named.violations).toEqual([]);
  expect(named.passes.length).toBeGreaterThan(0);
  const usual = await new AxeBuilder({ page }).include("#treeContainer").withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(usual.violations.filter((v) => ["serious", "critical"].includes(v.impact))).toEqual([]);
});

for (const [width, height] of [[320, 568], [768, 1024], [1280, 800]]) {
  test(`with two families open no card covers an owner's name at ${width}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height });
    await openBig(page);
    const covered = await page.evaluate(() => {
      const out = [];
      const nodes = [...document.querySelectorAll("#treeContainer .has-fold")];
      const isOpen = (n) => n.getAttribute("aria-expanded") === "true";
      const hits = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
      // click() sends no pointer events, so one opening does not shut another
      nodes.forEach((a) => nodes.forEach((b) => {
        if (a === b) { return; }
        nodes.forEach((n) => { if (isOpen(n)) { n.click(); } });
        a.click();
        b.click();
        [a, b].forEach((own) => [a, b].forEach((other) => {
          if (own === other) { return; }
          const card = document.getElementById(own.getAttribute("aria-controls")).firstChild;
          if (hits(card.getBoundingClientRect(), other.querySelector(".node-name").getBoundingClientRect())) {
            out.push(own.textContent + " covers " + other.textContent);
          }
        }));
      }));
      return out;
    });
    expect(covered).toEqual([]);
  });
}

test("names of 8 to 11 letters are not split mid-word on the narrowest phones", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const names = ["Mohammed", "Khadijah", "Shahnawaz", "Muhammadm", "Abdurrahim", "Abdurrahman", "Muhammadmma"];
  const people = [...TREE_PEOPLE];
  const relationships = [...TREE_RELATIONSHIPS];
  names.forEach((name, i) => {
    people.push({ id: "n" + i, name, side: "saif", is_kid: false, relation: "sibling" },
      { id: "w" + i, name, side: "saif", is_kid: false, relation: "sibling-in-law" });
    relationships.push({ id: "na" + i, from_person: "p-abu", to_person: "n" + i, type: "parent_of" },
      { id: "nb" + i, from_person: "n" + i, to_person: "w" + i, type: "spouse_of" });
  });
  await openMock(page, { "POST /rest/v1/rpc/public_tree": { people, relationships } });
  await page.locator("#viewToggle").click();
  await page.waitForTimeout(700);
  const split = await page.evaluate(() => [...document.querySelectorAll("#treeContainer .node-name")]
    .map((p) => p.firstChild)
    .filter((t) => t.nodeType === 3 && !/[ -]/.test(t.nodeValue))
    .filter((t) => {
      const range = document.createRange();
      range.selectNodeContents(t);
      return t.parentNode.offsetWidth && new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1;
    })
    .map((t) => t.nodeValue));
  expect(split).toEqual([]);
});

test("turning a tablet with cards open leaves no sideways scroll inside them", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openBig(page);
  const folds = page.locator("#treeContainer .has-fold");
  for (let i = 0; i < await folds.count(); i++) {
    const node = folds.nth(i);
    if (await node.getAttribute("aria-expanded") !== "true") { await node.evaluate((el) => el.click()); }
  }
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(700);
  const wide = await page.evaluate(() => [...document.querySelectorAll("#treeContainer .fold:not([hidden]), #treeContainer .fold:not([hidden]) *")]
    .filter((el) => el.clientWidth > 0 && (el.scrollWidth - el.clientWidth > 1 || el.scrollLeft > 0))
    .map((el) => el.getAttribute("class")));
  expect(wide).toEqual([]);
});

test("open cards and focus can be read, put back on a redrawn tree, and are announced", async ({ page }) => {
  await openMock(page);
  await page.evaluate(() => {
    window.toggles = [];
    document.getElementById("treeContainer").addEventListener(FamilyTree.TOGGLE_EVENT, (e) => window.toggles.push(e.detail));
  });
  await box(page, "Arisha").evaluate((el) => el.click());   // shut a kept-open one
  await box(page, "Zahra").focus();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.toggles)).toEqual([
    { id: "p-arisha", open: false }, { id: "p-cousin", open: true }
  ]);
  const state = await page.evaluate(() => FamilyTree.getOpenState(document.getElementById("treeContainer")));
  expect(state.open.sort()).toEqual(["p-cousin", "p-tayyibah"]);
  expect(state.focus).toBe("p-cousin");

  await page.evaluate(async (saved) => {
    const container = document.getElementById("treeContainer");
    FamilyTree.render(container, await TreeData.fetchApprovedTree(), {});
    container.querySelector(".sides").hidden = false;
    FamilyTree.redraw(container);
    FamilyTree.restoreOpenState(container, saved);
  }, state);
  await page.waitForTimeout(300);   // the kept-open families open a moment after drawing
  await expect(box(page, "Arisha")).toHaveAttribute("aria-expanded", "false");
  await expect(box(page, "Tayyibah")).toHaveAttribute("aria-expanded", "true");
  await expect(box(page, "Zahra")).toHaveAttribute("aria-expanded", "true");
  await expect(box(page, "Zahra")).toBeFocused();
});
