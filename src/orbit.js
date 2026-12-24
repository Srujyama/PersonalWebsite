// Turns the logos beside Experience on a tilted loop: nearer ones are larger
// and solid, farther ones smaller and fainter. Sizes come from the column, so
// two neighbours never touch. Reduced motion shows the loop standing still.

const TURN_MS = 30000;
const figure = document.querySelector(".orbit");
const list = figure.querySelector("ul");
const button = figure.querySelector("button");
const items = [...list.children];
const chop = figure.querySelector(".chop");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let playing = !reduced.matches, visible = false, request = 0, last = 0, angle = 0;
let rx = 0, ry = 0, size = 1;

function measure() {
  const width = list.clientWidth;
  if (!width) return;
  // A narrow column gets the hospital's mark without its two lines of small type.
  chop.setAttribute("viewBox", width < 500 ? "0 0 66 57" : "0 0 269 57");
  const widest = Math.max(...items.map((item) => item.offsetWidth));
  size = Math.min(1.2, (0.26 * width) / widest);
  const height = width < 500 ? 300 : 384;
  list.style.height = `${height}px`;
  rx = (width - widest * size) / 2;
  ry = height / 2 - 34 * size;
  place();
}

function place() {
  items.forEach((item, i) => {
    // The first logo starts at the front, and they follow in reading order.
    const a = angle + Math.PI / 2 - (i / items.length) * Math.PI * 2;
    const near = (Math.sin(a) + 1) / 2;
    const scale = size * (0.7 + 0.3 * near);
    item.style.transform = `translate(-50%, -50%) translate(${(Math.cos(a) * rx).toFixed(2)}px, ${(Math.sin(a) * ry).toFixed(2)}px) scale(${scale.toFixed(4)})`;
    item.style.opacity = (0.5 + 0.5 * near).toFixed(3);
  });
}

function run() {
  cancelAnimationFrame(request);
  last = 0;
  if (!playing || !visible) return;
  const tick = (now) => {
    if (last) angle = (angle + ((now - last) / TURN_MS) * Math.PI * 2) % (Math.PI * 2);
    last = now;
    place();
    request = requestAnimationFrame(tick);
  };
  request = requestAnimationFrame(tick);
}

function label() { button.textContent = playing ? "pause" : "play"; }
button.addEventListener("click", () => { playing = !playing; label(); run(); });
reduced.addEventListener("change", () => { playing = !reduced.matches; label(); run(); });

figure.classList.add("turning");
button.hidden = false;
label();
const resize = new ResizeObserver(measure);
resize.observe(figure);
items.forEach((item) => resize.observe(item)); // logos arrive after the script
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(list);
