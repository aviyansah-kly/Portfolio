# Sela Residences

A standalone, English-language exploration of a fictional ten-storey apartment tower over a garden podium. All dimensions are illustrative. There are no listings, selling terms or live inquiry endpoints.

## Run

Use Node.js 24 and npm from this directory.

```sh
npm ci
npm run dev
npm run typecheck
npm run geometry
npm run build
npm run preview -- --host 127.0.0.1 --port 5182
```

Use the independent Worker configuration here, which serves only the local dist folder. Run npm run deploy in this directory if redeploying with a signed-in Wrangler account. The parent application is separate. The build has no API keys or server imports.

## Interaction and dimensions

The tour fills one viewport. Pick a balcony or its matching floor in the lower selector to pull out a residence. The tabs, mouse wheel, vertical swipe, arrow keys and Page Up or Page Down move between Building, Cutaway, Interior and the measured Floor plan. The interior includes three cameras. Escape or the close button returns to the selected facade. The Design dialog holds the balcony and lounge studies and an inquiry shortcut.

- /?unit=07A opens the furnished cutaway.
- /?unit=07A&view=inside&light=night opens the living room under evening lights.
- /?unit=07A&view=plan&room=kitchen opens the measured plan.
- /?unit=07A&view=building returns to the tower with that balcony highlighted.

The reducer in src/state.ts keeps the selection, light, view, plan and camera together. A cancelled approach cannot enter the previous residence. An inquiry defaults to the current selection or 07A when opened before selecting. Copy message writes to the clipboard locally. No form data is submitted.

| Residence | Bedrooms | Facing | Indoor rectangle | 2 m balcony | Total |
| --- | ---: | --- | --- | ---: | ---: |
| 04B | 1 | South | 8.4 × 7.5 m | 16.8 m² | 79.8 m² |
| 07A | 2 | Southwest | 10 × 8 m | 20 m² | 100 m² |
| 10A | 3 | Southwest corner | 12 × 10 m | 24 m² | 144 m² |

These are illustrative gross areas, including partitions and balconies, not surveyed net areas. In src/homes.ts the origin is northwest, positive X points east and positive Z points south. Each home has its own partition segments, openings, camera coordinates and room boundaries. South glazing meets the balcony at Z = depth. The model uses a 5 m podium and a 3.35 m floor-to-floor height. Exterior cladding is a simplified shell. The street view is an interactive still with three calibrated balcony targets. During a WebGL transition, the shell moves back relative to the furnished floor as the camera rises and rotates to a north-up view. The measured 2D plan and the furnished cutaway share room extents and selection. The interior uses three fixed positions. Passive wheel and touch listeners ignore the enlarged plan, scrollable room list, dialogs and form controls. Reduced motion skips camera travel. If WebGL is unavailable, locally rendered views take the place of camera animation.

## Visual sources

- Original procedural mesh construction, planting, material textures, sky and illustrative city backdrop in src/world.ts, exterior.ts and interior.ts. No external building mesh, imagery of another development, GLB or IFC was used.
- The two street views, two aerial garden backgrounds and two Design images (lounge and balcony) are original generative marketing illustrations made with OpenAI image generation from rendered views of the tower, street and 07A. The garden is scenery beneath the 3D cutaway. It contains no plan geometry. Landscaping, reflections, occupancy and distant scenery are artistic interpretations.
- All other images are renders of these Three.js scenes. Run npm run posters to regenerate them with Chromium WebGL2. The SVG drawing is generated from the model data. The offline cutaway uses a top-down scene render with HTML room controls. Generated imagery is limited to illustrative surroundings and marketing stills. No video frames or reference branding are distributed.
- Original geometric arch mark. Instrument Serif and DM Sans are self-hosted via Fontsource under SIL OFL 1.1. Interface icons come from Lucide React. Font and software notices are in public/licenses.txt.

## Interaction checks

Install a browser with npx playwright install chromium, or set CHROME_BIN to a local Chromium executable. With the preview running, use another terminal in this directory.

```sh
npm run qa
NO_GL=1 REDUCE=1 npm run qa
```

The main suite uses 1440 × 900, 768 × 1024, 390 × 844 and 320 × 740 CSS viewports. The navigation checks add 320 × 650 and landscape 844 × 390. WIDTHS=390,320 selects a subset. BASE_URL and OUTPUT override the preview address and screenshot directory. Test coverage includes all three floor and camera paths, light, plan zoom, bidirectional room selection, return, inquiry, valid and invalid deep links, hotspots, rapid changes and overflow. The tests use emulated screen and touch settings. Physical browser performance and professional building compliance are outside these checks.
