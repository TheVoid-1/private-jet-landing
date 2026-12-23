# Working notes

## Rebuilding the images
The exported images in `public/img` are committed; the originals are not. To redo them, download
`https://images.pexels.com/photos/ID/pexels-photo-ID.jpeg` to `src-photos/ID.jpg` for the IDs in CREDITS.md.
Python needs numpy, scipy, opencv-python-headless and pillow. From the repo root:

- Landscape window and sky: `tools/trace.py`, then `tools/wide.py`
- Portrait window and sky: `tools/window.py`, then `tools/plates.py`
- Jet: `tools/jet.py`
- Export AVIF and WebP: `tools/export.py [names]`

Intermediate files go to /tmp and to a scratch path that is hard-coded in the scripts.

## Checks
With `npm run preview` running: `node tools/shots.mjs 3840x2160` takes screenshots, and `node tools/check.mjs` covers the
form, focus, reduced motion and sideways overflow. `node tools/form.mjs` covers the calendar, autofill and a long email. All expect a global Playwright.

## Known limits
- The landscape window is native or smaller up to 3840 x 2160. A taller screen of the same width (3840 x 2400) enlarges it by about 11%.
- On high-density portrait tablets the window frame passes native size (about 1.3x) in the last moments of the zoom.
- The rim on the right of the landscape window was retouched where a passenger was reflected.
- Photographers' names, except Katie Cerami, have not been checked on the photo pages.
