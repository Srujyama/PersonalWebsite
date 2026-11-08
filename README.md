# Srujan Yamali — readme.md

A static Vite portfolio with the character of a personal Markdown document and the atmosphere of a dark architectural interior. Typography, a shared asymmetric grid, negative space, cropped tonal planes and silver light create the composition. The normal page uses native HTML/CSS; there is no dedicated 3D scene, WebGL or image backdrop.

```sh
npm install
npm run dev
npm run build
```

The public pages default to Dark. Saved Light/Dark choices are respected, and explicit Auto follows the visitor's local clock. Administration keeps its original theme behavior and stylesheet. The original Cal introduction plays on a fresh arrival or a reload of `/` (never on in-site navigation, back/forward or reduced motion), and can be replayed at `/?intro` or through the footer; `/?nointro` skips it. Sentient is described as inference and security. Featured work is curated from public implementation evidence and relevant Drive project notes; the bio-data Stryda project is explicitly a synthetic-data prototype. Research figures/citations/downloads, résumé, analytics and native study disclosures remain intact.

With the local server running:

```sh
npm run check:design
npm run check:intro
npm run capture:design
```

`npm run check:intro` verifies the Cal dots land on the current visible document text and typography on desktop/phone in both themes. Closed disclosures and hidden controls stay out of the landing mask; visible studies remain included.

`PREVIEW_URL` selects another local server. Acceptance covers Markdown identity, actual CSS lighting response to scroll/pointer/focus, native section navigation and visible anchors, no idle animation, static reduced motion, themes, nine widths, keyboard coast/fly studies, Cal completion/skip, complete research documents/downloads, no-JavaScript reading and admin style isolation. Local Vite does not host the administration's production Vercel API.

`src/manuscript.css` owns the public document composition and atmospheric surfaces; `src/manuscript.js` observes reading and input without intercepting native navigation. A native 60×16 ASCII light study sits beneath the profile, with an actual static HTML fallback. It changes only in response to input and remains frozen during the Cal handoff so the particle landing text stays aligned. Reduced motion freezes the ASCII study and atmospheric transforms while reading/navigation remains functional. Historical sculptural prototypes and their static renders are archived in `.impeccable/history/atmosphere-v4/` and `.impeccable/history/glyph-prototype/`; they are not shipped dependencies.

Keyboard users reveal a skip control fixed inside the viewport; activating it transfers focus to About. Private GitHub/Drive selection working reports under `.impeccable/research/` are not served or bundled.

Keep all five Vite entries, legacy redirect anchors and public PDFs when deploying through the existing Vercel Git integration. This local redesign has not been published.
