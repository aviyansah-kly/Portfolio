# Avi Yansah portfolio preview

[Open the portfolio](https://aviyansah.pages.dev/) · [Open the preview](https://avi-portfolio-editorial.avi-yansah.workers.dev/)

This folder is a static preview on its own Worker, `avi-portfolio-editorial`. Its starting point was [the gallery branch at c5b7cfd](https://github.com/aviyansah-kly/Portfolio/tree/c5b7cfd49c3b5e378a09aa0141d6e34540fd459b/portfolio-gallery-preview). The original site, original gallery Worker and standalone projects are separate.

## Editing and testing

Edit the project descriptions, draft notes and links in `content.mjs`. The templates live in `build.mjs`. The styles, interaction code and media live directly in `dist/`. The HTML is checked in so the site can run without a build step. Regenerate it after changing the templates or content.

```sh
cd portfolio-gallery-preview
node build.mjs
python3 -m http.server 8111 --directory dist --bind 127.0.0.1
```

Run the browser checks from this folder with Python, Playwright and Chromium installed. Set the `CHROMIUM` environment variable to use a local Chromium executable.

```sh
python3 verify.py http://127.0.0.1:8111
```

The checks cover ten pages at 1440, 1024, 390 and 320 CSS pixels, plus desktop and touch with reduced motion enabled. They test the menu, Escape, focus restoration, arrow keys, Home and End, wraparound, pointer drag, touch swipe, clicks, gallery, internal anchors, résumé download and horizontal overflow. The script lists external destinations for a separate network check. The preview publishes only `dist/`. Its configuration has no custom domain or production route.

## Layout and motion audit

The visual study used the public [homepage](https://www.johntorres.co/), its menu and [one detail page](https://www.johntorres.co/case-studies/nutanix-prism). Measurements came from rendered views in Chromium, screenshots and recorded browser interactions. The desktop measurements below include a 10 px scrollbar gutter. The left edge can move by 5 px with overlay scrollbars.

| Element | Reference at 1363 × 900 | Reference at 390 × 844 | Preview |
| --- | --- | --- | --- |
| Text area | 1200 px, x 77 | 342 px, x 24 | Same, inside a 1280 px maximum wrapper |
| Header | 74 px, 48 px menu target | Same | Same, 24 px lines |
| Heading | y 192, 47.78/53.51 px | y 112, 33.18/37.16 px | 47.78/53.51 and 31.86/37.16, regular with −0.02 em tracking |
| Secondary link | y 323 | y 247 | Below the additional description |
| Main card | x 77, y 464, 900 × 600 | x 24, y 321, 335 × 447 | Same dimensions, 16 px radius and 20 px gap |
| Caption | left 24, bottom 44 | Same | Left 24, bottom 40 on wide screens and 29 on phones |
| Controls | 40 px circles 40 px below the track, right inset 40 | Centered with a progress indicator | 34 px below on mobile to keep the buttons in view |
| Notes | 120 px after controls, 500 px intro, first divider 64 px after CTA | Single column | Same, rows adapt to copy length |
| Testimonials | 360 × 249 px cards, 20 px gap and radius, 24 px padding | 320 × 249 px cards, 40 px controls on the right | Same, 16 px from cards to controls and 80 px to the footer |
| Detail | Title around 69 px, media 783 × 522, split metadata and text | Title around 48 px, media 335 × 447 | Same proportions, stacked at narrow widths |

At 1440 px the main card starts at x 115. At 1024 px it starts at x 40 with width 881. The current introduction includes a short paragraph that moves the carousel down by the height of the extra copy. The dark section uses a 16 px medium label, a narrow introduction, then a two-column list with a 24 px arrow. The content sets the final row heights.

### Motion comparison

Animation durations below are estimates or implementation values. The capture frame rate varied, particularly during menu transitions. The measurements establish the sequence and travel distances more reliably than frame-exact timings.

| Observation | Implementation |
| --- | --- |
| The first letters lift under a mask. The last letters start roughly half a second later. The secondary link resolves after the heading. | 570 ms per character with a 9 ms stagger, 600 ms link delay, 48 px track entrance starting at 210 ms. The accessible heading is a single string. |
| A hovered card lifted 8 px. The artwork settled more slowly than the card. | 450 ms lift and 700 ms image motion with `cubic-bezier(.19,1,.22,1)`. No floating pointer overlay. |
| Drag follows the pointer. Previous and next move a full card plus the gap with a long deceleration. | An 850 ms snap, no overshoot, with horizontal intent detection and native vertical scrolling. |
| The header moves off the top while scrolling down. The background switches as the lead area leaves the screen, before the editorial list. | Header returns on upward scroll. The palette fades over 640 ms around 20% of viewport height, capped at 180 px. |
| Labels entered from 18 px below. The intro and rows had greater travel. | The intro moves 24 px, rows 40 px. Reveal time is 610 ms with small offsets for introductory elements. |
| Testimonial cards moved about 42 px per second on desktop and stopped on hover. The mobile next button moved one card and its gap. | Desktop drifts at 42 px per second while visible. Hover or focus pauses it. Manual navigation stops the drift and settles in 480 ms. Touch and reduced motion start with a stationary row. |
| The dark menu fills the screen. Centered links settle upward and shrink away on close. | A 470 ms entry, 24 ms link stagger and 350 ms close. Native dialog focus containment and Escape return focus to the menu button. |

### Case pages and transitions

The reference case showed a 783 × 522 gallery at x 82 and y 397 at 1363 × 900. At 390 × 844 the gallery was 335 × 447 at x 24 and y 414. The SELA case measured 783 × 522 at x 82 and y 397 and 335 × 447 at x 24 and y 414 for these viewports. Longer titles and summaries flow naturally. The gap stays at 20 px so gestures and button navigation stay aligned after resizing.

The screen on a selected card moves into the detail gallery while the rest of the page fades through the dark background. The 730 ms interpolation is an estimate based on the observed sequence. This uses a cross-document view transition when available. Normal document navigation remains in place for other browsers and reduced motion. The shared screen skips the second entrance animation to avoid a blank frame. The mobile case stacks the metadata, story, supporting screens, credits and contact area. The next-project link follows the six featured cases. SELA links back to Selectcom.

Run the contact checks from this directory against a server on 127.0.0.1 port 4197 with the same Chromium setting as above. They exercise all seven project routes and copy a test message locally without sending email.

## Content and credits

- Selectcom covers the migration, responsive fixes and QA of a client-supplied design. The review build and the current company site are linked separately.
- Panorama covers the bilingual site design and implementation. Liputan6 Quran separates design and prototyping from the team’s implementation. Each retains the previous project link.
- The three design notes are drafts. Playground includes the [SELA Residences case study](https://aviyansah.pages.dev/work/sela-residences/) and links to the original SELA, Tiga Lereng, Maison Veyra and District Lens demos. The four concepts are independent of the six featured projects.
- [Testimonials](https://avi-portfolio-editorial.avi-yansah.workers.dev/#testimonials) uses verbatim excerpts from seven five-star [public Fiverr reviews](https://www.fiverr.com/aviyansah#reviews_header_as_seller). The public username and review date in `content.mjs` identify each source. The link opens the seller’s review list. Colored initials stand in for profile photos. Reviews refer to freelance work in general and are independent of the featured case studies.
- The six original gallery WebPs are preserved. Additional local WebPs are browser captures from the linked projects and the original public Fiverr artwork for Enkai and Dynamic SaaS. Device frames, surfaces, shadows and masks are original CSS. The downloadable résumé is the approved two-page PDF.
- [BDO Grotesk](https://github.com/LCTipografi/BDO-Grotesk/tree/bbabafbd7bbddb106852d4a5e138fffcc1d3d9ef/Fonts/Webfont) is self-hosted in Regular, Medium and DemiBold. See [SIL Open Font License](dist/fonts/OFL.txt).

