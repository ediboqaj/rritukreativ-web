# Rritu Kreativ Studio

Portfolio site for Rritu Kreativ Studio (*Grow Creative Studio*) — a brand and
digital design practice.

Static HTML, CSS and vanilla JavaScript. No build step, no framework, no
dependencies: open a page and it runs.

## Structure

```
index.html        home — 3D scroll gallery, endless
works.html        all works — grid / list views, endless
studio.html       studio — philosophy, services, team, recognition
contacts.html     contact
project.html      one template for every project, filled from ?p=<index>
assets/
  css/site.css    shared styles for the sub-pages
  js/site.js      shared behaviour: content, page builders, motion
  img/            source artwork
```

`index.html` is deliberately self-contained — it carries its own CSS and JS
because the 3D tunnel is unique to it and shares nothing with the rest.

## Running it locally

The pages must be served over HTTP; opening them from the filesystem breaks
relative paths in some browsers.

```bash
python -m http.server 8000
# then visit http://localhost:8000
```

## Editing the content

Projects live in **one** place — the `PROJECTS` array in `assets/js/site.js`.
Adding an entry there puts it in the works grid, the works list and gives it a
project page. The first thirteen entries are mirrored by the array at the top of
`index.html`'s script, which feeds the homepage tunnel; keep the two in the same
order, since the homepage links to `project.html?p=<index>` by position.

Images are currently placeholders from picsum.photos, seeded so a project keeps
the same picture everywhere it appears. Replace `thumb()` and `photo()` in
`assets/js/site.js` when the real photography lands.

## Notes

- The brand mark is the **RR** monogram — *Rr* is a single letter in Albanian and
  is how "Rritu" begins. The 3D versions are built by stacking flat SVG copies
  along the Z axis, not with WebGL.
- Motion respects `prefers-reduced-motion`: the 3D scenes, page wipes and the
  scroll-driven mark all stand down.
- The language toggle (SQ/EN) is presentational for now — it does not yet switch
  any copy.
