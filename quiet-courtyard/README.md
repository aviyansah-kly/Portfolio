# Damascus at Grand Permatajingga

[Public site](https://quiet-courtyard.avi-yansah.workers.dev/) · [Developer’s project page](https://permatajinggagroup.com/damascus/)

An independent architectural study by LANTAI Studio. The published house types, floor areas, plot dimensions, room counts and parking provision come from Grand Permatajingga. The floor layouts, facade geometry, materials and construction sequence are interpretations for the interactive presentation. Consult the developer for approved drawings and available plots.

## Development

Run the following inside `quiet-courtyard/` with Node 22.12 or later.

```sh
npm ci
npm run dev
```

Run `npm run build` to produce `dist/` and `npm run preview` to inspect the build. Deploy only this directory’s `dist/` as static assets for the Cloudflare Worker `quiet-courtyard`. All fonts and images are local. The inquiry form copies a brief to the clipboard or displays it for manual copying. It does not submit information to a server.

## Geometry and motion

- `src/site.js` defines each plot in metres. Type 149 opens first. The selector, comparison table and brief share the current type.
- `src/plan.js` draws the ground floor and street elevation using the same axes and openings as the house.
- `src/house.js`, `src/finish.js` and `src/garden.js` define grouped construction geometry, procedural textures, glazing and planting.
- `src/scene.js` controls the camera, drawing layers and daylight. `src/main.js` maps native scroll position to progress and suspends rendering outside the story. Chapter buttons accept Tab, Enter, Space, left and right arrows, Home and End.
- `public/` includes three plan and street view pairs for the project, reduced motion and WebGL fallback. The share image is `damascus.jpg`. Font and library notices are in `public/licenses.txt`.

## Recreate the images and run the checks

Install Chromium with `npx playwright-core install chromium` or set `CHROME_PATH` to a compatible executable. Run `npm run render` after geometry or material changes, then rebuild. This generates the eight images from the same modules used in the interactive scene.

After a build, `npm test` starts a temporary preview, checks the five chapters and all three house choices, reverses the scroll, exercises keyboard, touch, clipboard and fallback behavior, and saves screenshots to the ignored directory `qa/`. Set `TEST_URL` to use a deployment and `SHOTS` to choose the screenshot directory. For individual checks use `npm test -- desktop`, `npm test -- mobile` or `npm test -- fallback`.
