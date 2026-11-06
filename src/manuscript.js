import {createTextStudy} from './text-study.js';
const atmosphere = document.querySelector('.page-atmosphere');
const sections = [...document.querySelectorAll('.md-section[data-space]')];
const links = [...document.querySelectorAll('[data-space-target]')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(pointer: fine)');
let frame = 0;
let pointerShift = 0;
let focusLight = 0;
let pointerY = 0;
const studyHost = document.querySelector('.text-study-art');
const study = studyHost ? createTextStudy(studyHost) : null;

// Reading and lighting share one input pass. There is no idle render loop,
// scroll interception or delay before the real document can be read.
function paint() {
  frame = 0;
  const navigation = document.querySelector('.document-navigation');
  const navigationBounds = navigation?.getBoundingClientRect();
  if (navigation) navigation.dataset.stuck = String(navigationBounds.top <= 0.5);
  const line = (navigationBounds?.bottom || 64) + 70;
  let current = sections[0];
  for (const section of sections) if (section.getBoundingClientRect().top <= line) current = section;
  if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) current = sections.at(-1);
  if (current) {
    document.body.dataset.reading = current.id;
    for (const link of links) {
      if (link.dataset.spaceTarget === current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  if (!atmosphere) return;
  const progress = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
  atmosphere.dataset.motion = document.hidden ? 'hidden' : motion.matches ? 'reduced' : 'responsive';
  atmosphere.style.setProperty('--edge-shift', motion.matches ? '0px' : `${(-progress * 110).toFixed(2)}px`);
  atmosphere.style.setProperty('--pointer-shift', motion.matches ? '0px' : `${pointerShift.toFixed(2)}px`);
  atmosphere.style.setProperty('--focus-light', motion.matches ? '0' : String(focusLight));
  if (!document.documentElement.classList.contains('intro')) {
    study?.update(motion.matches ? {} : {progress, pointerX: pointerShift / 9, pointerY, focus: focusLight});
  }
}
function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
if (sections.length || atmosphere) {
  addEventListener('scroll', schedule, {passive: true});
  addEventListener('resize', schedule, {passive: true});
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('toggle', schedule, true);
  motion.addEventListener('change', schedule);
  addEventListener('pointermove', event => {
    if (!finePointer.matches || motion.matches || document.documentElement.classList.contains('intro')) return;
    pointerY = (event.clientY / Math.max(innerHeight, 1) - 0.5) * 2;
    pointerShift = (event.clientX / Math.max(innerWidth, 1) - 0.5) * 18;
    schedule();
  }, {passive: true});
  document.addEventListener('pointerleave', () => { pointerShift = pointerY = 0; schedule(); });
  for (const link of document.querySelectorAll('a')) {
    const focus = () => { focusLight = 1; schedule(); };
    const blur = () => { focusLight = 0; schedule(); };
    link.addEventListener('pointerenter', focus);
    link.addEventListener('pointerleave', blur);
    link.addEventListener('focus', focus);
    link.addEventListener('blur', blur);
  }
  addEventListener('pagehide', event => { if (!event.persisted) study?.dispose(); });
  schedule();
}
