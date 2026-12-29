# District Lens

A self-initiated concept by Avi Yansah for real estate teams planning a first site visit. The city of Marlow, its districts and all figures are fictional.

## The decision

A team can visit one of two areas this week. One is closer to a rail station. The other offers more services within walking distance. A map shows that the two areas are neighbours, yet proximity alone says little about the daily experience of either site.

The design question was how to help the team choose where to go first and what to check in person.

## From city to street

![Overview of North Quay at the bend in the Marlow River](public/maps/small-0.webp)

The river is a landmark across all three views. A warm stone palette keeps surrounding buildings legible. Amber marks North Quay and ink blue distinguishes the second district. Names and letters keep the comparison readable without relying on colour alone.

![A comparison of North Quay and Eastbank](public/maps/small-1.webp)

The camera rises to show both riverbanks at once. Quay Central is a four-minute walk from the North Quay starting point. Eastbank Square takes eight minutes to reach, while Eastbank has 56 amenities against North Quay’s 42. A team prioritising rail access would start with North Quay. One prioritising nearby services could start across the bridge.

![The shopfronts of Block 07 facing Quay Bridge](public/maps/small-2.webp)

The last view follows the bridge to a block of shops and offices. The question becomes something a visitor can observe. Do people walking from the station stop at the shops?

## Design decisions

- An HTML link opens the comparison immediately. The map can finish loading independently.
- Three camera compositions were reviewed before rendering the transitions. One procedural city supplies both the perspective views and the eight north-up comparison maps.
- Desktop scroll position selects a frame from a silent, pre-rendered sequence. The controls also jump directly to each view. Smaller screens and reduced motion use static plates. A missing video leaves the plates in place.
- Two native selectors keep district names visible above the metrics. The same local records drive the highlighted maps, distances in minutes, category totals, land shares and summary. Swapping the columns preserves the conclusion. The address retains a chosen pair for a return visit.

## Scope and limits

The sample covers four districts and six distinct pairs. Walking times and counts are assigned to representative starting points. The maps show illustrative blocks. They contain no calculated walking routes, live transit schedules, footfall measurements or verified parcel data. The comparison can guide a discussion about a visit. It cannot establish commercial performance or investment suitability.

The checks for this project cover browser behaviour and arithmetic. No client engagement, user study or business outcome is claimed.
