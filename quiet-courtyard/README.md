# LANTAI Studio · Courtyard No. 01

[Public site](https://quiet-courtyard.avi-yansah.workers.dev/)

This directory contains a standalone Vite site. Run all commands from `quiet-courtyard/`. The repository root and other sites are independent.

## Development

Use Node 22.12+ and run `npm ci`, then `npm run dev`. Run `npm run build` to produce `dist/` and `npm run preview` to inspect that output. The deployment uses the contents of this directory’s `dist/` as static assets for the dedicated Cloudflare Worker `quiet-courtyard`. There is no server-side form handler or external analytics. The inquiry form copies a brief to the clipboard or reveals it for manual copying.

## Geometry and motion

- `src/site.js` defines the survey in metres, shared by the plan and the house. East is positive X, south positive Z.
- `src/plan.js` draws the survey, wall cuts, openings, furniture and planting in registered layers.
- `src/house.js`, `src/finish.js` and `src/garden.js` contain the construction sequence, grouped geometry, procedural textures and seeded planting.
- `src/scene.js` controls the camera, model, ink layers and daylight. `src/main.js` maps native scroll position to progress and suspends rendering outside the story. The chapter controls accept Tab, Enter, Space, the left and right arrow keys, Home and End.
- `public/` contains the matching stills for the project spread, reduced motion and WebGL fallback. The share image is `courtyard.jpg`. Font and library notices are in `public/licenses.txt`.

## Reproduce the renders and browser checks

Install Chromium with `npx playwright-core install chromium` or set `CHROME_PATH` to a compatible Chromium executable. Run `npm run render` after geometry or material changes, then rebuild. This renders the four stills from the same site modules used by the interactive scene.

After a build, `npm test` starts a temporary preview, checks desktop and mobile chapters and reverse scrolling, exercises keyboard, touch, clipboard and fallback behavior, and writes screenshots to the ignored directory `qa/`. Set `TEST_URL` to run against a deployment. Set `SHOTS` to choose the screenshot directory. For individual checks use `npm test -- desktop`, `npm test -- mobile` or `npm test -- fallback`.
