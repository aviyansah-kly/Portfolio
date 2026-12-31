# Maison Veyra

[Live site](https://quiet-courtyard.avi-yansah.workers.dev/)

An independent residential concept by LANTAI Studio. Layouts, measurements and models are illustrative, not construction documents or a real-estate listing.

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
- `src/scene.js` controls the camera, drawing layers and the change from daylight to warm interior and entrance lighting. `src/main.js` maps native scroll position to progress and suspends rendering outside the story. Chapter buttons accept Tab, Enter, Space, left and right arrows, Home and End.
- `src/evening.js` layers procedural clouds, birds and fireflies over a dusk view. `src/objects.js` builds the arch and brass key as separate miniature studies that render only while visible. Reduced motion keeps the drawings and street views still.
- `src/motion.js` coordinates image reveals and in-page navigation. Section shadows, button fills and type selectors use CSS. The headings use Cinzel and the body uses Inter Tight.
- `public/` includes three plan and street view pairs for the project, reduced motion and WebGL fallback. The share image is `maison-veyra.jpg`. Font and library notices are in `public/licenses.txt`.

## Recreate the images and run the checks

Install Chromium with `npx playwright-core install chromium` or set `CHROME_PATH` to a compatible executable. Run `npm run render` after geometry or material changes, then rebuild. This generates six stills and one Open Graph image from the interactive scene. The separate Studio visualization in `public/studio-veyra.webp` and the sky in `public/blue-hour.webp` are art-directed assets and are preserved when rendering.

After a build, `npm test` starts a temporary preview, checks the five chapters and all three house choices, reverses the scroll, exercises keyboard, touch, clipboard and fallback behavior, and saves screenshots to the ignored directory `qa/`. Set `TEST_URL` to use a deployment and `SHOTS` to choose the screenshot directory. For individual checks use `npm test -- desktop`, `npm test -- mobile` or `npm test -- fallback`.

Run `npm run test:motion` to check section transitions, hover fills, the miniature studies, enlarged Studio view and reduced-motion changes at both sizes. It uses the same environment variables.

## Maison Veyra identity and brief

The full-size arch and MV monogram (`public/mark.svg`) appears in the wordmark and the share image. The small browser icon uses a simplified outline on deep green (`public/monogram.svg`). Run `npm run render -- maison-veyra` to update the share image after edits to the monogram.

The gold “Plan your home” link opens the brief form with the selected residence already filled in. It sits below the house during the five chapters and moves into the header over the editorial sections. It yields the space to the regular navigation once the inquiry form is reached. The link and form both use the house selection in `src/main.js`. Run `npm run test:identity` after building to verify navigation, the keyboard and touch targets, and handoff of the selected type.

The five equal timeline stops can be selected directly or followed by scrolling. Run `npm run test:timeline` for click/tap, reverse progress, small-screen layout and reduced-motion coverage. The Project link in the main navigation goes directly to the residences.

Run `npm run test:project` to verify residence comparison, gallery switching, enlarged images, the selected type in the form and copying details. The form never sends data.
