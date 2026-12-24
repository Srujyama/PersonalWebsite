// Plays frames captured from the real tsaver script. Each world is one sheet of
// 80x48 frames, twelve to a row. It runs only while it is on screen, and it
// waits to be asked when the visitor prefers reduced motion.

const W = 80;
const H = 48;
const PER_ROW = 12;
const worlds = {
  river: { frames: 216, fps: 10 },
  reef: { frames: 291, fps: 10 },
  wetland: { frames: 249, fps: 10 },
  observatory: { frames: 153, fps: 8 },
  train: { frames: 318, fps: 12 },
  lanterns: { frames: 180, fps: 10 },
};

const figure = document.querySelector(".tsaver");
const screen = figure.querySelector("canvas");
const still = figure.querySelector("img");
const name = figure.querySelector(".world-name");
const controls = figure.querySelector(".worlds");
const picks = [...controls.querySelectorAll("[data-world]")];
const toggle = controls.querySelector(".world-toggle");
const context = screen.getContext("2d");

const sheets = {};
let current = "train";
let frame = 0;
let last = 0;
let request = 0;
let visible = false;
let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;

async function load(world) {
  if (!sheets[world]) {
    const sheet = new Image();
    sheet.src = `/work/tsaver/${world}.webp`;
    await sheet.decode();
    sheets[world] = sheet;
  }
  return sheets[world];
}

function draw(sheet) {
  context.drawImage(sheet, (frame % PER_ROW) * W, Math.floor(frame / PER_ROW) * H, W, H, 0, 0, W, H);
  screen.hidden = false;
  still.hidden = true;
}

function stop() {
  cancelAnimationFrame(request);
  request = 0;
}

async function run() {
  stop();
  const world = current;
  let sheet;
  try {
    sheet = await load(world);
  } catch {
    return; // The last good picture stays up.
  }
  if (world !== current) return;
  stop();
  draw(sheet);
  if (!playing || !visible) return;
  const { frames, fps } = worlds[world];
  const tick = (now) => {
    if (now - last >= 1000 / fps) {
      last = now;
      frame = (frame + 1) % frames;
      draw(sheet);
    }
    request = requestAnimationFrame(tick);
  };
  request = requestAnimationFrame(tick);
}

function label() {
  toggle.textContent = playing ? "pause" : "play";
  for (const pick of picks) pick.setAttribute("aria-pressed", String(pick.dataset.world === current));
}

for (const pick of picks) {
  pick.addEventListener("click", () => {
    current = pick.dataset.world;
    frame = 0;
    name.textContent = current;
    screen.setAttribute("aria-label", pick.dataset.alt);
    label();
    run();
  });
}

toggle.addEventListener("click", () => {
  playing = !playing;
  label();
  run();
});

new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible) run();
  else stop();
}).observe(figure);

controls.hidden = false;
label();
