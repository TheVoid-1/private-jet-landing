# Halvane, state at pause (23 December 2026)

Private jet landing page, fictional brand "Halvane". Vite, plain JS, Lenis (no GSAP).

## Done
- Pinned scroll: real window, zoom through the glass (canvas), open sky, jet between "Soft" and "landing".
- Cabin photo section, dark flight request form (browser checks only), giant "Depart".
- Window, sky, jet and cabin photos exported as AVIF and WebP in `public/img`.
- Playwright at 3840x2160, 1440x900 and 390x844: no horizontal overflow, no console errors.

## Photos (Pexels, see CREDITS.md)
Window 38480772, sky 258149, jet 37748845, cabin 20562278.
Originals are not committed. Download from `https://images.pexels.com/photos/ID/pexels-photo-ID.jpeg`
into `src-photos/ID.jpg`, then run from the repo root, in order: `tools/window.py`, `tools/plates.py`,
`tools/jet.py`, `tools/export.py` (needs numpy, scipy, opencv-python-headless, pillow).
Intermediate files and previews go to /tmp paths that are hard-coded in the scripts.

## Not done
1. Look at the latest screenshots. The second round of changes (sky grade, light "Soft", mist, alignment) was built and
   passed the overflow and console checks, but the images have not been reviewed.
2. Check the 4K cut-out edges and the window rim during the zoom at 100%.
3. Test the form (errors and success), keyboard focus, and the reduced-motion layout (`.still`).
4. Vercel preview: blocked by 403 on scope "me-3c69" until the user approves team access. The consent link sent
   earlier has expired; make a new one with `authorize_team_access`.

## Known weaknesses
- The window original is 3646px wide, just under the 3840px rule. At rest it is shown smaller than native at 4K;
  late in the zoom it is enlarged past native as the frame leaves the view.
- The cabin wall at the far left and right is extended from the same photo's texture, not photographed.
