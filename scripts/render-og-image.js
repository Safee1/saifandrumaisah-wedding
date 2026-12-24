// Renders scripts/og-image.html to og-image-v2.png (1200x630), the picture
// shown when the site's link is shared. Country and month come from
// js/config.js; the day and venue are never read.
// Run: node scripts/render-og-image.js
// Phones and chat apps cache the picture by address: if it changes, save it
// under a new name and update the meta tags.
"use strict";

const path = require("path");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const config = require("../js/config.js");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(__dirname, "og-image.html")).href);
  await page.evaluate((line) => { document.getElementById("where").textContent = line; },
    config.reveal.country + " \u00b7 " + config.reveal.month);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(__dirname, "..", "og-image-v2.png") });
  await browser.close();
})();
