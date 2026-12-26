// Renders scripts/og-image.html to og-image-v3.png (1200x630), the picture
// shown when the site's link is shared. The flowers are copied out of the
// orn-kit block in index.html, with their paints. Country and month come from
// js/config.js; the day and venue are never read.
// Run: node scripts/render-og-image.js
// Phones and chat apps cache the picture by address: if it changes, save it
// under a new name and update the meta tags.
"use strict";

const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const config = require("../js/config.js");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(__dirname, "og-image.html")).href);
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const kit = html.slice(html.indexOf("<!-- note: orn-kit -->"), html.indexOf("<!-- orn-kit end -->"));
  if (kit.length < 1000) { throw new Error("orn-kit block not found in index.html"); }
  // the paints the kit's shapes wear: the one- to three-letter classes in the page's own styles
  const paints = html.match(/^\.[oqk][0-9a-z]{1,2}\{[^}]*\}$/gm).join("");
  await page.addStyleTag({ content: paints });
  await page.evaluate((defs) => { document.getElementById("kit").innerHTML = "<defs>" + defs + "</defs>"; }, kit);
  await page.evaluate((line) => { document.getElementById("where").textContent = line; },
    config.reveal.country + " \u00b7 " + config.reveal.month);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(__dirname, "..", "og-image-v3.png") });
  await browser.close();
})();
