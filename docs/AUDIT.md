# Audit report — Thorium fork (M159)

Date: 2026-12-08
Base: `Alex313031/thorium` @ `6ccaf07` (Chromium `159.0.8154.74`), fork `moseszz007/thorium`.

## Scope and environment

* Windows 11, PowerShell 5.1, Python 3.10.6 (`py -3`), Node 26, Rust 1.97.1.
* The fork contains no C++ of its own: it is a patch series (165 entries in
  `patch_scripts/series/series`) plus an overlay tree (`src/`) and build scripts.
* A full Chromium build is not possible in this environment (depot_tools +
  ~100 GB + hours), so the patch series is verified by replaying it against the
  real Chromium M159 sources instead of compiling.

## Verification performed

| Check | Command | Result |
| --- | --- | --- |
| Python syntax | `py -3 -m compileall -q patch_scripts setup.py version.py` | 30/30 files OK |
| Lint (bugs) | `py -3 -m ruff check . --select F,B,E9` | 0 findings (was 9) |
| Patch syntax | `git apply --numstat <file>` for all 528 `.patch`/`.diff` | 0 broken |
| Series consistency | every path in `series` exists on disk | 0 missing |
| **Patch replay on Chromium M159** | 1063 touched files fetched at `159.0.8154.74`, series applied with `git apply` | **151/151 main-tree patches apply cleanly** |
| Rust tool | `cargo check` in `pak_src` | OK (warnings only) |
| Copy plans | `setup.py` `base_copy_plan`/`profile_copy_plan` for all 11 profiles | all valid |
| Sub-module patches | 14 entries with a non-`.` apply root | not replayable here (needs ffmpeg/v8/angle checkouts) |

Conclusion: the fork's patch series is coherent with the pinned Chromium
revision; no critical defects were found in the series itself.

## Defects fixed in this commit

1. `patch_scripts/grd_rebase/sync_grd_strings.py` — nested `replace_match()`
   in a loop captured `chromium_path` / `allowed_ids` by reference (ruff B023).
   Values are now bound as default arguments, so a future change that defers the
   callback cannot silently use another iteration's values.
2. `patch_scripts/grd_rebase/sync_grd_strings.py`, `merge_thorium_xtb.py` —
   `raise SystemExit(1)` inside `except` now uses `from None` (B904), so the
   already-printed message is not duplicated by a traceback chain.
3. `other/rework-windows/package_x86_toolchain.py` — `raise ValueError(...)`
   chained explicitly from the original exception (B904).
4. `pak_src/build.py` — `PakBuildError` for a stuck packaging lock now chains
   the underlying `OSError` (B904).
5. `patch_scripts/series/refresh_series.py` — removed a dead assignment
   (`output`) that was computed for every patch (F841).
6. `patch_scripts/series/refresh_rework_states.py` — `zip()` made explicit
   (`strict=False`), keeping current behaviour (B905).

Deliberately not changed: the remaining `UP`/`SIM` ruff suggestions are style
migrations (e.g. `collections.abc` imports, `contextlib.suppress`). They do not
affect behaviour, and touching 20 files for cosmetics would obscure the audit.

## UI: Windows 11 / Fluent icon set

The 2024 UI geometry (corner radii, paddings) is already provided by
`other/thorium-2024-ui-core.patch`: `TabStyle::GetTopCornerRadius()` returns 8
and `GetBottomCornerRadius()` returns 8 when `IsThorium2024()` is enabled, which
matches the Windows 11 tab shape.

What was actually inconsistent is the icon set: the overlay carried a mix of
filled and stroked glyphs with different optical weights (chevrons ~2.5 px,
close 1.22 px, menu 2 px lines). They were redrawn on a single grid:

* 20 × 20 canvas,
* 1.5 px stroke, round caps and joins,
* geometry aligned to whole/half pixels of the 20-unit grid,
* solid arrow head for the reload glyph, solid dots for the overflow menu.

Replaced files (overlay, no patch needed because `src/` is copied before the
series is applied and these files are registered in `BUILD.gn` by
`other/thorium-app-vector-icons.patch`):

    src/components/vector_icons/thorium/back_arrow_chrome_refresh_thorium.icon
    src/components/vector_icons/thorium/forward_arrow_chrome_refresh_thorium.icon
    src/components/vector_icons/thorium/reload_chrome_refresh_thorium.icon
    src/components/vector_icons/thorium/submenu_arrow_chrome_refresh_thorium.icon
    src/components/vector_icons/thorium/extension_chrome_refresh_thorium.icon
    src/components/vector_icons/thorium/close_chrome_refresh_thorium.icon
    src/chrome/app/vector_icons/thorium/close_chrome_refresh_thorium.icon
    src/chrome/app/vector_icons/thorium/navigate_stop_chrome_refresh_thorium.icon
    src/chrome/app/vector_icons/thorium/navigate_home_chrome_refresh_thorium.icon
    src/chrome/app/vector_icons/thorium/browser_tools_chrome_refresh_thorium.icon
    src/chrome/app/vector_icons/thorium/trash_can_refresh_thorium.icon
    src/components/omnibox/browser/vector_icons/star_chrome_refresh_old_thorium.icon
    src/components/omnibox/browser/vector_icons/star_active_chrome_refresh_old_thorium.icon

The generator lives in `tools/win11_icons/` (`build_icons.mjs`); it emits the
Chromium `.icon` DSL directly (capsules and arcs), so the result stays vector
and is not rasterised. `preview_icons.mjs` renders the DSL back to PNG, which is
how each glyph was checked without building Chromium.

### Not converted yet

`incognito*`, `info`, `science`, `sad_tab`, `media_toolbar*`, `cookie*`,
`volume_*`, `http`, `find_in_page`, `arrow_drop_down`, `back_to_tab` and the
`*_old_thorium` legacy variants still use the previous artwork.

## Known limitations

* No runtime/build verification is possible without a Chromium checkout; the
  icons were validated by rendering the generated DSL.
* `setup.py` and `version.py` require Python 3.11+, this machine has 3.10.6.
* Sub-module patches (`third_party/ffmpeg`, `v8`, `third_party/angle`, ...)
  were only syntax-checked.
