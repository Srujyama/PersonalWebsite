/** A small typographic light study. Input changes move the fold; it has no clock. */
const COLUMNS = 60;
const ROWS = 16;
const LIGHT = ' .,:;+=*#';

function bounded(value, minimum, maximum, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(maximum, Math.max(minimum, value))
    : fallback;
}

/** Produce a fixed-size, plain ASCII field with two open, interleaved folds. */
export function generateTextStudy({ progress = 0, pointerX = 0, pointerY = 0, focus = 0 } = {}) {
  const travel = bounded(progress, 0, 1);
  const px = bounded(pointerX, -1, 1);
  const py = bounded(pointerY, -1, 1);
  const attention = bounded(focus, 0, 1);
  const phase = travel * 0.18 + px * 0.055;
  const rows = [];

  for (let row = 0; row < ROWS; row += 1) {
    const y = (row / (ROWS - 1)) * 2 - 1;
    let line = '';
    for (let column = 0; column < COLUMNS; column += 1) {
      const x = (column / (COLUMNS - 1)) * 2 - 1;
      const bend = 0.42 * Math.sin(x * 2.25 + phase) + 0.08 * x;
      const taper = Math.pow(Math.max(0, 1 - x * x), 0.65);
      const drift = py * 0.025 + travel * 0.025;
      const upper = y - bend + 0.29 - drift;
      const lower = y - bend - 0.22 - drift;
      const first = Math.exp(-Math.pow(upper / (0.055 + 0.075 * taper), 2));
      const second = Math.exp(-Math.pow(lower / (0.05 + 0.05 * taper), 2));
      // A dim, wider shoulder gives the bright edges the depth of a turned sheet.
      const shoulder = Math.exp(-Math.pow((upper + 0.095) / 0.17, 2)) * 0.18;
      const falloff = Math.pow(taper, 0.75) * (0.76 + 0.12 * attention);
      const luminance = Math.min(1, (first + second * 0.66 + shoulder) * falloff);
      const level = luminance < 0.047 ? 0 : Math.min(LIGHT.length - 1, Math.ceil(luminance * (LIGHT.length - 1)));
      line += LIGHT[level];
    }
    rows.push(line);
  }
  return rows.join('\n');
}

/** The caller owns event handling, motion preferences, visibility and semantics. */
export function createTextStudy(pre) {
  if (!pre || typeof pre.textContent !== 'string') {
    throw new TypeError('createTextStudy requires a text element.');
  }
  let disposed = false;
  let previous = pre.textContent;
  const update = (input = {}) => {
    if (disposed) return;
    const next = generateTextStudy(input);
    if (next !== previous) {
      pre.textContent = next;
      previous = next;
    }
  };
  update();
  return {
    update,
    dispose() { disposed = true; },
  };
}
