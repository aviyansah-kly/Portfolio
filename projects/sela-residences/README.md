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

The unit query accepts 04B, 07A and 10A. For example, open /?unit=07A, /?unit=07A&view=inside&light=night or /?unit=07A&view=plan&cut=1&room=kitchen. The reducer in src/state.ts keeps the selection, light, view, plan and camera together. A cancelled approach cannot enter the previous residence. The demo inquiry defaults to the selected unit or 07A when opened before a selection. It copies text locally.

| Residence | Bedrooms | Facing | Indoor rectangle | 2 m balcony | Total |
| --- | ---: | --- | --- | ---: | ---: |
| 04B | 1 | South | 8.4 × 7.5 m | 16.8 m² | 79.8 m² |
| 07A | 2 | Southwest | 10 × 8 m | 20 m² | 100 m² |
| 10A | 3 | Southwest corner | 12 × 10 m | 24 m² | 144 m² |

These are illustrative gross areas, including partitions and balconies, not surveyed net areas. In src/homes.ts the origin is northwest, positive X points east and positive Z points south. Each home has its own partition segments, openings, camera coordinates and room boundaries. South glazing meets the balcony at Z = depth. The model uses a 5 m podium and a 3.35 m floor-to-floor height. Exterior cladding is a simplified shell. A timed approach and fade join it to the selected detailed interior. Camera positions are fixed, with no free walking. The page stays in a single viewport. Wheel, trackpad, swipe, keyboard and the footer controls switch between Building, Interior and Floor plan. Scrolling a zoomed drawing or an overflowing details panel preserves that control’s native behavior.

## Visual sources

- Original procedural mesh construction, planting, material textures, sky and illustrative city backdrop in src/world.ts, exterior.ts and interior.ts. No external building mesh, imagery of another development, GLB or IFC was used.
- Archived concept images (hero day, hero night, lounge and balcony) are original generative marketing illustrations made with OpenAI image generation from rendered views of the tower and 07A. Landscaping, reflections, occupancy and distant scenery are artistic interpretations.
- All other images are renders of these Three.js scenes. Run npm run posters to regenerate them with Chromium WebGL2. The SVG drawing is generated from the model data. The offline cutaway uses a top-down scene render plus projected room polygons. The explorer does not use the archived concept images.
- Original geometric arch mark. Instrument Serif and DM Sans are self-hosted via Fontsource under SIL OFL 1.1. Interface icons come from Lucide React. Font and software notices are in public/licenses.txt.

## Interaction checks

Install a browser with npx playwright install chromium, or set CHROME_BIN to a local Chromium executable. With the preview running, use another terminal in this directory.

```sh
npm run qa
```

The suite covers desktop, portrait mobile, narrow WebGL fallback, and landscape. It verifies that wheel/vertical swipe switches chapters without moving the document, and checks direct chapter controls, keyboard, changing units, inquiry, and Night deep links. Set BASE_URL for a deployed preview. This emulates touchscreen devices in Chromium; physical iOS performance is not covered.
