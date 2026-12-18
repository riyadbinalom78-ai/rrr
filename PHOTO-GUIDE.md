# Portrait photo guide

The current home portrait is `riyad.jpg` (1050 × 1400 px). Its vertical composition works for the rounded home frame and keeps the face near the visual center. The website uses the original file so uploads in Admin continue to update the live photo reliably.

## Recommended source photo

- Photograph vertically at **4:5** or **3:4**, with the complete head, shoulders, and upper chest inside the frame.
- Keep the eyes near the upper third and leave roughly 8–12% breathing room above the hair. Do not crop tightly around the face.
- Use a simple, calm background with separation from the subject. Soft window light or open shade is preferable to direct noon sun; avoid strong backlighting and mixed color temperatures.
- Deliver a high-quality original around **1600 × 2000 px** (4:5) or **1800 × 2400 px** (3:4). Keep the face centered so the responsive rounded frame can resize without cutting it off.
- Prefer sRGB JPEG for editing and maximum compatibility. WebP at quality 78–84 is appropriate for a web copy when the publishing workflow updates it alongside its source.

## Prepare a web copy

1. Keep a backup of the original. Crop to 4:5 or 3:4 and check that hair, chin, and shoulders are all visible.
2. Resize the largest version to at most **1600 × 2000 px**. Create a smaller **720 × 900 px** copy for phones if you are maintaining responsive variants.
3. Export JPEG at quality 82–88 for editing/sharing, or WebP at quality 78–84 for the site. Keep the color profile sRGB and strip location/EXIF metadata before publishing.
4. Aim for roughly **150–300 KB** for the phone image and under **500 KB** for the larger version; inspect the face at 100% before accepting stronger compression.
5. If adding WebP variants later, update the Admin photo uploader so every variant is regenerated when the portrait changes. At present Admin intentionally writes `riyad.jpg`, `riyad_about.jpg`, and `riyad_skil.jpg` as JPEGs. The local image-conversion utilities were unavailable during this pass, so no variants were created.

## Face-safe behavior

The home image uses a modestly rounded rectangular frame. On mobile it fills a shorter portrait-first panel with `object-fit: cover` and an upper-centered crop so the face remains clear; check hair and chin framing at narrow widths if the image is replaced. Keep the supplied alt text descriptive and update it if the photo changes context; do not rely on a caption embedded in the image.
