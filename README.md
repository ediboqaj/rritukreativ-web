# Rritu Kreativ Studio

Portfolio site for Rritu Kreativ Studio (*Grow Creative Studio*) — a brand and
digital design practice.

Static HTML, CSS and vanilla JavaScript. No build step, no framework, no
dependencies: open a page and it runs.

## Structure

```
index.html          home — 3D scroll gallery, endless
404.html            not found
robots.txt          crawling, and where the sitemap is
sitemap.xml         15 URLs; the host in it wants checking before launch
works/index.html    all works — grid / list views, endless
studio/index.html   studio — approach, services, process, team
contacts/index.html contact
project/index.html  the template for every project page
project/<slug>/     one generated page per client (tools/build-projects.js)
tools/              build-projects.js: writes the project pages and their sitemap lines
assets/
  css/site.css      shared styles for the sub-pages
  js/site.js        shared behaviour: content, page builders, motion
  fonts/            Poppins, six woff2 subsets, self-hosted
  img/work/<slug>/  photography per project: hero, 01-04, thumbs
  img/og/           link-preview cards
```

Every page is a folder with an `index.html`, so the URLs are `/works/`,
`/studio/`, `/contacts/` — not `works.html`. The flat filenames above were
the shape of the site early on; nothing links to them any more and they will
404 if an old link turns up.

`index.html` is deliberately self-contained — it carries its own CSS and JS
because the 3D tunnel is unique to it and shares nothing with the rest. The
consequence is that a change to the shared chrome (the menu button, the
cursor, the page wipe) has to be made in **two** places, and the comments in
both say so where it matters.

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
project page. The entries are mirrored by the array at the top of
`index.html`'s script, which feeds the homepage tunnel; keep the two in the
same order.

Every project has its own page, `project/twinrims/`. They are **generated**:
edit `project/index.html` (the template), then run `node tools/build-projects.js`,
which copies it into `project/<slug>/index.html` for each client with that
client's own title, description and link-preview picture. Run it again after
changing the template, after re-stamping `?v=` on the CSS or JS, and after adding
or renaming a client. Old `project/?p=twinrims` links still work; they forward.

Project URLs are slugs, not positions, so adding a
client at the front of the array no longer repoints every link ever shared.
The slug is the title lowercased and hyphenated, and it is also the folder
name its photography lives in.

The photography is real and lives in `assets/img/work/<slug>/`: `hero.webp`,
`01`–`04.webp` for the case study, and the thumbs the grids use. The three
case-study shapes are fixed — 2800x1630 wide, 1240x1550 for the pair,
1700x2010 for the offset frame — because the page declares them on the tag to
reserve the box before the file arrives. picsum.photos is still wired up, but
only as the fallback for a folder that is still empty. The five team portraits
on the studio page are the one place stock is still showing.

## Notes

- The brand mark is the **RR** monogram — *Rr* is a single letter in Albanian and
  is how "Rritu" begins. The 3D versions are built by stacking flat SVG copies
  along the Z axis, not with WebGL.
- Motion respects `prefers-reduced-motion`: the 3D scenes, page wipes and the
  scroll-driven mark all stand down.
- Fonts are preloaded in every `<head>`. Left to the stylesheet the swap
  landed ~370ms in and moved the studio page 5px, which is a layout shift of
  0.35 on its own.
- Not done yet: `og:url` and `<link rel="canonical">` are omitted rather than
  guessed, and the contact form composes a mailto because `CONTACT_ENDPOINT`
  in `site.js` is empty. All three want the real domain first.
