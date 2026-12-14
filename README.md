# Wuxinlin Cheng — personal website

A static, no-build website for GitHub Pages, served from the repository root.

## Preview locally

From this folder, run:

```powershell
python scripts/preview.py
```

Open <http://127.0.0.1:8765>. Stop the server with `Ctrl+C`. The preview binds only to this computer and serves public pages and assets. If adding a new public asset directory, update `PUBLIC_PATH` in the preview script.

## Validate

Run `python scripts/check_site.py` for local references, content, accessibility markup, and document exclusions. Check these interactions in a browser at desktop and mobile widths.

1. Move over the blue surface to bend its strands. Click or tap to lift a fold. Move the mouse across open space in other sections and check that the fine lines fade as you stop. A full cycle takes 90 seconds of visible time. Pause and reduced motion should stop both effects. Reduced motion also hides the pause button.
2. In Work, combine a topic and a search, try an empty result and reset, then switch between grid and list.
3. Use Enter to open a project and enlarge its figure. Click a detail to zoom into it, or use Zoom in and the arrow keys to pan. Press Escape twice. Focus should return to the project.
4. With JavaScript disabled, verify the still artwork, section links, project disclosures and direct figure links.

## Maintain the site

- Edit the project articles, publications, biography and contact in `index.html`. Keep project IDs stable for incoming links. The error page lives in `404.html`.
- `assets/css/site.css` sets the layout and one responsive type scale for the four numbered sections. The Latin subsets of Newsreader and DM Sans and their open font licenses live in `assets/fonts/`.
- `assets/js/site.js` enhances navigation, project search, topic filters, layouts, project details and the figure viewer.
- `assets/js/ambient-field.js` animates three mathematical surfaces. The silent motion uses six bars of drift followed by a two-bar transition at 64 beats per minute. Adjust `barSeconds` for tempo and `hoverRadius` for the pointer effect. WebGL handles projection, deformation and transitions. The smaller Canvas 2D renderer works without WebGL. The surface stops offscreen and in hidden tabs. A small separate canvas draws the mouse trace across the page only during movement and its brief fade. `assets/css/ambient-field.css` positions the artwork, pause button and static fallback, `assets/images/folded-wave.webp`.
- `assets/art/` contains the original set of decorative gallery prints. Run `node scripts/covers/build_gallery.cjs` with Playwright and Chrome to regenerate all 12. Check the result visually because browser rendering can vary slightly between runs.
- `assets/images/covers/` contains standalone SVGs used for the project details, enlarged views and direct links. Run `node scripts/covers/build_figures.cjs` to rebuild them with Node alone. This uses the existing WebP source panels and the local DM Sans font. Keep the gallery and detail palettes in sync. See `assets/images/covers/ATTRIBUTION.md` for figure sources and licensing.
- Original images remain in `images/`. The Python scripts in `scripts/covers/` rebuild the earlier WebP figures using Pillow, FFmpeg for the avatar frames, and private inputs in ignored `.local/cover-sources/`. The older `scripts/build_manifold.py` regenerates only the archived `research-field-v2.svg`.

Use the CV as a private editorial reference. Do not upload or link the CV, its source files, or extracted copies in this repository. Keep public descriptions accurate and distinguish research papers, demonstrations, and industry work.

This revision is for local review. No build or deployment workflow is included, and nothing should be pushed or published until the owner has reviewed and approved it.

## Historical attribution

The previous site used **Editorial by HTML5 UP**, by [AJ](https://html5up.net), under Creative Commons Attribution 3.0. Its runtime, stylesheet, Sass, and bundled font files have been retired. The original `LICENSE.txt` is retained as historical license documentation; it does not assert ownership or grant new rights over third-party images, research figures, or publications.

`_config.yml` excludes repository documentation, local tools, and preview artifacts from a GitHub Pages Jekyll publication.
