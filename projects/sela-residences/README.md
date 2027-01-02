# Sela Residences

A standalone, English-language exploration of a fictional ten-storey apartment tower over a garden podium. All dimensions are illustrative. There are no listings or selling terms. The enquiry form helps visitors contact the designer about a website project.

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

The tour fills one viewport. Pick a balcony or its matching floor in the lower selector to pull out a residence. The tabs, mouse wheel, vertical swipe, arrow keys and Page Up or Page Down move between Building, Cutaway, Interior and the measured Floor plan. In the interior drag horizontally to look around from the living room, balcony or bedroom. Use the left and right arrow keys or the glass controls for the same movement. The central button resets the camera. Drag the cutaway to turn the model, or choose Top view to look directly down. The light switch preserves your angle. Escape or the close button returns to the selected facade. The Design dialog holds the balcony, lounge and bedroom studies. Select a thumbnail, swipe the image or use the arrow keys to switch. Visit opens the corresponding room of the current residence.

- /?unit=07A opens the furnished cutaway.
- /?unit=07A&view=inside&light=night opens the living room under evening lights.
- /?unit=07A&view=plan&room=kitchen opens the measured plan.
- /?unit=07A&view=building returns to the tower with that balcony highlighted.

The reducer in src/state.ts keeps the selection, light, view, plan and camera together. A cancelled approach cannot enter the previous residence. An inquiry defaults to the current selection or 07A when opened before selecting. Contact Avi Yansah hands the name, email, project description and reference unit to the visitor’s mail app as an encoded draft addressed to aviyansah@gmail.com. The visitor reviews and sends the email. The app has no data collection endpoint or simulated confirmation.

| Residence | Bedrooms | Facing | Indoor rectangle | 2 m balcony | Total |
| --- | ---: | --- | --- | ---: | ---: |
| 04B | 1 | South | 8.4 × 7.5 m | 16.8 m² | 79.8 m² |
| 07A | 2 | Southwest | 10 × 8 m | 20 m² | 100 m² |
| 10A | 3 | Southwest corner | 12 × 10 m | 24 m² | 144 m² |

These are illustrative gross areas, including partitions and balconies, not surveyed net areas. In src/homes.ts the origin is northwest, positive X points east and positive Z points south. Each home has its own partition segments, openings, camera coordinates and room boundaries. South glazing meets the balcony at Z = depth. The model uses a 5 m podium and a 3.35 m floor-to-floor height. Exterior cladding is a simplified shell. The street view is an interactive still with three calibrated balcony targets. Each plate has its own native-pixel polygons in src/Viewer.tsx. The two openings in 04B are separated by a bronze fin and share one selection. During a WebGL transition, the shell moves back relative to the furnished floor as the camera rises to an oblique perspective. The measured 2D plan and the furnished cutaway share room extents and selection. The perspective projection in src/projection.ts drives both the 3D camera and room hit areas. Three anchored interior cameras allow a small sideways lean and a bounded pan. Passive wheel and touch listeners ignore the enlarged plan, scrollable room list, dialogs and form controls. Reduced motion skips camera travel. If WebGL is unavailable, locally rendered views take the place of camera animation.

## Visual sources

- Original procedural architecture, planting, furniture, surface textures and artwork in src/world.ts, exterior.ts, interior.ts, studio.ts and materials.ts. No external building mesh, imagery of another development, GLB or IFC was used.
- The two street views, two city panoramas, two aerial garden backgrounds and three Design images (lounge, balcony and bedroom) are original generative marketing illustrations made with OpenAI image generation from rendered views of the tower, street and 07A. The garden is scenery beneath the 3D cutaway. It contains no plan geometry. Landscaping, reflections, occupancy and distant scenery are artistic interpretations.
- All other images are renders of these Three.js scenes. Run npm run posters to regenerate them with Chromium WebGL2. The SVG drawing is generated from the model data. The offline cutaway uses the same angled projection with accessible room controls. The window panorama provides illustrative distant scenery, while all foreground geometry, furnishings, light maps and plan boundaries come from the model. Generated imagery is limited to illustrative surroundings and marketing stills. No video frames or reference branding are distributed.
- Original geometric arch mark. Instrument Serif and DM Sans are self-hosted via Fontsource under SIL OFL 1.1. Interface icons come from Lucide React. Font and software notices are in public/licenses.txt.

## Lighting and translucent controls

The browser draws the model with Three.js. Static diffuse illumination is precomputed from the same triangles by the offline ray tracer in qa/light.cpp. The day and night atlases hold indirect light, lamp falloff, sun and contact shadows. The renderer calculates grain, woven fabric, glass highlights and reflections at the current camera angle. The full interior and the roofless cutaway have separate lighting. Lights are static and window reflections approximate the environment.

The checked-in WebP maps are sufficient for a normal build. After changing geometry or fixture placement, run npm run lightmaps on a Linux workstation with g++, OpenMP, Embree 4 and libwebp development libraries, then run npm run posters -- rooms. The light transport calculation needs no network or browser. The poster task uses Chromium with WebGL2.

The navigation uses translucent CSS backgrounds with an animated selection indicator. Fine-pointer Chromium browsers can add a displacement mask along the rim. Other browsers receive the blur and specular edge treatment. Reduced motion disables the spring and animated camera travel. A solid tint backs up browsers without backdrop filtering.

## Interaction checks

Install a browser with npx playwright install chromium, or set CHROME_BIN to a local Chromium executable. With the preview running, use another terminal in this directory.

```sh
npm run qa
npm run qa:camera
NO_GL=1 REDUCE=1 npm run qa
```

The main suite uses 1440 × 900, 768 × 1024, 390 × 844 and 320 × 740 CSS viewports. Run node qa/details.mjs against the same preview to check the balcony hit areas, gallery navigation, dropdown padding and outgoing email draft. The navigation checks add 320 × 650 and landscape 844 × 390. WIDTHS=390,320 selects a subset. BASE_URL and OUTPUT override the preview address and screenshot directory. Test coverage includes all three floor and camera paths, light, plan zoom, bidirectional room selection, return, inquiry, valid and invalid deep links, hotspots, rapid changes and overflow. The tests use emulated screen and touch settings. Physical browser performance and professional building compliance are outside these checks.
