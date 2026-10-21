"""
Prepare photos and videos for a project's gallery.

    python tools/add-media.py <slug> <file> [<file> ...] [--start S] [--dur D]
                              [--focus top|center|bottom] [--wide] [--name NAME]

<slug> is the project's folder name (selita, hotel-centrum, ...). Each file
is made web-ready and written where the site looks for it:

  photo (jpg, png, webp, heic is not supported)
      cropped to 4:5 around --focus, 960x1200, WebP q80
      -> assets/img/work/<slug>/more-NN.webp           (~80-200KB)
      and the same photo cut 3:4 for the homepage cards, so it can come
      up there too (set `cards:` on the client in index.html to the
      highest NN):
      -> assets/img/work/<slug>/card-NN.webp, card-NN-sm.webp

  video (mp4, mov, m4v, webm)
      cropped to 3:4 around --focus, 600x800, 25fps, NO sound,
      at most --dur seconds (default 10) from --start (default 0),
      H.264 CRF 28 with faststart, so it starts playing before it has
      finished downloading
      -> assets/video/<slug>/<name>.mp4                (~0.3-1MB)
      plus a still for before it plays:
      -> assets/video/<slug>/<name>.webp               (~30KB)

      --wide keeps a landscape clip landscape instead: 16:9, 960x540,
      written as <name>-wide.mp4. The gallery shows a -wide clip across
      two columns. Use it when the action runs across the frame and a
      tall crop would cut the story.
      --name sets <name> (otherwise it comes from the file name).

Then it prints the names to add to that project's `more:[...]` list in
assets/js/site.js. Photos and videos show in that order, in the gallery
at the foot of the project page.

Needs Pillow and imageio-ffmpeg (pip install pillow imageio-ffmpeg).
Originals are never touched.
"""
import os, re, sys, subprocess
from PIL import Image
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF = imageio_ffmpeg.get_ffmpeg_exe()
PHOTO = {'.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff'}
VIDEO = {'.mp4', '.mov', '.m4v', '.webm'}

def args():
    a = sys.argv[1:]
    opt = {'start': 0.0, 'dur': 10.0, 'focus': 'center', 'wide': False, 'name': None}
    rest = []
    i = 0
    while i < len(a):
        if a[i] == '--wide':
            opt['wide'] = True; i += 1
        elif a[i] in ('--focus', '--name'):
            opt[a[i][2:]] = a[i + 1]; i += 2
        elif a[i] in ('--start', '--dur'):
            opt[a[i][2:]] = float(a[i + 1]); i += 2
        else:
            rest.append(a[i]); i += 1
    if len(rest) < 2:
        print(__doc__); sys.exit(1)
    return rest[0], rest[1:], opt

def name_for(path):
    base = os.path.splitext(os.path.basename(path))[0].lower()
    return re.sub(r'[^a-z0-9]+', '-', base).strip('-') or 'clip'

def crop_box(w, h, ar, focus):
    """the largest box of aspect ar (w/h) inside w x h, placed by focus"""
    if w / h > ar:                       # too wide: trim the sides, centred
        cw, ch = round(h * ar), h
        return (w - cw) // 2, 0, cw, ch
    cw, ch = w, round(w / ar)            # too tall: trim top and bottom
    y = {'top': 0, 'bottom': h - ch}.get(focus, (h - ch) // 2)
    return 0, y, cw, ch

def next_more(folder):
    n = [int(m.group(1)) for f in os.listdir(folder) for m in [re.match(r'more-(\d+)\.webp$', f)] if m]
    return (max(n) + 1) if n else 1

def photo(slug, src, focus):
    folder = os.path.join(ROOT, 'assets', 'img', 'work', slug)
    os.makedirs(folder, exist_ok=True)
    im = Image.open(src).convert('RGB')
    x, y, w, h = crop_box(im.width, im.height, 4 / 5, focus)
    im = im.crop((x, y, x + w, y + h)).resize((1240, 1550), Image.LANCZOS)  # card cuts come from this size
    nn = next_more(folder)
    name = 'more-%02d.webp' % nn
    out = os.path.join(folder, name)
    # the gallery shows it at most ~650px wide and never full screen, so 960 is plenty
    im.resize((960, 1200), Image.LANCZOS).save(out, 'WEBP', quality=80, method=6)
    # the homepage card cut: 3:4 from the 4:5, full height
    cw = round(im.height * 3 / 4); x = (im.width - cw) // 2
    card = im.crop((x, 0, x + cw, im.height))
    card.resize((840, 1120), Image.LANCZOS).save(os.path.join(folder, 'card-%02d.webp' % nn), 'WEBP', quality=78, method=6)
    card.resize((560, 747), Image.LANCZOS).save(os.path.join(folder, 'card-%02d-sm.webp' % nn), 'WEBP', quality=75, method=6)
    return name, os.path.getsize(out)

def probe(src):
    err = subprocess.run([FF, '-hide_banner', '-i', src], capture_output=True, text=True).stderr
    m = re.search(r'Video:.*?(\d{2,5})x(\d{2,5})', err)
    return int(m.group(1)), int(m.group(2))

def video(slug, src, focus, start, dur, wide=False, name=None):
    folder = os.path.join(ROOT, 'assets', 'video', slug)
    os.makedirs(folder, exist_ok=True)
    w, h = probe(src)
    x, y, cw, ch = crop_box(w, h, 16 / 9 if wide else 3 / 4, focus)
    size = '960:540' if wide else '600:800'
    name = (name or name_for(src)) + ('-wide' if wide else '')
    out = os.path.join(folder, name + '.mp4')
    subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-ss', str(start), '-i', src, '-t', str(dur),
                    '-vf', 'crop=%d:%d:%d:%d,scale=%s:flags=lanczos,fps=25,format=yuv420p' % (cw, ch, x, y, size),
                    '-an', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '28',
                    '-movflags', '+faststart', out], check=True)
    poster = os.path.join(folder, name + '.webp')
    tmp = os.path.join(folder, name + '.poster.png')
    subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-ss', '1', '-i', out, '-frames:v', '1', tmp], check=True)
    Image.open(tmp).convert('RGB').save(poster, 'WEBP', quality=72, method=6)
    os.remove(tmp)
    return name + '.mp4', os.path.getsize(out) + os.path.getsize(poster)

def main():
    slug, files, opt = args()
    names = []
    for f in files:
        ext = os.path.splitext(f)[1].lower()
        if ext in PHOTO:
            n, size = photo(slug, f, opt['focus'])
        elif ext in VIDEO:
            n, size = video(slug, f, opt['focus'], opt['start'], opt['dur'], opt['wide'], opt['name'])
        else:
            print('skipped (not a photo or video):', f); continue
        names.append(n)
        print('%-28s %6.0f KB   <- %s' % (n, size / 1024, os.path.basename(f)))
    if names:
        print("\nadd to %s's entry in assets/js/site.js:\n  more:[%s]" % (slug, ', '.join("'%s'" % n for n in names)))

if __name__ == '__main__':
    main()
