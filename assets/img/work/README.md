# Project photos

One folder per client. Drop files in, reload — nothing else to edit.

While a file is missing the site falls back to a `picsum.photos` placeholder,
so a half-filled folder still looks finished. Add photos in any order, one at
a time; only the ones you have replace their placeholder.

## `_source/` — the originals

Each folder has a `_source/` holding the full-resolution files as delivered.
Nothing in there is served or committed (see `.gitignore`); it exists so a
crop can be redone without going back to the client.

The six web images beside it are cropped and compressed **from** `_source/`.
To re-cut one, take the original, crop to the ratio in the table below, export
JPEG at quality ~80, and overwrite. To pick a different photo entirely, just
copy another file from `_source/` over the slot and re-crop it.

**Keep `_source/` backed up somewhere else too** — it is deliberately outside
version control, so a fresh clone will not have it.

## Filenames

Every folder takes the same six names. All optional.

| file | where it shows | ratio | suggested size |
|------|----------------|-------|----------------|
| `thumb.jpg` | the card in the homepage tunnel, the works grid, the list preview | **3:4 portrait** | 840 × 1120 |
| `thumb2.jpg` | the same client's *second* pass around the ring | **3:4 portrait** | 840 × 1120 |
| `thumb3.jpg` | third pass (desktop only) | **3:4 portrait** | 840 × 1120 |
| `thumb-sm.jpg` `thumb2-sm.jpg` `thumb3-sm.jpg` | the same three, served on phones | **3:4 portrait** | 560 × 747 |
| `hero.jpg` | full-width banner at the top of the project page | **16:10 landscape** | 2400 × 1500 |

**The hero is the slot that goes wrong.** Most `_source/` originals are 4:5
social exports, so cutting a 16:10 banner out of one throws away *half the
height*. Crop from the middle and you get a band across the subject's waist —
which is exactly how Hotel Centrum ended up with a full-bleed photo of a
guest's backside. **Anchor the crop high**, near the top of the frame, so the
faces and any signage survive.

Then check it at both ends: the banner is `height:78vh; object-fit:cover`, so
the box it fills swings from about 2.05:1 on a desktop to 0.59:1 on a phone.
The file loses its top and bottom on desktop and its sides on a phone — the
subject has to sit in the middle third to survive both.

Never upscale to hit 2400px. A 2160px original cut at native size is sharper
than the same frame stretched, and the extra pixels are invented.
| `01.jpg` | first case-study image | landscape | 2400 × 1400 |
| `02.jpg` | second | portrait | 1520 × 1900 |
| `03.jpg` | third | portrait | 1520 × 1900 |
| `04.jpg` | fourth | portrait | 2200 × 2600 |

`thumb.jpg` is the one that matters most — it is the only image on the
homepage, and it is repeated across the ring, so pick the strongest frame.
All eleven load together, so keep it near 100 KB.

Replace a `thumb.jpg` and **re-cut its `-sm` twin from the same frame**, or
the phone will keep showing the old photo while the desktop shows the new
one. It is a straight downscale to 560 × 747 at quality 80.

**Why three cards.** Thirty-six cards spread over eleven clients means each
one comes round three or four times, and one photo per client made that read
as an echo. The ring cycles `thumb` → `thumb2` → `thumb3` by which pass it is,
so a client's second appearance is a different frame. Phones use the first
two only — the variety is worth bytes, but not three times the homepage.

They are **fixed, not shuffled**. Each is a deliberate 3:4 crop; picking at
random would eventually put the weakest frame on the front of the ring, and
a page that deals itself a different hand each visit cannot be art-directed.
A client with only `thumb.jpg` simply repeats it rather than showing stock
among real work.

`.jpg` only. Sizes are what the layout asks for at 2× on a large screen;
smaller works, it will just soften on a big display.

**Compress before adding.** The originals here totalled 599 MB — one client
alone was 200 MB of 7008×4672 PNG. The web copies come to 17 MB for all
eleven projects. A photo that has not been through an export step is roughly
twenty times too heavy to serve.

The gallery slots are not all the same shape: the project page cycles its
layout per client, so `01`–`04` land on different ratios depending on where a
client sits in the `PROJECTS` order. The existing files show which is which —
match the shape of the one you are replacing.

## Folders

| client | folder |
|--------|--------|
| Hotel Centrum | `hotel-centrum/` |
| Restaurant Centrum | `restaurant-centrum/` |
| Utopia Rooftop | `utopia-rooftop/` |
| Nook95 | `nook95/` |
| Casper Go | `casper-go/` |
| Sunna Collection | `sunna-collection/` |
| Selita | `selita/` |
| TwinRims | `twinrims/` |
| BauVision Sanierung | `bauvision-sanierung/` |
| VAS Office | `vas-office/` |
| INKfection Tattoo | `inkfection-tattoo/` |

Folder names are derived from the client name in code (lowercased, spaces to
hyphens). **Rename a client and you must rename its folder to match** — there
is no mapping table to update, which is why this list is here.

## Descriptions

Not here — those live in `assets/js/site.js`, in the `PROJECTS` array. Each
entry takes an `intro` (the paragraph under the project title) and up to three
`sections`. Leave either empty and the placeholder copy is used instead.
