import "./theme-cycle.css";

const system = matchMedia("(prefers-color-scheme: dark)");
const controls = document.querySelectorAll(".theme-cycle");
const next = { auto: "light", light: "dark", dark: "auto" };
const label = { auto: "system", light: "light", dark: "dark" };

function preference() {
  try {
    const saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // System preference is also available with storage disabled.
  }
  return "auto";
}

let mode = preference();

function render() {
  const theme = mode === "auto" ? (system.matches ? "dark" : "light") : mode;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const paper = getComputedStyle(document.body).backgroundColor;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && paper !== "rgba(0, 0, 0, 0)") meta.content = paper;
  for (const button of controls) {
    button.dataset.mode = mode;
    const description = `Theme: ${label[mode]}. Switch to ${label[next[mode]]}.`;
    button.setAttribute("aria-label", description);
    button.title = description;
    button.hidden = false;
  }
}

for (const button of controls) {
  button.addEventListener("click", () => {
    mode = next[mode];
    try {
      if (mode === "auto") localStorage.removeItem("theme");
      else localStorage.setItem("theme", mode);
    } catch {
      // Keep the choice for this visit.
    }
    render();
  });
}
system.addEventListener("change", () => { if (mode === "auto") render(); });
window.addEventListener("storage", event => {
  if (event.key === "theme" || event.key === null) {
    mode = preference();
    render();
  }
});
render();
