// Drives the home page in a real browser: the project index, the tsaver player,
// the phone, reduced motion and a visit without JavaScript.
//   npm run dev    then    npm run check:home
import assert from "node:assert/strict";
import puppeteer from "puppeteer";

const base = process.env.PREVIEW_URL || "http://localhost:5173";
const browser = await puppeteer.launch();
const passed = [];
const ok = (name) => passed.push(name);

async function open({ width = 1440, height = 900, reduce = false, js = true, path = "/?nointro" } = {}) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.setViewport({ width, height });
  await page.setJavaScriptEnabled(js);
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }]);
  await page.goto(base + path, { waitUntil: "networkidle0" });
  return { page, errors };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (page) => page.$eval(".world canvas", (c) => c.toDataURL());

try {
  const { page, errors } = await open();

  const broken = await page.$$eval(".work-links a", (links) =>
    links.map((a) => a.getAttribute("href")).filter((h) => !document.querySelector(h)));
  assert.deepEqual(broken, []);
  ok("every row in the index goes to a project");

  await page.$eval(".tsaver", (f) => f.scrollIntoView({ block: "center" }));
  await page.waitForSelector(".world canvas:not([hidden])");
  const first = await shot(page);
  await wait(700);
  assert.notEqual(await shot(page), first);
  ok("the train moves");
  for (const world of ["river", "reef", "wetland", "observatory", "lanterns", "train"]) {
    const before = await shot(page);
    await page.click(`[data-world="${world}"]`);
    await wait(400);
    assert.notEqual(await shot(page), before, world);
    assert.equal(await page.$eval(".tsaver code", (c) => c.textContent), `tsaver ${world}`);
  }
  ok("all six worlds play");
  await page.click(".world-toggle");
  await wait(150);
  const held = await shot(page);
  await wait(700);
  assert.equal(await shot(page), held);
  ok("pause holds the picture");
  await page.click(".copy-command");
  await wait(200);
  assert.match(await page.$eval("#copy-status", (s) => s.textContent), /copied|selected/);
  ok("the copy button works");
  assert.equal(await page.$$eval(".orbit li", (l) => l.length), 8);
  assert.ok(await page.evaluate(() => document.querySelector("#experience").compareDocumentPosition(document.querySelector("#work")) & 4));
  await page.$eval(".orbit", (f) => f.scrollIntoView({ block: "center" }));
  const turn = () => page.$eval(".orbit li", (l) => l.style.transform);
  await wait(300);
  const from = await turn();
  await wait(400);
  assert.notEqual(await turn(), from);
  await page.click(".orbit button");
  const stopped = await turn();
  await wait(400);
  assert.equal(await turn(), stopped);
  ok("experience comes first and its loop turns and pauses");
  await page.$eval(".eyes", (f) => f.scrollIntoView({ block: "center" }));
  const eyes = () => page.$eval(".eyes canvas", (c) => c.toDataURL());
  const box = await page.$eval(".eyes canvas", (c) => { const r = c.getBoundingClientRect(); return { l: r.left, r: r.right, y: r.top + 60 }; });
  await page.mouse.move(box.l - 200, box.y);
  await wait(900);
  const lookingLeft = await eyes();
  await page.mouse.move(box.r - 5, box.y);
  await wait(900);
  assert.notEqual(await eyes(), lookingLeft);
  ok("the eyes follow the pointer");
  assert.deepEqual(errors, []);
  ok("no console errors");

  const calm = (await open({ reduce: true })).page;
  await calm.$eval(".tsaver", (f) => f.scrollIntoView({ block: "center" }));
  await calm.waitForSelector(".world canvas:not([hidden])");
  const rest = await shot(calm);
  await wait(700);
  assert.equal(await shot(calm), rest);
  assert.equal(await calm.$eval(".world-toggle", (b) => b.textContent), "play");
  ok("reduced motion starts still");

  for (const width of [320, 390, 768, 1024, 1440]) {
    const { page: p } = await open({ width, height: 844 });
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(over <= 0, `${width}px overflows by ${over}`);
    await p.close();
  }
  ok("nothing runs off the side from 320 to 1440");

  const plain = (await open({ js: false })).page;
  const text = await plain.$eval("main", (m) => m.innerText);
  assert.match(text, /Microsoft CoreAI\s+Incoming Software Engineering Intern/);
  assert.match(text, /fall 2027 internship/);
  assert.match(text, /Weights that compound/i);
  assert.doesNotMatch(text, /Concord|Superday|Moneyline|CalCraft/i);
  assert.doesNotMatch(text, /Fennick|Warrant|Truthful/);
  assert.ok(await plain.$eval(".world img", (i) => i.naturalWidth === 80));
  ok("it reads without JavaScript");

  const { page: intro, errors: introErrors } = await open({ path: "/?intro" });
  await intro.waitForFunction(() => !document.documentElement.matches(".intro, .intro-live"), { timeout: 20000 });
  assert.equal(await intro.$eval("main", (m) => getComputedStyle(m).opacity), "1");
  assert.deepEqual(introErrors, []);
  ok("the Cal introduction still hands over to the page");
} finally {
  for (const name of passed) console.log("ok  " + name);
  await browser.close();
}
