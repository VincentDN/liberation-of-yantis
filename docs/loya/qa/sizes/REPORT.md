# Window-size screenshot sweep (N16)

Headless Chromium (`--mute-audio`, SwiftShader WebGL) sweep across 5 desktop resolutions (`1280×720`, `1366×768`, `1920×1080`, `2560×1440`, `3440×1440`) and 5 screens (`title`, `island`, `operator`, `raid-hud`, `raid-summary`), captured against `origin/beta` (`3146ba2`, build `224467e4f7d0`). Report only — no fixes applied.

All 25 screenshots live beside this report in `docs/loya/qa/sizes/<screen>-<W>x<H>.png`.

## Summary matrix

| Screen | `1280×720` | `1366×768` | `1920×1080` | `2560×1440` | `3440×1440` |
|---|---|---|---|---|---|
| Title menu | Clean | Clean | Clean | Clean (small footer/build text) | Clean (small footer/build text) |
| Island | **Off-screen / clipped** (left sidebar bottom) | **Off-screen / clipped** (left sidebar bottom) | Clean | Clean | Clean |
| Operator screen | **Text truncated** (`Field dres…`) | **Text truncated** (`Field dres…`) | Clean | Clean | Clean |
| Raid HUD | Clean | Clean | Clean | Clean | Clean |
| Raid summary | Clean (low-contrast focused button; HUD behind backdrop) | Clean (same) | Clean (same) | Clean (same) | Clean (same) |

## Findings by screen

### 1. Title menu (`title-*.png`)
- **Clipping / overlap / off-screen**: None at any tested size (`0` DOM off-screen, `0` clipped, `0` overlaps).
- **Observation**: At `2560×1440` and `3440×1440`, the bottom-left footer (`FULLSCREEN`, `CREDITS`, `Version 0.2.1`) and top-right `BUILD` label stay at fixed `12–13 px` and appear small relative to the viewport.

### 2. Island (`island-*.png`)
- **Off-screen / clipped at `1280×720`**:
  - Left command sidebar overflows vertically past `720 px`:
    - `section.campaign-route.hud` ("No travel order" / "Click land to set a route…") spans `y = 674..763 px`, clipping the second line at the bottom edge of the screen.
    - `details.legend.hud` ("Map key", `y = 763..799 px`), `Controls`, and `AMBIENCE ON` sit completely below the `720 px` viewport and are unreachable without scrolling (no visible scrollbar affordance).
- **Off-screen / clipped at `1366×768`**:
  - `section.campaign-route.hud` fits (`y = 674..763 px`), but `details.legend.hud` (`y = 763..799 px`), `Controls`, and `AMBIENCE ON` remain clipped / off-screen below `768 px`.
- **Clean at `1920×1080`, `2560×1440`, `3440×1440`**: Full left sidebar (`No travel order`, `Map key`, `Controls`, `AMBIENCE ON`) fits comfortably with zero off-screen or overlapping panels.
- **Minor overlap note**: At `1280×720` and `1366×768`, the active `PAUSE` button border in the bottom transport bar touches the circular `PLAY` button edge, and world-space party labels near the right edge (e.g. `Oros roadblock`) pass behind the `ESTABLISH A FOOTHOLD` card depending on camera pan.

### 3. Operator screen (`operator-*.png`)
- **Clipping / truncation at `1280×720` and `1366×768`**:
  - In the right-hand `BAG` list, `Field dressing` is truncated with an ellipsis (`Field dres...`) because the row width is tight at narrower viewports. At `1920×1080`, `2560×1440`, and `3440×1440` it displays in full (`Field dressing`).
- **Layout**: Zero panel overlaps and zero off-screen elements at all 5 sizes, including ultrawide `3440×1440`.

### 4. Raid HUD (`raid-hud-*.png`)
- **Clipping / overlap / off-screen**: Zero off-screen elements and zero visual overlaps across all 5 sizes.
- **DOM audit notes (expected behaviour, not bugs)**:
  - `#efcCompass` has `scrollWidth > clientWidth` under `overflow: hidden` by design (scrolling compass tape).
  - `#efcBarkCaptions` is a full-viewport `pointer-events: none` container, so its bounding box intersects `#efcCompass` / `#efcOsdTL` even when empty.

### 5. Raid summary (`raid-summary-*.png`)
- **Clipping / overlap / off-screen**: Zero clipping, zero overlaps, and zero off-screen elements across all 5 sizes (`1280×720` to `3440×1440`).
- **Visual notes**:
  - The focused primary action button (`RAID AGAIN`) renders dark text on a dark olive background (low contrast) at all sizes.
  - Underlying raid HUD elements (`#efcCompass` at top centre, `R CHECK` at bottom left) remain visible behind the dark summary backdrop.
