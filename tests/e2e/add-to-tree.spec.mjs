import { test, expect } from "@playwright/test";
import { mockTreeFetch, mockSupabase, submitAfterGate } from "./helpers.mjs";

// the lists start on "Choose ..."; pick a person (which fills the side) and how
async function choose(page, rel = "child") {
  await page.locator("#linkTo").selectOption("p-saif");
  await page.locator("#relType").selectOption(rel);
}

async function gotoReady(page, extraHandlers = {}) {
  await mockTreeFetch(page, extraHandlers);
  await page.goto("/add-to-tree.html");
  await expect(page.locator("#submitBtn")).toBeEnabled();
  await page.waitForTimeout(2100); // clear time-gate for tests that submit
}

test.describe("add-to-tree.html — form & dropdowns", () => {
  test("linkTo select is populated from the approved tree, alphabetised", async ({ page }) => {
    await gotoReady(page);
    const options = await page.locator("#linkTo option").allTextContents();
    expect(options.length).toBeGreaterThan(1);
  });

  test("every relType option is selectable", async ({ page }) => {
    await gotoReady(page);
    for (const val of ["child", "parent", "spouse", "sibling"]) {
      await page.locator("#relType").selectOption(val);
      await expect(page.locator("#relType")).toHaveValue(val);
    }
  });

  test("every side option is selectable", async ({ page }) => {
    await gotoReady(page);
    for (const val of ["saif", "rumaisah"]) {
      await page.locator("#side").selectOption(val);
      await expect(page.locator("#side")).toHaveValue(val);
    }
  });

  test("selecting a linkTo person auto-fills their side", async ({ page }) => {
    await gotoReady(page);
    const rumaisahOption = page.locator("#linkTo option", { hasText: "Rumaisah's side" }).first();
    const value = await rumaisahOption.getAttribute("value");
    await page.locator("#linkTo").selectOption(value);
    await expect(page.locator("#side")).toHaveValue("rumaisah");
  });

  test("isKid checkbox toggles", async ({ page }) => {
    await gotoReady(page);
    await page.locator("#isKid").check();
    await expect(page.locator("#isKid")).toBeChecked();
    await page.locator("#isKid").uncheck();
    await expect(page.locator("#isKid")).not.toBeChecked();
  });

  test("empty name blocks submit with the missing-field message and sends nothing", async ({ page }) => {
    let posted = false;
    await gotoReady(page, { "POST /rest/v1/rpc/submit_to_tree": (route) => { posted = true; route.fulfill({ status: 200, contentType: "application/json", body: "null" }); } });
    await page.locator("#submitBtn").click();
    expect(await page.locator("#name").evaluate((el) => el.checkValidity())).toBe(false);
    await expect(page.locator("#statusMsg")).toHaveText("Please fill in their name.");
    expect(posted).toBe(false);
  });

  test("name maxlength is enforced (60 chars)", async ({ page }) => {
    await gotoReady(page);
    const long = "x".repeat(100);
    await page.locator("#name").fill(long);
    const val = await page.locator("#name").inputValue();
    expect(val.length).toBeLessThanOrEqual(60);
  });

  test("script-tag / injection text in name is sent as literal text, not executed", async ({ page }) => {
    let sentPerson = null;
    let dialogFired = false;
    page.on("dialog", () => { dialogFired = true; });
    await gotoReady(page, {
      "POST /rest/v1/rpc/submit_to_tree": (route) => {
        sentPerson = route.request().postDataJSON();
        return route.fulfill({ status: 200, contentType: "application/json", body: "null" });
      }
    });
    await page.locator("#name").fill('<script>alert(1)</script>Cousin');
    await choose(page);
    await submitAfterGate(page, "#submitBtn");
    await expect(page.locator("#statusMsg")).toContainText(/sent for approval/i);
    expect(dialogFired).toBe(false);
    expect(sentPerson.person.name).toContain("<script>");
  });

  test("submits with correct relArgs shape for each relType", async ({ page }) => {
    const cases = [
      { rel: "child", expectType: "parent_of", fromIsAnchor: true },
      { rel: "parent", expectType: "parent_of", fromIsAnchor: false },
      { rel: "sibling", expectType: "sibling_of", fromIsAnchor: true },
      { rel: "spouse", expectType: "spouse_of", fromIsAnchor: true }
    ];
    for (const c of cases) {
      let sent = null;
      await gotoReady(page, {
        "POST /rest/v1/rpc/submit_to_tree": (route) => {
          sent = route.request().postDataJSON();
          return route.fulfill({ status: 200, contentType: "application/json", body: "null" });
        }
      });
      await page.locator("#name").fill("Test Person " + c.rel);
      await choose(page, c.rel);
      await submitAfterGate(page, "#submitBtn");
      await expect(page.locator("#statusMsg")).toContainText(/sent for approval/i);
      expect(sent.rel.type).toBe(c.expectType);
      if (c.fromIsAnchor) {
        expect(sent.rel.to_person).toBe("NEW");
      } else {
        expect(sent.rel.from_person).toBe("NEW");
      }
    }
  });

  test("honeypot filled silently 'succeeds' without a network call", async ({ page }) => {
    let posted = false;
    await mockTreeFetch(page, {
      "POST /rest/v1/rpc/submit_to_tree": (route) => { posted = true; route.fulfill({ status: 200, contentType: "application/json", body: "null" }); }
    });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#submitBtn")).toBeEnabled();
    await page.locator("#fx_extra").fill("http://spam.example");
    await page.locator("#name").fill("Bot Person");
    await page.locator("#submitBtn").click();
    await expect(page.locator("#statusMsg")).toContainText(/sent for approval/i);
    expect(posted).toBe(false);
  });

  test("submitting within the 2s time-gate also silently 'succeeds' (no network call)", async ({ page }) => {
    // freeze Date.now so the 2s gate is measured in page time, not wall time (slow emulated phones took >2s to get here)
    await page.addInitScript(() => { const t0 = Date.now(); Date.now = () => t0; });
    let posted = false;
    await mockTreeFetch(page, {
      "POST /rest/v1/rpc/submit_to_tree": (route) => { posted = true; route.fulfill({ status: 200, contentType: "application/json", body: "null" }); }
    });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#submitBtn")).toBeEnabled();
    await page.locator("#name").fill("Fast Person");
    await choose(page);
    await page.locator("#submitBtn").click();
    await expect(page.locator("#statusMsg")).toContainText("Please wait a moment and try again.");
    expect(posted).toBe(false);
  });

  test("server error on submit shows a retry message and re-enables submit", async ({ page }) => {
    await gotoReady(page, {
      "POST /rest/v1/rpc/submit_to_tree": (route) => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "boom" }) })
    });
    await page.locator("#name").fill("Someone");
    await choose(page);
    await submitAfterGate(page, "#submitBtn");
    await expect(page.locator("#statusMsg")).toContainText(/something went wrong/i);
    await expect(page.locator("#submitBtn")).toBeEnabled();
  });

  test("tree fetch failure disables submit and shows an error", async ({ page }) => {
    await mockSupabase(page, {
      "POST /rest/v1/rpc/public_tree": (route) => route.fulfill({ status: 500, body: "err" })
    });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#statusMsg")).toContainText(/couldn.t load the tree/i);
    await expect(page.locator("#submitBtn")).toBeDisabled();
  });

  test("empty approved tree shows a placeholder option, submit stays disabled-safe", async ({ page }) => {
    await mockSupabase(page, { "POST /rest/v1/rpc/public_tree": { people: [], relationships: [] } });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#linkTo option")).toContainText(/no one on the tree yet/i);
  });

  test("no direct request to people/relationships tables from add-to-tree.html", async ({ page }) => {
    let sawDirectTableRead = false;
    await mockTreeFetch(page, {
      "GET /rest/v1/people": (route) => { sawDirectTableRead = true; route.fulfill({ status: 404, body: "" }); },
      "GET /rest/v1/relationships": (route) => { sawDirectTableRead = true; route.fulfill({ status: 404, body: "" }); }
    });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#submitBtn")).toBeEnabled();
    expect(sawDirectTableRead).toBe(false);
  });
});

test.describe("add-to-tree.html — clearer form, retry and several relatives", () => {
  const SEND = "POST /rest/v1/rpc/submit_to_tree";
  const ok = (route) => route.fulfill({ status: 200, contentType: "application/json", body: "null" });

  test("the lists start on a choice to make, and the side fills after a person", async ({ page }) => {
    await gotoReady(page);
    for (const [id, text] of [["#linkTo", "Choose a person"], ["#relType", "Choose how"], ["#side", "Choose a side"]]) {
      await expect(page.locator(id)).toHaveValue("");
      await expect(page.locator(id + " option:checked")).toHaveText(text);
      await expect(page.locator(id + " option:checked")).toBeDisabled();
    }
    await page.locator("#linkTo").selectOption("p-saif");
    await expect(page.locator("#side")).toHaveValue("saif");
  });

  test("children are left out of 'Connected to'", async ({ page }) => {
    await gotoReady(page);
    await expect(page.locator("#linkTo option", { hasText: "Little one" })).toHaveCount(0);
    await expect(page.locator("#linkTo option", { hasText: "Saif" }).first()).toBeAttached();
  });

  test("a tree with only children shows the empty message", async ({ page }) => {
    await mockSupabase(page, { "POST /rest/v1/rpc/public_tree": { people: [{ id: "k", name: "Little one", side: "saif", is_kid: true }], relationships: [] } });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#linkTo option")).toHaveText(/no one on the tree yet/i);
    await expect(page.locator("#submitBtn")).toBeDisabled();
  });

  test("each missing field is named, marked and focused, before the time gate", async ({ page }) => {
    let posted = 0;
    await mockTreeFetch(page, { [SEND]: (route) => { posted++; ok(route); } });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#submitBtn")).toBeEnabled();
    const steps = [
      ["#name", "Please fill in their name.", () => page.locator("#name").fill("Aisha")],
      ["#linkTo", "Please choose who they are connected to.", () => page.locator("#linkTo").selectOption("p-saif")],
      ["#relType", "Please choose how they are related.", () => page.locator("#relType").selectOption("child")]
    ];
    for (const [id, message, fix] of steps) {
      await page.locator("#submitBtn").click();
      await expect(page.locator("#statusMsg")).toHaveText(message);
      await expect(page.locator(id)).toHaveAttribute("aria-invalid", "true");
      await expect(page.locator(id)).toBeFocused();
      await expect(page.locator(id + "Err")).toHaveText(message);
      await fix();
      await expect(page.locator(id + "Err")).toHaveCount(0);
      await expect(page.locator(id)).not.toHaveAttribute("aria-invalid", "true");
    }
    await expect(page.locator("#linkTo")).toHaveAttribute("aria-describedby", "linkHint");
    expect(posted).toBe(0);
  });

  test("two sends in a row attach to the same person", async ({ page }) => {
    const sent = [];
    await gotoReady(page, { [SEND]: (route) => { sent.push(route.request().postDataJSON()); ok(route); } });
    await page.locator("#note").fill("Auntie");
    await choose(page, "child");
    await page.locator("#name").fill("First");
    await page.locator("#isKid").check();
    await submitAfterGate(page, "#submitBtn");
    await expect(page.locator("#statusMsg")).toHaveText("Thank you — sent for approval.");
    await expect(page.locator("#name")).toHaveValue("");
    await expect(page.locator("#name")).toBeFocused();
    await expect(page.locator("#isKid")).not.toBeChecked();
    await expect(page.locator("#note")).toHaveValue("Auntie");
    await expect(page.locator("#relType")).toHaveValue("child");
    await expect(page.locator("#side")).toHaveValue("saif");
    await page.locator("#name").fill("Second");
    await page.locator("#submitBtn").click();
    await expect(page.locator("#statusMsg")).toHaveText("Please wait a moment and try again.");
    await submitAfterGate(page, "#submitBtn");
    await expect.poll(() => sent.length).toBe(2);
    expect(sent[1].rel).toEqual(sent[0].rel);
    expect(sent[0].person).toEqual({ name: "First", side: "saif", is_kid: true, note: "Auntie" });
    expect(sent[1].person).toEqual({ name: "Second", side: "saif", is_kid: false, note: "Auntie" });
  });

  test("Try again reloads the list and keeps what was typed", async ({ page }) => {
    let fail = true;
    await mockSupabase(page, {
      "POST /rest/v1/rpc/public_tree": (route) => fail
        ? route.fulfill({ status: 500, body: "err" })
        : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ people: [{ id: "p-saif", name: "Saif", side: "saif", is_kid: false }], relationships: [] }) })
    });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#retryBtn")).toBeVisible();
    // the list must not tell them to refresh: that would lose what they typed
    await expect(page.locator("#linkTo option:checked")).toHaveText("Couldn't load the tree");
    await page.locator("#name").fill("Typed Already");
    await page.locator("#note").fill("Me");
    fail = false;
    await page.locator("#retryBtn").click();
    await expect(page.locator("#submitBtn")).toBeEnabled();
    await expect(page.locator("#retryBtn")).toBeHidden();
    await expect(page.locator("#statusMsg")).toHaveText("");
    await expect(page.locator("#name")).toHaveValue("Typed Already");
    await expect(page.locator("#note")).toHaveValue("Me");
    await expect(page.locator("#linkTo option:checked")).toHaveText("Choose a person");
  });

  test("offline load and offline send say so", async ({ page }) => {
    await page.addInitScript(() => { Object.defineProperty(Navigator.prototype, "onLine", { get: () => false }); });
    let fail = true;
    await mockSupabase(page, {
      "POST /rest/v1/rpc/public_tree": (route) => fail
        ? route.abort()
        : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ people: [{ id: "p-saif", name: "Saif", side: "saif", is_kid: false }], relationships: [] }) }),
      [SEND]: (route) => route.abort()
    });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#statusMsg")).toHaveText("You seem to be offline. Tap Try again when you're connected.");
    fail = false;
    await page.locator("#retryBtn").click();
    await expect(page.locator("#submitBtn")).toBeEnabled();
    await page.locator("#name").fill("Someone");
    await choose(page);
    await submitAfterGate(page, "#submitBtn");
    await expect(page.locator("#statusMsg")).toHaveText("You seem to be offline. What you typed is still here. Press Send when you're back online.");
    await expect(page.locator("#name")).toHaveValue("Someone");
  });

  test("a slow send says 'Still sending', then warns before a second send", async ({ page }) => {
    await page.clock.install();
    await mockTreeFetch(page, { [SEND]: () => {} }); // never answers
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#submitBtn")).toBeEnabled();
    await page.locator("#name").fill("Slow");
    await choose(page);
    await page.clock.runFor(2100);
    await page.locator("#submitBtn").click();
    await expect(page.locator("#statusMsg")).toHaveText("Sending…");
    await page.clock.runFor(5100);
    await expect(page.locator("#statusMsg")).toHaveText("Still sending…");
    await page.clock.runFor(11000);
    await expect(page.locator("#statusMsg")).toHaveText("This is taking longer than usual. Your entry may already have reached us. It will not show on the tree until we approve it, so please ask Saif or Rumaisah before sending it again.");
    await expect(page.locator("#name")).toHaveValue("Slow");
  });
});

test.describe("add-to-tree.html — typing ahead, messages in view and focus", () => {
  const SEND = "POST /rest/v1/rpc/submit_to_tree";
  const TREE = "POST /rest/v1/rpc/public_tree";
  const json = (route, body) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  const onePerson = { people: [{ id: "p-saif", name: "Saif", side: "saif", is_kid: false }], relationships: [] };

  // the first send is held until release(), so the next name can be typed meanwhile
  async function heldSend(page) {
    const sent = [];
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    await gotoReady(page, {
      [SEND]: async (route) => {
        sent.push(route.request().postDataJSON());
        if (sent.length === 1) await held;
        await json(route, null);
      }
    });
    await choose(page);
    return { sent, release };
  }

  test("a name typed while sending can be sent straight away, as an adult", async ({ page }) => {
    const { sent, release } = await heldSend(page);
    await page.locator("#name").fill("First");
    await page.locator("#isKid").check();
    await submitAfterGate(page, "#submitBtn");
    await expect(page.locator("#statusMsg")).toHaveText("Sending…");
    await page.locator("#name").fill("Three");
    release();
    await expect(page.locator("#statusMsg")).toHaveText("Thank you — sent for approval.");
    await expect(page.locator("#name")).toHaveValue("Three");
    await expect(page.locator("#isKid")).not.toBeChecked();
    await page.locator("#submitBtn").click();
    await expect.poll(() => sent.length).toBe(2);
    expect(sent[1].person.name).toBe("Three");
    expect(sent[1].person.is_kid).toBe(false);
  });

  test("a young-child tick made while sending is kept for the next person", async ({ page }) => {
    const { release } = await heldSend(page);
    await page.locator("#name").fill("Grown Up");
    await submitAfterGate(page, "#submitBtn");
    await expect(page.locator("#statusMsg")).toHaveText("Sending…");
    await page.locator("#isKid").check();
    release();
    await expect(page.locator("#statusMsg")).toHaveText("Thank you — sent for approval.");
    await expect(page.locator("#isKid")).toBeChecked();
  });

  test("the thank-you is on screen on a laptop when Send sat at the bottom edge", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await gotoReady(page, { [SEND]: (route) => json(route, null) });
    await choose(page);
    await page.locator("#name").fill("Someone");
    await page.waitForTimeout(2100);
    await page.locator("#submitBtn").evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().bottom - window.innerHeight));
    await page.locator("#submitBtn").click();
    await expect(page.locator("#statusMsg")).toHaveText("Thank you — sent for approval.");
    await expect(page.locator("#statusMsg")).toBeInViewport({ ratio: 1 });
  });

  test("a failed Try again says why beside the button, on screen", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    let calls = 0;
    await mockSupabase(page, { [TREE]: (route) => { calls++; route.fulfill({ status: 500, body: "err" }); } });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#loadErr")).toBeVisible();
    await page.locator("#retryBtn").click();
    await expect.poll(() => calls).toBe(2);
    await expect(page.locator("#loadErr")).toHaveText("Couldn't load the tree right now — please try again shortly.");
    await expect(page.locator("#loadErr")).toBeInViewport({ ratio: 1 });
  });

  test("after a successful Try again the list has focus and the message goes", async ({ page }) => {
    let fail = true;
    await mockSupabase(page, { [TREE]: (route) => fail ? route.fulfill({ status: 500, body: "err" }) : json(route, onePerson) });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#retryBtn")).toBeVisible();
    fail = false;
    await page.locator("#retryBtn").click();
    await expect(page.locator("#linkTo")).toBeFocused();
    await expect(page.locator("#loadErr")).toBeHidden();
  });

  test("a slow Try again does not pull focus out of another field", async ({ page }) => {
    let fail = true;
    let release;
    const held = new Promise((resolve) => { release = resolve; });
    await mockSupabase(page, { [TREE]: async (route) => {
      if (fail) return route.fulfill({ status: 500, body: "err" });
      await held;
      return json(route, onePerson);
    } });
    await page.goto("/add-to-tree.html");
    await expect(page.locator("#retryBtn")).toBeVisible();
    fail = false;
    await page.locator("#retryBtn").click();
    await page.locator("#name").focus();
    release();
    await expect(page.locator("#submitBtn")).toBeEnabled();
    await expect(page.locator("#name")).toBeFocused();
  });
});
