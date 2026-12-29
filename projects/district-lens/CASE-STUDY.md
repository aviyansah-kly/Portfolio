# District Lens

A self-initiated concept by Avi Yansah for real estate teams planning a first site visit. The city of Marlow, its districts and all figures are fictional.

## The decision

A team can visit one of two areas this week. One is closer to a rail station. The other offers more services within walking distance. A map shows that the two areas are neighbours, yet proximity alone says little about the daily experience of either site.

The design question was how to help the team choose where to go first and what to check in person.

## From city to street

![Marlow in relief, with the winding river between two clusters of towers](public/maps/pocket-0.webp)

In the opening view, blue columns form a scale model of Marlow against an ink-blue background. A river cuts a winding path through the city. The bridges give the eye a reference point as the camera turns. On desktop, a slight shift in light and perspective follows the pointer, making it easier to see the gaps between towers.

The camera then tilts towards a plan view. North Quay turns amber and Eastbank turns pale blue. The surrounding city dims. Place names keep the comparison readable without relying on colour alone.

![A comparison of North Quay and Eastbank](public/maps/pocket-1.webp)

Quay Central is a four-minute walk from the North Quay starting point. Eastbank Square takes eight minutes to reach, while Eastbank has 56 amenities against North Quay’s 42. A team prioritising rail access would start with North Quay. One prioritising nearby services could start across the bridge.

![The shopfronts of Block 07 facing Quay Bridge](public/maps/pocket-2.webp)

As the camera descends towards Block 07, individual columns become buildings with distinct shopfronts and office floors. The question becomes something a visitor can observe. Do people walking from the station stop at the shops?

## Design decisions

- An HTML link opens the comparison immediately. The map can finish loading independently.
- Three camera compositions were reviewed before rendering the transitions. One procedural city supplies both the perspective views and the eight north-up comparison maps.
- Native scrolling drives the camera. Desktop WebGL renders the changing perspective and light in real time. A silent pre-rendered sequence covers slower desktop graphics. If both fail, the three still views remain. Smaller screens and reduced motion use static images in the reading order.
- Field notes pair each highlighted figure with its counterpart across the river. The warm stone background at the final invitation leads into the lighter comparison workspace.
- Two native selectors keep district names visible above the metrics. The same local records drive the highlighted maps, distances in minutes, category totals, land shares and summary. Swapping the columns preserves the conclusion. The address retains a chosen pair for a return visit.

## Scope and limits

The sample covers four districts and six distinct pairs. Walking times and counts are assigned to representative starting points. The maps show illustrative blocks. They contain no calculated walking routes, live transit schedules, footfall measurements or verified parcel data. The comparison can guide a discussion about a visit. It cannot establish commercial performance or investment suitability.

The checks for this project cover browser behaviour and arithmetic. No client engagement, user study or business outcome is claimed.

## Extended landing page
The atlas introduces rail, amenities and land use without sending visitors straight to the demo. Both example areas then appear side by side using the same local values as the demo. Below the charts, a Block 07 field checklist separates what the model shows from what a team should verify in person. Lower-page motion uses native scroll-linked reveals where supported; the information remains available without motion or WebGL.

The editorial revision uses self-hosted Instrument Serif for headlines, with a paper-colored field report, a panoramic atlas, a ruled comparison panel, and an annotated field plate. These distinct layouts follow the change in task from reading the map to preparing a site visit.

The cinematic revision carries the hero's ink-blue canvas, subtle grid, unboxed typography and lit model surfaces through the whole homepage. The atlas and street-level sections let the model lead; the field notes and data comparison sit directly on the canvas rather than in separate cards.
