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

// every open card against every other open card and its owner's box
function clashes(page) {
  return page.evaluate(() => {
    const hits = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    const open = [...document.querySelectorAll("#treeContainer .has-fold[aria-expanded=true]")].map((n) => ({
      name: n.querySelector(".node-name").firstChild.nodeValue.trim(),
      owner: n.getBoundingClientRect(),
      card: document.getElementById(n.getAttribute("aria-controls")).firstChild.getBoundingClientRect()
    }));
    const out = [];
    open.forEach((a) => open.forEach((b) => {
      if (a !== b && (hits(a.card, b.card) || hits(a.card, b.owner))) { out.push(a.name + " covers " + b.name); }
    }));
    return out;
  });
}

for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1024, 768], [1280, 800]]) {
  test(`with families opened, shut and reopened no card covers another at ${width}`, async ({ page }) => {
    test.setTimeout(90000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height });
    await openBig(page);
    const count = await page.locator("#treeContainer .has-fold").count();
    expect(count).toBeGreaterThanOrEqual(4);
    const bad = [];
    const nodes = page.locator("#treeContainer .has-fold");
    const tap = (i) => nodes.nth(i).evaluate((el) => el.click());   // no pointer events: nothing tapped away
    const shutAll = () => page.evaluate(() => document.querySelectorAll("#treeContainer .has-fold[aria-expanded=true]")
      .forEach((n) => { n.click(); if (n.getAttribute("aria-expanded") === "true") { n.click(); } }));
    const check = async (step) => {
      (await clashes(page)).forEach((c) => bad.push(step + ": " + c));
    };
    for (let a = 0; a < count; a++) {
      for (let b = 0; b < count; b++) {
        if (a === b) { continue; }
        await shutAll();
        await tap(a); await tap(b); await check(`${a},${b}`);
        await tap(b); await check(`${a},${b} shut`);
        await tap(b); await check(`${a},${b} again`);
        await tap(a); await tap(a); await check(`${a},${b} first again`);
      }
    }
    expect(bad).toEqual([]);
  });
}

for (const names of [["Sulaiman", "Zahra"], ["Abdurrahman", "Sulaiman"], ["Abdurrahman", "Zahra"], ["Zahra", "Abdurrahman"]]) {
  for (const [width, height] of [[1024, 768], [1280, 800]]) {
    test(`real clicks on ${names.join(" then ")} leave the cards apart at ${width}`, async ({ page, isMobile }) => {
      test.skip(!!isMobile, "mouse sizes");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height });
      await openBig(page);
      const [first, second] = names.map((n) => box(page, n));
      await first.click();
      await second.click();
      await page.waitForTimeout(500);
      expect(await clashes(page)).toEqual([]);
      if (await second.getAttribute("aria-expanded") === "true") {
        await second.click();
        await second.click();
        await page.waitForTimeout(500);
        expect(await clashes(page)).toEqual([]);
      }
    });
  }
}

test("tapping a family shut and open again does not float it over another", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "touch screens");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 667 });
  await openBig(page);
  for (const name of ["Abdurrahman", "Zahra", "Zahra", "Zahra"]) {
    await box(page, name).tap();
    await page.waitForTimeout(300);
    expect(await clashes(page)).toEqual([]);
  }
  await expect(box(page, "Zahra")).toHaveAttribute("aria-expanded", "true");
  await expect(box(page, "Abdurrahman")).toHaveAttribute("aria-expanded", "true");
});

test("a mouse passing over a box whose card belongs in the page says nothing", async ({ page, isMobile }) => {
  test.skip(!!isMobile, "mouse only");
  await page.setViewportSize({ width: 1280, height: 800 });
  await openMock(page);
  await page.evaluate(() => {
    window.toggles = [];
    document.getElementById("treeContainer").addEventListener(FamilyTree.TOGGLE_EVENT, (e) => window.toggles.push(e.detail));
  });
  const zahra = box(page, "Zahra");
  await zahra.hover();
  await page.waitForTimeout(600);
  await expect(zahra).toHaveAttribute("aria-expanded", "false");
  expect(await page.evaluate(() => window.toggles)).toEqual([]);
  await zahra.click();
  expect(await page.evaluate(() => window.toggles)).toEqual([{ id: "p-cousin", open: true }]);
});

for (const typing of [true, false]) {
  test(`Escape ${typing ? "while typing" : "with nothing focused"} below an open card does not move the page`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await openBig(page);
    const dad = box(page, "Abdurrahman");
    await dad.evaluate((el) => el.click());
    await expect(page.locator('#treeContainer .fold-twigs[data-inflow="1"]:not([hidden])')).toBeVisible();
    await page.waitForTimeout(700);
    const field = page.locator(".bf-field textarea").first();
    await field.evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().top - 300, behavior: "instant" }));
    if (typing) { await field.fill("Congratulations"); await field.focus(); }
    else { await page.evaluate(() => document.activeElement.blur()); }
    const before = await field.evaluate((el) => el.getBoundingClientRect().top);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    expect(Math.abs(await field.evaluate((el) => el.getBoundingClientRect().top) - before)).toBeLessThanOrEqual(2);
    await expect(dad).toHaveAttribute("aria-expanded", "true");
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

test("turning a tablet with cards open leaves nothing inside them wider than the card", async ({ page }) => {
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

test("a tablet still settling after a turn is drawn once more", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openBig(page);
  // after the first redraw, leave behind the stale line a late-settling screen
  // would. Added after the tree's own resize listener, so it always runs
  // between its two redraws
  await page.evaluate(() => {
    window.addEventListener("resize", () => setTimeout(() => {
      document.querySelector("#treeContainer .flow-link .leg-saif").setAttribute("d", "M0 0");
      window.disturbed = true;
    }, 250), { once: true });
  });
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForFunction(() => window.disturbed);
  await expect.poll(() => page.locator("#treeContainer .flow-link .leg-saif").getAttribute("d")).not.toBe("M0 0");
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
