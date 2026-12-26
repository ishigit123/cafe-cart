# Butter & Bloom • Phase 3

Extract phase-3 into storefront/assets-src/shared/. Keep originals as source art and copy only the required web/ files into the selected bakery build through your existing image pipeline. WebPs are ready for use. Skip background removal and sticker processing on this pack.

## Claude Code prompt

Inspect the phase-3 folder and connect the supplied WebPs through the existing bakery configuration. Use the five categories/ images in the navigation only. Retain existing product photos and cutouts in the carousel. Use shelf/walnut.webp as a stationary layer behind the products. The file has transparent vertical space. Align product bases around 49% of the full image height and add a soft elliptical contact shadow under each item. Keep the shelf width responsive and preserve its aspect ratio. Use an absolutely positioned layer so transparent padding does not add layout height.

Map the assets using manifest.json as an example. Match existing catalogue IDs. Support any category count and gracefully omit missing decorations. Render the coffee bean more than once with different rotations. Use at most two accents on mobile. Float each by 4–8px over 4–6 seconds with independent timing. Keep them clear of labels and taps, aria-hidden, pointer-events none. Disable motion for reduced motion users. Check desktop and mobile screenshots. Preserve client overrides and do not bundle unused images.
