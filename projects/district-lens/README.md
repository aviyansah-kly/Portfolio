# District Lens

[Homepage](https://district-lens.avi-yansah.workers.dev/) · [Comparison](https://district-lens.avi-yansah.workers.dev/demo/) · [Case study](CASE-STUDY.md)

Self-initiated concept by Avi Yansah. This package owns a static two-page website. The parent portfolio, its build, deployment settings and assets are independent.

## Run locally

Use Node 22 or later. Start in the repository root.

```sh
cd projects/district-lens
npm ci
npm run dev
```

The project uses its own Wrangler configuration. A plain static server also works after `npm run build`. Serve `dist` at the origin root, with directory indexes enabled.

## Verify

```sh
npm test
npm run preflight
npx playwright install chromium
npm run test:browser
```

Run the browser suite with the local server open in a second terminal. Use `BASE=https://district-lens.avi-yansah.workers.dev npm run test:browser` to exercise the public deployment. The tests support a local Chromium executable via `CHROME` and a browser proxy via `BROWSER_PROXY`. They run at 1440 × 900 and 390 × 844 with mobile emulation. Tests exercise both routes, chapter navigation, WebGL or video seeking, static fallbacks, mobile menu, direct demo access, maps, metrics, query persistence, keyboard interaction and reduced motion.

## Publishing

From this directory, `npm run preflight` rebuilds and validates the local output, then runs a Wrangler dry run. The release command for the existing District Lens Worker is `npm run deploy`. Confirm the Cloudflare account, Worker identity, and output before a release. The script pins `--config ./wrangler.json --name district-lens`. Only `projects/district-lens/dist` is served. No new workflow or portfolio link is included.

## Source and artwork

- The build assembles the two HTML pages using the shared partials, copies `public`, and reads the homepage numbers from `public/data.js`. All interaction runs in the browser. There are no paid services, analytics or sign-ins.
- The three WebP compositions in two sizes and the comparison maps are checked in alongside the silent VP9 file for the optional desktop motion. No graphics tooling is needed to build the website.
- `model/atlas.cpp` defines Marlow’s buildings, bridges, and plan renderer. With C++17, OpenMP, Embree 4 headers and libraries, Make and ImageMagick, run `make buildings maps plans` from `model` to regenerate `public/buildings.js` and the comparison images.
- `public/relief.js` renders the 3D model with WebGL 2. `public/story.js` handles scrolling, chapter links and motion preferences. The renderer starts only on larger screens with motion enabled. A silent sequence covers software rendering and low frame rates. Three still images work independently of WebGL and the video.
- To rebuild the images from the checked-in geometry, install Chromium as above, plus Make, ImageMagick and FFmpeg with libvpx. From `model`, run `make plates` and check the three compositions in `output/` before `make posters`. Run `make motion film` to encode the 97 frames. The views correspond to frames 0, 40 and 96 at 24 fps. Keep the frame lookup in `story.js` and label placement in `story.css` in sync with any camera edits.
- Newsreader, DM Sans and DM Mono are served locally under the SIL Open Font License. See [font licences](public/fonts/licenses.txt).
