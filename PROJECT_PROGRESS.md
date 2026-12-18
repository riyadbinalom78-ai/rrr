# Home Hero Improvement Progress

## Current state

- **Step 1 — Inspect:** Complete. No site code or styling has been changed.
- **Step 2 — Mobile hero:** Implemented and approved; mobile/tablet checks recorded below.
- **Step 3 — Desktop hero:** Implemented and approved; Riyad authorized Step 4.
- **Step 4 — Final polish and responsive checks:** Complete.

## Step 1 findings

- The Home hero is implemented in `index.html`; the shared theme overrides are in `assets/css/portfolio.css`; the optional Three.js constellation is in `assets/js/curiosity-scene.js`.
- The original page CSS uses a full-viewport, two-column desktop layout. At 900px and below, it stacks the photo before the text; the mobile image panel grows to almost the viewport width in height.
- Shared CSS changes the hero to a rounded card, forces the photo into an arch-like silhouette, sizes it with `object-fit: contain`, and places floating topic labels and a “Student · Bangladesh” badge over it. The SVG hexagonal “R” mark remains in the Home markup. These overlays and the large mobile image panel compete with the portrait and introduction.
- Image sizing is declared in both `index.html` and `assets/css/portfolio.css`, including `!important` overrides and multiple breakpoint rules. This makes crop and spacing behavior difficult to tune consistently.
- The existing `riyad.jpg` is a 1050×1400 portrait with Riyad's face near the center and upper body visible. It is suitable for the reference's portrait-first mobile treatment; the original will be retained.
- The theme toggle is mounted by `assets/js/theme.js`; it should remain untouched. The optional scene is disabled for reduced motion and small/save-data devices in `assets/js/curiosity-scene.js`; keep that fallback behavior.

## Proposed implementation

1. **Mobile first:** Keep the compact header and portrait-first order, but reduce the image panel height and use a clean rectangular frame with a modest radius. Set a deliberate portrait crop with `object-position` so the face remains centered and the upper body is visible. Place the introduction, existing CTA links, and accurate stats directly below with tighter, consistent spacing.
2. Remove the floating topic labels, photo-note pill, and hexagonal badge from the Home hero. Simplify its decoration and motion while retaining the existing photograph, copy, CTA destinations, theme toggle, and low-power/reduced-motion 3D fallback.
3. After mobile is approved and implemented, tune the desktop hero independently as a balanced left-copy/right-portrait split, then refine both themes and check the requested widths.

## Verification boundary

This is a source and asset review only. The requested viewport and theme checks will happen during later steps; local browser access was unavailable during the recent project pass. No code, image, dependency, or website content was changed for Step 1.

## Step 2 changes

- At tablet/mobile widths, the portrait remains first and now fills a shorter rectangular panel with a subtle radius and an upper-centered cover crop.
- Reduced the mobile heading size and tightened the introduction spacing. Kept both existing calls to action and changed them to a compact row on narrow screens.
- Hid the floating topic labels, location pill, hex badge, and 3D canvas on tablet/mobile widths. The Three.js scene now skips loading up to 900px; desktop scene behavior remains enabled as before.
- Updated the photo guide to describe the new crop behavior.
- Modified: `assets/css/portfolio.css`, `assets/js/curiosity-scene.js`, `PHOTO-GUIDE.md`, and this progress file. The Home markup and original portrait are unchanged.

### Step 2 checks and remaining work

- Reviewed the Home hero at 360px, 390px, 412px, and 768px in both light and dark themes. The portrait crop and hidden mobile overlays were confirmed at each size; no horizontal overflow or header control collisions were found.
- The browser console had no errors or warnings. All shared JavaScript files passed `node --check`; CSS braces balance.
- Desktop implementation and review are recorded in Step 3. The full viewport matrix and reduced-motion check remain for Step 4.

## Step 3 changes

- Rebalanced desktop columns to a 1.08/0.92 split while keeping the introduction on the left and the existing portrait on the right.
- Changed the desktop portrait to a cover-cropped rectangular frame with modest rounding and a face-safe upper-centered crop. The mobile portrait-first rules remain in place.
- Removed the floating topic labels, location pill, hexagonal badge, and image overlay from the Home markup. Removed their related style rules and the photo reveal/hover zoom effects.
- Kept the optional Three.js scene on desktop as a low-opacity backdrop around the portrait; it remains disabled on mobile/tablet, reduced-motion settings, and save-data devices.
- Modified: `index.html`, `assets/css/portfolio.css`, and this progress file. The photo, copy, calls to action, stats, theme control, and other pages remain unchanged.

### Step 3 checks and remaining work

- Visually reviewed 1280px in both themes and checked 1920px layout metrics in both themes. The columns remain balanced, the face stays visible, and the image remains within the hero bounds.
- No horizontal overflow or navigation overlap was found. The browser console showed no errors or warnings.
- All shared JavaScript files parsed with `node --check`; the Home inline script parsed; CSS braces balance.

## Step 4 changes and checks

- Tightened the narrow-screen CTA button sizing and spacing so both actions stay aligned in one row at 360px and 390px as well as wider sizes.
- Reviewed the hero at 360px, 390px, 412px, 768px, 1280px, and 1920px in both light and dark themes. No horizontal overflow or header control collision was found; the portrait stays within the hero; the CTA row fits; and the Three.js canvas remains absent through 768px and active on desktop.
- The browser console reported no errors or warnings.
- Confirmed the reduced-motion path in source: Three.js exits before initialization, the intro is skipped, and CSS reduces animation and transition durations. The browser control available for this pass could not emulate the operating system's reduced-motion preference, so runtime behavior under that preference was not directly exercised.
- Modified in Step 4: `assets/css/portfolio.css` and this progress file. No content, image, theme toggle, or other page behavior was changed.
