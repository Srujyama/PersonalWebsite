// The table supplies the data once, including the narrow-screen and accessible view.
const table = document.querySelector(".jobs");
const rows = Array.from(table.rows, row =>
  Array.from(row.cells, cell => cell.innerText.trim().split("\n"))
);
const widths = rows[0].map((_, column) =>
  Math.max(...rows.flatMap(row => row[column].map(line => line.length)))
);
const border = "+" + widths.map(width => "-".repeat(width + 2)).join("+") + "+";
const transcript = [border];

for (const [index, row] of rows.entries()) {
  const height = Math.max(...row.map(cell => cell.length));
  for (let line = 0; line < height; line++) {
    const cells = row.map((cell, col) => (cell[line] || "").padEnd(widths[col]));
    transcript.push("| " + cells.join(" | ") + " |");
  }
  if (index === 0) transcript.push(border);
}
transcript.push(border);
const pre = document.createElement("pre");
pre.className = "ascii-table";
pre.setAttribute("aria-hidden", "true");
pre.textContent = transcript.join("\n");
table.after(pre);
table.classList.add("has-transcript");
