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

Run the browser suite with the local server open in a second terminal. Use `BASE=https://district-lens.avi-yansah.workers.dev npm run test:browser` to exercise the public deployment. The tests support a local Chromium executable via `CHROME` and a browser proxy via `BROWSER_PROXY`. They run at 1440 × 900 and 390 × 844 with mobile emulation. Tests exercise both routes, video seeking and failure, direct demo access, maps, metrics, query persistence, keyboard interaction and reduced motion.

## Publishing

From this directory, `npm run preflight` rebuilds and validates the local output, then runs a Wrangler dry run. The release command for the existing District Lens Worker is `npm run deploy`. Confirm the Cloudflare account, Worker identity, and output before a release. The script pins `--config ./wrangler.json --name district-lens`. Only `projects/district-lens/dist` is served. No new workflow or portfolio link is included.

## Source and artwork

- The build assembles the two HTML pages using the shared partials, copies `public`, and reads the homepage numbers from `public/data.js`. All interaction runs in the browser. There are no paid services, analytics or sign-ins.
- The three WebP compositions and the comparison maps are checked in alongside the silent VP9 file for the optional desktop motion. No graphics tooling is needed to build the website.
- `model/atlas.cpp` defines the city geometry, lighting, camera positions and offline ray tracing. To reproduce the plates on Linux, install a C++17 compiler with OpenMP, Embree 4 development files, Make, ImageMagick and FFmpeg with libvpx. From `model`, run `make draft` to inspect the three PPM frames, then `make plates maps motion` and `make posters plans film`. Keep the frame indices, projections and labels in `public/story.js` and `public/story.css` aligned with any camera edits.
- Newsreader, DM Sans and DM Mono are served locally under the SIL Open Font License. See [font licences](public/fonts/licenses.txt).
