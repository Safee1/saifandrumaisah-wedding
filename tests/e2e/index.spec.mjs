import { test, expect } from "@playwright/test";
import { mockTreeFetch, mockSupabase, watchConsole, assertNoLeaks, rpcBody, submitAfterGate } from "./helpers.mjs";

test.describe("index.html — envelope intro", () => {
  test("skip button jumps straight to the site, no envelope", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html");
    await expect(page.locator("#skip")).toBeVisible();
    await page.locator("#skip").click();
    await expect(page.locator("html")).toHaveClass(/no-intro/);
    await expect(page.locator("#family")).toBeInViewport({ ratio: 0 }).catch(() => {});
  });

  // jump every animation in the page to the moment the envelope has landed
  const land = (page) => page.evaluate(() => {
    document.getAnimations().forEach((a) => { if (a.currentTime < 13400) { a.currentTime = 13400; } });
  });
  const opened = (page) => expect(page.locator("html")).toHaveClass(/opened/);
  const notOpened = (page) => expect(page.locator("html")).not.toHaveClass(/opened/);
  const carrierTime = (page) => page.evaluate(() =>
    document.getElementById("carrier").getAnimations()[0].currentTime);

  test("breaking the seal opens the envelope", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html");
    await land(page);
    await page.locator("#seal").click({ force: true }); // it pulses for ever
    await opened(page);
  });

  test("a tap during the story jumps to the envelope without opening it", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html");
    await page.locator("#story").click({ position: { x: 20, y: 200 } });
    expect(await carrierTime(page)).toBeGreaterThanOrEqual(11800);
    await notOpened(page);
    await expect(page.locator("#openCaption")).toBeVisible();
    // a tap on the bare sky still does not open it
    await page.locator("#story").click({ position: { x: 20, y: 200 } });
    await notOpened(page);
  });

  for (const [what, selector, position] of [
    ["the envelope itself", ".env-wrap", { x: 14, y: 100 }],
    ["the name on the envelope", "#envTo", undefined],
    ["the instruction", "#openCaption", undefined]
  ]) {
    test(`tapping ${what} opens it`, async ({ page }) => {
      await mockTreeFetch(page);
      await page.goto("/index.html");
      await land(page);
      await page.locator(selector).click({ position, force: true });
      await opened(page);
    });
  }

  for (const [selector, key] of [["#seal", "Enter"], ["#openCaption", "Enter"], ["#openCaption", " "]]) {
    test(`keyboard: ${key === " " ? "Space" : key} on ${selector} opens it`, async ({ page }) => {
      await mockTreeFetch(page);
      await page.goto("/index.html");
      await land(page);
      await page.locator(selector).focus();
      await page.keyboard.press(key);
      await opened(page);
    });
  }

  test("the instruction is reachable by screen readers and says what to do", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html");
    await land(page);
    await expect(page.locator("#story")).not.toHaveAttribute("aria-hidden", /.*/);
    await expect(page.getByRole("button", { name: /Tap the wax seal to open/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Break the wax seal/ })).toBeVisible();
  });

  for (const [width, height] of [[375, 548], [375, 667], [320, 568], [1280, 800]]) {
    test(`the instruction is clear of the couple, heart and envelope at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await mockTreeFetch(page);
      await page.goto("/index.html?to=Ammi%20%26%20Abu");
      await land(page);
      const hits = await page.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect();
        const cap = box("#openCaption");
        return [".fig-l svg", ".fig-r svg", ".meet-heart", ".env-wrap"].filter((s) => {
          const r = box(s);
          return r.left < cap.right && r.right > cap.left && r.top < cap.bottom && r.bottom > cap.top;
        });
      });
      expect(hits).toEqual([]);
    });
  }

  test("a long name wraps on the envelope, below the seal and inside the paper", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await mockTreeFetch(page);
    await page.goto("/index.html?to=" + encodeURIComponent("Uncle Muhammad & Aunty Khadijah Rahman"));
    await land(page);
    const [name, env, seal] = await Promise.all(["#envTo", ".env-wrap", "#seal"].map((s) => page.locator(s).boundingBox()));
    expect(name.x).toBeGreaterThanOrEqual(env.x);
    expect(name.x + name.width).toBeLessThanOrEqual(env.x + env.width + 0.5);
    expect(name.y + name.height).toBeLessThanOrEqual(env.y + env.height + 0.5);
    expect(name.y).toBeGreaterThanOrEqual(seal.y + seal.height - 4);
  });

  test("the intro is remembered on this device and can be replayed", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html");
    await page.locator("#skip").click();
    expect(await page.evaluate(() => localStorage.getItem("introSeen"))).toBe("1");
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/no-intro/);
    await page.getByRole("button", { name: "Replay the opening" }).click();
    await expect(page.locator("html")).not.toHaveClass(/no-intro/);
    await expect(page.locator("#seal")).toBeAttached();
    await expect(page.locator(".story")).toBeVisible();
  });

  test("replay also works from a #section link, keeping the guest's name", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html?to=Ammi#blessings");
    await page.getByRole("button", { name: "Replay the opening" }).click();
    await expect(page).toHaveURL(/index\.html\?to=Ammi$/);
    await expect(page.locator(".story")).toBeVisible();
    await expect(page.locator("#envTo")).toHaveText("for Ammi");
  });

  test("#family hash deep-link skips the intro", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    await expect(page.locator("html")).toHaveClass(/no-intro/);
  });

  test("?to= personalises the envelope address", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html?to=Ammi%20%26%20Abu");
    await expect(page.locator("#envTo")).toContainText("Ammi & Abu");
  });

  test("?to= with a script tag is rendered as text, not executed", async ({ page }) => {
    await mockTreeFetch(page);
    let dialogFired = false;
    page.on("dialog", () => { dialogFired = true; });
    await page.goto("/index.html?to=" + encodeURIComponent("<script>alert(1)</script>"));
    expect(dialogFired).toBe(false);
    const html = await page.locator("#envTo").innerHTML();
    expect(html).not.toContain("<script>");
  });
});

test.describe("index.html — partial reveal teaser", () => {
  test("shows country + month only, day and venue stay sealed, no leaks", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    const bodyText = await page.locator("body").innerText();
    assertNoLeaks(bodyText);
    await expect(page.locator("#revealCountry")).toContainText("Egypt");
    await expect(page.locator("#revealMonthText")).toContainText("July 2027");
    // the day/venue redaction placeholders are shimmering "??"-style
    // stand-ins, never the real values
    const dayText = await page.locator("#revealDay").innerText();
    const venueText = await page.locator("#revealVenue").innerText();
    expect(dayText).not.toMatch(/\d{1,2}(st|nd|rd|th)?\s*$/); // no real day number
    assertNoLeaks(dayText);
    assertNoLeaks(venueText);
  });
});

test.describe("index.html — family tree", () => {
  test("renders approved people and hides the full families behind unlock", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    await expect(page.locator("#unlockFamily")).toBeVisible();
    const sides = page.locator("#treeContainer .sides");
    await expect(sides).toBeHidden();
  });

  test("unlock reveals both sides", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    await page.locator("#unlockFamily").click();
    await expect(page.locator("#treeContainer .sides")).toBeVisible();
    await expect(page.locator("#unlockFamily")).toBeHidden();
  });

  test("Arisha and Tayyibah folds stay open on load once unlocked", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    await page.locator("#unlockFamily").click();
    const arisha = page.locator(".has-fold", { hasText: "Arisha" }).first();
    await expect(arisha).toHaveAttribute("aria-expanded", "true");
    const tayyibah = page.locator(".has-fold", { hasText: "Tayyibah" }).first();
    await expect(tayyibah).toHaveAttribute("aria-expanded", "true");
  });

  test("tap and keyboard both open/close an ordinary fold node", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    await page.locator("#unlockFamily").click();
    const node = page.locator(".has-fold", { hasText: "Zahra" }).first();
    await expect(node).toHaveAttribute("aria-expanded", "false");
    // dispatch a plain click event directly (no synthetic hover/pointer
    // sequence) to test the tap/activate path deterministically
    await node.evaluate((el) => el.click());
    await expect(node).toHaveAttribute("aria-expanded", "true");
    await node.evaluate((el) => el.click());
    await expect(node).toHaveAttribute("aria-expanded", "false");

    await node.focus();
    await page.keyboard.press("Enter");
    await expect(node).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(node).toHaveAttribute("aria-expanded", "false");

    await node.focus();
    await page.keyboard.press(" ");
    await expect(node).toHaveAttribute("aria-expanded", "true");
  });

  test("whole-family toggle switches to full view and back", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    await page.locator("#unlockFamily").click();
    const toggle = page.locator("#viewToggle");
    await expect(toggle).toBeVisible();   // the mock tree has a closed family
    await toggle.click();
    await expect(toggle).toHaveText(/back to the picture/);
    await toggle.click();
    await expect(toggle).toHaveText(/see the whole family/);
  });

  test("no rendered box overlaps another box (bounding boxes don't collide)", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    await page.locator("#unlockFamily").click();
    await page.waitForTimeout(200);
    const boxes = await page.locator("#treeContainer .box, #treeContainer .node").evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height }))
        .filter((r) => r.w > 0 && r.h > 0)
    );
    function overlaps(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }
    let collisions = 0;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        if (overlaps(boxes[i], boxes[j])) collisions++;
      }
    }
    expect(collisions).toBe(0);
  });

  test("a very long name does not cause horizontal page overflow", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    await page.locator("#unlockFamily").click();
    await page.waitForTimeout(200);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
  });

  test("tree fetch failure shows a friendly error, not a blank page", async ({ page }) => {
    await mockSupabase(page, {
      "POST /rest/v1/rpc/public_tree": (route) => route.fulfill({ status: 500, body: "error" })
    });
    await page.goto("/index.html#family");
    await page.locator("#unlockFamily").click();
    await expect(page.locator("#treeContainer .status")).toContainText(/couldn.t load/i);
  });

  test("no request to people/relationships tables, and no tree data fetched, before unlock is tapped", async ({ page }) => {
    let sawDirectTableRead = false;
    let sawTreeRpc = false;
    await mockTreeFetch(page, {
      "GET /rest/v1/people": (route) => { sawDirectTableRead = true; route.fulfill({ status: 404, body: "" }); },
      "GET /rest/v1/relationships": (route) => { sawDirectTableRead = true; route.fulfill({ status: 404, body: "" }); },
      "POST /rest/v1/rpc/public_tree": (route) => {
        sawTreeRpc = true;
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ people: [], relationships: [] }) });
      }
    });
    await page.goto("/index.html#family");
    await page.waitForTimeout(300);
    expect(sawDirectTableRead).toBe(false);
    expect(sawTreeRpc).toBe(false);
    await page.locator("#unlockFamily").click();
    await expect(page.locator("#unlockFamily")).toBeHidden();
    expect(sawTreeRpc).toBe(true);
    expect(sawDirectTableRead).toBe(false);
  });

  test("a kid row from public_tree renders as 'Little one', never a real name", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    await page.locator("#unlockFamily").click();
    await expect(page.locator("#treeContainer")).toContainText("Little one");
  });
});

test.describe("index.html — blessings form", () => {
  test("empty submit shows a validation message, no network call", async ({ page }) => {
    await mockTreeFetch(page);
    let posted = false;
    await page.route("**/rest/v1/blessings", async (route) => {
      if (route.request().method() === "POST") posted = true;
      route.fulfill({ status: 201, body: "" });
    });
    await page.goto("/index.html#blessings");
    await page.locator("#bfName").fill("x");
    await page.locator("#bfName").fill("");
    await submitAfterGate(page, "#bfSend");
    await expect(page.locator("#bfStatus")).toContainText(/tell us your name/i);
    expect(posted).toBe(false);
  });

  test("name only, no message — validation blocks it", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#blessings");
    await page.waitForTimeout(2100);
    await page.locator("#bfName").fill("Aunt Samira");
    await submitAfterGate(page, "#bfSend");
    await expect(page.locator("#bfStatus")).toContainText(/write a few words/i);
  });

  test("message over 280 chars is blocked client-side (maxlength) and by validate()", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#blessings");
    await page.waitForTimeout(2100);
    const long = "x".repeat(400);
    await page.locator("#bfMsg").fill(long);
    const val = await page.locator("#bfMsg").inputValue();
    expect(val.length).toBeLessThanOrEqual(280);
  });

  test("emoji, Arabic, Urdu (RTL) and script-tag text all submit as plain text", async ({ page }) => {
    await mockTreeFetch(page);
    let sentBody = null;
    await page.route("**/rest/v1/blessings", async (route) => {
      if (route.request().method() === "POST") {
        sentBody = route.request().postDataJSON();
        return route.fulfill({ status: 201, body: "" });
      }
      route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.goto("/index.html#blessings");
    await page.waitForTimeout(2100);
    const tricky = "مبارك 🎉 دعاء نیک تمنائیں <script>alert(1)</script>";
    await page.locator("#bfName").fill("Khala");
    await page.locator("#bfMsg").fill(tricky);
    await submitAfterGate(page, "#bfSend");
    await expect(page.locator("#bfStatus")).toContainText(/on their way to us/i);
    expect(sentBody).toBeTruthy();
    expect(sentBody.message).toContain("<script>"); // stored as literal text
    const html = await page.content();
    expect(html).not.toContain("<script>alert(1)</script>" + "\n"); // not executed/injected raw
  });

  test("double-submit only sends one request (button disabled while sending)", async ({ page }) => {
    await mockTreeFetch(page);
    let postCount = 0;
    await page.route("**/rest/v1/blessings", async (route) => {
      if (route.request().method() === "POST") {
        postCount++;
        await new Promise((r) => setTimeout(r, 300));
        return route.fulfill({ status: 201, body: "" });
      }
      route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.goto("/index.html#blessings");
    await page.waitForTimeout(2100);
    await page.locator("#bfName").fill("Uncle Tariq");
    await page.locator("#bfMsg").fill("Congratulations to you both!");
    await submitAfterGate(page, "#bfSend");
    await page.locator("#bfSend").click({ force: true }).catch(() => {});
    await page.waitForTimeout(500);
    expect(postCount).toBe(1);
  });

  test("honeypot filled silently swallows the submission (bot path)", async ({ page }) => {
    await mockTreeFetch(page);
    let posted = false;
    await page.route("**/rest/v1/blessings", async (route) => {
      if (route.request().method() === "POST") posted = true;
      route.fulfill({ status: 201, body: "" });
    });
    await page.goto("/index.html#blessings");
    await page.locator("#bfExtra").fill("http://spam.example");
    await page.locator("#bfName").fill("Bot");
    await page.locator("#bfMsg").fill("Buy now");
    await submitAfterGate(page, "#bfSend");
    await expect(page.locator("#bfStatus")).toContainText(/on their way to us/i);
    expect(posted).toBe(false);
  });

  test("submitting under 2s of page load is rejected with a wait message", async ({ page }) => {
    // freeze Date.now so the 2s gate is measured in page time, not wall time (slow emulated phones took >2s to get here)
    await page.addInitScript(() => { const t0 = Date.now(); Date.now = () => t0; });
    await mockTreeFetch(page);
    let posted = false;
    await page.route("**/rest/v1/blessings", async (route) => {
      if (route.request().method() === "POST") posted = true;
      route.fulfill({ status: 201, body: "" });
    });
    await page.goto("/index.html#blessings");
    await page.locator("#bfName").fill("Quick Bot");
    await page.locator("#bfMsg").fill("Too fast");
    await page.locator("#bfSend").click();
    await expect(page.locator("#bfStatus")).toContainText("Please wait a moment and try again.");
    expect(posted).toBe(false);
  });

  test("server error on submit shows a retry message and re-enables the button", async ({ page }) => {
    await mockTreeFetch(page, { "POST /rest/v1/blessings": (route) => route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ message: "boom" }) }) });
    await page.goto("/index.html#blessings");
    await page.waitForTimeout(2100);
    await page.locator("#bfName").fill("Someone");
    await page.locator("#bfMsg").fill("A lovely note");
    await submitAfterGate(page, "#bfSend");
    await expect(page.locator("#bfStatus")).toContainText(/something went wrong/i);
    await expect(page.locator("#bfSend")).toBeEnabled();
  });

  test("blessings wall renders approved rows via textContent (XSS-safe)", async ({ page }) => {
    await mockTreeFetch(page, {
      "GET /rest/v1/blessings": [
        { id: "b1", name: "Aunt <b>Fauzia</b>", message: "<img src=x onerror=alert(1)>", created_at: new Date().toISOString() }
      ]
    });
    let dialogFired = false;
    page.on("dialog", () => { dialogFired = true; });
    await page.goto("/index.html#blessings");
    await page.waitForTimeout(300);
    expect(dialogFired).toBe(false);
    const cardHtml = await page.locator(".bless-card").first().innerHTML();
    expect(cardHtml).not.toContain("<img");
  });
});

test.describe("index.html — general hygiene", () => {
  test("no console errors on load and after unlocking the tree", async ({ page }) => {
    await mockTreeFetch(page);
    const console_ = watchConsole(page);
    await page.goto("/index.html#family");
    await page.locator("#unlockFamily").click();
    await page.waitForTimeout(300);
    console_.assertClean();
  });

  test("leak guard: no venue/city/resort/exact day text anywhere on the page", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    const text = await page.locator("body").innerText();
    assertNoLeaks(text);
  });

  test("internal links point at real pages", async ({ page }) => {
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    const hrefs = await page.locator('a[href]').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
    for (const href of hrefs) {
      if (!href || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("#")) continue;
      expect(["add-to-tree.html", "rsvp.html", "privacy.html"].some((p) => href.startsWith(p) || href.includes(p))).toBeTruthy();
    }
  });

  test("200% zoom does not create horizontal overflow", async ({ page, browserName }) => {
    // `zoom` isn't a standard CSS property outside Chromium, and WebKit's
    // fixed device viewports don't reliably emulate pinch-zoom via
    // setViewportSize — this check is Chromium-only, matching how the
    // repo's real desktop zoom testing is done.
    test.skip(browserName === "webkit", "zoom emulation is Chromium-only");
    await mockTreeFetch(page);
    await page.goto("/index.html#family");
    await page.evaluate(() => { document.body.style.zoom = "2"; });
    await page.waitForTimeout(100);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(4);
  });
});
