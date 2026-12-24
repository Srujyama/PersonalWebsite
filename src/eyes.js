// The crowd of eyes from Eyeball's November 2026 site, at a small size. Every
// visit was one mark on an 11 by 7 grid: an open eye, a half-shut eye, or the
// round lens of an AI assistant. Eyes follow the pointer and blink; when the
// pointer rests they look around on their own. Reduced motion holds them still.

const OPEN = ["....###....", "..##www##..", ".#wwwwwww#.", "#wwwwwwwww#", ".#wwwwwww#.", "..##www##..", "....###...."];
const HALF = ["...........", "...........", ".#########.", "#wwwwwwwww#", ".#wwwwwww#.", "..##www##..", "....###...."];
const SHUT = ["...........", "...........", "...........", "#.........#", ".##.....##.", "...#####...", "..........."];
const LENS = ["....###....", "...#...#...", "..#.###.#..", "..#.###.#..", "..#.###.#..", "...#...#...", "....###...."];
const W = 11, H = 7, SQUARE = 4, GAP_X = 12, GAP_Y = 16, ROWS = 3;
const BLINK_MS = 190;

const figure = document.querySelector(".eyes");
const canvas = figure.querySelector("canvas");
const ctx = canvas.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const marks = [];
let columns = 0, left = 0, step = 0, pointer = null, visible = false, request = 0, ink = "#080808";
let glance = { x: 0, y: 0, until: 0 };

// The same uneven mix on every visit to the page.
const kindOf = (i) => { const n = (i * 7919 + 13) % 23; return n < 5 ? "half" : n < 9 ? "lens" : "open"; };

function resize() {
  const width = figure.clientWidth, dpr = Math.min(3, devicePixelRatio || 1);
  if (!width) return;
  const height = ROWS * H * SQUARE + (ROWS - 1) * GAP_Y;
  columns = Math.max(1, Math.floor((width + GAP_X) / (W * SQUARE + GAP_X)));
  step = columns > 1 ? Math.floor((width - W * SQUARE) / (columns - 1)) : 0;
  left = 0;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  while (marks.length < columns * ROWS) marks.push({ kind: kindOf(marks.length), x: 0, y: 0, blink: 0 });
  draw(performance.now());
}

function eye(mark, x, y, lid) {
  const stage = (mark.kind === "half" ? 1 : 0) + lid;
  const rows = mark.kind === "lens" ? LENS : [OPEN, HALF, SHUT][Math.min(2, stage)];
  const cx = 5 + Math.round(mark.x), cy = 3 + Math.round(mark.y);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const p = rows[r][c];
    if (p === ".") continue;
    ctx.fillStyle = p === "#" ? ink
      : c === cx && r === cy ? "#11161a"
      : Math.abs(c - cx) <= 1 && Math.abs(r - cy) <= 1 ? "#12a873" : "#fbfcfa";
    ctx.fillRect(x + c * SQUARE, y + r * SQUARE, SQUARE, SQUARE);
  }
}

function draw(now) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const box = canvas.getBoundingClientRect();
  const following = pointer && now - pointer.at < 4000;
  if (!following && now > glance.until) {
    const turn = Math.random() * Math.PI * 2;
    glance = { x: Math.cos(turn) * 2, y: Math.sin(turn) * 1.3, until: now + 900 + Math.random() * 1600 };
  }
  for (let i = 0; i < columns * ROWS; i++) {
    const mark = marks[i];
    const x = left + (i % columns) * step, y = Math.floor(i / columns) * (H * SQUARE + GAP_Y);
    let lid = 0;
    if (!reduced.matches && mark.kind !== "lens") {
      let tx = glance.x, ty = glance.y;
      if (following) {
        const dx = pointer.x - box.left - x - W * SQUARE / 2, dy = pointer.y - box.top - y - H * SQUARE / 2;
        const far = Math.hypot(dx, dy);
        tx = far > 24 ? dx / far * 2 : 0;
        ty = far > 24 ? dy / far * 1.3 : 0;
      }
      const rate = mark.kind === "open" ? 0.24 : 0.07; // half-shut eyes are slower to turn
      mark.x += (tx - mark.x) * rate;
      mark.y += (ty - mark.y) * rate;
      if (!mark.blink && Math.random() < 0.0025) mark.blink = now;
      if (mark.blink) {
        const phase = (now - mark.blink) / BLINK_MS;
        if (phase >= 1) mark.blink = 0;
        else lid = phase < 0.25 || phase > 0.75 ? 1 : 2;
      }
    } else mark.x = mark.y = 0;
    eye(mark, x, y, lid);
  }
}

function run() {
  cancelAnimationFrame(request);
  if (!visible || reduced.matches) return draw(performance.now());
  const tick = (now) => { draw(now); request = requestAnimationFrame(tick); };
  request = requestAnimationFrame(tick);
}
function recolor() { ink = getComputedStyle(figure).color; run(); }

figure.hidden = false;
addEventListener("pointermove", (e) => { pointer = { x: e.clientX, y: e.clientY, at: performance.now() }; }, { passive: true });
new ResizeObserver(resize).observe(figure);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(canvas);
new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolor);
reduced.addEventListener("change", run);
recolor();
