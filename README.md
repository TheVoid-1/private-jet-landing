# Halvane

Landing page concept for a fictional private aviation company. You start in a cabin seat, scroll out through the window into open sky, and meet the jet between two words. The page closes with a flight request form that checks entries in the browser and sends nothing.

Halvane is invented. It is not a real operator.

## Run it

Needs Node 20.19+ or 22.12+.

```
npm ci
npm run dev
```

Build and preview the static site (output in `dist`):

```
npm run build
npm run preview
```

## How it is made

- Vite, plain HTML, CSS and JavaScript, with Lenis for smooth scrolling.
- `src/main.js` draws the move through the window on two canvases, both cut from one 6000px photograph. On a 3840 x 2160 screen the photo never goes above its native size.
- Portrait screens use a second window photograph that suits the shape.
- With reduced motion, or without JavaScript, the window and the jet are shown as two still scenes.

Photo sources and licences are in [CREDITS.md](CREDITS.md). Notes on rebuilding the images are in [NOTES.md](NOTES.md).
