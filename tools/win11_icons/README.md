# Windows 11 / Fluent icon generator for Thorium

Generates the thin (1.5 px stroke, 20 × 20 grid, round caps) icon set used by
the Windows 11 visual layer, and renders previews without building Chromium.

## Requirements

* Node.js ≥ 20.

## Usage

```powershell
cd tools\win11_icons
npm install
node build_icons.mjs      # writes .icon files and out/after.png preview
node preview_one.mjs .\out\reload.icon .\out\reload_big.png 200
```

`build_icons.mjs` writes the Chromium `.icon` DSL directly (capsules and arcs
built by hand), so the output stays vector. Copy the generated files over the
matching overlay files under `src/**/vector_icons/thorium/` and commit them —
`setup.py` copies the overlay into the Chromium tree before the patch series is
applied, and `other/thorium-app-vector-icons.patch` already registers these
names in the `BUILD.gn` icon sources.

## Design rules

| Property | Value |
| --- | --- |
| Canvas | 20 × 20 (DIP) |
| Stroke | 1.5 px, round caps and joins |
| Ink | Fluent `#1A73E8` for navigation, `#E51C23` for destructive actions |
| Grid | vertical/horizontal strokes on integer coordinates, diagonals on 45° |
| Filled marks | overflow menu dots (r = 1.35), reload arrow head, star fill |

## Files

* `icon2svg.mjs` — parser for the Chromium `.icon` DSL (also used by the
  preview renderer). Supports `CANVAS_DIMENSIONS`, hex ARGB colours, fill
  rules, `MOVE/LINE/H/V/CUBIC/QUADRATIC/SHORTHAND/ARC`, `CIRCLE`, `OVAL`,
  `ROUND_RECT` and the RTL flags.
* `build_icons.mjs` — icon definitions plus the DSL writer and preview sheet.
* `preview_one.mjs` — render one `.icon` file to PNG at any size.

## Not converted yet

`incognito*`, `info`, `science`, `sad_tab`, `media_toolbar*`, `cookie*`,
`volume_*`, `http`, `find_in_page`, `arrow_drop_down`, `back_to_tab` and the
`*_old_thorium` legacy variants.
