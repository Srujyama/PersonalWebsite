const line = document.querySelector(".work-links .shell-line");
const copy = line.querySelector(".copy-command");
const status = line.querySelector('[role="status"]');
if (navigator.clipboard?.writeText) {
  copy.hidden = false;
  let timer;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(line.querySelector("code").textContent);
      line.classList.add("did-copy");
      status.textContent = "Command copied.";
      clearTimeout(timer);
      timer = setTimeout(() => {
        line.classList.remove("did-copy");
        status.textContent = "";
      }, 1600);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(line.querySelector("code"));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "Command selected. Use your keyboard to copy.";
    }
  });
}
