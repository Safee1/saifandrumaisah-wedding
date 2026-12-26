# Notes to the code

Every byte on the invitation page is sent to a phone, and the page has a first-load limit (tests/e2e/performance.spec.mjs). So the longer comments live here, not in the files. In scripts and markup a comment such as `note 12` points to its entry below. Style notes are listed by the rule they belong to. Change a rule, change its note.

## index.html, inline styles

- `--gold: #b99668;`: rules and borders
- `--gold-text: #7d5f2a;`: the same gold, deep enough to read
- `--fibre: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='330' he...`: cotton fibres for the paper, and the gold foil for straight rules
- `.story`: THE STORY (scene 1) — dusk, couple meets, doves deliver
- `.story::before`: the paper's fibres, only just there in the sky
- `.sun`: the sun, low behind the couple: a pale foil disc with fine engraved rays
- `left: 50%; bottom: calc(5.1vh + var(--fig-h) + 22px + var(--heart) / 2 - var(--sun) / 2);`: centred on the heart
- `.star`: foil stars in small clusters, clear of the words
- `.clouds`: engraved clouds: two layers, each drifting as one
- `@media (max-height: 480px) { .clouds { inset: -14% 0 14%; } }`: above the smoke on a phone held sideways
- `.hills`: only the ground line and the lane are stretched; the rest keeps its shape
- `.meadow`: its line sits 30 units down, on the ground line above
- `.lane`: the lane is fitted between the two front doors
- `.cottage`: ---------- the two houses (sized in css/story-figures.css) ----------
- `.o0`: paints that repeat in the shared drawings
- `.win`: the lamps come on once the houses have settled
- `.cottage .wisp`: chimney smoke: thin strands that lean and thin out
- `.sc-top, .sc-low`: light sprays in the corners, where the screen has room for them
- `.sc-top, .sc-low { display: block; --pap: none; }`: no card behind these, so no paper-coloured gaps
- `.figure .coat`: ---------- the couple ----------
- `.figure .coat`: figures + walk cycle live in css/story-figures.css; these two stay here because url(#...) paints must resolve against this page
- `.meet-heart`: a heart that blooms when they meet and is gone before the envelope covers it
- `bottom: calc(5.1vh + var(--fig-h) + 6px);`: just above their heads; --fig-h comes from css/story-figures.css
- `.clasp`: his thumb closes over her hand once the two have met
- `.sdove`: ---------- doves take off & meet ----------
- `#dove-shape .swing`: the birds are <use> clones: only rules that match #dove-shape in <defs> reach them, but custom properties inherit, so each bird has its own beat
- `@keyframes flap`: a wing never closes to a line: still half open, it passes the body in one step
- `@keyframes dove-heave`: the flying body lifts on each downstroke and sinks a little in the glide
- `.sdove`: they hold a beat at the top, then hand over to the carrier
- `.carrier`: ---------- the delivery: doves carry the envelope down ----------
- `z-index: 1;`: the bows are tied over the paper
- `--d: 64px;`: the bird's width; everything else follows from it
- `@media (max-height: 480px) { .sdove { width: 52px; } }`: clear of the words on a phone held sideways
- `.cdove .ribbon`: the ribbon is in the dove's units: the offsets above must stay 28/64 and .62
- `.opened .cdove-l`: once the letter is down they let go, turn up and leave on a curve
- `.cap`: ---------- story captions ----------
- `.cap4`: the instruction sits where the other captions did, above the envelope, well clear of the two figures and their heart. A real button, so it stays out of the tab order until it can be seen.
- `.skip`: bottom corner; the word sits at the foot of its 44px tap area, under the ground line, so it covers none of the scene
- `.stage`: the delivered envelope holds centre stage
- `.dim`: the scene softens once the letter arrives, but stays clear behind it
- `background: rgba(250,246,240,.34);`: one flat tint: a gradient this faint shows as rings
- `.petal`: SCENE 2 — the invitation (revealed after the seal breaks)
- `main { position: relative; }`: the words sit over the falling petals
- `@keyframes cardGrow`: out of the envelope it takes over from the small card there: same width, same top edge
- `.card`: no viewBox: one unit is one pixel, so the channel between the two rules is the same on all four sides at every width
- `.cd-band`: bead and lozenge between the rules: four strips of fixed-size tiles that stop where the corner sprays begin, and a foil star at the middle of each side
- `.cd-n::before, .cd-n::after, .cd-s::before, .cd-s::after, .cd-w::before, .cd-w::after, ...`: the beading is set out in whole pieces between the star and the bud: the tiles space themselves to fit, and one more bead closes the end that meets the spray
- `.floral`: the corner sprays hang on the frame's own corners, one unit to the pixel. They grow: the corner bloom opens, the shaded stems run out from under it (a mask is drawn along them, so nothing but the finished stem is ever seen), and the leaves follow in two groups
- `.fl-bl, .fl-br`: the paper a stem lies on: the hair of it that shows where a stem crosses the rule
- `.divider-line`: two leafy arms that slide outwards from under the heart
- `.heart`: the heart waits for its turn, then keeps its gentle beat
- `content: "venue \2014\00a0revealing soon";`: a plain space after \2014 is swallowed
- `.family-section`: Family tree — one drawn tree: the couple large at its heart, flowing down into the two immediate families. Everyone beyond stays folded behind a small gold plus by a name.
- `.couple-node`: the couple, heart of the tree — always the two boxes everything else branches from, so this pair stays visually apart from the plain family-tree boxes below it
- `.flow-link`: the couple's box splits into two square branches, one to each family
- `.flow-link path.leg-saif`: each side keeps its own colour from the couple down: Saif's navy-blue, Rumaisah's gold
- `.p-node, .k-node`: every family member is a plain bordered box — a chart, not a portrait gallery — with a fine coloured top edge for which side. Fixed widths so every bar and spine below meets its box dead centre.
- `min-height: 44px`: a foldable box is the tap target: keep it >=44px tall so it's easy to hit on mobile
- `.k-node`: two children fit side by side on a phone; narrower screens shrink them
- `.k-node.is-anchor, .p-node.is-anchor`: the person whose branch this fold belongs to, highlighted among their own
- `.sides`: two sides — stacked on narrow screens, flanking the couple from tablet up
- `.node-name.is-long`: a name is never split mid-word: long ones shrink instead (class set by family-tree.js)
- `.fold`: Everyone beyond the immediate family lives folded behind a small gold plus by a name — hover or tap and their card unfolds right there, then tucks away again. The main picture stays the couple's.
- `.fold`: a small fold floats over its own side of the tree; one too tall for that sits in the page (data-inflow, set by family-folds.js)
- `.fold[data-keep-open="1"], .fold[data-inflow="1"]`: families kept open by default (KEEP_OPEN in family-folds.js) render IN FLOW, pushing the rest of the page down, instead of floating over it like a normal popover fold — same treatment the whole-family view gives every fold
- `.tree-full .fold`: "see the whole family": folds sit inline in the tree instead of floating
- `.tree-full .side`: in the whole-family view the couple's own generation comes first; each parent's brothers & sisters follow beneath, titled
- `.pm-ring`: bare selectors on purpose: they must match the originals in <defs> to reach through the <use> shadow boundary. A small gold rosette with a thin plus; open, the upright stroke fades and leaves a minus
- `.chart-scroll`: ---- family charts: units of couple -> children, branches drawn by js/family-lines.js ----
- `.ln-marriage, .ln-spine, .ln-bar, .ln-tick`: square right-angle connectors — a chart, not a hand-drawn branch
- `.fu-kids`: children wrap into as many rows as they need, never a sideways scroll. The side padding is the gutter a connector runs down when a row has no gap
- `.fu-kids > *`: a child's box keeps its width and wraps to the next row; only a couple too wide for a deeply nested branch may narrow
- `.loners-cap`: the "family & friends" loners heading isn't straddling a box border like a couple's caption is, so it keeps its usual bottom margin instead of the negative pull-up that lets an in-card caption overlap the box below it
- `.fold-card`: the fold card — a sibling's own family, or a parent's whole branch
- `.fold-caret`: the little caret on a fold card points back at whoever owns it
- `.fold[data-inflow="1"] .tw-title, .fold[data-keep-open="1"] .tw-title, .tree-full .tw-t...`: away from its owner's box, an in-page card says whose family it is
- `#treeContainer:focus, #treeHint:focus, #familyCodeStatus:focus`: focus is moved here after loading, to be read out; they are not controls
- `min-height: 44px`: keep the tap target >=44px tall even though the label text is short
- `.add-link.is-main`: one main button ("see the whole family"); everything else is a quiet link
- `.add-link.is-main`: the side margins give the main button a line to itself
- `#familyCodeOpen`: a whole sentence: spaced capitals are too hard to read at this length
- `.unlock-btn`: the rest of both families waits behind one unlock — the picture stays just the two of you until someone chooses to open it
- `.bless-section`: Wishes & blessings — little sealed notes from loved ones, delivered by the same doves
- `.bless-card, .bless-form`: the invitation's paper: fibres, a lit and a shaded edge. No fold: it ran behind the words
- `.bless-card::after, .bless-form::after`: the gold rule and its corner vines, under the seal
- `.bless-msg::before`: the opening quote is set in the margin, on the side the words start from
- `.bless-card:nth-child(4n+2) .bless-seal`: no two neighbours pressed at the same angle
- `.rsvp-cta::before`: an enamel plaque: the gold line sits just inside its edge
- `.replay-wrap { display: none; }`: there is no opening to replay
- `:root`: Finish pass — one easing, layered paper shadows, tactile press states, refined sealed tiles. Overrides only.
- `.card::before`: the plate mark: the slight step a copper plate leaves in thick paper
- `.redact-day`: a small navy enamel medallion in a beaded gold ring; the outline only shows in forced colours, where backgrounds are dropped
- `.redact-bar`: a paper band with shaped ends, a double gold line and a pale star lattice. z-index 0 keeps the sweep (-1) above the bar's paint and under its label
- `clip-path: polygon(0 46%, 6.3px 26%, 8.7px 24%, 10.5px 18.5%, 11.8px 11.5%, 12.3px 0, c...`: keeps the sweep inside the shaped ends
- `@media (max-width: 359px)`: the narrowest phones: a little less air in the label keeps it clear of the end stars
- `.countdown`: four countdown cells between the rules, even at the smallest size
- `@media (max-height: 750px), (min-width: 900px) and (max-height: 900px)`: short phones and short laptop screens: tighten the card so the RSVP button (and on a laptop the whole frame) is on the first screen
- `.card`: the lighter sprays, and a narrower channel, where there is less paper
- `.card`: a short laptop: the full sprays, a little smaller, clear of the first line
- `@media (min-width: 900px) and (min-height: 751px) and (max-height: 900px)`: a laptop has more height to spare than a phone: keep the names generous
- `input:focus-visible, textarea:focus-visible, select:focus-visible`: keyboard focus: a solid ring that also survives forced-colours mode; last so no outline:none beats it
- `.story, .dim`: no JavaScript: skip the intro and show the invitation as it ends up
- `.reveal-wrap[hidden]`: the teaser block (with the RSVP button) is revealed by script; show it as-is
- `.fl-br`: that corner is the same drawing turned round, and an empty medallion says nothing

## css/facts-closing.css

- `.facts-section`: The "Good to know" lines and the closing picture. The two url(#...) fills point at gradients drawn in the opening's SVG in index.html.
- `.facts-section`: three practical facts, straight after the card
- `.facts-panel`: a second sheet of the same stationery: foil rule, slate hairline, small sprays
- `.facts li + li`: a tapering gold rule with a small rosette, drawn on the line it introduces
- `.close-section`: A closing moment — the ring, drawn in the site's own hand
- `.mo-coat`: the same two people, in the clothes of the opening. Most paints are in index.html

## css/envelope.css

- `:root`: The envelope: folded ivory cotton paper with a blind-embossed garden, a navy and gold lining, and a wine wax seal that cracks in two when tapped. The drawn parts are inline SVG in index.html, because their paints need the page's own gradients.
- `--env: #fbf4ec;`: envelope paper, lit
- `--env-mid: #f4e8dc;`: the same paper, turned from the light
- `--env-liner: #223049;`: inside of the envelope
- `--ev-lining: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0...`: the lining is one sheet, 400 by 425.6: the top is glued to the flap, the rest goes down into the pocket, so the star lattice runs unbroken over the hinge
- `--ev-cotton: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='140...`: short soft cotton hairs, evenly strewn: found on a second look
- `.env-glow`: candlelight behind the paper while it waits: one soft halo that hugs the envelope and has faded to nothing inside its own box, so no edge shows at the sides of a phone
- `.env-seam`: and a breath of it along the foil edge of the flap
- `.opened .env-glow, .opened .env-core`: the seal breaks: the light bursts free, then settles
- `.mini-card`: the little card tucked inside: the small twin of the invitation. Its frame and sprays are there from the start; only the words fade in
- `@keyframes cardLeave`: as the scene fades, the small card swells into the place of the invitation, which starts from this card's own size: one card growing, so the two keep the same time. index.html measures them
- `.mini-card::after`: the rest of its length comes down behind the envelope, with the side rules carried on
- `.env-back`: the back wall: the lower part of the lining, darker as it goes down
- `position: absolute; inset: -1px 0 0;`: a hair under the flap, so no light shows through the hinge
- `clip-path: inset(7px 0.5px 1.5px)`: held in behind the paper, so no dark thread shows at an edge that lands between pixels. The top is let out to the hinge as the lining comes round to meet it
- `@media (forced-colors: active)`: a system palette would strip the paper's washes and let the lining through
- `.env-pocket, .flap-face`: the front pocket: two side flaps and the foot, folded over one another
- `will-change: transform`: without its own layer Chromium loses the V while the card rises
- `.env-pocket::after, .flap-face::after`: the cotton lies over the whole sheet, raised work included
- `.opened .ev-lift`: the flap's shadow, and the dent the wax left, go with the flap
- `.env-flap`: the flap is a thin sheet with two faces: paper outside, liner inside. It hinges at the top; the inside face is only seen once it has turned over.
- `visibility: hidden`: WebKit shows it through the closed flap despite backface-visibility, so it stays hidden until the flap has turned past 90 degrees
- `.flap-face`: both sheets are cut to the same softly rounded point. The lining hangs the other way up, so that once it has turned over with the flap its wide edge is on the hinge
- `.flap-face`: both are set out at twice their size and drawn at half: Chromium paints a turning sheet at one pixel to the unit, and the fine lines came up blurred
- `.opened .flap-face`: WebKit and Firefox go on showing the paper face behind the lining
- `.env-to`: the guest's name on the envelope, below the seal, on a calligrapher's label laid over the paper. Long names wrap. The label itself is drawn in ::before and stretches from its corners; js/opening.js measures this box, so it has no border of its own.
- `.env-to::after`: a foil sprig grows out of each end of the frame, when there is bare paper for it
- `.ev-two #envTo`: js/opening.js marks a name that takes two lines, and one that needs most of the width: then the label has the foot of the paper to itself
- `.ev-wide { --ev-lo: none; --ev-up: inline; }`: the trunks' lower half, or a shorter trunk
- `.env-to.long`: longer names step down so they stay under the seal; js/opening.js then takes a name that is still too wide down further
- `.env-to.xlong`: the longest start smaller and use more of the paper's width
- `.seal`: ---------- the wax seal ----------
- `.seal`: The button is only the hit-area and the hinge for the pulse; the wax itself is two halves, each a full blob clipped down one jagged line, so that on tap it cracks apart instead of just vanishing.
- `visibility: hidden`: out of the tab order until the envelope has flown into view
- `.ev-whole`: the art is a vector symbol (index.html #seal-art)
- `.ev-whole`: one whole seal is shown until it breaks, so no crack can show before the tap
- `.wax-l`: the crack line runs top to bottom with a kink, so the two halves interlock
- `.wax.wax-l`: and the break itself is ragged: each half keeps its own chips
- `@keyframes sealPulse`: inviting pulse once delivered
- `.opened .seal`: tap: the pulse stops, the wax splits, the halves tumble off
- `.opened .ev-crumbs`: a few crumbs of wax fall as it gives way
- `.opened .ev-crumbs g g`: each is drawn about its own middle, so it turns there without transform-box: WebKit loses that on a <use>
- `@media (min-width: 900px) and (min-height: 650px)`: room to spare: a larger envelope, seal and lettering
- `@media (orientation: landscape) and (max-height: 500px)`: a phone on its side: a smaller envelope and doves, set lower, so the doves stay under the tap line and the paper does not run to the screen's edge. .story outranks the rules in index.html.

## css/story-figures.css

- `.story`: The couple in the opening: the figures and their walk to the centre. .coat and .gown stay inline in index.html, because url(#...) paints resolve against the page. Every limb and cloth cycle spans --walk, takes six steps and ends on the standing pose. Keyframes sit on twelfths: the odd ones are foot contacts, the even ones the legs passing. Pivots are user units on the view box, so a moving shin never shifts its thigh and every engine agrees. Only transform and opacity move.
- `.story`: set on the scene so the heart can sit above their heads. The view box is 60 x 92.6 and its foot is the soles, so bottom = the ground line; --meet leaves their raised hands a hair apart at every width
- `--house-w: min(clamp(104px, 33vw, 260px), 34vh)`: the two houses: a third of a phone's width
- `--far: 0.25;`: on the doorstep they are as tall as the door
- `@media (max-height: 480px) and (orientation: landscape)`: a phone held sideways: the houses fill the room either side of the letter (34.1vh is half its width), clear of the skip button, and the couple are sized to them
- `bottom: 5.1vh;`: soles on the skyline ground line (drawn 5vh up, 1.6 thick)
- `.figure svg { display: block; width: 100%; height: auto; overflow: visible; }`: block: no baseline gap under the soles
- `.figure .sil { fill: #f3eadc; stroke: none; }`: his trousers
- `.fig-bob`: soft ground shadow that travels with each figure
- `bottom: -3px; left: 50%;`: centred on the soles
- `.figure`: they step out of their doors (58.5 units in from the outer edge of his 160-wide house, 51 in from hers), solid at once, about the size of the door, and grow as they come forward
- `@media (max-height: 480px) and (orientation: landscape) and (prefers-reduced-motion: no...`: on a phone held sideways the letter lands on the couple: they bow out before it reaches them
- `.fig-bob`: the body dips as a foot lands and rises as the legs pass
- `.figure .leg, .figure .shin, .figure .arm, .figure .step, .figure .coat-sway, .figure ....`: ---------- walk cycle: shared wiring ----------
- `animation-fill-mode: backwards`: backwards only: once they have met, nothing is still applied
- `.fig-l .leg-lead`: ---------- legs: swing from the hip, in opposition ----------
- `@keyframes legLead`: negative = foot forward. A small bias brings the parted feet under the body; the first swing is small, or it drags the planted foot back as the travel eases in
- `@keyframes kneeLead`: the knee bends only while its own leg swings forward, lifting the shoe
- `.fig-r .step-lead`: the bride's ankles, from hips under the gown: small swings, so they never meet
- `.fig-l .arm-reach`: ---------- arms ----------
- `.fig-l .arm-reach`: the reaching arm swings, then rises to the pose as drawn over the last steps
- `.fig-l .arm-swing`: his other arm swings behind the coat, against the leg on its side
- `.fig-l .coat-sway`: ---------- cloth ----------
- `.fig-l .coat-sway`: coat and gown lean a touch with each step; a tail trails and tucks in at the stop
- `.fig-r .gown-sway`: the under-layer of her hem trails and settles back under the gown
- `.fig-r .veil-sway`: the veil runs 1.5s past the walk, which ends at 69.39%, and settles
- `@media (prefers-reduced-motion: reduce)`: the page hides the story; leave the couple standing where the walk ends

## css/travel.css

- `.travel-section`: Travelling to us — a private tick-list for an abroad wedding. Hidden until TRAVEL.show is true in index.html (or ?travel=preview).

## css/print.css

- `.story, .petal, .family-section, .bless-section, .travel-section, .replay-wrap, .treelink`: Printing the invitation: the card, the facts and the closing picture, as they look once everything has finished arriving.
- `.redact-day`: papers usually drop backgrounds, so nothing may be white on a colour

## css/family-tree.css

- `.flow-link.is-stem`: The family tree's later additions: the close button on a card that sits in the page, the short stem on phones, and long names on small screens.
- `.flow-link.is-stem`: on stacked phones the couple's two branches are one short stem
- `@media (max-width: 340px)`: a name is never split mid-word, even on the narrowest phones

## js/opening.js

- note 1, at `(function (root, factory) {`: Rules for the opening (the story over the invitation): when it plays, what sits out of reach behind it, and what happens when it has gone. The first part is pure logic for node tests; index.html drives the rest.
- note 2, at `function shouldPlay(seen, name, lastName, hash) {`: Should the story play? A link to a part of the page never does. Otherwise it plays on a first visit, and again when the link carries a name this device has not opened an envelope for.
- note 3, at `function guard(doc, story) {`: While the story covers the page, keyboard and screen reader stay out of what is behind it. Reduced motion hides the story by CSS alone, so ask what is really on screen instead of assuming there is an overlay. Returns done(): the story has gone; free the page and move to the names.
- note 4, at `var SMALLEST = 8;       // px; only a name made of the widest letters gets near`: The name on the envelope has two lines between the wax seal and the foot of the paper. A size class cannot know how wide a name really is, so step the type down from the stylesheet's size until this one fits. Layout offsets are used, which the envelope's flight and the seal's pulse do not change.

## js/addressee.js

- note 5, at `(function (root, factory) {`: The name on the envelope (?to=Ammi+%26+Abu). Pure logic, no DOM, so it can be tested in node; index.html applies the result.
- note 6, at `var HIDDEN = /[‎‏‪-‮⁦-⁩﻿\u0080-\u009F­]/g;`: Invisible characters that flip text direction or hide text (right-to-left override, isolates, the byte-order mark) plus the C1 control block.
- note 7, at `var ALLOWED = null;`: What a name on an envelope may be made of: letters (any script), their combining marks, the joiners Urdu and Hindi need, spaces, and the punctuation of "Ammi & Abu", "Dr. Khan", "O'Brien", "Al-Fahad". Anything else (digits, links, markup, emoji) is not a name, so the envelope falls back to its default instead of showing it. Older browsers that cannot compile this pattern keep the permissive rule.
- note 8, at `function clean(raw) {`: Trim, collapse runs of whitespace, drop control and direction-changing characters; null when nothing usable is left, the result is too long to fit an envelope, or it is not shaped like a name.
- note 9, at `function sizeClass(name) {`: Which size the script line needs so "for <name>" clears the wax seal: "" for a short name, "long" for a longer one, "xlong" for the longest.

## js/net.js

- note 10, at `(function (root, factory) {`: A time limit for network calls. Every form and the tree load used to wait for ever if the server never answered (a stalled phone connection, a paused database): the button stayed on "Sending..." until a reload lost the guest's typing. withTimeout() gives each call a ceiling and rejects with an error whose .timeout flag is true so the page can say something kind. Pure logic, no DOM, so it runs in node tests.
- note 11, at `function withTimeout(run, ms) {`: run(signal) starts the request and returns a promise; the signal (or undefined on very old browsers) lets the request itself be cancelled. Anything that throws synchronously inside run() becomes a rejection.
- note 12, at `function isOffline() {`: True only when the browser itself says there is no connection. "Online" is never a promise the server can be reached, so only false means anything.

## js/countdown.js

- note 13, at `function attach(targetIso, deps) {`: deps: { getNow: () => ms epoch, setIntervalFn: (fn, ms) => id, pastText: string shown once the date has passed, elements: { wrap, fallback, days, hours, minutes, seconds } } Returns the interval id, or null when targetIso is empty/invalid (in which case nothing is touched and the fallback stays visible).

## js/blessings-data.js

- note 14, at `var globalRoot = typeof self !== "undefined" ? self : this;`: Every network call gets a time limit (js/net.js). If a page has not loaded net.js, fall back to the plain call so nothing breaks.
- note 15, at `function check(row) {`: Pure validation, shared with tests: null when fine, otherwise the box that is wrong and a human sentence naming the problem.
- note 16, at `if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) { return { `: Same rule as the DB check on blessings.email, so a guest gets this message instead of the whole blessing failing server-side.
- note 17, at `var FAMILY_WORD = /^(auntie|aunty|aunt|uncle|khala|khalu|khalo|chacha|chachu|cha`: What the wall calls someone. A plain name shows the first word only. A family word keeps the word after it ("Auntie Nasreen"). A formal title keeps the next word only when a further name follows ("Dr Ahmed Khan" is "Dr Ahmed", "Dr Khan, Leeds" is "Dr"), also after a family word ("Uncle Dr Ahmed"). It goes by the words alone, so "Dr Khan Leeds" still passes. Words that can also be first names (Nana, Mama, Taya) are left off.
- note 18, at `var pending = null;`: A retry after a timeout reuses the id of the try that may already have been saved, so the database can tell it is the same blessing (a 409 on that id then counts as saved). Different wording gets a new id, and the id is forgotten once a save succeeds.
- note 19, at `function submit(row) {`: Pending rows aren't visible under the public SELECT policy, so we generate the id client-side and skip RETURNING (same pattern as tree-data.js). A saved row answers 201 (or 204); any other 2xx is not a save. 409 + code 23505 means this very id is already stored.
- note 20, at `notify({ kind: "blessing_submitted", summary: "New blessing from " + name });`: Server-side moderation decides held vs auto-approved; the guest never learns which — same warm message either way.
- note 21, at `function notify(payload) {`: Fire-and-forget email calls; activity_log is already written server-side by a DB trigger regardless of this call, so a failure here does no harm and never blocks or fails the guest's own submission.

## js/tree-data.js

- note 22, at `var Net = root.Net || (typeof require === "function" ? require("./net.js") : nul`: Every network call gets a time limit (js/net.js). If a page has not loaded net.js, fall back to the plain call so nothing breaks.
- note 23, at `function restInsert(table, row) {`: Pending rows aren't visible under the public SELECT policy, so an INSERT ... RETURNING (Prefer: return=representation) would itself get rejected by RLS. We generate the id client-side and skip RETURNING. A saved row answers 201 (or 204); any other 2xx is not a save.
- note 24, at `function fetchApprovedTree() {`: Public tree data now comes from a single SECURITY DEFINER RPC. Direct REST reads of people/relationships are blocked at the DB (no more public SELECT policy) so kids' real names never appear in a network response — public_tree() returns "Little one" for is_kid rows instead. The shape is checked here so a proxy page or a changed function answers with one plain error the page already handles, not a crash inside the renderer.
- note 25, at `function fetchFamilyTree(code) {`: The same tree with the children's real names, for someone who knows the family code. A wrong code is a 400 ("wrong code"), reported as err.status.
- note 26, at `function submitWithInvite(code, person, rel) {`: The gated door onto the tree: person + optional relationship in a single RPC that checks the invite code server-side. Direct table inserts (submitPerson/submitRelationship) are refused by the DB now.
- note 27, at `function submitOpen(person, rel) {`: The open door: same person + relationship shape, no invite code. Still lands as 'pending' under RLS — Saif/Rumaisah approve it in tree-admin same as anything else. The invite-code path above still works too.
- note 28, at `function notify(kind, summary) {`: Fire-and-forget ops notification. The activity_log row is already written server-side by a DB trigger regardless of this call — this just tries to also email the couple if notifications are configured. Never awaited by callers, never allowed to affect their own flow.

## js/tree-gate.js

- note 29, at `(function () {`: The way into the family tree on the home page: the unlock button, the hint and whole-family button, the return visit and the family code. Page-only wiring over TreeData and FamilyTree; revealOnScroll comes from index.html.
- note 30, at `function familiesClosed() {`: is any family still shut? One that starts open counts as open, even before the first frame has unfolded it
- note 31, at `function syncControls(keepStill) {`: the hint and "see the whole family" only show when they can do something. keepStill: the hint sits above the tree, so hold the tree where it is
- note 32, at `FamilyFolds.afterPaint(function () {`: bring the top of the tree back into view either way, once it has been redrawn: Safari drops a smooth scroll that the redraw interrupts
- note 33, at `function unlock(auto) {`: No tree data is fetched until "see our family tree" is tapped — nothing about the tree, kids included, goes over the network on page load. The one exception: this tab has opened it already. auto: that return visit, which must not move the page or the focus
- note 99, at `var art = null;`: The drawings are no part of the first load: they are fetched as the unlock button comes into view, or on the tap. FamilyArt only exists once the styles and both scripts are here, so if one is lost or slow (2.5 s) the plain tree is shown, and dressed later if they still arrive

## js/family-tree.js

- note 34, at `var TINTS = { saif: "t1", rumaisah: "t2" };`: Renders the live database as one drawn family tree with the couple large at its heart. Every family is a "unit": the couple side by side joined by a marriage line, a spine dropping to a bar across their children, a tick to each child — drawn by js/family-lines.js from the laid-out DOM. The main picture holds the two immediate families; everyone beyond lives behind a small gold plus: a married sibling unfolds their own unit, a parent unfolds the branch of their brothers & sisters — themselves highlighted among them, each sibling with spouse and children. Pure planning lives in js/family-plan.js (node-tested).
- note 35, at `function buildNode(person, crown, big, isAnchor) {`: one person: a bordered box carrying their name (+ little-one star, groom/bride tag, or their kinship label — everyone beyond the immediate family wears one). big = a parent's box; isAnchor = the person whose branch this fold belongs to, ringed in gold.
- note 36, at `function buildCoupleNode(a, b) {`: the couple, always the tree's centre: two boxes joined by a marriage line, larger and gold-bordered to stand apart from everyone else
- note 37, at `function buildFlowLink() {`: the couple's box splits into two square branches, one to each family — a plain right-angle T, matching the tree's own connectors
- note 38, at `var onPath = {};   // people on the way down: a loop in the data must never recu`: A family unit: the couple (blood relative first), then their children beneath — a child with their own family becomes a nested unit, so the branches keep going. opts.foldKids: in the main picture a married child gets a plus and a popover instead of an inline subtree (collected in opts.folds)
- note 39, at `function buildSiblingFold(anchor, boughs) {`: a parent's brothers & sisters as one branch: an unnamed root above, the siblings on one bar (the parent highlighted among them), each married sibling with spouse and children beneath
- note 40, at `var members = FamilyPlan.orderForAnchor(graph, e.bough.members, anchor.id);`: this parent's own sibling leads the couple; a cross-married household is a full member of BOTH folds, so it is never dimmed — just cross-noted
- note 41, at `if (plan.boughs.length) {`: each parent with sibling households gets their own branch fold; a cross-married household belongs to both parents' branches
- note 42, at `function setFullView(container, on) {`: the whole family at once — every fold unfolded into the picture, the couple still at its heart

## js/family-folds.js

- note 43, at `function makeEl(tag, className, text) {`: How a tucked-away family opens and closes: the plus by a name, where its card sits (floating, or in the page), and the whole-family view. js/family-tree.js draws the boxes and cards and hands each pair to attachFoldToggle.
- note 44, at `function svgUse(className, viewBox, href, size) {`: size is a safety net: an explicit width/height attribute keeps the glyph sane even if the page's CSS hasn't caught up (stale cache)
- note 45, at `var fullMode = false;`: "see the whole family": every fold opens inline and the popover behaviours (hover-close, tap-away, Escape) stand down
- note 46, at `var KEEP_OPEN = ["arisha", "tayyibah"];`: A small gold plus by someone's name that unfolds a tucked-away card just beneath their row. A mouse hover peeks (it folds away again when the cursor moves on); a tap, click or Enter pins it open until the next tap. Touch devices skip the hover peek entirely — iOS cancels the tap's click when a hover handler mutates the page, which would leave the fold unpinned. A little caret on the card points back at its owner. families that stay unfolded from the start — a tap on the owner still folds them away, but tapping elsewhere or Escape won't
- note 47, at `function landOn(node) {`: after an in-page card shuts: its owner's box back on screen and focused, with no animated travel (Safari otherwise leaves the page far down)
- note 48, at `function canFloat(wrap) { return !!wrap.foldOwner && !fullMode && !wrap.getAttri`: Where an open card sits: floating just beneath its owner, or in the page. A card too tall for its own side of the tree would cover whatever follows, and a floating card must never sit on another open family
- note 49, at `function settle(side, opened) {`: place every open card on a side; `opened` has just been asked for. All that may float start in the page, then lift one at a time, each only if the whole side is still clear. One already in the page stays there until it is shut or the window changes width, so nothing jumps up from under a finger
- note 50, at `var ownName = name && name.firstChild && name.firstChild.nodeType === 3 ? name.f`: .node-name can carry a trailing relation-tag <span> (e.g. "sibling") appended as a sibling DOM node — only the leading text node is the person's own name, so read that instead of the whole textContent (which would wrongly concatenate the tag's text, e.g. "Arishasibling").
- note 51, at `function showInFlow() {`: an in-page card opens below the whole chart, often off the screen: if so, bring its start up so the tap visibly did something

## js/family-lines.js

- note 52, at `var NS = "http://www.w3.org/2000/svg";`: Draws the branches of a family chart: a marriage line between a couple, a spine dropping from them, a bar across each row of their children and a tick down to each child. Reads layout positions (offset*, so grow-in transforms don't skew it) and paints into one SVG overlay per .chart. Pure DOM measurement — no data knowledge.
- note 53, at `function anchorBox(el) {`: the box a line attaches to: a node is its own box, or for a nested family unit, the blood child's box (first in its couple)
- note 54, at `function nearestGap(row, x) {`: The middle of the gap between two neighbouring boxes of a row that is closest to x, or null if the row has no real gap (one box, or touching).
- note 55, at `function routeRows(rows, startX, startY) {`: Works out every line for one family's children, with no DOM: a spine from the couple to the first bar, one bar per row with a tick to each child, and, when siblings wrap onto more rows, a short trunk that drops through the gap between two boxes to the next bar (so the lines make one tidy ladder instead of a big C down the margin). A row with no gap falls back to a trunk beside its left edge. Returns [{ cls, d }] plus the dot.
- note 56, at `var rows = [];`: group children into rows (siblings wrap to fit the screen). Ticks meet the blood child's box, but the trunk between rows must clear the whole of each child's family, so rows remember the full width of every child.
- note 57, at `var nudged = chart.querySelectorAll(".fu-couple, .fu-cap");`: start from the plain layout: a nudge left over from a wider screen (before a resize or a turned phone) must not widen what we measure
- note 58, at `svg.setAttribute("width", 0);`: shrink the overlay before measuring: its own previous width/height attributes would otherwise still be part of chart.scrollWidth/Height, so every redraw could only ever grow, never shrink back down once something (a since-collapsed fold, a font swap) had made it wider
- note 59, at `svg.style.display = "none";`: and take it out of the layout while measuring: Safari otherwise keeps the old, wider scroll area after a phone is turned back upright
- note 60, at `var units = chart.querySelectorAll(".fu");`: deepest families first, so a nested couple has settled over its own children before its parents' bar is measured through it
- note 61, at `function drawFlow(scope) {`: The couple's two branches: each leg ends over the middle of its side, just above the side's heading. Stacked sides (phones) get one short stem down the middle instead. Measured from the laid-out page.

## css/family-art.css

Everything the drawn tree wears: card frames, sprigs, bands, the trunk, the opened sheets, the growing-in. It is fetched with the drawings, after the first load (note 99). Without it the plain cards of index.html stand.

- `border-image:none`, and backgrounds with places but no picture: the pictures come from js/family-frames.js, which adds its own rules straight after this file
- `.ft-on .flow-link path`: the plain legs still mark where the branches end; the drawn trunk covers them
- `.ft-whole .ft-margin`: the whole-family view fills the width, so the margin branches step aside
- `.cn-person::before` and its phone sizes: the frame and the corner sprays shrink together, so a spray always sits on the frame's own corner
- `.ft-grow`: trunk, then parents, then the lines with the children, then the opened sheets as one piece. The lines never stand alone
- `@media (forced-colors:active)`: every picture comes off the cards and sheets, the borders stay. The cards' see-through frame borders would turn solid there, so the frames are not drawn at all

## js/family-pen.js

- note 95, at `var NS = "http://www.w3.org/2000/svg";`: the two inks and the gold twins of the kit's leaves. Fetched with js/family-art.js, never on first load
- note 96, at `function stem(pal, pts, o) {`: a tapered stem: a soft edge, the body, a shaded side and a lit side. Knots swell it where a twig leaves. It thins to a point over its last few pixels (`end` keeps some width for a bud, `start` thins the other end too, `collar` widens the foot of a twig)
- note 97, at `function grow(pal, st, items) {`: sets leaves, buds and flowers along a stem: place, side, angle, length, kind, bend. A stalk starts at the bark, so draw what this returns before the stem. A bud, flower or curl at the very end sits on the tip
- `CURL`: one curl for every line end, drawn at 40 units and tinted with `color`. A twig that ends in a curl does not use it: `sprig` lets the twig itself run on along the same turns, so there is no joint

## js/family-art.js

- note 98, at `function trunk(container) {`: the trunk under the couple: two stems, navy and gold, that twist once and part. Drawn in real pixels from where the cards stand, and only again when those change
- note 100, at `function chart(el, lines) {`: leaves, blossom and tendrils on a family's lines. The lines themselves are never moved. Every piece is tried against the cards, the captions and the other lines first, and left out if it would touch. Two trunks close together take turns with small upright leaves, and a very long chart is leafed more thinly. The order is fixed, so a redraw puts back the same leaves. On an opened sheet the pieces also keep 3px clear of its frame; a trunk close beside the frame takes the inner side rules away (`ft-snug`), and pale sprays fill the sides, or the space beside the couple, wherever there is real room (`ft-wide`)
- note 101, at `function ready(home) {`: once, before the tap: the shapes the drawings share, and the card frames. `dress` then adds the sprigs and margin branches, once per drawing of the tree. It grows in once per visit to the page

## js/family-frames.js

- note 102, at `var NAVY = Pen.NAVY`: the card frames, bands and corner sprigs, sent to the stylesheet as pictures. Safari spends about 4 ms opening each of the forty or so, so they are opened one by one before the tap. The couple's own are on at once; the families' are switched on when all have been opened, so a tap in the first half second shows the tree without waiting for them. Keep each corner sprig inside its picture, and each frame's corner inside the cut of its border picture: what crosses the edge is chopped or stretched. Frame inks are solid and a whole pixel wide, because Safari laps the slices and anything see-through shows a dark tick there. At 340px and under the children's frames have no side rules

## js/family-plan.js

- note 62, at `function buildGraph(people, relationships) {`: Pure planning for the family tree — no DOM. Turns the database rows (people / relationships) into a graph, finds the crown couple, and lays out one side of the tree. Rendering lives in js/family-tree.js; node tests cover this module directly.
- note 63, at `function TYPE_RANK(t) { return t === "parent_of" ? 0 : t === "spouse_of" ? 1 : t`: Rows are processed in a canonical order (by people[] position, then type) so the result never depends on the order the database happens to return them in. parent_of rows first, so the spouse check below can see every ancestor line
- note 64, at `var partners = Object.create(null);`: spouse rows are collected first and paired afterwards in people[] order, so the pairing never depends on the (unspecified) order the database returns rows in, spouseOf is always symmetric and nobody is left half-married
- note 65, at `if (reaches(r.to_person, r.from_person)) { return; }`: a bad approved row that would make someone their own ancestor is skipped: one loop would otherwise recurse forever in the renderer (or hide people)
- note 66, at `function findCrownCouple(relationships, byId) {`: The crown couple is the one married pair that bridges both sides — they get the large avatars up top, and ALSO appear as ordinary small avatars in their own side's sibling row.
- note 67, at `function planSide(sidePeople, graph, crownPersonId) {`: planSide — lay out one side. Returns: primary : the household the crown person grew up in (or the first household when that can't be determined) boughs : [{ anchor, members }] households whose head is a brother/sister of someone in the primary household extras : any other root households (kept as stacked families) loners : people with no recorded relationships at all Members and children everywhere follow the people[] array order, so the database's sort_order flows through the whole layout.
- note 68, at `function isRoot(id) {`: A root is a person with no recorded parents on this side, who isn't simply the married-in spouse of someone who does have parents here (that person belongs folded under their spouse instead).
- note 69, at `if (!rootPeople.length) {`: a bad approved row (parent cycle) can make everyone non-root; degrade to showing the first connected person rather than a blank side
- note 70, at `var boughs = [];`: a household may hang from MORE than one primary member — a cross-marriage (mum's brother married dad's sister) belongs in both parents' folds
- note 71, at `function orderForAnchor(graph, members, anchorId) {`: A cross-married household appears in both parents' folds; in each fold the parent's OWN sibling must come first (the bloodline, left), the married-in spouse second — otherwise Kashif's fold looks like it hangs off Sheine's brother instead of Kashif's sister.

## js/travel.js

- note 72, at `(function (root, factory) {`: The travel checklist for an abroad wedding: pure date maths and the checklist copy, no DOM, so it runs in node tests. index.html renders it. Guests' ticks live only in their own browser (localStorage) — nothing is sent anywhere and no personal details are asked for.
- note 73, at `var m = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(iso);`: the date part must be the whole date: "2027-08-23" or "2027-08-23T..." ("2027-08-231" or "2027-08-23 soon" are typos, not dates)
- note 74, at `function items(weddingIso, destination, country) {`: The checklist. `destination` is optional ("Bali"); `country` is the name GOV.UK files it under ("Indonesia") and falls back to the destination. Dates are filled in once the wedding date is set, general terms until then.

## index.html, inline script

- note 75, at `document.addEventListener("click", function (e) {`: play the opening again: forget it was seen and load the page fresh (without any #section, which would skip it)
- note 76, at `var O = window.Opening;`: a new name on the link plays it again (js/opening.js); if that file did not load, the old rule still works
- note 77, at `function matchCards() {`: The small card in the envelope swells into the invitation, so each needs to know where the other one is. Without this they still cross over, only less exactly.
- note 78, at `story.addEventListener("click", function (e) {`: A tap during the story jumps to the envelope; once it has landed, a tap on the envelope or the instruction opens it. The seal and the instruction are buttons, so Enter and Space (a click with no tap count) open straight away.
- note 79, at `function readingCard() {`: The card the guest is reading: the first one still on screen, if it starts in the top half (lower down, they are reading what is above).
- note 80, at `function lookFor(id, again) {`: Clean blessings are approved as they arrive, held ones are not. Look twice, then stop; the guest is told the same thing either way.
- note 81, at `if (loadedAt === null) { loadedAt = Date.now(); }`: faster than a human could type: say so, don't fake success. Text that arrived without typing starts the clock here, so a second tap works.
- note 82, at `say("ok", THANKS);`: Same warm message whether it's held for a quick check or already on the wall — the guest is never told which.
- note 83, at `(function () {`: The details block on the card (country, month, day, venue, RSVP button) shows in every state. While the reveal is off it is the teaser: the day and venue stay sealed unless filled in, optionally counting down to the reveal moment. Once REVEAL.show is true the same block prints the full date and venue from config, the teaser-only lines step aside and the ordinary WEDDING_DATE countdown below takes over.
- note 84, at `var countryEl = document.getElementById("revealCountry");`: Country and month/year are safe to show now; day and venue stay sealed (a shimmering redacted tile / bar) until those fields are filled in above. Nothing real ever gets hard-coded in the markup.
- note 85, at `var teaser = document.getElementById("revealTeaser");`: nothing is sealed any more: drop the teaser-only lines, and bring the wedding countdown up above the RSVP button
- note 86, at `if (REVEAL.show === true) Countdown.attach(WEDDING_DATE, {`: The real date (countdown) only ever appears once the reveal is on: a date filled in early must not leak while the rest is still sealed.
- note 87, at `var sealedPreview = REVEAL.show !== true && Travel.visible(false, location.searc`: Guests only get the checklist once the reveal is on. The private preview link (?travel=preview) works before that too, but then it prints no date and no destination, so it cannot leak anything.

## index.html, markup

- note 88, at `<linearGradient id=orn-foil x1=0 y1=0 x2=1 y2=1><stop class=q2u offset`: orn-kit: the ornaments every drawing on the site shares. Each shape carries its own paint, so a <use> of any id here looks the same anywhere. The plain ids (orn-lf, orn-ro ...) are the same drawings with their base at 0,0
- note 89, at `<linearGradient id=orn-foil-u gradientUnits=userSpaceOnUse x1=0 y1=0 x`: the envelope: foil for straight rules, the light and shade of blind embossing, and two raised blooms. The blooms are only ever moved and scaled, never turned, so the light stays at the upper left
- note 90, at `<linearGradient id=orn-skin x1=1 x2=0 y2=1><stop stop-color=#dcb592 />`: the opening: the two houses and their gardens, the couple, sky and land, and the doves. Every house part is drawn once, flat, and laid on each wall or roof at its own angle. #dove-shape is the kit's bird put together so that its wings can beat
- note 91, at `<linearGradient id=mo-k href=#orn-skin gradientUnits=userSpaceOnUse x1`: the closing picture: the parts it repeats, the outlines its shading is clipped to, and the feather's two shades
- note 92, at `<radialGradient id="w-body" cx=.34 cy=.28 r=.86><stop class=q34 offset`: the wax seal: poured edge, folds, stamped wall, pressed field and gold monogram. #seal-art is the full drawing; #seal-mini is the plain one for about 32px
- note 93, at `<ellipse class=ko cx=35.4 cy=12 rx=5 ry=6.4 /><path class="qu q2i" d="`: each ankle line has a mid point because WebKit pixel-snaps a two-point path. The shoes ride on the ankle groups and land on the same line as his
- note 94, at `<use href=#mo-a transform=translate(8.4,4.4)scale(.96,.98) fill=url(#o`: behind them, the arch and its flowers; then him, her, and his hand under hers with the one ring
