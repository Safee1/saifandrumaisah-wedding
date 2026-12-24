// The way into the family tree: the hint and the whole-family button only
// when they can do something, the return visit, the family code, and what
// is announced and focused along the way.
import { test, expect } from "@playwright/test";
import { mockSupabase, mockTreeFetch, watchConsole, TREE_PEOPLE, TREE_RELATIONSHIPS } from "./helpers.mjs";
import { BIG_PEOPLE, BIG_RELATIONSHIPS } from "./big-family.mjs";

// without Zahra the only two tappable names are the ones that start open
const ALL_OPEN = {
  people: TREE_PEOPLE.filter((p) => !p.id.startsWith("p-cousin")),
  relationships: TREE_RELATIONSHIPS.filter((r) => !r.to_person.startsWith("p-cousin") && !r.from_person.startsWith("p-cousin"))
};
const REAL = { people: TREE_PEOPLE.map((p) => (p.id === "p-kid" ? { ...p, name: "Testname" } : p)), relationships: TREE_RELATIONSHIPS };
const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

const node = (page, name) => page.locator("#treeContainer .has-fold", { hasText: name }).first();
const tap = (page, name) => node(page, name).evaluate((el) => el.click());
const focused = (page) => page.evaluate(() => document.activeElement.id || document.activeElement.textContent);

async function unlock(page) {
  await page.goto("/index.html#family");
  await page.locator("#unlockFamily").click();
  await expect(page.locator("#treeContainer .sides")).toBeVisible();
  await expect(node(page, "Arisha")).toHaveAttribute("aria-expanded", "true");
}

test("with every family open there is no hint, and unlocking goes to the tree", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await mockTreeFetch(page, { "POST /rest/v1/rpc/public_tree": ALL_OPEN });
  await unlock(page);
  await expect(node(page, "Tayyibah")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator('#treeContainer .has-fold[aria-expanded="false"]')).toHaveCount(0);
  await expect(page.locator("#treeHint")).toBeHidden();
  await expect(page.locator("#viewToggle")).toBeHidden();
  expect(await focused(page)).toBe("treeContainer");
  await expect.poll(() => page.locator("#treeContainer").evaluate((el) => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(30);
});

test("on a phone the hint and the button follow what is shut, without moving the name tapped", async ({ page }) => {
  const con = watchConsole(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await mockTreeFetch(page, { "POST /rest/v1/rpc/public_tree": ALL_OPEN });
  await unlock(page);
  await page.waitForTimeout(900);
  const arisha = node(page, "Arisha");
  await arisha.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const top = () => arisha.evaluate((el) => el.getBoundingClientRect().top);
  const before = await top();
  await arisha.evaluate((el) => el.click());
  await expect(page.locator("#treeHint")).toBeVisible();
  await expect(page.locator("#viewToggle")).toBeVisible();
  expect(Math.abs(await top() - before)).toBeLessThan(2);
  await arisha.evaluate((el) => el.click());
  await expect(page.locator("#treeHint")).toBeHidden();
  await expect(page.locator("#viewToggle")).toBeHidden();
  expect(Math.abs(await top() - before)).toBeLessThan(2);
  con.assertClean();
});

test("turning or widening the screen brings the button back, and full view never loses its way out", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockTreeFetch(page, { "POST /rest/v1/rpc/public_tree": ALL_OPEN });
  await unlock(page);
  const toggle = page.locator("#viewToggle");
  await expect(toggle).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(toggle).toHaveText("see the whole family");
  await expect(toggle).toBeVisible();
  await toggle.click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  await expect(toggle).toHaveText("back to the picture");
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(toggle).toBeHidden();
});

test("a card pinned after hover had opened it still counts as open", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const loners = Array.from({ length: 30 }, (_, i) => ({ id: "p-l" + i, name: "Friend " + i, side: "saif", is_kid: false, relation: null }));
  await mockTreeFetch(page, { "POST /rest/v1/rpc/public_tree": { people: [...TREE_PEOPLE, ...loners], relationships: TREE_RELATIONSHIPS } });
  await unlock(page);
  await tap(page, "Arisha");
  await tap(page, "Tayyibah");
  const zahra = node(page, "Zahra");
  await zahra.dispatchEvent("pointerenter", { pointerType: "mouse" });
  await expect(zahra).toHaveAttribute("aria-expanded", "true");
  await zahra.evaluate((el) => el.click());
  await tap(page, "Arisha");
  await tap(page, "Tayyibah");
  await expect(page.locator("#treeHint")).toBeHidden();
});

test("back to the tree in the same tab opens it again, quietly", async ({ page }) => {
  let calls = 0;
  await mockTreeFetch(page, { "POST /rest/v1/rpc/public_tree": (route) => { calls++; return route.fulfill(json(REAL)); } });
  await unlock(page);
  expect(await page.evaluate(() => sessionStorage.getItem("treeOpen"))).toBe("1");
  await page.goto("/privacy.html");
  await page.goto("/index.html#family");
  await expect(page.locator("#treeContainer .sides")).toBeVisible();
  await expect(page.locator("#unlockFamily")).toBeHidden();
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  expect(calls).toBe(2);
  // anywhere but #family still waits for the tap
  await page.goto("/privacy.html");
  await page.goto("/index.html#blessings");
  await page.waitForTimeout(300);
  await expect(page.locator("#unlockFamily")).toBeVisible();
  expect(calls).toBe(2);
});

test("an automatic load that fails just shows the button again", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("treeOpen", "1"));
  await mockSupabase(page, { "POST /rest/v1/rpc/public_tree": (route) => route.fulfill({ status: 500, body: "error" }) });
  await page.goto("/index.html#family");
  await expect(page.locator("#treeContainer [role=alert]")).toHaveText("We couldn’t load the tree just now. Please tap the button to try again.");
  await expect(page.locator("#unlockFamily")).toBeEnabled();
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test("loading is announced; failure is an alert with the button focused; offline says so", async ({ page }) => {
  let release;
  const held = new Promise((r) => { release = r; });
  await mockSupabase(page, { "POST /rest/v1/rpc/public_tree": async (route) => { await held; return route.fulfill({ status: 500, body: "error" }); } });
  await page.goto("/index.html#family");
  await expect(page.locator("#treeContainer")).toBeEmpty();
  await expect(page.locator("#unlockFamily .unlock-sub")).toHaveText("Tap to open. No code needed.");
  await page.locator("#unlockFamily").click();
  await expect(page.locator("#treeContainer [role=status]")).toHaveText("unlocking the families…");
  release();
  await expect(page.locator("#treeContainer [role=alert]")).toContainText("couldn’t load the tree");
  await expect(page.locator("#unlockFamily")).toBeFocused();
  expect(await page.evaluate(() => sessionStorage.getItem("treeOpen"))).toBe(null);
  await page.evaluate(() => Object.defineProperty(navigator, "onLine", { get: () => false }));
  await page.locator("#unlockFamily").click();
  await expect(page.locator("#treeContainer [role=alert]")).toHaveText("You seem to be offline. Tap again when you’re connected.");
});

test("after unlocking, the hint has the focus", async ({ page }) => {
  await mockTreeFetch(page);
  await unlock(page);
  await expect(page.locator("#treeHint")).toBeFocused();
});

// the code saved earlier in the visit is retried after the tree is drawn
async function withSavedCode(page, delay) {
  await page.addInitScript(() => sessionStorage.setItem("familyCode", "made-up code for tests"));
  await mockTreeFetch(page, {
    "POST /rest/v1/rpc/family_tree": async (route) => {
      await new Promise((r) => setTimeout(r, delay));
      return route.fulfill(json(REAL));
    }
  });
}

test("a slow saved-code answer keeps what the guest opened, shut and focused", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await withSavedCode(page, 4000);
  await unlock(page);
  await tap(page, "Arisha");
  await tap(page, "Zahra");
  await node(page, "Zahra").focus();
  await page.waitForTimeout(800);
  const y = await page.evaluate(() => window.scrollY);
  await expect(page.locator("#treeContainer")).not.toContainText("Testname");
  await expect(page.locator("#treeContainer")).toContainText("Testname", { timeout: 8000 });
  await expect(node(page, "Zahra")).toHaveAttribute("aria-expanded", "true");
  await expect(node(page, "Zahra")).toBeFocused();
  await expect(node(page, "Arisha")).toHaveAttribute("aria-expanded", "false");
  await expect(node(page, "Tayyibah")).toHaveAttribute("aria-expanded", "true");
  expect(Math.abs(await page.evaluate(() => window.scrollY) - y)).toBeLessThan(3);
});

test("an instant saved-code answer leaves the starting families open and the focus alone", async ({ page }) => {
  await withSavedCode(page, 0);
  await unlock(page);
  await expect(page.locator("#treeContainer")).toContainText("Testname");
  await expect(node(page, "Arisha")).toHaveAttribute("aria-expanded", "true");
  await expect(node(page, "Tayyibah")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#familyCodeStatus")).not.toBeFocused();
});

test("a typed code that works puts the focus on the line that says so", async ({ page }) => {
  await mockTreeFetch(page, { "POST /rest/v1/rpc/family_tree": REAL });
  await unlock(page);
  await expect(page.locator("#familyCodeOpen")).toHaveText("Have the family code? Enter it to see the children’s names.");
  await page.locator("#familyCodeOpen").click();
  await expect(page.locator("#familyCodeHelp")).toHaveText("Ask Saif or Rumaisah if you need it.");
  await page.locator("#familyCodeInput").fill("made-up code for tests");
  await page.locator("#familyCodeInput").press("Enter");
  await expect(page.locator("#familyCodeStatus")).toHaveText("The children’s names are now showing.");
  await expect(page.locator("#familyCodeStatus")).toBeFocused();
  await expect(page.locator("#familyCodeHelp")).toBeHidden();
});

test("a locked code does not blame the guest", async ({ page }) => {
  await mockTreeFetch(page, { "POST /rest/v1/rpc/family_tree": { error: "locked" } });
  await unlock(page);
  await page.locator("#familyCodeOpen").click();
  await page.locator("#familyCodeInput").fill("made-up code for tests");
  await page.locator("#familyCodeGo").click();
  await expect(page.locator("#familyCodeStatus")).toHaveText("The family code is resting for a few minutes after some wrong tries. Your code may be fine. Please try again in 15 minutes.");
});

test("under the chart: legend, main button, then quiet links evenly spaced", async ({ page }) => {
  for (const [width, height] of [[320, 568], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => sessionStorage.clear()).catch(() => {});
    await page.goto("about:blank");
    await mockTreeFetch(page);
    await unlock(page);
    // so the next size starts from the button again
    await page.evaluate(() => sessionStorage.clear());
    await page.goto("about:blank");
    await page.goto("/index.html#family");
    await page.locator("#unlockFamily").click();
    await expect(node(page, "Arisha")).toHaveAttribute("aria-expanded", "true");
    const gaps = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const links = [...document.querySelectorAll(".tree-actions .is-quiet")].map((a) => a.getBoundingClientRect());
      const lowest = Math.max(...links.map((a) => a.bottom));
      return {
        chartToLegend: r(".legend").top - r("#treeContainer").bottom,
        legendToMain: r("#viewToggle").top - r(".legend").bottom,
        mainToLinks: links[0].top - r("#viewToggle").bottom,
        linksToCode: r("#familyCodeOpen").top - lowest
      };
    });
    expect(gaps.chartToLegend).toBeGreaterThanOrEqual(0);
    expect(gaps.chartToLegend).toBeLessThanOrEqual(32);
    expect(gaps.legendToMain).toBeGreaterThan(0);
    expect(gaps.legendToMain).toBeLessThanOrEqual(32);
    expect(Math.abs(gaps.mainToLinks - gaps.linksToCode)).toBeLessThan(2);
  }
});

// Safari dropped the smooth scroll when the redraw landed in the middle of it,
// leaving the top of the tree hundreds of pixels above the screen
for (const [label, tree] of [["ordinary", null], ["big", { people: BIG_PEOPLE, relationships: BIG_RELATIONSHIPS }]]) {
  for (const [width, height] of [[768, 1024], [1280, 800]]) {
    test(`whole family and back both end at the top of the tree (${label}, ${width} wide)`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await mockTreeFetch(page, tree ? { "POST /rest/v1/rpc/public_tree": tree } : {});
      await page.goto("/index.html#family");
      await page.locator("#unlockFamily").click();
      await expect(page.locator("#treeContainer .sides")).toBeVisible();
      await page.waitForTimeout(1500);
      const top = () => page.locator("#treeContainer").evaluate((el) => Math.abs(el.getBoundingClientRect().top));
      for (const next of ["back to the picture", "see the whole family"]) {
        await page.locator("#viewToggle").scrollIntoViewIfNeeded();
        await page.waitForTimeout(600);
        expect(await top()).toBeGreaterThan(100);
        await page.locator("#viewToggle").click();
        await expect(page.locator("#viewToggle")).toHaveText(next);
        await expect.poll(top, { timeout: 6000 }).toBeLessThan(5);
      }
    });
  }
}

// the button is disabled while the code is checked, which drops its focus
for (const [answer, message] of [
  [{ error: "wrong_code" }, "That code isn\u2019t right. Please check it with the family."],
  [{ error: "locked" }, "The family code is resting"]
]) {
  test(`a ${answer.error} answer to the show names button keeps the focus on it`, async ({ page }) => {
    await mockTreeFetch(page, {
      "POST /rest/v1/rpc/family_tree": async (route) => {
        await new Promise((r) => setTimeout(r, 300));
        return route.fulfill(json(answer));
      }
    });
    await unlock(page);
    await page.locator("#familyCodeOpen").click();
    await page.locator("#familyCodeInput").fill("made-up code for tests");
    await page.locator("#familyCodeGo").focus();
    await page.locator("#familyCodeGo").press("Enter");
    await expect(page.locator("#familyCodeStatus")).toContainText(message);
    await expect(page.locator("#familyCodeGo")).toBeFocused();
    // from inside the box, the focus stays in the box
    await page.locator("#familyCodeInput").press("Enter");
    await expect(page.locator("#familyCodeGo")).toBeEnabled();
    await expect(page.locator("#familyCodeInput")).toBeFocused();
  });
}
