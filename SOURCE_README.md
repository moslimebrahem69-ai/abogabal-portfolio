# Source for the abogabal portfolio

The live site is served from `main` (static files only). This branch holds the
build: the 3D hero module, the page assembler, and the render scripts.

## Layout

| path | what it is |
| --- | --- |
| `hero3d/src.js` | the Three.js hero. One plane per letter plus the portrait plane, a perspective camera, entrance, scroll and mouse motion. |
| `hero3d/package.json` | deps: `three`, `esbuild`. `npm install` then bundle. |
| `build2/assemble.py` | reads `lux.html` (the page template) and writes `index.html`. All page edits live here, never in the built file. |
| `build2/extra.css` | the appended stylesheet: hero stage, the name face, the 3D gating. Regenerated from `extra_base.css` plus the blocks appended at the end. |
| `build2/extra_base.css` | the base of `extra.css`. |
| `h3d_check.js` | renders 1440x900, 1280x568, the CSS fallback and a no-WebGL fallback into `shots/`. |
| `record3d.js` | records 144 frames at 24fps with a scripted clock (entrance, mouse, scroll down and back) into `/tmp/frames3d`. |
| `live_check3.js` | checks the live site: h3d on, the name face loaded, no horizontal overflow, broken images, screenshots. |
| `measure.py` | measures the name ink box and the portrait edges in a render, to compare the 3D frame against the CSS one. |

## Build

```bash
cd hero3d && npm install && npx esbuild src.js --bundle --minify --format=iife \
  --global-name=Hero3D --target=es2019 --outfile=../deploy/assets/js/hero3d.min.js && cd ..
```

Then:

```bash
python3 build2/assemble.py      # deploy/lux.html -> deploy/index.html
```

`assemble.py` resolves every path from its own location, so the working copy
must keep this shape:

```
build2/{assemble.py,extra.css,extra_base.css,slider.js,portrait_card.js,orgs_wall.html}
deploy/lux.html      # the page template (the same file as lux.html at the root of main)
deploy/index.html    # written by the assembler, then published to main
hero3d/{src.js,package.json}
```

## Render and record

The scripts load the page over http (modules and canvas need an origin), so a
server has to run in the same shell call:

```bash
(python3 -m http.server 8123 &) ; sleep 2 ; node h3d_check.js ; pkill -f "http.server 8123"
```

`record3d.js` needs `window.__H3D_DEBUG = true` on the page (the script sets it)
to drive the clock frame by frame, then:

```bash
ffmpeg -y -framerate 24 -i /tmp/frames3d/f%04d.png -c:v libx264 -pix_fmt yuv420p \
  -crf 19 -movflags +faststart hero.mp4
```

## Checked

A fresh clone of this branch, built with the two commands above, produces a
`deploy/index.html` and a `hero3d.min.js` byte-identical to what `main` serves.

## Rules the hero follows

- The CSS hero is the fallback and the only thing that paints until the 3D has a
  frame: no WebGL or `prefers-reduced-motion: reduce` and the page is the CSS
  version, unchanged.
- The name is measured from the laid-out CSS and rebuilt in 3D at the same
  projected size, so the rest frame matches the CSS frame within a pixel.
- `_hfit` in `assemble.py` owns the name size: width fit first, then a vertical
  cap so the letters never collide with the header or get cut on short screens.
- The portrait texture is `assets/photos/portrait-frame@2x.png` (1268x1858), a
  premultiplied Lanczos upscale of the 634x929 cut-out with a light unsharp.
