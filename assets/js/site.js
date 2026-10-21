/* ============================================================
   RRITU KREATIV STUDIO: shared behaviour for the sub-pages.
   Data first, then page builders, then the motion kernel
   (reveals, roll, cursor, smooth wheel, nav, menu, wipe),
   builders run before the kernel so generated markup gets the
   same treatment as static markup.
   ============================================================ */
(function(){
'use strict';

var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function $(s, c){ return (c || document).querySelector(s); }
function $$(s, c){ return [].slice.call((c || document).querySelectorAll(s)); }

/* ==========================================================
   ENDLESS SCROLL
   The works page renders the same set of projects several times
   over and keeps the viewer inside the middle copy: run past
   either edge of it and the scroll position jumps a whole copy
   back, which lands on identical pixels, so the page has no top
   and no bottom. `block` is the exact height of one copy, 0 on
   pages that do not loop.
   ========================================================== */
var loop = { block:0, home:0 };

/* Back into the home copy, [home, home + block), by whole copies. home is
   one copy down on a desktop, and further down a phone's longer stack
   (see measureLoop), which only wraps once the page has come to rest. */
function wrapLoop(sm){
  var b = loop.block;
  if (!b) return;
  var home = loop.home || b;
  var y = sm ? sm.c : window.scrollY;
  var d = -b * Math.floor((y - home) / b);
  if (!d) return;
  if (sm){ sm.c += d; sm.t += d; }
  /* anything showing per-row or per-card state moves it to the twin the
     reader now looks at (the list's lit name and bends, see initWorks) */
  loop.shift = d;
  window.dispatchEvent(new Event('loopwrap'));
  /* the scroller writes the position itself on its next line; for native
     scrolling nobody else will, so do it here */
  if (!sm) window.scrollTo(0, y + d);
}

/* ==========================================================
   CONTENT
   Every entry mirrors index.html's PROJECTS array in the same
   order, the homepage links to project.html?p=N by that
   index, so the order is load-bearing. Add a client here and
   it must go there too, in the same position.

   The NAMES are real. So are the services. One field is not:

   cat, the services actually delivered. These drive the works
          filter and its live counts, so the spelling has to match
          exactly across entries; a stray "Brand" would open a
          second pill next to "Branding". Kept in one fixed order, Branding, Web Design, Video, Content Creation, Social
          Media, so no card contradicts the page it opens.
   year, genuinely unknown, so it renders as a dash on the
          project page rather than a plausible wrong number.

   DESCRIPTIONS go here too, and both are optional:

     intro    the paragraph under the project title
     sections up to three { h: heading, t: body } movements
              down the page, each one followed by photos

   Leave either off, or empty, and the generic placeholder copy
   is used instead, so they can be filled in one client at a
   time without the page ever looking half-built.

   THE COPY BELOW IS WRITTEN FROM TWO SOURCES ONLY: the
   photographs in assets/img/work/, and the live sites, all six
   of them our builds. Listed here so a future edit can check a
   claim instead of guessing at one:

     hotelcentrumprizren.com    the hotel, its restaurant, and
                                Utopia on the roof, three of our
                                projects are one building
     utopia-rooftop.com         the roof, on its own domain
     inkfectiontatto.com        Shadervan, Prizren
     vasoffice.com              architecture, Prizren
     bauvision-sanierung.de     Schorndorf, Germany
     twinrims.com               resolves to TwinTeam GmbH,
                                Beringen, Switzerland

   Nothing claims a result, a date, a budget or a headcount,
   because none of that is known here.
   Read it as a first draft in the studio's voice and cut freely;
   the one rule is that a sentence has to stay true to the photos
   sitting under it, since a visitor sees both at once.

   Three sections per project is not arbitrary, the layout
   variants cycle full / two / offset, which consumes exactly
   1 + 2 + 1 = 4 photos, matching 01, 04 in every folder. Add a
   fourth section and the page starts asking for 05.

   `more`, optional, is the gallery at the foot of the project page:
   photo files in assets/img/work/<slug>/ and .mp4 clips in
   assets/video/<slug>/ (each with a .webp still of the same name),
   shown in the order listed; a clip named *-wide.mp4 is landscape and
   spans two columns. tools/add-media.py makes all of them.

   `slug`, where present, pins the folder and the page address when the
   displayed name is not the folder's name (see slugOf).

   `t` is written into innerHTML, so no raw & or angle brackets
   in the body copy, spell "and". `intro` goes in via
   textContent and takes anything.
   ========================================================== */
var PROJECTS = [
  { title:'Hotel Centrum', group:'centrum', cat:['Branding','Web Design','Content Creation','Social Media'], year:'',
    more:['more-01.webp', 'more-02.webp', 'more-03.webp', 'more-04.webp', 'more-05.webp',
          'more-06.webp', 'more-07.webp', 'more-08.webp', 'more-09.webp', 'more-10.webp',
          'more-11.webp', 'more-12.webp'],
    url:'https://hotelcentrumprizren.com/',
    intro:'Hotel Centrum is a family-run hotel in the heart of Prizren, and one of the first in the'
    + ' city built to international standards after the war. We delivered a complete brand '
    + 'identity, a booking-focused website, and ongoing photography and social media '
    + 'management.',
    sections:[
      { h:'The Challenge',
        t:'The hotel had a strong heritage but no consistent identity to express it. The brand '
        + 'needed to work across every guest touchpoint, from key cards and signage to the website '
        + 'and social channels, and communicate both its history and its modern hospitality.' },
      { h:'Our Approach',
        t:'We developed a refined identity built on warm wood and brass tones and a clear wordmark,'
        + ' supported by an illustrated motif inspired by Prizren’s old town. The website is '
        + 'structured around one goal, direct bookings, with clear paths to the rooms, the '
        + 'restaurant, Utopia Rooftop, events and airport transfers, alongside a dedicated city '
        + 'guide.' },
      { h:'The Result',
        t:'A cohesive brand presence across print, digital and social. Authentic photography taken '
        + 'inside the hotel now supports the website and a planned content calendar, giving the '
        + 'hotel a consistent voice throughout the season.' }
    ] },

  { title:'Restaurant Centrum', group:'centrum', cat:['Branding','Content Creation','Social Media'], year:'',
    more:['more-01.webp', 'more-02.webp', 'more-03.webp', 'more-04.webp', 'more-05.webp',
          'more-06.webp', 'more-07.webp', 'more-08.webp', 'more-09.webp', 'more-10.webp',
          'more-11.webp'],
    intro:'Restaurant Centrum is the dining room of Hotel Centrum, serving Kosovar cuisine with a '
    + 'contemporary approach. We created its brand identity and lead its photography and social'
    + ' media.',
    sections:[
      { h:'The Challenge',
        t:'The restaurant needed an identity of its own that stayed connected to the hotel, and '
        + 'visual content that reflected the quality of its kitchen.' },
      { h:'Our Approach',
        t:'We designed a restrained mark and a palette drawn from the interior, timber, stone and '
        + 'gold, so the brand supports the food rather than competing with it. Every dish is '
        + 'photographed as it is served, in warm light, without being restaged for the camera.' },
      { h:'The Result',
        t:'A distinct yet complementary brand within the Centrum group, and a social presence '
        + 'planned a month in advance that presents the restaurant with one consistent voice.' }
    ] },

  { title:'Utopia Rooftop', group:'centrum', cat:['Branding','Web Design','Content Creation','Social Media'], year:'',
    more:['retro-tv-wide.mp4', 'more-01.webp', 'more-02.webp', 'cocktail.mp4', 'more-03.webp',
          'more-04.webp', 'flowers.mp4', 'more-05.webp'],
    url:'https://utopia-rooftop.com/',
    intro:'Utopia is the rooftop bar on the third floor of Hotel Centrum, overlooking Prizren’s old'
    + ' town. We delivered its brand identity, printed menu, website with table reservations, '
    + 'photography and social media.',
    sections:[
      { h:'The Challenge',
        t:'Utopia needed to be positioned as a destination in its own right rather than a hotel '
        + 'amenity, with a brand that performs at night and in low light, and a booking experience '
        + 'that reflects its exclusivity.' },
      { h:'Our Approach',
        t:'We created a gold-on-navy monogram applied across coasters and a foil-blocked, bound '
        + 'menu. The website presents the venue as an invitation, The Rooftop, The Experience, The '
        + 'Invitation, and includes a reservation system built on a plan of the terrace, so guests '
        + 'choose the date, the time and their exact table.' },
      { h:'The Result',
        t:'A premium, recognisable brand experience from the first visit to the website to the '
        + 'table itself, supported by atmospheric photography that captures the venue in its own '
        + 'evening light.' }
    ] },

  { title:'Nook95', cat:['Content Creation','Social Media'], year:'',
    more:['ice-coffee-wide.mp4', 'more-01.webp', 'more-02.webp', 'more-03.webp', 'more-04.webp',
          'more-05.webp', 'quesadilla-wide.mp4', 'more-06.webp', 'more-07.webp', 'more-08.webp',
          'more-09.webp', 'more-10.webp', 'more-11.webp', 'more-12.webp', 'more-13.webp',
          'more-14.webp'],
    intro:'Nook 95 stands on the site of the former Corner Bar. We manage its content '
    + 'creation and social media, building the brand around the heritage of its location.',
    sections:[
      { h:'The Challenge',
        t:'As a new venue in a well-known location, Nook 95 needed to establish its own identity '
        + 'while respecting the history its audience already felt connected to.' },
      { h:'Our Approach',
        t:'Under the line “E Kaluara Krijoi te Ardhmen”, we combined archive photography of the '
        + 'Corner Bar with new content from the venue today. Black-and-white photography presents '
        + 'the space and its people, while full colour is reserved for the food.' },
      { h:'The Result',
        t:'A distinctive, story-led feed that positions Nook 95 as the continuation of a local '
        + 'landmark, supported by consistent publishing and active community management.' }
    ] },

  { title:'Casper Go', cat:['Branding','Content Creation','Social Media'], year:'',
    more:['bag-tour.mp4', 'more-02.webp', 'more-01.webp'],
    intro:'Casper Go is a food delivery service. We created its brand identity, packaging and '
    + 'illustrated brand world, and manage its content and social media.',
    sections:[
      { h:'The Challenge',
        t:'A delivery brand lives on two surfaces: the phone screen and the paper bag. The identity'
        + ' needed to be instantly recognisable on both, from the size of an app icon to full-scale'
        + ' packaging.' },
      { h:'Our Approach',
        t:'We developed a playful wordmark, a high-visibility orange palette and a delivery mark '
        + 'designed to stay legible at small sizes. The packaging carries the logo at full scale, '
        + 'and Casper World, an illustrated character set, extends the brand across social content.' },
      { h:'The Result',
        t:'A bold, consistent identity across app, packaging and social media, with content '
        + 'captured in real delivery moments under the campaign line “Porosia. K’tu.”' }
    ] },

  { title:'Sunna Collection', cat:['Content Creation','Social Media'], year:'',
    more:['new-collection.mp4', 'more-01.webp', 'more-02.webp', 'more-03.webp', 'rack.mp4',
          'more-04.webp', 'more-05.webp', 'more-06.webp', 'red-phone.mp4', 'more-07.webp',
          'more-08.webp', 'more-09.webp'],
    intro:'Sunna Collection designs evening and bridal wear. We lead its photography and social '
    + 'media management.',
    sections:[
      { h:'The Challenge',
        t:'In a crowded fashion feed, the collection needed imagery that brought out the quality of'
        + ' each piece: its fabric, its drape and its silhouette.' },
      { h:'Our Approach',
        t:'Each garment is lit individually against a warm backdrop and photographed with the focus'
        + ' on the fabric rather than the styling. For the Vjeshtë 2025 collection, a signature '
        + 'gilded frame turns product images into portraits.' },
      { h:'The Result',
        t:'A refined, recognisable visual language, with studio photography and on-model content '
        + 'alternating to show each piece both as it hangs and as it moves.' }
    ] },

  { title:'Selita Resto Bar', slug:'selita', cat:['Content Creation','Social Media'], year:'',
    more:['soufle.mp4', 'menu.mp4', 'pasta.mp4', 'more-01.webp', 'more-02.webp', 'more-03.webp',
          'more-04.webp', 'more-05.webp', 'more-06.webp', 'more-07.webp', 'more-08.webp',
          'more-09.webp', 'more-10.webp', 'more-11.webp', 'more-12.webp'],
    intro:'Selita is a restaurant and bar. We produce its photography and manage its social '
    + 'media.',
    sections:[
      { h:'The Challenge',
        t:'The venue’s atmosphere, low light, a gold monogram and a wall of wine, is its '
        + 'strongest asset, and conventional bright photography would lose it.' },
      { h:'Our Approach',
        t:'We photograph the dishes, the drinks and the room in their own evening light, '
        + 'preserving the mood of the venue. Short captions in gold script, such as “But first, '
        + 'cocktail”, make every post readable at a glance.' },
      { h:'The Result',
        t:'A cohesive feed that communicates the Selita experience, published through a content '
        + 'calendar designed to be sustained across the whole season.' }
    ] },

  { title:'TwinRims', cat:['Web Design'], year:'',
    more:['more-01.webp', 'more-02.webp', 'more-03.webp', 'more-04.webp', 'more-05.webp',
          'more-06.webp', 'more-07.webp', 'more-08.webp', 'more-09.webp', 'more-10.webp',
          'more-11.webp', 'more-12.webp'],
    url:'https://twinrims.com/',
    intro:'TwinRims is a vehicle customisation workshop in Beringen, Switzerland, specialising in '
    + 'wheels, wraps and exhaust systems. We designed and developed its website.',
    sections:[
      { h:'The Challenge',
        t:'Customers choose TwinRims on the quality of its finished work. The website needed to '
        + 'showcase that work and turn interest into enquiries.' },
      { h:'Our Approach',
        t:'We built a portfolio-led website rather than an online shop: no prices and no checkout, '
        + 'just full-width project photography on a dark background, minimal typography and a '
        + 'direct path to contact.' },
      { h:'The Result',
        t:'A premium, German-language website, optimised for mobile, that presents the workshop’s '
        + 'craftsmanship under the line “Premium-Veredelung für dein Fahrzeug”.' }
    ] },

  { title:'BauVision Sanierung', cat:['Web Design'], year:'',
    url:'https://bauvision-sanierung.de/',
    intro:'BauVision Sanierung is a renovation and interior fit-out company based in Schorndorf, '
    + 'Germany. We designed and developed its website.',
    sections:[
      { h:'The Challenge',
        t:'Renovation work is hard to sell before it can be seen. The website needed to build trust'
        + ' quickly and communicate the company’s services clearly.' },
      { h:'Our Approach',
        t:'Led by the headline “Ihre Vision. Unser Handwerk.”, the site answers a visitor’s key '
        + 'questions in order: who the company is, what it offers and how to get in touch. Its four'
        + ' core services, Sanierungen, Trockenbau, schlüsselfertige Bäder and Bodenbeläge, are '
        + 'presented together on one page.' },
      { h:'The Result',
        t:'A clean, mobile-first website in a red and white palette, with authentic project '
        + 'photography and a structure designed for clients who often browse on site.' }
    ] },

  { title:'VAS Office', cat:['Web Design'], year:'',
    more:['more-01.webp', 'more-02.webp', 'more-03.webp', 'more-04.webp', 'more-05.webp',
          'more-06.webp', 'more-07.webp', 'more-08.webp', 'more-09.webp', 'more-10.webp',
          'more-11.webp', 'more-12.webp', 'more-13.webp', 'more-14.webp', 'more-15.webp',
          'more-16.webp', 'more-17.webp', 'more-18.webp'],
    url:'https://vasoffice.com/',
    intro:'VAS Office is an architecture practice in Prizren working across architecture, urban '
    + 'design and spatial research. We designed and developed its website.',
    sections:[
      { h:'The Challenge',
        t:'The practice needed a digital presence that reflects its principles of clarity, '
        + 'proportion and permanence, and that presents very different kinds of work, buildings, '
        + 'media and publications, each on its own terms.' },
      { h:'Our Approach',
        t:'We designed a restrained interface with a single type weight, generous margins and full-'
        + 'width imagery, so projects can be shown in plan, in section and on site. Projects, Media'
        + ' and Publications each have a dedicated structure, complemented by a Random feature for '
        + 'exploring the archive.' },
      { h:'The Result',
        t:'A website that works as an extension of the practice itself: precise, calm and built to '
        + 'let the work lead.' }
    ] },

  { title:'INKfection Tattoo',
    more:['horse.mp4', 'more-01.webp', 'more-02.webp', 'forest-sleeve.mp4', 'more-03.webp',
          'more-04.webp', 'back-piece.mp4'],
    cat:['Branding','Web Design','Video','Content Creation','Social Media'], year:'',
    url:'https://inkfectiontatto.com/',
    intro:'INKfection is a tattoo studio at Shadervan in Prizren, specialising in custom work, '
    + 'reworks and cover-ups. We delivered its brand identity, website, video, photography and '
    + 'social media.',
    sections:[
      { h:'The Challenge',
        t:'A tattoo studio sells both the finished work and the skill of the artists behind it. The'
        + ' brand needed to showcase both, and make booking a consultation simple.' },
      { h:'Our Approach',
        t:'We created a minimal, fine-line identity in black that never competes with the artwork. '
        + 'The website, led by the line “Get inked or go home”, is built around a single action: '
        + 'booking. Short-form video captures the process from stencil to first line, while '
        + 'photography documents finished pieces and artist portraits.' },
      { h:'The Result',
        t:'A complete, consistent brand across web, video and social media, with every artist '
        + 'credited by name and a clear path from discovery to appointment.' }
    ] }
];

/* What each service breaks down into on a project page. Keys must match
   PROJECTS[].cat exactly, an unlisted service silently contributes no
   roles rather than erroring, so a typo here shows up as a short list,
   not a crash.

   These sub-items are the conventional contents of each service, not
   something quoted from a brief: edit freely to match what was actually
   delivered. Services with none of this detail can simply be dropped
   from the map. */
var ROLES = {
  'Branding':         ['Visual Identity','Logo Design','Art Direction','Brand Guidelines'],
  'Web Design':       ['UX / UI Design','Front-end Development','Responsive Build'],
  'Video':            ['Video Production','Editing','Motion Graphics'],
  'Content Creation': ['Photography','Art Direction','Copywriting'],
  'Social Media':     ['Content Planning','Publishing','Community Management']
};

/* same seeds as the homepage cards, so a project keeps its image
   from the tunnel to the works grid to its own page */
/* ---- photos -------------------------------------------------------
   Real files live in assets/img/work/<slug>/, see the README there.
   Everything falls back to picsum while a folder is still empty, so a
   half-filled folder still looks finished and photos can be added one
   at a time. Folder name is derived from the client name (duplicated
   in index.html); rename a client and the folder has to follow. */
/* Where the site root is, worked out from this file's own script tag.
   404.html sits at the root and every other page one level down, so a
   fixed prefix would be wrong for one of them; and a leading slash would
   break the day the site is served from a subdirectory. */
var SITE_ROOT = (function(){
  var el = document.currentScript;
  if (!el){
    var all = document.getElementsByTagName('script');
    el = all[all.length - 1];
  }
  var src = (el && el.getAttribute('src')) || '';
  return src.replace(/assets\/js\/site\.js.*$/, '');
})();

function slug(s){
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
/* A project's folder under assets/img/work and its /project/<slug>/
   address. From
   the name, unless the entry carries its own `slug`: a client renamed
   on the page (Selita became Selita Resto Bar) keeps the folder and the
   address it already had, so no photograph moves and no link sent out
   earlier breaks. index.html carries the same rule. */
function slugOf(p){ return p.slug || slug(p.title); }
function work(i, file){
  var p = PROJECTS[i % PROJECTS.length];
  /* SITE_ROOT, because this is called from /works/ and /project/ as
     well as from the root: a bare 'assets/...' resolved to
     /works/assets/... and every photograph 404'd. */
  return SITE_ROOT + 'assets/img/work/' + slugOf(p) + '/' + file;
}
/* .webp throughout. Same pictures, 33% fewer bytes: a project page was
   1.9MB of photographs and the works grid 4.3MB, which on a phone is
   the difference between the work arriving and the reader leaving. */
function thumb(i){ return work(i, 'thumb.webp'); }
/* One place that builds a project link, so the URL shape is changed here
   and nowhere else. */
function projectHref(i){ return SITE_ROOT + 'project/' + slugOf(PROJECTS[i]) + '/'; }
/* Slug first, then a bare number for links shared before the change. */
function indexOfProject(raw){
  raw = String(raw || '').toLowerCase();
  for (var i = 0; i < PROJECTS.length; i++){
    if (slugOf(PROJECTS[i]) === raw) return i;
  }
  var n = parseInt(raw, 10);
  if (!isNaN(n)) return ((n % PROJECTS.length) + PROJECTS.length) % PROJECTS.length;
  return -1;
}
function photo(seed, w, h){ return 'https://picsum.photos/seed/' + seed + '/' + w + '/' + h; }

/* Attach the fallback to an <img>, once only, so a URL that is also
   unreachable cannot put the browser in a retry loop. */
function onMissing(img, url){
  if (!img) return;
  /* srcset goes too: while it is there it wins over src, and the
     fallback would never show */
  img.onerror = function(){ img.onerror = null; img.removeAttribute('srcset'); img.src = url; };
}
/* innerHTML-built images carry their fallback as data attributes and
   get wired after insertion, rather than an inline onerror string. */
/* Clips that play only while on screen (the project gallery). */
function wireClips(root){
  var vids = $$('video', root);
  if (!vids.length) return;
  var auto = !reduce && !(navigator.connection && navigator.connection.saveData)
             && 'IntersectionObserver' in window;
  if (!auto){ vids.forEach(function(v){ v.controls = true; }); return; }
  vids.forEach(function(v){ v.muted = true; v.defaultMuted = true; });
  var seen = new IntersectionObserver(function(es){
    es.forEach(function(e){
      var v = e.target;
      if (e.isIntersecting && !document.hidden){
        var go = v.play();
        if (go && go.catch) go.catch(function(){ v.controls = true; });   /* autoplay refused: let them press play */
      } else v.pause();
    });
  }, { threshold:0.5 });
  vids.forEach(function(v){ seen.observe(v); });
  document.addEventListener('visibilitychange', function(){
    if (document.hidden) vids.forEach(function(v){ v.pause(); });
  });
}
function wireMissing(root){
  var imgs = root.querySelectorAll('img[data-fb]');
  for (var i = 0; i < imgs.length; i++) onMissing(imgs[i], imgs[i].getAttribute('data-fb'));
}

/* offline fallback: any image that fails collapses to a flat card */
document.addEventListener('error', function(e){
  var im = e.target;
  if (!im || im.tagName !== 'IMG' || im.dataset.fb) return;
  im.dataset.fb = '1';
  im.src = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120">'
    + '<rect width="100" height="120" fill="#f2f0eb"/>'
    + '<circle cx="50" cy="52" r="30" fill="#0a0a0a"/></svg>');
}, true);

/* ==========================================================
   MENU BUTTON
   Built here rather than written into five files. K95's shape:
   a dot and MENU sitting in the pill, CLOSE waiting a line below,
   and the two swapping letter by letter with a beat between each.

   The spacer holds the longer word invisibly so the pill is sized
   for CLOSE from the start, without it the button changes width
   the moment it is pressed, which is the one time you are looking
   straight at it.
   ========================================================== */
function buildMenuBtn(btn){
  if (!btn || btn.dataset.built) return;
  btn.dataset.built = '1';
  var label = (btn.textContent || 'Menu').trim() || 'Menu';
  function phrase(word, kind, dot){
    var html = '<span class="nav__btn-phrase nav__btn-phrase--' + kind + '" aria-hidden="true">';
    var n = 0;
    if (dot) html += '<span class="nav__btn-char" style="--i:0"><span class="nav__menu-dot"></span></span>', n = 1;
    word.split('').forEach(function(ch, i){
      html += '<span class="nav__btn-char" style="--i:' + (i + n) + '"><span>' + ch + '</span></span>';
    });
    return html + '</span>';
  }
  btn.innerHTML =
      '<span class="nav__btn-spacer" aria-hidden="true">• Close</span>'
    + phrase('Menu', 'menu', true)
    + phrase('Close', 'close', false)
    /* the only part a screen reader reads; the letters above are decoration */
    + '<span class="sr-only">' + label + '</span>';
}

/* ==========================================================
   MOBILE MENU: built here rather than written into markup.

   It used to be hand-written in all five pages, which is how
   index.html ended up with three links and the other four with
   four. One list, one place, and that class of drift is gone.

   No "Home": K95 do not carry one either, because the logo in
   the bar IS the way home and the bar sits at z-index 1000,
   above the overlay at 990, it stays visible and clickable
   with the menu open. Add { href:'', label:'Home' }
   to the head of MENU_LINKS if that is not wanted.
   ========================================================== */
var MENU_LINKS = [
  { href:'works/',    label:'All works' },
  { href:'studio/',   label:'Studio' },
  { href:'contacts/', label:'Contact' }
];
/* Same three as the footer, and the same placeholder hrefs. Both want
   the real accounts; neither should get invented ones. */
/* The real accounts. Behance is gone, there isn't one; TikTok took its
   place. This is the only list of them in site.js: the mobile menu and
   the footer both read it, so a handle that changes changes once.
   (index.html carries its own copy for its self-contained menu, and
   contacts.html states them in markup so they survive with JS off,
   both are commented to point back here.) */
var MENU_SOCIAL = [
  { href:'https://www.instagram.com/rritukreativstudio/',        label:'Instagram' },
  { href:'https://www.linkedin.com/company/grow-creativestudio', label:'LinkedIn' },
  { href:'https://www.tiktok.com/@rritukreativ',                 label:'TikTok' }
];

/* One clipped box per character, carrying its position in the cascade
   as --j. The whole label also goes in as .sr-only text: the boxes are
   an animation rig, and a screen reader reading "A l l  w o r k s" one
   letter at a time is not a link anyone can use. */
function menuChars(text, start){
  var html = '', j = start;
  for (var i = 0; i < text.length; i++){
    var ch = text.charAt(i);
    html += '<span class="mobile-menu__char" aria-hidden="true" style="--j:' + (j++) + '">'
          + '<span>' + (ch === ' ' ? '&nbsp;' : ch) + '</span></span>';
  }
  return html + '<span class="sr-only">' + text + '</span>';
}

function buildMobileMenu(menu){
  if (!menu || menu.dataset.built) return;
  menu.dataset.built = '1';
  /* Last path segment, so it works from a sub-folder and from a bare
     directory URL (which serves index.html and matches nothing here,
     correct, since Home is not in the list). */
  /* Directory URLs now, so the last path segment is empty: /works/
     ends in a slash and .pop() returns "". Take the last non-empty
     segment instead, and step over an explicit index.html if someone
     reaches one, so /works/ and /works/index.html both read as works.
     The home page has no entry in the list, which is deliberate: the
     logo in the bar is the way back. */
  var parts = location.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
  var last = parts.length ? parts[parts.length - 1] : '';
  if (/^index(\.html)?$/i.test(last)){ parts.pop(); last = parts.length ? parts[parts.length - 1] : ''; }
  last = last.replace(/\.html$/i, '');
  var here = last ? last + '/' : '';
  var html = '<ul class="mobile-menu__links">';
  MENU_LINKS.forEach(function(l, row){
    /* Each line restarts the stagger three steps further along, so the
       lines follow one another without the last letter of the last
       line waiting a full second. Continuous numbering across all
       three would put it at 22 x 40ms. */
    /* l.href stays bare ("studio/") because that is what `here` is
       compared against; SITE_ROOT is added only when it is emitted.
       Without it the link read "studio/" from inside /studio/, which
       resolves to /studio/studio/. */
    html += '<li><a class="mobile-menu__link' + (l.href === here ? ' is-current' : '')
          + '" href="' + SITE_ROOT + l.href + '">' + menuChars(l.label, row * 3) + '</a></li>';
  });
  html += '</ul><ul class="mobile-menu__social">';
  MENU_SOCIAL.forEach(function(s){
    html += '<li><a class="mobile-menu__social-link" href="' + s.href
          + '" target="_blank" rel="noopener noreferrer">' + s.label + '</a></li>';
  });
  menu.innerHTML = html + '</ul>';
}

/* One pass of the client roster for the footer ticker, read straight off
   PROJECTS so a new client joins the line without anyone editing markup.
   Only this first pass is reachable: initFooterTicker() marks its clones
   aria-hidden and takes them out of the tab order, otherwise the footer
   would hand a screen reader eleven names four times over. */
function tickerSet(){
  var html = '';
  for (var i = 0; i < PROJECTS.length; i++){
    html += '<a class="ticker__item" href="' + projectHref(i) + '">' + PROJECTS[i].title + '</a>'
          + '<span class="ticker__sep" aria-hidden="true"></span>';
  }
  return '<div class="ticker__set">' + html + '</div>';
}

/* The ticker loops by translating exactly one pass-width, which is only
   seamless if the track is wider than the frame. One pass is about
   1800px; a laptop is fine, a 2560px monitor is not, so the number of
   copies is measured rather than guessed. */
function initFooterTicker(){
  var host = document.getElementById('footerTicker');
  var track = host && host.querySelector('.ticker__track');
  var one = track && track.firstElementChild;
  if (!one) return;

  function fit(){
    while (track.children.length > 1) track.removeChild(track.lastElementChild);
    var w = one.getBoundingClientRect().width;
    if (!w) return;
    host.style.setProperty('--shift', w + 'px');
    /* a speed, not a duration: a long roster should not crawl and a short
       one should not race, so the time follows the distance */
    host.style.setProperty('--dur', Math.min(120, Math.max(18, w / 55)) + 's');
    if (reduce) return;                     /* one static pass, wrapped */
    var need = Math.ceil(host.getBoundingClientRect().width / w) + 1;
    for (var i = 0; i < need; i++){
      var c = one.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      var links = c.querySelectorAll('a');
      for (var k = 0; k < links.length; k++) links[k].setAttribute('tabindex', '-1');
      track.appendChild(c);
    }
  }

  fit();
  /* Poppins arrives after first paint and the names get wider with it, so
     a pass measured against the fallback loops with a visible jump. */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  var t = 0;
  window.addEventListener('resize', function(){
    window.clearTimeout(t); t = window.setTimeout(fit, 160);
  }, { passive:true });
}

/* The footer's Social column, off the same MENU_SOCIAL the mobile menu
   uses. data-roll on the inner span so these get the same character
   roll-over as every other footer link. */
function socialLinks(){
  return MENU_SOCIAL.map(function(s){
    return '<li><a href="' + s.href + '" target="_blank" rel="noopener noreferrer">'
         + '<span data-roll>' + s.label + '</span></a></li>';
  }).join('');
}

/* ==========================================================
   FOOTER: one definition, injected on every page.
   The mark is the same traced RR path the homepage extrudes.
   ========================================================== */
var MARK_D = 'M521.8,2.3 919.7,1.1 926.6,5.7 933.5,5.7 940.4,10.3 945.0,10.3 963.3,21.8 975.9,34.4 975.9,36.7 989.7,52.8 992.0,61.9 996.6,66.5 996.6,73.4 1001.1,80.3 1001.1,107.8 997.7,111.2 995.4,108.9 762.6,110.1 762.6,114.7 776.4,126.1 776.4,128.4 847.5,201.8 847.5,204.1 881.9,238.5 881.9,240.8 891.1,247.7 891.1,250.0 907.1,266.1 907.1,268.3 918.6,277.5 918.6,279.8 950.7,311.9 950.7,314.2 959.9,321.1 959.9,323.4 975.9,339.4 975.9,341.7 979.4,342.9 1001.1,367.0 1001.1,516.1 997.7,517.2 996.6,513.8 975.9,493.1 975.9,490.8 962.2,479.4 962.2,477.1 936.9,451.8 936.9,449.5 927.8,442.7 927.8,440.4 907.1,419.7 907.1,417.4 903.7,416.3 897.9,410.6 897.9,408.3 861.2,371.6 861.2,369.3 849.8,360.1 849.8,357.8 763.8,267.2 753.4,279.8 753.4,282.1 733.9,301.6 731.7,301.6 717.9,313.1 699.5,322.2 695.0,322.2 688.1,326.8 678.9,326.8 676.6,329.1 667.4,329.1 665.1,331.4 651.4,331.4 649.1,329.1 646.8,331.4 639.9,331.4 637.6,329.1 630.7,329.1 628.4,326.8 617.0,326.8 610.1,322.2 605.5,322.2 591.7,315.4 587.2,310.8 580.3,308.5 556.2,286.7 551.6,277.5 537.8,261.5 535.6,252.3 531.0,245.4 531.0,240.8 526.4,233.9 524.1,220.2 521.8,217.9 521.8,162.8 526.4,153.7 526.4,146.8 535.6,128.4 535.6,123.9 542.4,114.7 541.3,108.9 527.5,108.9 525.2,111.2 521.8,107.8 521.8,4.6Z M83.7,2.3 481.7,1.1 482.8,107.8 463.3,108.9 462.2,114.7 466.7,119.3 466.7,123.9 473.6,135.3 473.6,142.2 478.2,146.8 478.2,153.7 480.5,156.0 480.5,162.8 482.8,165.1 482.8,215.6 480.5,217.9 478.2,233.9 473.6,238.5 473.6,245.4 462.2,268.3 448.4,284.4 448.4,286.7 445.0,287.8 443.8,291.3 433.5,301.6 399.1,322.2 392.2,322.2 387.6,326.8 376.1,326.8 373.9,329.1 367.0,329.1 364.7,331.4 357.8,331.4 355.5,329.1 350.9,331.4 339.4,331.4 337.2,329.1 328.0,329.1 325.7,326.8 318.8,326.8 316.5,324.5 305.0,322.2 286.7,313.1 272.9,301.6 270.6,301.6 251.1,282.1 243.1,269.5 238.5,269.5 186.9,323.4 186.9,325.7 173.2,337.2 173.2,339.4 118.1,396.8 118.1,399.1 102.1,412.8 102.1,415.1 37.8,481.7 37.8,483.9 34.4,485.1 31.0,490.8 4.6,517.2 2.3,517.2 1.1,369.3 42.4,325.7 42.4,323.4 47.0,321.1 47.0,318.8 81.4,284.4 81.4,282.1 87.2,278.7 88.3,275.2 118.1,245.4 118.1,243.1 123.9,237.4 126.1,237.4 128.4,232.8 131.9,231.7 131.9,229.4 186.9,172.0 186.9,169.7 196.1,162.8 196.1,160.6 225.9,130.7 225.9,128.4 238.5,115.8 242.0,114.7 240.8,108.9 9.2,108.9 6.9,111.2 2.3,108.9 1.1,103.2 3.4,100.9 3.4,78.0 8.0,73.4 12.6,57.3 24.1,39.0 43.6,19.5 50.5,17.2 59.6,10.3 64.2,10.3 71.1,5.7 78.0,5.7 82.6,3.4Z M647.9,133.0 656.0,131.9 658.3,134.2 667.4,134.2 674.3,138.8 678.9,138.8 685.8,145.6 688.1,145.6 698.4,158.3 705.3,172.0 705.3,208.7 696.1,227.1 678.9,242.0 674.3,242.0 667.4,246.6 660.6,246.6 658.3,248.9 644.5,248.9 642.2,246.6 630.7,244.3 626.1,239.7 619.3,237.4 611.2,229.4 611.2,227.1 602.1,215.6 602.1,211.0 597.5,201.8 597.5,195.0 599.8,192.7 599.8,185.8 597.5,181.2 599.8,178.9 602.1,165.1 617.0,145.6 637.6,134.2 646.8,134.2Z M347.5,133.0 355.5,131.9 357.8,134.2 369.3,134.2 373.9,138.8 378.4,138.8 388.8,146.8 388.8,149.1 397.9,158.3 397.9,162.8 402.5,167.4 402.5,172.0 404.8,174.3 404.8,206.4 397.9,222.5 388.8,231.7 388.8,233.9 378.4,242.0 373.9,242.0 367.0,246.6 360.1,246.6 357.8,248.9 346.3,248.9 344.0,246.6 337.2,246.6 334.9,244.3 325.7,242.0 318.8,235.1 316.5,235.1 303.9,220.2 303.9,215.6 299.3,206.4 299.3,195.0 297.0,192.7 301.6,165.1 310.8,153.7 310.8,151.4 325.7,138.8 330.3,138.8 337.2,134.2 346.3,134.2Z';

function buildFooter(){
  var host = document.getElementById('siteFooter');
  if (!host) return;
  host.innerHTML =
    '<footer class="footer">'
    + '<div class="footer__cta wrap">'
    +   '<p class="footer__kick label" data-reveal="up"><span class="dot"></span>Have a project in mind?</p>'
    +   '<a class="footer__mail" href="mailto:hello@rritukreativ.studio" data-reveal="up">'
    +     '<span class="footer__mail-text">hello@rritukreativ.studio</span>'
    +     '<svg class="footer__arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
    +       '<path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2" '
    +             'stroke-linecap="round" stroke-linejoin="round"/></svg>'
    +   '</a>'
    + '</div>'
    + '<div class="footer__cols grid">'
    +   '<div class="fcol" data-reveal="up"><p class="label">Menu</p><ul>'
    +     '<li><a href="' + (SITE_ROOT || './') + '"><span data-roll>Home</span></a></li>'
    +     '<li><a href="' + SITE_ROOT + 'works/"><span data-roll>All works</span></a></li>'
    +     '<li><a href="' + SITE_ROOT + 'studio/"><span data-roll>Studio</span></a></li>'
    +     '<li><a href="' + SITE_ROOT + 'contacts/"><span data-roll>Contact</span></a></li>'
    +   '</ul></div>'
    +   '<div class="fcol" data-reveal="up"><p class="label">Studio</p>'
    +     '<p>54 Rexhai Surroi<br>Prizren 20000, Kosovo<br>+383 49 370 057</p></div>'
    +   '<div class="fcol" data-reveal="up"><p class="label">Social</p><ul>'
    +     socialLinks()
    +   '</ul></div>'
    + '</div>'
    + '<div class="footer__ticker" id="footerTicker"><div class="ticker__track">'
    +   tickerSet()
    + '</div></div>'
    + '<div class="footer__legal">'
    +   '<p class="label">© 2026 Rritu Kreativ Studio</p>'
    +   '<p class="label">Brand &amp; digital design</p>'
    + '</div>'
    + '</footer>';
}

/* ==========================================================
   WORKS PAGE: grid + category filters with live counts
   ========================================================== */
function initWorks(){
  var grid = document.getElementById('worksGrid');
  var list = document.getElementById('worksList');
  var host = document.getElementById('filters');
  if (!grid) return;

  function esc(c){
    return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c;
  }
  /* split per character, the way K95's .works-list__char is, each letter
     carrying how far along the title it sits as the three powers their
     bend uses, measured against the longest title so every row bends
     alike (see .work-row__char) */
  var LONGEST = PROJECTS.reduce(function(m, p){ return Math.max(m, p.title.length); }, 1);
  function chars(text){
    var g = Math.max(LONGEST - 1, 1);
    return text.split('').map(function(ch, i){
      var j = Math.min(i / g, 1);
      return '<span class="work-row__char' + (ch === ' ' ? ' is-space' : '') + '" style="--bias:' + (j * j).toFixed(3)
        + ';--tail:' + Math.pow(j, 1.28).toFixed(3) + ';--drag:' + Math.pow(j, 1.85).toFixed(3) + '">'
        + (ch === ' ' ? '' : esc(ch)) + '</span>';
    }).join('');
  }
  /* deterministic per-card cant, so it is stable across reloads */
  function tilt(i){
    var r = Math.sin(i * 127.1) * 43758.5453;
    return ((r - Math.floor(r)) - 0.5) * 5;        /* -2.5deg .. 2.5deg */
  }

  /* The set is laid down several times over so there is always a copy
     above and below the one being read; wrapLoop() keeps the viewer in
     the middle one. The image URLs repeat, so the extra copies cost
     layout but not bandwidth. */
  /* Grown on demand, see needCopies(). Three is enough whenever one
     copy already stands taller than the window; short copies need more,
     and asking for them is cheaper than always carrying nine. */
  var REPEATS = 0;
  /* set once the category filter exists, so copies laid down later get
     the same category the reader is already looking at */
  var afterRebuild = null;

  /* Columns, matching the breakpoints in site.css. The grid is padded to
     a whole number of ROWS, so a copy never ends on a half-empty line,
     the seam between copies would show as a hole otherwise, and the
     measured period would come out a fraction of a row short. */
  function colsNow(){
    var w = window.innerWidth;
    return w <= 900 ? 2 : (w <= 1200 ? 3 : 4);
  }
  /* The order a copy lays down: every project once, then as many more as
     it takes to finish the row. The fillers are taken from the MIDDLE of
     the list, never the ends, pad with the first project and the last
     card of a copy would sit directly above the first card of the next,
     the same picture twice across the seam. */
  function copyOrder(){
    var cols = colsNow(), n = PROJECTS.length;
    var order = [];
    for (var i = 0; i < n; i++) order.push(i);
    var pad = (cols - (n % cols)) % cols;
    for (var k = 0; k < pad; k++) order.push(Math.floor(n / 2) + k) ;
    for (var j = n; j < order.length; j++) order[j] = order[j] % n;
    return order;
  }
  var ORDER = copyOrder();

  function buildCopy(copy){
    ORDER.forEach(function(i, slot){
      var p = PROJECTS[i];
      /* spoken aloud by a screen reader, so a full stop rather than a
         separator glyph */
      var label = p.title + '. ' + p.cat.join(', ');
      var a = document.createElement('a');
      /* first card of a copy back to column 1, so a copy always starts a
         fresh row even if the padding above is ever wrong */
      a.className = 'work-card' + (slot === 0 ? ' is-copy-start' : '');
      a.href = projectHref(i);
      a.dataset.i = i;
      /* the name plate says "open" better than a cursor bubble, and the
         two of them together is just clutter */
      /* no caption in the grid, so the name has to reach a screen reader
         some other way */
      a.setAttribute('aria-label', label);
      a.dataset.cats = p.cat.join('|');
      a.dataset.copy = copy;
      /* only the first copy is exposed; the rest are the same 20 projects
         again and would just repeat themselves to a screen reader */
      if (copy > 0) a.setAttribute('aria-hidden', 'true');
      a.innerHTML =
        '<span class="work-card__media" style="--tilt:' + tilt(i).toFixed(2) + 'deg">'
        /* thumb-sm (560 wide, about half the bytes) next to thumb (840),
           and the browser takes whichever covers the card at the screen's
           pixel density: most phones and 1x desktops get the small one,
           retina desktops the large. The sizes are the grid's own column
           widths: 2 across under 900px, 3 under 1200, 4 above. */
        + '<img src="' + thumb(i) + '" srcset="' + work(i, 'thumb-sm.webp') + ' 560w, '
        + thumb(i) + ' 840w" sizes="(max-width:900px) calc(50vw - 15px), '
        + '(max-width:1200px) 31vw, 23vw" data-fb="'
        + 'https://picsum.photos/seed/kern' + i + '/420/560'
        /* not lazy: the loop jumps the reader a whole copy at a time, and
           a lazy copy they land in had no pictures yet, so the cards
           flashed empty. Every copy is the same eleven files, so eager
           costs nothing more over the network. */
        + '" alt="" decoding="async"></span>';
      grid.appendChild(a);
      wireMissing(a);

      /* The fillers that finish the grid's last row (see copyOrder) are
         for the grid alone. A list has no row to finish, and carrying
         them put one client in the list twice, Sunna Collection again
         after the last name of every copy. */
      if (!list || slot >= PROJECTS.length) return;
      var li = document.createElement('li');
      li.className = 'work-row';
      li.dataset.cats = p.cat.join('|');
      li.dataset.copy = copy;
      if (copy > 0) li.setAttribute('aria-hidden', 'true');
      li.innerHTML =
        '<a class="work-row__link" href="' + projectHref(i) + '" data-i="' + i + '">'
        + '<span class="work-row__title">' + chars(p.title) + '</span>'
        + '<span class="sr-only">' + p.cat.join(', ') + '</span>'
        + '</a>';
      list.appendChild(li);
    });
  }

  /* Lay down copies until there are n of them. Called again from
     measureLoop when the period turns out to need more than are
     already down, so a short list on a tall screen still loops
     instead of falling back to a page with an end. */
  function needCopies(n){
    if (n <= REPEATS) return false;
    for (var c = REPEATS; c < n; c++) buildCopy(c);
    REPEATS = n;
    /* fresh copies arrive unfiltered, put the active category back on
       them before anyone measures a period that counts cards which
       ought to be hidden */
    if (afterRebuild) afterRebuild();
    return true;
  }
  /* Rebuild from scratch, the padding depends on the column count, so
     crossing a breakpoint changes what a copy is. */
  function rebuildCopies(){
    grid.innerHTML = '';
    if (list) list.innerHTML = '';
    REPEATS = 0;
    ORDER = copyOrder();
    needCopies(3);
  }
  needCopies(3);

  /* phones scroll natively and wrap at rest, see measureLoop */
  var TOUCH_LOOP = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  /* ---- loop measurement ------------------------------------------
     One copy's height, taken between the first still-visible item of
     copy 0 and of copy 1, filtering hides the same items in every
     copy, so that gap is exactly one period whatever is on screen. */
  function measureLoop(){
    var onList = list && list.classList.contains('is-on');
    var box = onList ? list : grid;
    /* every item, always: the filter dims rather than removes, so one
       period is the whole list whatever category is on */
    var items = $$(onList ? '.work-row' : '.work-card', box);
    var first = null, second = null;
    for (var i = 0; i < items.length; i++){
      var k = +items[i].dataset.copy;
      if (k === 0 && !first) first = items[i];
      else if (k === 1 && !second){ second = items[i]; break; }
    }
    if (!first || !second){ loop.block = 0; return; }
    var h = second.getBoundingClientRect().top - first.getBoundingClientRect().top;
    if (h <= 40){ loop.block = 0; return; }

    /* The period has to be TALLER THAN THE SCREEN. This used to check
       only that the total content beat the viewport, which is a
       different thing: with eleven projects one copy of the list is
       about 716px against a 900px window, so the reader was wrapped
       back before they had moved a full screen and the page simply
       would not go down. Twenty projects hid it, a copy was nearly
       twice as tall, so the bug arrived with the real client list,
       not with any change to the scrolling.

       When one copy is too short, loop on a whole NUMBER of copies
       instead of giving up on the loop. It has to be whole, or the
       seam lands mid-copy and the content does not line up. */
    var need = window.innerHeight * 1.15;
    var mult = Math.max(1, Math.ceil(need / h));

    /* There must be a whole period above and below the one being read,
       or the document simply is not tall enough to reach the wrap point
       and the reader hits the bottom instead, which is what "it does
       not go down" was. Lay down more copies rather than giving up on
       the loop: the pictures are already cached, so another copy is
       layout and nothing else. Measured once more afterwards, because
       adding copies cannot change the period but CAN change which
       elements the two samples land on. */
    /* A phone lays down more periods than three, and keeps the reader
       in the middle one. Its scroll is the browser's own, and on an iPhone
       moving the page while a flick is still gliding stops the glide
       dead: the wrap that is invisible under a wheel landed on a phone
       as the list lurching back to the start. So a phone wraps only
       once the page is at rest, and needs room enough either side that
       a long flick never runs out before it stops. */
    /* ...but capped at about ten copies. The list's copy is short, so
       its period is two copies, and eleven periods made 264 rows and
       3,344 letters, which a phone could only scroll at 30fps; 120 rows
       holds 60. Kept odd so the home period sits in the middle. */
    var periods = TOUCH_LOOP ? Math.max(3, Math.min(11, Math.floor(10 / mult))) : 3;
    if (periods % 2 === 0) periods--;
    if (needCopies(mult * periods)) { measureLoop(); return; }
    loop.block = h * mult;
    loop.home = loop.block * Math.floor(periods / 2);
  }
  /* Only pull the position back when it has actually fallen outside the
     middle copy. Doing it unconditionally means every resize snaps the
     viewer to the top, and on a phone the URL bar collapsing IS a
     resize, so the page fought every attempt to scroll down. */
  function recentre(force){
    if (!loop.block) return;
    var y = window.scrollY;
    if (force) window.scrollTo(0, loop.home);
    else if (y < loop.home || y >= loop.home + loop.block) wrapLoop(null);
  }
  /* markNear is defined further down (it needs the name plate), so it is
     called through this rather than referenced directly */
  var afterRelayout = null;
  function relayout(){
    measureLoop(); recentre();
    if (afterRelayout) afterRelayout();
  }

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  measureLoop();
  recentre(true);          /* the one time we do want it moved outright */
  /* images settling changes row heights, so take it again once loaded */
  window.addEventListener('load', relayout);
  var rz = 0;
  var lastCols = colsNow();
  window.addEventListener('resize', function(){
    window.clearTimeout(rz);
    rz = window.setTimeout(function(){
      /* crossing a breakpoint changes how many cards fill a row, so the
         padding, and therefore what one copy IS: has to be laid down
         again before anything is measured */
      if (colsNow() !== lastCols) {
        lastCols = colsNow();
        var keep = window.scrollY;
        rebuildCopies();          /* needCopies() re-applies the filter */
        window.scrollTo(0, keep);
      }
      relayout();
    }, 200);
  }, { passive:true });
  /* Touch and keyboard scrolling never reach the wheel scroller, so they
     wrap here. On a pointer, straight away. On touch, only once the
     finger is up and nothing has moved for a moment, so a flick is never
     interrupted (see measureLoop); the one exception is coming within
     half a copy of either end of the stack, where it has to go now. */
  var touching = false, settleT = 0;
  function settle(){ if (!touching) wrapLoop(null); }
  if (TOUCH_LOOP){
    window.addEventListener('touchstart', function(){ touching = true; }, { passive:true });
    window.addEventListener('touchend', function(){ touching = false; clearTimeout(settleT); settleT = setTimeout(settle, 180); }, { passive:true });
    window.addEventListener('touchcancel', function(){ touching = false; }, { passive:true });
  }
  window.addEventListener('scroll', function(){
    if (!TOUCH_LOOP){ wrapLoop(null); return; }
    var b = loop.block;
    if (!b) return;
    var y = window.scrollY, bottom = document.documentElement.scrollHeight - window.innerHeight;
    if (y < b * 0.5 || y > bottom - b * 0.5){ wrapLoop(null); return; }
    clearTimeout(settleT);
    settleT = setTimeout(settle, 180);
  }, { passive:true });

  /* ---- floating name plate over the grid -------------------------- */
  var tag = document.createElement('div');
  tag.className = 'work-tag';
  tag.setAttribute('aria-hidden', 'true');
  tag.innerHTML =
    '<span class="work-tag__arrow" aria-hidden="true">&#8599;</span>'
    + '<span><span class="work-tag__title"></span>'
    + '<span class="work-tag__cat label"></span></span>';
  document.body.appendChild(tag);
  var tagTitle = tag.querySelector('.work-tag__title');
  var tagCat   = tag.querySelector('.work-tag__cat');

  function fillTag(i){
    var p = PROJECTS[i];
    if (!p) return;
    tagTitle.textContent = p.title;
    tagCat.textContent = p.cat.join(', ');
  }
  function placeTag(x, y){
    var w = tag.offsetWidth, h = tag.offsetHeight;
    /* the nav is fixed and sits above this, so a plate pushed to the very
       top just vanishes behind it */
    var top = 96, bottom = window.innerHeight - h - 12;
    var px = Math.max(12, Math.min(x - w / 2, window.innerWidth - w - 12));
    var py = Math.max(top, Math.min(y - h / 2, Math.max(top, bottom)));
    tag.style.transform = 'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0)';
  }

  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine){
    grid.addEventListener('mousemove', function(e){
      if (tag.classList.contains('is-visible')) placeTag(e.clientX, e.clientY + 42);
    });
    grid.addEventListener('mouseover', function(e){
      var card = e.target.closest && e.target.closest('.work-card');
      if (!card) return;
      fillTag(+card.dataset.i);
      placeTag(e.clientX, e.clientY + 42);
      tag.classList.add('is-visible');
    });
    grid.addEventListener('mouseleave', function(){ tag.classList.remove('is-visible'); });
  }

  /* ---- touch: light whatever is nearest the middle of the screen ---
     There is no pointer to hover with, so the centre of the viewport
     stands in for one. This is why their phone list always has exactly
     one name solid, and one card wearing the name plate. */
  /* hooks the list loop fills in further down */
  var listNearest = null, listRowsDirty = null;
  var nearEl = null;
  function markNear(){
    nearRaf = 0;
    var onList = list && list.classList.contains('is-on');
    var best = null;
    if (onList){
      /* the list's own loop already knows which row is in the middle; asking
         all of a phone's 264 rows again here, on every scroll, was half of
         what made the list stutter */
      best = listNearest ? listNearest() : null;
    } else {
      /* skip the dimmed ones: the plate names the nearest card, and a
         ghost from another category is not what the reader is looking at */
      var items = grid.getElementsByClassName('work-card');
      var mid = window.innerHeight / 2, bestD = Infinity;
      for (var i = 0; i < items.length; i++){
        if (items[i].classList.contains('is-dimmed')) continue;
        var r = items[i].getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) continue;
        var d = Math.abs(r.top + r.height / 2 - mid);
        if (d < bestD){ bestD = d; best = items[i]; }
      }
    }
    /* two elements change, not every item on the page */
    if (best !== nearEl){
      if (nearEl) nearEl.classList.remove('is-near');
      if (best) best.classList.add('is-near');
      nearEl = best;
    }

    if (onList){
      tag.classList.remove('is-visible');
      /* hovering a row wins; otherwise the mid-screen row keeps a
         thumbnail on the right at all times */
      if (best && !rowHover){
        var link = best.querySelector('.work-row__link');
        if (link) showPreview(+link.dataset.i);
      }
      return;
    }

    if (prev) prev.classList.remove('is-visible');
    if (!best || fine){ if (!best) tag.classList.remove('is-visible'); return; }
    /* the name plate follows the pointer where there is one */
    var rb = best.getBoundingClientRect();
    fillTag(+best.dataset.i);
    tag.classList.add('is-visible');
    placeTag(rb.left + rb.width / 2, rb.top + rb.height / 2);
  }
  /* runs on every device: even with a pointer, the list keeps a preview
     up when the cursor is not on a row */
  var nearRaf = 0;
  window.addEventListener('scroll', function(){
    if (!nearRaf) nearRaf = requestAnimationFrame(markNear);
  }, { passive:true });
  window.addEventListener('resize', markNear, { passive:true });
  afterRelayout = markNear;        /* filters and view switches move it */
  markNear();

  /* ---- shared preview, right-hand side ----------------------------
     Built on every device, not just pointer ones: with no cursor the
     nearest row drives it, which is how their phone list still shows a
     thumbnail. Hover takes over where there is a pointer. */
  var prev = null, prevImg = null, rowHover = false;
  if (list){
    prev = document.createElement('div');
    prev.className = 'list-preview';
    prev.setAttribute('aria-hidden', 'true');
    prevImg = document.createElement('img');
    prevImg.alt = '';
    prev.appendChild(prevImg);
    document.body.appendChild(prev);
  }
  function showPreview(i){
    if (!prev) return;
    onMissing(prevImg, 'https://picsum.photos/seed/kern' + i + '/420/560');
    prevImg.src = thumb(i);
    prev.classList.add('is-visible');
  }
  if (list && fine){
    list.addEventListener('mouseover', function(e){
      var a = e.target.closest && e.target.closest('.work-row__link');
      if (!a) return;
      rowHover = true;
      showPreview(+a.dataset.i);
    });
    list.addEventListener('mouseleave', function(){
      rowHover = false;
      markNear();          /* fall back to whatever is mid-screen */
    });
  }

  /* ---- grid / list switch ---------------------------------------- */
  var sw = document.getElementById('viewSwitch');
  if (sw && list){
    var pill = sw.querySelector('.view-switch__pill');
    var vbtns = $$('.view-btn', sw);
    function movePill(btn){
      pill.style.width = btn.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + (btn.offsetLeft - 4) + 'px)';
    }
    function setView(name){
      vbtns.forEach(function(b){ b.classList.toggle('is-active', b.dataset.view === name); });
      var active = vbtns.filter(function(b){ return b.dataset.view === name; })[0];
      if (active) movePill(active);
      grid.classList.toggle('is-off', name === 'list');
      list.classList.toggle('is-on', name === 'list');
      if (prev) prev.classList.remove('is-visible');
      /* the pointer is on the switch, not on a row, without this the
         hover lock stays stuck on and the preview never comes back */
      rowHover = false;
      /* the two views have different copy heights */
      relayout();
    }
    vbtns.forEach(function(b){
      b.addEventListener('click', function(){ setView(b.dataset.view); });
    });
    /* Measure now, the buttons are already laid out by the time this
       runs. Not inside rAF alone: a page opened in a background tab
       never gets a frame, and the pill would sit at width 0 until the
       first click. The load pass re-measures once webfonts settle. */
    movePill(vbtns[0]);
    window.addEventListener('load', function(){
      var a = sw.querySelector('.view-btn.is-active');
      if (a) movePill(a);
    });
    window.addEventListener('resize', function(){
      var a = sw.querySelector('.view-btn.is-active');
      if (a) movePill(a);
    }, { passive:true });
  }

  if (!host) return;
  var counts = {};
  PROJECTS.forEach(function(p){ p.cat.forEach(function(c){ counts[c] = (counts[c] || 0) + 1; }); });
  var names = ['All'].concat(Object.keys(counts));
  function countOf(n){ return n === 'All' ? PROJECTS.length : counts[n]; }

  var toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'works-filter__toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML =
    '<span class="dot"></span><span class="works-filter__current">All</span>'
    + ' <span class="works-filter__n">(' + PROJECTS.length + ')</span>'
    + '<span class="works-filter__caret" aria-hidden="true">+</span>';

  var listEl = document.createElement('div');
  listEl.className = 'works-filter__list';

  names.forEach(function(name, k){
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'works-filter__btn' + (k === 0 ? ' is-active' : '');
    b.innerHTML = name + ' <span class="works-filter__n">(' + countOf(name) + ')</span>';
    b.addEventListener('click', function(){
      $$('.works-filter__btn', listEl).forEach(function(o){ o.classList.remove('is-active'); });
      b.classList.add('is-active');
      toggle.querySelector('.works-filter__current').textContent = name;
      toggle.querySelector('.works-filter__n').textContent = '(' + countOf(name) + ')';
      setOpen(false);
      apply(name);
    });
    listEl.appendChild(b);
  });

  /* column-reverse: first child renders at the BOTTOM. The toggle goes in
     first so it stays pinned there while the list grows upward. */
  host.appendChild(toggle);
  host.appendChild(listEl);

  function setOpen(open){
    host.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', function(){
    setOpen(!host.classList.contains('is-open'));
  });
  document.addEventListener('click', function(e){
    if (!host.contains(e.target)) setOpen(false);
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape') setOpen(false);
  });

  var activeFilter = 'All';
  /* Split in two on purpose. apply() ends by re-measuring the loop, and
     measuring can lay down more copies, and new copies need the filter
     put back on them, which would call apply() again and never stop.
     applyFilter() is the DOM half with no measuring in it, and that is
     what the rebuild hook uses. */
  /* Filtering does not take anything away. K95 leave the whole body of
     work on the page and sink whatever is out of the category into the
     background instead, which keeps the grid's shape and lets you see
     at a glance how much of the studio a category accounts for.
     Removing items also meant the loop period changed under the reader
     on every click; it no longer does. */
  function applyFilter(name){
    activeFilter = name;
    var shown = 0;
    $$('.work-card', grid).forEach(function(card){
      var ok = name === 'All' || card.dataset.cats.split('|').indexOf(name) > -1;
      card.classList.toggle('is-dimmed', !ok);
      if (ok){
        card.classList.remove('is-revealed');
        card.style.setProperty('--d', (shown % 9 * 50) + 'ms');
        shown++;
      }
    });
    /* reflow so removing and re-adding is-revealed replays the stagger */
    void grid.offsetWidth;
    $$('.work-card:not(.is-dimmed)', grid).forEach(function(c){ c.classList.add('is-revealed'); });

    /* the same filter drives both views, so switching layout keeps it */
    if (list){
      $$('.work-row', list).forEach(function(row){
        row.classList.toggle('is-dimmed',
          !(name === 'All' || row.dataset.cats.split('|').indexOf(name) > -1));
      });
    }
  }
  function apply(name){
    /* No relayout any more. It was here because hiding items shortened
       the period, and re-measuring could lay down fresh copies, which
       then needed the filter putting back on them. Nothing is removed
       now, so the period is the same on every category and the whole
       measure-rebuild-refilter cycle goes away. */
    applyFilter(name);
  }
  /* now that applyFilter exists, copies laid down later can inherit the
     category the reader is on */
  afterRebuild = function(){ applyFilter(activeFilter); };

  /* ---- the float: prints lift toward you with the scroll -----------
     K95's works grid runs every image through a vertex shader with one
     uniform, uBendV, that follows scroll velocity, so a flick brings the
     whole grid toward the lens and it eases back as the scroll dies.
     Their drive, line for line: a velocity accumulator fed by the raw
     scroll delta, E += dy * .0034 clamped to ±1.6, and a follower b
     that closes on E at a frame-normalised rate, u = clamp(dt/140, .08,
     .22), while E itself decays by 8% a frame. The follower is what the
     prints ride; the decay is why they keep floating for a moment after
     the thumb has left the glass.

     Written straight onto each card as an inline transform, not as a
     custom property on <main>. That was the first version, one write a
     frame for the whole page, and it measured 32% of a phone's frame
     budget against 8% at rest: an inherited property dirties every
     descendant, the thousand-odd nodes of three grid copies, to move
     thirty-three cards. Thirty-three inline writes dirty thirty-three
     elements. Only the view that is showing gets them; the other is
     display:none and would take the write for nothing. Guarded on
     change, quantised to half a pixel, cleared at rest so the cards
     drop their layers, and the loop stops once both values have
     settled. The decay is normalised to 60Hz: as written it was a
     per-frame number, and a 144Hz panel would have killed the float
     2.4x sooner. */
  if (!reduce){
    var fE = 0, fB = 0, fY = window.scrollY, fT = 0, fRaf = 0, fLast = '', fHost = null;
    var fWrite = function(host, t){
      var els = host.getElementsByClassName(host === list ? 'work-row' : 'work-card');
      for (var i = 0; i < els.length; i++) els[i].style.transform = t;
    };
    var fStep = function(now){
      var dt = fT ? Math.min(now - fT, 40) : 16.7;
      fT = now;
      var u = Math.max(0.08, Math.min(0.22, dt / 140));
      fB += (fE - fB) * u;
      fE *= Math.pow(0.92, dt / 16.7);
      if (Math.abs(fE) < 0.001) fE = 0;
      if (Math.abs(fB) < 0.001) fB = 0;
      /* 34px of lift and 3 degrees of lean per unit: at the ±1.6 cap
         that is 54px toward an 1100px lens, a print about 5% larger,
         and a lean of just under 5 degrees */
      var lift = Math.round(fB * 34 * 2) / 2;
      var tilt = Math.round(fB * -3 * 10) / 10;
      var key = lift + '|' + tilt;
      var host = (list && list.classList.contains('is-on')) ? list : grid;
      /* the WebGL grid does its own lifting, and the list bends its
         letters instead (listMotion below); neither wants the float */
      if ((host === grid && (worksGL || worksPaper)) || host === list) host = null;
      /* the view was switched mid-float: the one that went dark keeps
         whatever it was last given, so put it back to rest */
      if (fHost && fHost !== host) fWrite(fHost, '');
      fHost = host;
      if (host && key !== fLast){
        fLast = key;
        fWrite(host, (lift === 0 && tilt === 0) ? ''
          : 'perspective(1100px) translateZ(' + lift + 'px) rotateX(' + tilt + 'deg)');
      }
      if (fE !== 0 || fB !== 0) fRaf = requestAnimationFrame(fStep);
      else { fRaf = 0; fT = 0; }
    };
    window.addEventListener('scroll', function(){
      var y = window.scrollY, d = y - fY;
      fY = y;
      /* wrapLoop throws the page a whole copy up or down to keep the
         reader in the middle one; that is a seam, not a scroll */
      if (Math.abs(d) > window.innerHeight) return;
      fE = Math.max(-1.6, Math.min(1.6, fE + d * 0.0034));
      if (!fRaf) fRaf = requestAnimationFrame(fStep);
    }, { passive:true });
  }

  /* ---- the list: K95's letters, bent by the scroll ------------------
     Their list, line for line. The scroll feeds a speed, E += dy * .0034
     clamped to ±1.6 and losing 8% a 60Hz frame, and b follows it at
     clamp(dt/140, .08, .22) a frame. Each row's curve eases (at
     clamp(dt/150, .09, .2)) toward -16b px across, 66b px down and 34b
     degrees round, capped at 20px, 54px and 28deg, a little less the
     further the row is from the middle of the screen; the letters take
     their share of it by where they sit in the title. Brightness: every
     row at 30%, and one at full, the row under the cursor or, once the
     list has settled, the row nearest the middle. Theirs bends for a
     pointer only; this one bends under a thumb as well. */
  if (list){
    var lE = 0, lB = 0, lY = window.scrollY, lT = 0, lRaf = 0, lHover = null;
    /* every row's place in the list, read in one pass and kept until the
       list changes shape; lBest is the row nearest the middle, for the
       preview (markNear) */
    var rowPos = null, lBest = null, bentRows = [], lGen = 0;
    var measureRows = function(){
      var first = null;
      rowPos = [].map.call(list.getElementsByClassName('work-row'), function(el){
        if (!first) first = el;
        return { el:el, top:el.offsetTop - first.offsetTop, h:el.offsetHeight };
      });
      rowPos.forEach(function(rp, i){ rp.el._ri = i; });
    };
    /* THE WRAP. The loop has just moved the page a whole number of copies
       and the reader is now looking at identical rows in another copy; but
       the lit name and the bends live on the rows they were written to, so
       the twins came up dim and straight and eased back, a flicker at
       every wrap (mid-scroll, on a desktop). Hand each row's state to its
       twin, and put the row it came from back to rest. */
    var lSeen = [];
    window.addEventListener('loopwrap', function(){
      if (!rowPos || !rowPos.length || !loop.shift || !list.classList.contains('is-on')) return;
      /* how many rows one shift is: the row that far down the list */
      var d = Math.abs(loop.shift), lo = 0, hi = rowPos.length - 1;
      while (lo < hi){ var md = (lo + hi) >> 1; if (rowPos[md].top < d - 1) lo = md + 1; else hi = md; }
      var step = loop.shift > 0 ? lo : -lo;
      lSeen.forEach(function(el){
        var twin = rowPos[el._ri + step];
        if (!twin || !el._bend) return;
        twin = twin.el;
        var b = el._bend;
        twin._bend = { x:b.x, y:b.y, r:b.r, o:b.o, key:b.key };
        twin._gen = lGen;
        /* copied as written, not recomputed: the page has not moved yet
           when this runs, so nothing here can go by position */
        twin.style.setProperty('--row-opacity', b.o.toFixed(3));
        if (fine){
          ['--row-curve-x', '--row-curve-y', '--row-curve-r'].forEach(function(p){
            var v = el.style.getPropertyValue(p);
            if (v) twin.style.setProperty(p, v); else twin.style.removeProperty(p);
          });
        } else {
          var tt = twin._title || (twin._title = twin.querySelector('.work-row__title'));
          if (tt) tt.style.transform = el._title ? el._title.style.transform : '';
        }
        if (el._isBent && !twin._isBent){ twin._isBent = true; twin.classList.add('is-bent'); bentRows.push(twin); }
        el._bend = { x:0, y:0, r:0, o:0.3, key:'' };
        el.style.setProperty('--row-opacity', '0.300');
        el.style.removeProperty('--row-curve-x'); el.style.removeProperty('--row-curve-y'); el.style.removeProperty('--row-curve-r');
        if (el._title) el._title.style.transform = '';
        if (el._isBent){ el._isBent = false; el.classList.remove('is-bent'); }
      });
      if (lBest && rowPos[lBest._ri + step]) lBest = rowPos[lBest._ri + step].el;
      lSeen = [];
      lKick();
    });
    listRowsDirty = function(){ rowPos = null; };
    /* a phone too: K95 keep theirs to a pointer, the letters here bend
       under a thumb as well */
    var bendOn = !reduce;
    /* on touch, the whole name bends as one piece (see .is-whole) */
    if (!fine) list.classList.add('is-whole');
    var lKick = function(){ if (!lRaf && list.classList.contains('is-on')) lRaf = requestAnimationFrame(lStep); };
    var lStep = function(now){
      lRaf = 0;
      var dt = lT ? Math.min(now - lT, 40) : 16.7;
      lT = now;
      var u = Math.max(0.08, Math.min(0.22, dt / 140));
      var P = Math.max(0.09, Math.min(0.2, dt / 150));
      lB += (lE - lB) * u;
      lE *= Math.pow(0.92, dt / 16.7);
      if (Math.abs(lB) < 0.001) lB = 0;
      if (Math.abs(lE) < 0.001) lE = 0;
      var still = Math.abs(lB) < 0.035 && Math.abs(lE) < 0.05;
      var hov = still && lHover && !lHover.classList.contains('is-dimmed') ? lHover : null;
      var rate = hov ? Math.max(0.12, Math.min(0.28, dt / 105)) : P;
      var vh = window.innerHeight, mid = vh / 2, reach = vh * 0.72;
      /* Only the rows on screen, found from positions measured once. This
         used to ask every row where it was, every frame, straight after
         writing the last frame's curves: each question forced the browser
         to restyle every letter first. With a phone's stack of copies that
         is 264 rows and 3,344 letters, and it ran at 180ms a frame. Now
         one row is asked, the first, and the rest are worked out. */
      if (!rowPos) measureRows();
      var seen = [], best = null, bestD = Infinity;
      if (rowPos.length){
        var base = rowPos[0].el.getBoundingClientRect().top - rowPos[0].top;
        /* the first row that could be on screen, by halving */
        var lo = 0, hi = rowPos.length - 1, want = -120 - base;
        while (lo < hi){ var md = (lo + hi) >> 1; if (rowPos[md].top + rowPos[md].h < want) lo = md + 1; else hi = md; }
        for (var k = lo; k < rowPos.length; k++){
          var rp = rowPos[k], top = base + rp.top;
          if (top > vh + 120) break;
          var d = Math.abs(top + rp.h / 2 - mid);
          seen.push([rp.el, d]);
          if (d < bestD && !rp.el.classList.contains('is-dimmed')){ bestD = d; best = rp.el; }
        }
      }
      lBest = best;
      var busy = lB !== 0 || lE !== 0;
      lGen++;
      lSeen = seen.map(function(sd){ return sd[0]; });
      seen.forEach(function(sd){
        var el = sd[0], st = el._bend || (el._bend = { x:0, y:0, r:0, o:0.3, key:'' });
        el._gen = lGen;
        var lit = hov ? el === hov : (still && el === best);
        var to = lit ? 1 : 0.3;
        st.o += (to - st.o) * rate;
        if (Math.abs(to - st.o) < 0.002) st.o = to; else busy = true;
        if (bendOn){
          var ot = 1 - Math.max(0, Math.min(0.18, sd[1] / reach));
          var tx = Math.max(-20, Math.min(20, lB * -16 * ot));
          var ty = Math.max(-54, Math.min(54, lB * 66 * ot));
          var tr = Math.max(-28, Math.min(28, lB * 34 * ot));
          st.x += (tx - st.x) * P; st.y += (ty - st.y) * P; st.r += (tr - st.r) * P;
          if (Math.abs(st.x) + Math.abs(st.y) + Math.abs(st.r) < 0.01 && !lB){ st.x = st.y = st.r = 0; }
          else busy = true;
        }
        var key = st.o.toFixed(3) + '|' + st.x.toFixed(2) + '|' + st.y.toFixed(2) + '|' + st.r.toFixed(3);
        if (key !== st.key){
          st.key = key;
          el.style.setProperty('--row-opacity', st.o.toFixed(3));
          if (bendOn && fine){
            el.style.setProperty('--row-curve-x', st.x.toFixed(2) + 'px');
            el.style.setProperty('--row-curve-y', st.y.toFixed(2) + 'px');
            el.style.setProperty('--row-curve-r', st.r.toFixed(3) + 'deg');
          } else if (bendOn){
            /* touch: straight onto the name, one transform, no custom
               properties for fifteen letters to inherit and restyle */
            var ttl = el._title || (el._title = el.querySelector('.work-row__title'));
            if (ttl) ttl.style.transform = (st.x || st.y || st.r)
              ? 'translate(' + (st.x * 0.3).toFixed(2) + 'px,' + (st.y * 0.35).toFixed(2) + 'px) rotate(' + (st.r * 0.4).toFixed(3) + 'deg)'
              : '';
          }
        }
        /* the letters carry a transform only while their row is bending */
        var isBent = bendOn && !!(st.x || st.y || st.r);
        if (isBent !== !!el._isBent){
          el._isBent = isBent;
          el.classList.toggle('is-bent', isBent);
          if (isBent) bentRows.push(el);
        }
      });
      /* rows that slid off screen mid-bend go back to flat, once */
      bentRows = bentRows.filter(function(el){
        if (!el._isBent) return false;
        if (el._gen === lGen) return true;
        el._isBent = false;
        el.classList.remove('is-bent');
        if (el._bend){ el._bend.x = el._bend.y = el._bend.r = 0; el._bend.key = ''; }
        if (el._title) el._title.style.transform = '';
        return false;
      });
      if (busy) lKick(); else lT = 0;
    };
    window.addEventListener('scroll', function(){
      var y = window.scrollY, d = y - lY;
      lY = y;
      /* the loop's seam throws the page a whole copy; not a scroll */
      if (Math.abs(d) > window.innerHeight) return;
      lE = Math.max(-1.6, Math.min(1.6, lE + d * 0.0034));
      lKick();
    }, { passive:true });
    if (fine){
      list.addEventListener('mouseover', function(e){
        lHover = e.target.closest ? e.target.closest('.work-row') : null;
        lKick();
      });
      list.addEventListener('mouseleave', function(){ lHover = null; lKick(); });
    }
    /* the view switch and the category filter both come through as
       class changes on the list or its rows */
    new MutationObserver(lKick).observe(list, { attributes:true, subtree:true, attributeFilter:['class'] });
    /* rows laid down or taken away, or the page reshaped: measure again */
    new MutationObserver(function(){ rowPos = null; lKick(); }).observe(list, { childList:true });
    window.addEventListener('resize', function(){ rowPos = null; }, { passive:true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ rowPos = null; lKick(); });
    listNearest = function(){ return lBest; };
    lKick();
  }
}

/* ==========================================================
   WORKS BACKDROP
   The wire cylinder K95 stand their works grid inside, the same
   wall the homepage ring turns in. Their numbers, from the works
   scene: a camera at z 10 with a 52 degree vertical field, inside a
   cylinder of 80 vertical wires and 16 rings, radius 34 and 44 tall
   (30 wide, 22 rings and taller on a portrait screen), and a
   backdrop that darkens by up to 38% toward the sides.

   The rings drift AGAINST the work, 0.18 of its travel, eased at
   0.08 a frame and wrapped on the ring spacing, so there is always
   depth under the scroll without the wall ever running out.

   Drawn on a 2D canvas: the cylinder's axis is vertical and the
   camera level, so the wires are straight vertical lines and only
   the rings need projecting, as curves that bow away from the
   middle the way theirs do. It only redraws while the wall moves.

   Their project pages stand in the same wall, with its own settings
   (ThreeBackgroundGrid, mounted on /projects/ only): radius 30 at any
   shape of screen, no darkening, and a drift of 0.003 units for every
   pixel scrolled rather than a share of the work's travel. `project`
   picks those.
   ========================================================== */
function initWorksBackdrop(project){
  var bg = document.querySelector('.app-bg');
  if (!bg) return;
  var cv = document.createElement('canvas');
  cv.className = 'works-backdrop';
  cv.setAttribute('aria-hidden', 'true');
  bg.parentNode.insertBefore(cv, bg.nextSibling);
  var ctx = cv.getContext('2d');
  var CAMZ = 10, FOV = 52, WIRES = 80, RING_SEG = 200;
  var W, H, DPR, f, R, HALF, RINGS, step, shade = null;

  function size(){
    W = window.innerWidth; H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    f = (H / 2) / Math.tan(FOV * Math.PI / 360);
    var tall = H > W;
    R = tall || project ? 30 : 34;
    HALF = tall ? Math.max(30, 22 * Math.min(H / W, 2.2)) : 22;
    RINGS = tall ? 22 : 16;
    step = HALF * 2 / RINGS;
    /* the side darkening, worked out per pixel on a small grid and
       stretched: their shader, smoothstep(.18,.95,|dir.x|) * .38 */
    if (project) return;
    shade = document.createElement('canvas');
    var sw = 64, sh = 40;
    shade.width = sw; shade.height = sh;
    var sc = shade.getContext('2d'), im = sc.createImageData(sw, sh);
    for (var y = 0; y < sh; y++) for (var x = 0; x < sw; x++){
      var px = ((x + .5) / sw - .5) * W, py = ((y + .5) / sh - .5) * H;
      var dx = Math.abs(px) / Math.hypot(px, py, f);
      var t = Math.max(0, Math.min(1, (dx - .18) / .77));
      im.data[(y * sw + x) * 4 + 3] = Math.round(t * t * (3 - 2 * t) * .38 * 255);   /* black, that much */
    }
    sc.putImageData(im, 0, 0);
  }

  /* the ring offset, in world units, wrapped to half a ring spacing */
  var off = 0, target = 0;
  function wrap(v){
    var h = step / 2;
    while (v > h) v -= step;
    while (v < -h) v += step;
    return v;
  }

  function draw(){
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingEnabled = true;
    if (shade) ctx.drawImage(shade, 0, 0, cv.width, cv.height);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var cx = W / 2, cy = H / 2, k, a, d, x;
    /* one device pixel, as a WebGL line is */
    ctx.lineWidth = 1 / DPR;
    ctx.strokeStyle = 'rgba(0,0,40,.5)';
    ctx.beginPath();
    for (k = 0; k < WIRES; k++){
      a = k / WIRES * Math.PI * 2;
      d = CAMZ - Math.sin(a) * R;
      if (d < 1) continue;
      x = cx + f * Math.cos(a) * R / d;
      if (x < -2 || x > W + 2) continue;
      x = Math.round(x * DPR) / DPR + .5 / DPR;
      ctx.moveTo(x, cy - f * (HALF + off) / d);
      ctx.lineTo(x, cy + f * (HALF - off) / d);
    }
    for (var r = 0; r <= RINGS; r++){
      var Y = -HALF + r * step + off, pen = false;
      for (var s = 0; s <= RING_SEG; s++){
        a = s / RING_SEG * Math.PI * 2;
        d = CAMZ - Math.sin(a) * R;
        x = cx + f * Math.cos(a) * R / d;
        if (d < 1 || x < -W || x > W * 2){ pen = false; continue; }
        var y = cy - f * Y / d;
        if (pen) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        pen = true;
      }
    }
    ctx.stroke();
  }

  size(); draw();
  window.addEventListener('resize', function(){ size(); draw(); }, { passive:true });
  if (reduce) return;

  /* page pixels to their world units: the work sits at z 0, ten units
     from the lens, where the screen is 2*10*tan(26) = 9.755 units tall */
  var lastY = window.scrollY, raf = 0, synced = false;
  window.addEventListener('loopwrap', function(){ lastY += loop.shift || 0; }, { passive:true });
  function frame(){
    raf = 0;
    var y = window.scrollY, dy = y - lastY;
    lastY = y;
    if (Math.abs(dy) > H) dy = 0;                      /* a seam the event missed */
    target -= project ? dy * .003 : dy * (2 * CAMZ * Math.tan(FOV * Math.PI / 360)) / H * .18;
    var gap = target - off;
    if (Math.abs(gap) > 1e-4){ off += gap * .08; raf = requestAnimationFrame(frame); }
    else off = target;
    /* both kept small, so neither drifts into huge numbers on a long visit */
    var w = wrap(off); target += w - off; off = w;
    draw();
  }
  window.addEventListener('scroll', function(){ if (!raf) raf = requestAnimationFrame(frame); }, { passive:true });
}

/* ==========================================================
   WORKS GRID PAPER, phone
   The phone's half of K95's print bulge (the desktop half is
   initWorksGL below), driven by their numbers: the scroll step in
   their units times 13.5, clamped at ±0.34, followed at 0.12 a 60Hz
   frame.

   Drawn, not transformed. A full-screen WebGL canvas trails a phone's
   scroll, so while the page moves each print on screen gets a small
   2D canvas of its own, inside its card, which the browser scrolls
   with the page like anything else. The picture is redrawn into it
   in 48 thin bands, each band its own width, so the sheet bends in a
   smooth curve. (Cutting the print into transformed strips was tried
   twice: the strips tore the picture into visible steps, and growing
   the whole print toward the camera ran it into its neighbours across
   a phone's 10px gaps.)

   The bend stays in the print's own room:
   - the FRAME bows sideways only, the middle most and the top and
     bottom edges not at all (1 - y*y), never by more than 80% of the
     gap, so it never reaches a neighbour; nothing moves up or down
   - the PICTURE bows more than its frame, up to 9% at the middle,
     which is what reads as the sheet swelling toward you
   Scrolling up pinches the frame instead, as the desktop sheet sinks.
   Once the page is still the canvases go and the <img> is back.
   ========================================================== */
var worksPaper = false;
function initWorksPaper(){
  var grid = document.querySelector('.works-grid');
  if (!grid || reduce || worksGL) return;
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  worksPaper = true;
  var BANDS = 48, PICTURE = 0.09;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);

  /* The picture to draw from: a plain Image of whatever file the <img>
     is showing. Not the <img> itself: with srcset its naturalWidth is
     scaled by the density the file was picked at (a 560px thumbnail
     reports 181 on a 3x phone), and cropping by those numbers drew
     the top-left third of the print, blown up. */
  var pics = {};
  function pic(img){
    var src = img.currentSrc || img.src, p = pics[src];
    if (!p){ p = pics[src] = new Image(); p.src = src; }
    return p.complete && p.naturalWidth ? p : null;
  }
  /* one canvas per print on screen, handed back when the page settles */
  var live = [];
  function sheet(media){
    if (media._sheet) return media._sheet;
    var img = media.querySelector('img');
    if (!img || !img.complete || !img.naturalWidth) return null;
    var src = pic(img);
    if (!src) return null;
    var cv = document.createElement('canvas');
    cv.className = 'work-card__sheet';
    cv.setAttribute('aria-hidden', 'true');
    media.appendChild(cv);
    media.classList.add('is-bending');
    var s = { cv:cv, ctx:cv.getContext('2d'), img:src, w:0, h:0, m:0 };
    media._sheet = s;
    live.push(media);
    return s;
  }
  function dropAll(){
    live.forEach(function(media){
      media._sheet.cv.remove();
      media._sheet = null;
      media.classList.remove('is-bending');
    });
    live = [];
  }

  function draw(s, A, frameMax){
    var W = s.cardW, H = s.cardH;
    /* room either side for the bow, the canvas a little wider than the print */
    var m = Math.ceil(W * frameMax) + 1;
    if (s.w !== W || s.h !== H || s.m !== m){
      s.w = W; s.h = H; s.m = m;
      s.cv.width = Math.round((W + 2 * m) * DPR);
      s.cv.height = Math.round(H * DPR);
      s.cv.style.left = (-m) + 'px';
      s.cv.style.width = (W + 2 * m) + 'px';
      s.cv.style.height = H + 'px';
    }
    var ctx = s.ctx, img = s.img, nw = img.naturalWidth, nh = img.naturalHeight;
    /* object-fit: cover, as the <img> is drawn */
    var sc = Math.max(W / nw, H / nh), cw = W / sc, ch = H / sc;
    var cx0 = (nw - cw) / 2, cy0 = (nh - ch) / 2;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W + 2 * m, H);
    var bh = H / BANDS, sbh = ch / BANDS;
    for (var b = 0; b < BANDS; b++){
      var yn = ((b + 0.5) / BANDS) * 2 - 1, arch = 1 - yn * yn;
      var fw = W * (1 + A * arch * frameMax);               /* the frame's width */
      var zoom = 1 + Math.max(0, A) * arch * PICTURE;        /* the picture in it */
      var sw = cw / zoom;
      ctx.drawImage(img, cx0 + (cw - sw) / 2, cy0 + b * sbh, sw, sbh,
                    m + (W - fw) / 2, b * bh, fw, bh + 0.5);
    }
  }

  var bend = 0, lastY = window.scrollY, lastT = 0, raf = 0;
  function frame(now){
    raf = 0;
    /* In the list view, out before anything else. Reading scrollY, like
       offsetParent, makes the browser bring layout up to date first, and
       straight after the list has restyled its rows that was a full
       layout of every row, every frame: what made the list stutter. */
    if (grid.classList.contains('is-off')){ dropAll(); lastT = 0; bend = 0; lastY = -1; return; }
    var dt = lastT ? Math.min((now - lastT) / 1000, 0.05) : 1 / 60;
    lastT = now;
    var vh = window.innerHeight, unit = vh / 9.755;
    if (lastY < 0) lastY = window.scrollY;                 /* back from the list */
    var y = window.scrollY, dy = y - lastY;
    lastY = y;
    if (Math.abs(dy) > vh) dy = 0;                         /* the loop's seam */
    var target = Math.max(-0.34, Math.min(0.34, (dy / (dt * 60)) / unit * 13.5));
    bend += (target - bend) * (1 - Math.pow(1 - 0.12, dt * 60));
    if (Math.abs(bend) < 0.004 && !target) bend = 0;
    /* the class, not offsetParent: asking offsetParent forces a layout,
       and in the list view, right after the list has written its curves,
       that was a full layout of every row on every scroll frame */
    if (bend === 0){ dropAll(); lastT = 0; return; }
    var A = bend / 0.34;                                   /* -1 .. 1 */
    var gap = parseFloat(getComputedStyle(grid).columnGap) || 10;
    var cards = grid.getElementsByClassName('work-card__media');
    for (var c = 0; c < cards.length; c++){
      var media = cards[c];
      var r = media.getBoundingClientRect();
      if (r.bottom < -40 || r.top > vh + 40){
        if (media._sheet){                                 /* scrolled away: hand it back */
          media._sheet.cv.remove(); media._sheet = null;
          media.classList.remove('is-bending');
          live.splice(live.indexOf(media), 1);
        }
        continue;
      }
      var s = sheet(media);
      if (!s) continue;
      s.cardW = media.clientWidth; s.cardH = media.clientHeight;
      draw(s, A, Math.min(0.06, gap * 0.8 / Math.max(s.cardW, 1)));
    }
    raf = requestAnimationFrame(frame);
  }
  window.addEventListener('scroll', function(){ if (!raf) raf = requestAnimationFrame(frame); }, { passive:true });
}

/* ==========================================================
   WORKS GRID ON WEBGL, desktop
   K95's works page is a three.js scene, and this is its print
   material, read from their bundle, on the project page's sheet
   engine. Their numbers, in their units (the camera at 10, 52
   degrees, so the screen is 9.755 units tall):
   - the wall: each print turns toward the middle of the screen by
     atan2(x, 7), eased down to 0.58 of that toward the outer
     columns, and comes forward 7(1 - cos) as it turns
   - the bulge: the per-frame scroll step times 13.5, clamped at
     ±0.34, followed at 0.12 a frame; every vertex comes forward by
     that times mix(0.6, 1, 1 - y*y), y running -1 to 1 down the
     print, so the middle of a print lifts most and scrolling back
     up sinks it instead
   - the swell: 0.55 more under the cursor, eased at 8 a second
   - a print outside the chosen category goes grey and then into the
     page colour, 0.9 of the way, easing at 0.06 a frame
   Desktop only: on a phone the page scrolls on its own thread and a
   fixed canvas would trail it, so there the CSS float carries on.
   ========================================================== */
var worksGL = false;
function initWorksGL(){
  var grid = document.querySelector('.works-grid');
  if (!grid || reduce) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  var cv = document.createElement('canvas');
  cv.className = 'distort-canvas';
  cv.setAttribute('aria-hidden', 'true');
  var gl = cv.getContext('webgl', { alpha:true, antialias:true, premultipliedAlpha:true });
  if (!gl) return;

  var VS =
      'attribute vec2 aPos;'
    + 'uniform vec4 uRect;'          /* left, top, width, height, CSS px */
    + 'uniform vec2 uView;'
    + 'uniform float uDist, uBend, uTurn, uPush, uShift;'
    + 'varying vec2 vUv;'
    + 'void main(){'
    + '  vec2 hs = uRect.zw * 0.5;'
    + '  vec2 l = aPos * uRect.zw - hs;'                  /* from the print\'s centre */
    + '  float yn = aPos.y * 2.0 - 1.0;'
    + '  float shape = mix(0.6, 1.0, 1.0 - yn * yn);'
    + '  float cx = uRect.x + hs.x - uView.x * 0.5 + uShift;'
    + '  float x = cx + l.x * cos(uTurn);'
    + '  float z = uPush + l.x * sin(uTurn) + shape * uBend;'
    + '  float y = uRect.y + hs.y - uView.y * 0.5 + l.y;'
    + '  vec2 q = vec2(x, y) * (uDist / (uDist - z)) + uView * 0.5;'
    + '  gl_Position = vec4(q.x / uView.x * 2.0 - 1.0, 1.0 - q.y / uView.y * 2.0, 0.0, 1.0);'
    + '  vUv = aPos;'
    + '}';
  var FS =
      'precision highp float;'
    + 'uniform sampler2D uTex;'
    + 'uniform float uBox, uImg, uAlpha, uWash;'
    + 'uniform vec3 uBg;'
    + 'varying vec2 vUv;'
    + 'vec2 cover(vec2 uv){'
    + '  if (uBox > uImg) uv.y = 0.5 + (uv.y - 0.5) * (uImg / uBox);'
    + '  else uv.x = 0.5 + (uv.x - 0.5) * (uBox / uImg);'
    + '  return uv;'
    + '}'
    + 'void main(){'
    + '  vec3 c = texture2D(uTex, cover(vUv)).rgb;'
    + '  float t = clamp(uWash, 0.0, 1.0);'
    + '  vec3 g = vec3(dot(c, vec3(0.2126, 0.7152, 0.0722)));'
    + '  c = mix(mix(c, g, t), uBg, t);'
    + '  gl_FragColor = vec4(c * uAlpha, uAlpha);'
    + '}';

  function shader(type, src){
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  }
  var vs = shader(gl.VERTEX_SHADER, VS), fs = shader(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  /* inside <main>, not after it: <main> is its own layer at z-index 10,
     so a canvas at 12 on <body> sat over the category filter that
     floats inside it at 70 */
  (grid.closest('main') || document.body).appendChild(cv);
  worksGL = true;
  grid.classList.add('is-gl');

  /* K95's print is a 1 x 12 plane: the bulge only runs down it */
  var SX = 2, SY = 12, verts = [], idx = [];
  for (var j = 0; j <= SY; j++) for (var i = 0; i <= SX; i++) verts.push(i / SX, j / SY);
  for (var j2 = 0; j2 < SY; j2++) for (var i2 = 0; i2 < SX; i2++) {
    var a = j2 * (SX + 1) + i2, b = a + 1, c = a + SX + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  var aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  var nIdx = idx.length;

  var U = {};
  ['uRect', 'uView', 'uDist', 'uBend', 'uTurn', 'uPush', 'uShift', 'uTex', 'uBox', 'uImg', 'uAlpha', 'uWash', 'uBg']
    .forEach(function(k){ U[k] = gl.getUniformLocation(prog, k); });
  gl.uniform1i(U.uTex, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /* the page colour, for the wash */
  (function(){
    var m = /#?([0-9a-f]{6})/i.exec(getComputedStyle(document.documentElement).getPropertyValue('--color-bg')) || [0, '431b4d'];
    var n = parseInt(m[1], 16);
    gl.uniform3f(U.uBg, (n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255);
  })();

  var DPR = 1, VW = 0, VH = 0, UNIT = 1, dirty = true;
  function size(){
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    VW = window.innerWidth; VH = window.innerHeight;
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.uView, VW, VH);
    UNIT = VH / (2 * Math.tan(26 * Math.PI / 180) * 10);   /* px per K95 unit */
    gl.uniform1f(U.uDist, 10 * UNIT);                        /* their camera, at 10 */
    dirty = true;
  }

  /* one texture per photograph, however many copies the loop lays down */
  var texes = {};
  function texFor(img, w){
    var src = img.currentSrc || img.src, t = texes[src];
    if (t && t.w >= Math.min(img.naturalWidth, w * DPR)) return t;
    var want = Math.min(img.naturalWidth, Math.round(w * DPR * 1.1)), from = img;
    if (!want) return null;
    if (want < img.naturalWidth * 0.9){
      var c2 = document.createElement('canvas');
      c2.width = want; c2.height = Math.max(1, Math.round(want * img.naturalHeight / img.naturalWidth));
      var x2 = c2.getContext('2d');
      x2.imageSmoothingQuality = 'high';
      x2.drawImage(img, 0, 0, c2.width, c2.height);
      from = c2;
    }
    var tex = t ? t.tex : gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from); }
    catch (e) { return null; }                               /* the picsum fallback, cross-origin */
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    texes[src] = t = { tex:tex, w:want, ar:img.naturalWidth / img.naturalHeight };
    return t;
  }

  /* the prints, re-read whenever the loop lays down or drops a copy */
  var items = [];
  function collect(){
    var old = items;
    items = $$('.work-card', grid).map(function(card){
      for (var k = 0; k < old.length; k++) if (old[k].card === card) return old[k];
      return { card:card, img:card.querySelector('img'), media:card.querySelector('.work-card__media'),
               t:null, taken:false, alpha:0, fade0:1, fadeT:0, solid:false, hover:0, wash:0 };
    });
    dirty = true;
  }
  collect();
  if ('MutationObserver' in window) new MutationObserver(collect).observe(grid, { childList:true });

  var hovered = null;
  grid.addEventListener('mouseover', function(e){
    var c = e.target.closest && e.target.closest('.work-card');
    hovered = c && grid.contains(c) ? c : null;
    kick();
  });
  grid.addEventListener('mouseleave', function(){ hovered = null; kick(); });

  function shown(el){
    var o = 1;
    for (var n = el; n && n !== document.body; n = n.parentElement){
      o *= +getComputedStyle(n).opacity;
      if (o < 0.999) return o;
    }
    return o;
  }
  var idle = window.requestIdleCallback
    ? function(fn){ window.requestIdleCallback(fn, { timeout:400 }); }
    : function(fn){ window.setTimeout(fn, 60); };

  function release(){
    items.forEach(function(it){
      if (it.img) it.img.classList.remove('gl-hidden');
      if (it.media) it.media.classList.remove('is-gl-taken');
    });
    grid.classList.remove('is-gl');
    worksGL = false;
    cancelAnimationFrame(raf); raf = 0;
    cv.remove();
  }
  cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); release(); });

  /* the wall, per print: its turn, how far it comes forward, and the
     sideways correction that keeps its centre where the page put it
     (K95 size their grid to fit the curve; the page's grid is fixed,
     so the curve is fitted to it instead) */
  var span = 1, cardW = 0, fitKey = '', fit = 1;
  function wall(cx, g){
    var R0 = Math.atan2(cx, 7 * UNIT);
    var k = Math.max(0, Math.min(1, Math.abs(cx) / Math.max(span, 1)));
    var u = Math.max(0, Math.min(1, (k - 0.22) / 0.78)), s = u * u * (3 - 2 * u);
    var R = R0 * (1 + (0.58 - 1) * s) * g;
    var push = 7 * UNIT * (1 - Math.cos(R));
    var D = 10 * UNIT;
    return { turn:R, push:push, shift:cx * ((D - push) / D) - cx };
  }
  /* K95 shrink their prints until the curved wall's outer edge clears
     the screen by 84px, and their gaps are wider than the prints, so
     turning never closes one. The page's grid keeps its prints the size
     it laid them out, four across with narrow gaps and nearly edge to
     edge, so the curve gives way instead: as much of K95's turn as keeps
     the outer edges 24px in from the screen's and every gap at least 60%
     of its width. (Held to their 84px it came to almost nothing, and
     at full strength the outer prints all but touched their neighbours.) */
  var colX = [];
  function refit(){
    var key = colX.join(',') + '|' + cardW.toFixed(0) + '|' + VW + '|' + VH;
    if (key === fitKey || colX.length < 2) return;
    fitKey = key;
    var D = 10 * UNIT, hw = cardW / 2;
    var gap0 = (colX[1] - colX[0]) - cardW;
    function ok(g){
      var L = [], R = [];
      colX.forEach(function(cx){
        var w = wall(cx, g);
        [-hw, hw].forEach(function(l, e){
          var x = (cx + w.shift + l * Math.cos(w.turn)) * D / (D - w.push - l * Math.sin(w.turn));
          (e ? R : L).push(x);
        });
      });
      if (Math.max(Math.abs(L[0]), Math.abs(R[R.length - 1])) > VW / 2 - 24) return false;
      for (var i = 1; i < colX.length; i++) if (L[i] - R[i - 1] < gap0 * 0.6) return false;
      return true;
    }
    if (ok(1)) { fit = 1; return; }
    var lo = 0, hi = 1;
    for (var n = 0; n < 20; n++){ var m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
    fit = lo;
  }

  /* the scroll: K95 step their own smoothed scroll and feed the step
     in; the page's smooth wheel already does the smoothing, so the
     step is simply how far the page moved this frame */
  var lastY = window.scrollY, bend = 0, raf = 0, lastT = 0, t0 = performance.now();
  function frame(now){
    raf = 0;
    var dt = lastT ? Math.min((now - lastT) / 1000, 0.05) : 1 / 60;
    lastT = now;
    var y = window.scrollY, dy = y - lastY;
    lastY = y;
    if (Math.abs(dy) > VH) dy = 0;                          /* the loop's seam */
    var step = (dy / (dt * 60)) / UNIT;                     /* units per 60Hz frame */
    var target = Math.max(-0.34, Math.min(0.34, step * 13.5));
    bend += (target - bend) * (1 - Math.pow(1 - 0.12, dt * 60));
    if (Math.abs(bend) < 5e-4 && target === 0) bend = 0;
    var ease8 = 1 - Math.exp(-8 * dt), easeWash = 1 - Math.pow(1 - 0.06, dt * 60);
    var moving = bend !== 0;

    var gridOn = !grid.classList.contains('is-off');       /* no forced layout, see initWorksPaper */
    var rects = [];
    var cols = {};
    items.forEach(function(it, k){
      var r = gridOn && it.img ? it.img.getBoundingClientRect() : null;
      rects[k] = r;
      if (!r || !r.width) return;
      cols[Math.round(r.left + r.width / 2)] = true;
      cardW = r.width;
      if (!it.taken && !it.pending && it.img.complete && it.img.naturalWidth){
        it.pending = true;
        idle(function(){
          it.pending = false;
          var from = +getComputedStyle(it.img).opacity;
          var t = texFor(it.img, it.img.getBoundingClientRect().width);
          if (!t) return;
          it.t = t; it.taken = true;
          it.fade0 = from; it.fadeT = performance.now();
          it.img.classList.add('gl-hidden');
          it.media.classList.add('is-gl-taken');
          it.wash = it.card.classList.contains('is-dimmed') ? 0.9 : 0;
          dirty = true; kick();
        });
      }
      if (!it.taken) return;
      if (!it.solid){
        var ft = Math.min(1, (now - it.fadeT) / (700 * Math.max(0.05, 1 - it.fade0)));
        it.alpha = (it.fade0 + (1 - it.fade0) * (1 - Math.pow(1 - ft, 3))) * shown(it.media);
        if (it.alpha >= 0.999){ it.alpha = 1; it.solid = true; }
        moving = true;
      }
      var dim = it.card.classList.contains('is-dimmed');
      var hv = (!dim && it.card === hovered) ? 0.55 : 0;
      if (Math.abs(hv - it.hover) > 1e-4){ it.hover += (hv - it.hover) * ease8; moving = true; } else it.hover = hv;
      var wt = dim ? 0.9 : 0;
      if (Math.abs(wt - it.wash) > 1e-3){ it.wash += (wt - it.wash) * easeWash; moving = true; } else it.wash = wt;
    });
    /* half the distance between the outer columns' centres */
    var xs = Object.keys(cols).map(Number);
    if (xs.length > 1){
      span = (Math.max.apply(null, xs) - Math.min.apply(null, xs)) / 2;
      colX = xs.map(function(x){ return x - VW / 2; }).sort(function(p, q){ return p - q; });
      refit();
    }

    /* gridOn: the list view hides the grid, and the canvas has to be
       cleared of it */
    var key = y + '|' + bend.toFixed(4) + '|' + VW + 'x' + VH + '|' + gridOn + '|' + items.length;
    if (dirty || moving || key !== frame.key){
      frame.key = key; dirty = false;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      items.forEach(function(it, k){
        var r = rects[k];
        if (!r || !it.taken || !(it.alpha > 0) || r.bottom < -VH * 0.2 || r.top > VH * 1.2) return;
        var w = wall(r.left + r.width / 2 - VW / 2, fit);
        gl.bindTexture(gl.TEXTURE_2D, it.t.tex);
        gl.uniform4f(U.uRect, r.left, r.top, r.width, r.height);
        gl.uniform1f(U.uBend, (bend + it.hover) * UNIT);
        gl.uniform1f(U.uTurn, w.turn);
        gl.uniform1f(U.uPush, w.push);
        gl.uniform1f(U.uShift, w.shift);
        gl.uniform1f(U.uBox, r.width / Math.max(r.height, 1));
        gl.uniform1f(U.uImg, it.t.ar);
        gl.uniform1f(U.uAlpha, it.alpha);
        gl.uniform1f(U.uWash, it.wash);
        gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
      });
    }
    if (moving || items.some(function(it){ return it.pending; })) kick();
  }
  function kick(){ if (!raf) raf = requestAnimationFrame(frame); }

  size();
  var rt = 0;
  window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(function(){ size(); kick(); }, 120); }, { passive:true });
  window.addEventListener('scroll', kick, { passive:true });
  /* a lazy print arriving is a print to take over */
  grid.addEventListener('load', kick, true);
  /* the category filter and the view switch change what is drawn */
  new MutationObserver(kick).observe(grid, { attributes:true, subtree:true, attributeFilter:['class'] });
  kick();
}

/* ==========================================================
   PROJECT PAGE: one template, filled for the project in the address
   ========================================================== */
function initProject(){
  var title = document.getElementById('projTitle');
  if (!title) return;

  /* WHICH PROJECT. Each has a page of its own now, /project/selita/, a
     copy of this template written by tools/build-projects.js, and the
     folder name in the address says which one it is.

     The older address, /project/?p=selita, lands on the template
     itself. It still works: a slug or one of the bare numbers from
     before the slugs is sent on to the page it names, so nothing shared
     earlier breaks. Anything unrecognised, a typo or a client since
     removed, goes to all works; it used to fall back to the first
     project, which put Hotel Centrum's case study under whatever name
     the link carried, and a wrong client is worse than a list to choose
     from. */
  /* with or without the closing slash: a host adds it, but not every
     local server does, and /project/selita should still be Selita */
  var here = location.pathname.match(/\/project\/([^\/]+?)(?:\/(?:index\.html)?)?$/);
  var q = indexOfProject(here ? decodeURIComponent(here[1]) : '');
  if (q < 0){
    var old = indexOfProject(new URLSearchParams(location.search).get('p') || '');
    location.replace(old < 0 ? SITE_ROOT + 'works/' : projectHref(old));
    return;
  }
  var p = PROJECTS[q];

  document.title = p.title + ' | Rritu Kreativ Studio';
  title.textContent = p.title;
  /* No year element any more. It was always a bare placeholder, and
     p.year is '' on every entry now. If real years turn up, the field is
     still there and this is where it would go back. */
  $('#projCats').textContent = p.cat.join(' · ');
  onMissing($('#projHero'), photo('kern' + q + '-hero', 1800, 1100));
  $('#projHero').src = work(q, 'hero.webp');
  $('#projHero').alt = p.title;

  var roles = [], seen = {};
  p.cat.forEach(function(c){
    (ROLES[c] || []).forEach(function(r){ if (!seen[r]) { seen[r] = 1; roles.push(r); } });
  });
  var rolesUl = $('#projRoles');
  roles.forEach(function(r){
    var li = document.createElement('li');
    li.textContent = r;
    rolesUl.appendChild(li);
  });

  /* "a, b and c", joining on ' and ' was fine at one or two services
     and turned into "branding and content creation and social media"
     the moment a client had three */
  function listOf(a){
    if (a.length < 2) return a.join('');
    return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  }
  $('#projIntro').textContent = p.intro ||
    (p.title + ': ' + listOf(p.cat.map(function(c){ return c.toLowerCase(); }))
    + '. This case study is still to be written; the photography is in place and the '
    + 'copy drops straight into the template beneath it.');

  /* body: three text+image movements, layouts cycling per project
     so consecutive projects don't repeat the same page shape.
     PROJECTS[].sections replaces these wholesale when it has entries;
     the count drives how many photos the page asks for, so a client
     with two sections needs fewer files than one with three. */
  var SECTIONS = (p.sections && p.sections.length) ? p.sections : [
    { h:'Concept',
      t:'The concept leans on geometric precision, high contrast and an essential visual '
      + 'rhythm. Every decision subtracts rather than adds, so the few elements that '
      + 'remain have to carry the whole voice of the brand.' },
    { h:'Identity',
      t:'The identity system runs on a small set of rules: one typeface, one grid, a '
      + 'colour that behaves the same on screen and on paper. Strict enough to keep '
      + 'everything coherent, loose enough to survive real use.' },
    { h:'In use',
      t:'Applied across print, packaging and screen, the system stays recognisable at '
      + 'every size, from a favicon to a facade. The placeholder photography here stands '
      + 'in for that range.' }
  ];
  var body = document.getElementById('projBody');
  /* Case-study photos are numbered in the order they appear down the
     page, 01, 02, 03, 04, rather than by section, so the folder reads
     as a sequence. The layout variant decides how many a section takes,
     hence a running counter rather than an index off `k`. */
  /* A photograph fades in as it decodes. The figure's own reveal has
     usually finished by the time a lazy file arrives, so without this
     the picture appears at full strength in a box that has already
     animated. The class is added here rather than in the markup: an
     <img> that started at opacity 0 in the stylesheet would stay
     invisible for anyone whose load event never came. */
  function fadeIn(root){
    var imgs = root.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) (function(im){
      if (im.complete && im.naturalWidth) return;      /* already cached */
      im.classList.add('is-loading');
      var done = function(){ im.classList.remove('is-loading'); };
      im.addEventListener('load', done);
      im.addEventListener('error', done);              /* fallback still shows */
    })(imgs[i]);
  }
  var shot = 0;
  /* w/h are the real pixels of the file that goes in this slot, and
     they are written onto the <img>. Without them the browser cannot
     know a lazy photograph's height until the bytes land, so every
     figure below the fold sat at 0px and then shoved the rest of the
     page down as it decoded: the images are three fixed shapes per
     slot (see the render script), so the box can be reserved exactly.
     picsum is only the fallback, so it is asked for a half-size copy
     of the same ratio. */
  function fig(w, h){
    shot++;
    var file = work(q, (shot < 10 ? '0' : '') + shot + '.webp');
    var fb = photo('kern' + q + '-' + shot, Math.round(w / 2), Math.round(h / 2));
    return '<img src="' + file + '" data-fb="' + fb + '" alt=""'
      + ' loading="lazy" decoding="async"'
      + ' width="' + w + '" height="' + h + '"'
      /* the stylesheet caps every photograph at 78vh, and it does it
         by width, because an <img> with width:auto measures 0 until
         it has loaded and the reserved box collapses again. This is
         the shape it needs to work that out. */
      + ' style="--ar:' + (w / h).toFixed(4) + '">';
  }
  SECTIONS.forEach(function(s, k){
    var sec = document.createElement('section');
    sec.className = 'proj-sec';
    var html =
      '<div class="proj-sec__text wrap">'
      /* Numbered. Three untitled text-then-photo blocks read as one
         long undifferentiated scroll; numbering them makes the page a
         set of chapters you can feel your way through. Same device the
         services list on studio.html already uses. */
      + '<p class="label section__kick" data-reveal="up">'
      +   '<span class="proj-sec__num">' + ('0' + (k + 1)) + '</span>' + s.h
      + '</p>'
      + '<p class="proj-sec__p" data-reveal="words">' + s.t + '</p>'
      + '</div>';
    var variant = ['full','two','offset'][(q + k) % 3];
    if (variant === 'full'){
      html += '<figure class="fig-full wrap" data-reveal="up">'
        + fig(2800, 1630) + '</figure>';
    } else if (variant === 'two'){
      html += '<div class="fig-two">'
        + '<figure data-reveal="up">' + fig(1240, 1550) + '</figure>'
        + '<figure data-reveal="up">' + fig(1240, 1550) + '</figure>'
        + '</div>';
    } else {
      /* the text goes in the columns the portrait leaves empty, as K95
         set theirs, rather than above it with half the page blank */
      sec.classList.add('proj-sec--side');
      html = '<div class="fig-offset grid">'
        + html.replace('proj-sec__text wrap', 'proj-sec__text')
        + '<figure data-reveal="up">' + fig(1700, 2010) + '</figure>'
        + '</div>';
    }
    sec.innerHTML = html;
    wireMissing(sec);
    fadeIn(sec);
    body.appendChild(sec);
  });

  /* ---- the gallery --------------------------------------------------
     Everything a client has beyond the four photographs the chapters
     take: PROJECTS[].more, photos and clips in any order. Three columns
     on a desktop, two on a phone, every piece the same 4:5 frame, so a
     mix of shapes still reads as one grid.

     Light by construction. Photos are lazy, so a long gallery costs
     nothing until it is scrolled to. A clip downloads nothing but its
     still until it is half on screen, then plays muted and looping,
     and pauses again the moment it leaves, so only what is in view is
     ever decoding. With reduced motion or Save-Data it never starts
     on its own: the still shows with the player's own controls, to
     play by hand. The photos join the lightbox and the paper wave
     like every other picture on the page; the clips do neither. */
  if (p.more && p.more.length){
    var vdir = SITE_ROOT + 'assets/video/' + slugOf(p) + '/';
    function isWide(f){ return /-wide\.mp4$/i.test(f); }
    /* Two columns on a phone: an odd number of cells would leave the
       last tile alone at the foot, so the last ordinary tile (photo or
       upright clip; a wide one already spans both) takes the whole row. */
    var fillAt = -1;
    if (p.more.reduce(function(n, f){ return n + (isWide(f) ? 2 : 1); }, 0) % 2)
      for (var fi = p.more.length - 1; fi >= 0; fi--) if (!isWide(p.more[fi])) { fillAt = fi; break; }
    /* Three columns on a desktop (a six-track grid, a tile taking two):
       one or two left over would leave the last row short, so the last
       two ordinary tiles widen to half a row each, or with one over the
       last four do, as two pairs. Wide clips count as two. */
    var cellsLg = p.more.reduce(function(n, f){ return n + (isWide(f) ? 2 : 1); }, 0);
    var pairLg = {}, need = [0, 4, 2][cellsLg % 3];
    if (cellsLg > 3) for (var pk = p.more.length - 1; pk >= 0 && need > 0; pk--)
      if (!isWide(p.more[pk])) { pairLg[pk] = 1; need--; }
    var cells = p.more.map(function(f, k){
      var fill = (k === fillAt ? ' proj-more__item--fill-sm' : '') + (pairLg[k] ? ' proj-more__item--pair-lg' : '');
      if (/\.mp4$/i.test(f)){
        var still = vdir + f.replace(/\.mp4$/i, '.webp');
        /* a -wide clip stays landscape and spans two columns */
        var wide = isWide(f);
        return '<figure class="proj-more__item proj-more__item--clip' + (wide ? ' proj-more__item--wide' : '') + fill + '" data-reveal="up">'
          + '<video muted loop playsinline preload="none" width="' + (wide ? 960 : 600) + '" height="' + (wide ? 540 : 800) + '" poster="' + still + '">'
          + '<source src="' + vdir + f + '" type="video/mp4"></video></figure>';
      }
      return '<figure class="proj-more__item' + fill + '" data-reveal="up">'
        + '<img src="' + work(q, f) + '" alt="' + p.title + '" loading="lazy" decoding="async" width="960" height="1200">'
        + '</figure>';
    }).join('');
    var more = document.createElement('section');
    more.className = 'proj-sec proj-more';
    more.innerHTML =
      '<div class="proj-sec__text wrap">'
      + '<p class="label section__kick" data-reveal="up">'
      +   '<span class="proj-sec__num">' + ('0' + (SECTIONS.length + 1)).slice(-2) + '</span>Gallery'
      + '</p></div>'
      + '<div class="proj-more__grid">' + cells + '</div>';
    wireMissing(more);
    fadeIn(more);
    body.appendChild(more);
    wireClips(more);
  }

  /* ---- the live site ------------------------------------------------
     Only where there is one. A case study for a site you cannot open is
     a dead end, and the visitor most likely to click it is the one most
     likely to hire you. rel=noopener because target=_blank without it
     hands the new tab a handle on this one. */
  if (p.url){
    var visit = document.createElement('a');
    visit.className = 'proj-visit';
    visit.href = p.url;
    visit.target = '_blank';
    visit.rel = 'noopener noreferrer';
    visit.setAttribute('data-cursor', 'Open');
    visit.innerHTML = 'Visit site <span class="proj-visit__host">'
      + p.url.replace(/^https?:\/\//, '').replace(/\/$/, '') + '</span>'
      + '<span class="proj-visit__arrow" aria-hidden="true">&#8599;</span>';
    var slot = document.getElementById('projVisit');
    if (slot) slot.appendChild(visit);
  }

  /* ---- the same building --------------------------------------------
     Hotel Centrum, Restaurant Centrum and Utopia Rooftop are not three
     hospitality clients who happen to look alike, they are one address
     in Prizren. The hotel's own site lists the restaurant as its dining
     room and Utopia as the bar on its roof.

     Read as three separate case studies they look like repetition. Said
     out loud they are the opposite: one building the studio has done
     the identity, the photography, the feed and two of the sites for.
     Nobody else's portfolio can show this, because nobody else's
     portfolio has three clients at one address, which is exactly why
     it is worth a band of its own rather than a line in the copy.

     Driven off PROJECTS[].group, so a second cluster costs one word. */
  if (p.group){
    var kin = [];
    PROJECTS.forEach(function(o, oi){ if (o.group === p.group && oi !== q) kin.push([o, oi]); });
    if (kin.length){
      var band = document.createElement('section');
      band.className = 'kin wrap';
      band.innerHTML = '<p class="label kin__kick" data-reveal="up">In the same building</p>'
        + '<ul class="kin__list">' + kin.map(function(pair){
            return '<li><a class="kin__item" href="' + projectHref(pair[1]) + '" data-cursor="Open">'
              + '<img src="' + thumb(pair[1]) + '" alt="" loading="lazy" decoding="async">'
              + '<span class="kin__name">' + pair[0].title + '</span>'
              + '<span class="kin__cat label">' + pair[0].cat.join(' · ') + '</span>'
              + '</a></li>';
          }).join('') + '</ul>';
      wireMissing(band);
      fadeIn(band);
      body.appendChild(band);
    }
  }

  var n = (q + 1) % PROJECTS.length;
  var next = document.getElementById('nextLink');
  next.href = projectHref(n);
  document.getElementById('nextTitle').textContent = PROJECTS[n].title;

  /* no full-screen viewer: photographs stay in the page (initLightbox is
     kept, unused, should it ever be wanted back) */
  initDistort();
  fitHeadlines();
}

/* ==========================================================
   3D POEM ANIMATION: the component's behaviour

   All the React did was scale the fixed 1000x562 box to fit
   narrow viewports; that is the useEffect, reproduced here.

   The text is filled in from here rather than written into the
   markup for one reason: the supplied keyframes end at
   -54000 / -54870 / -55740px, and those numbers are tuned to the
   length of the demo poem. Any copy shorter than ~56,000px of
   nowrap text runs out mid-animation and the faces go blank for
   the rest of the cycle. So the copy is measured and repeated
   until it is longer than the furthest offset. Change the words
   freely, the repeat count follows.

   The component takes poemHTML as a prop, so passing the
   studio's own words is using it as designed, not altering it.
   ========================================================== */
/* ==========================================================
   STUDIO HERO: "RRITU KREATIV / IS ALL YOU NEED"

   The Pong component, ported to this codebase. There is no
   React here, so the useEffect becomes initPongHero() and the
   refs become plain closure variables; the simulation itself,
   pixel type, one ball, four tracking paddles, strike-to-clear, is the component's, unchanged in behaviour.

   WHAT HAD TO CHANGE, and why:

   - The canvas is sized to ITS CONTAINER, not to window.inner*.
     The original fills the viewport and is position:fixed; on a
     site with a nav, a footer and four other pages, that is a
     canvas laid over everything.
   - It CLEARS each frame instead of painting BACKGROUND_COLOR,
     so the page shows through and the type reads as printed on
     the page rather than shown on a black panel over it.
   - devicePixelRatio. The original draws in CSS pixels on an
     unscaled canvas, so every pixel of the type lands soft on a
     phone. The backing store is scaled; the maths stays in CSS px.
   - Spaces are handled on BOTH lines. The original only splits
     its second line on spaces, because its first line is
     "PROMPTING", one word. "RRITU KREATIV" is two, and on the
     original code path the space would have been dropped and the
     words run together.
   - The type is fitted to the frame's HEIGHT as well as its
     width. The original scales to 80% of width only, which in a
     hero band far wider than it is tall runs the two lines off
     the top and bottom.
   - The loop stops when the hero is off-screen and never starts
     under prefers-reduced-motion, where it paints one static
     frame of the intact type instead. An unconditional
     requestAnimationFrame on a page you have scrolled past is a
     flat battery.
   ========================================================== */
var PONG_WORDS = ['RRITU KREATIV', 'IS ALL YOU NEED!'];
var LETTER_SPACING = 1, WORD_SPACING = 3;

/* The component's 5-row font, plus K and V: RRITU KREATIV needs
   both, and neither was in the original map, which only carried
   the letters of its own two lines. */
var PIXEL_MAP = {
  R:[[1,1,1,1],[1,0,0,1],[1,1,1,1],[1,0,1,0],[1,0,0,1]],
  I:[[1,1,1],[0,1,0],[0,1,0],[0,1,0],[1,1,1]],
  T:[[1,1,1,1,1],[0,0,1,0,0],[0,0,1,0,0],[0,0,1,0,0],[0,0,1,0,0]],
  U:[[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,1,1,1]],
  K:[[1,0,0,1],[1,0,1,0],[1,1,0,0],[1,0,1,0],[1,0,0,1]],
  E:[[1,1,1,1],[1,0,0,0],[1,1,1,1],[1,0,0,0],[1,1,1,1]],
  A:[[0,1,1,0],[1,0,0,1],[1,1,1,1],[1,0,0,1],[1,0,0,1]],
  V:[[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1],[0,1,0,1,0],[0,0,1,0,0]],
  S:[[1,1,1,1],[1,0,0,0],[1,1,1,1],[0,0,0,1],[1,1,1,1]],
  L:[[1,0,0,0],[1,0,0,0],[1,0,0,0],[1,0,0,0],[1,1,1,1]],
  Y:[[1,0,0,0,1],[0,1,0,1,0],[0,0,1,0,0],[0,0,1,0,0],[0,0,1,0,0]],
  O:[[1,1,1,1],[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,1,1,1]],
  N:[[1,0,0,0,1],[1,1,0,0,1],[1,0,1,0,1],[1,0,0,1,1],[1,0,0,0,1]],
  D:[[1,1,1,0],[1,0,0,1],[1,0,0,1],[1,0,0,1],[1,1,1,0]],
  /* one column, to match the 1px stroke every other glyph is
     drawn with, a 2px bar would read as a heavier weight than
     the letters beside it */
  '!':[[1],[1],[1],[0],[1]]
};

function initPongHero(){
  var host = document.getElementById('pongHero');
  if (!host) return;
  var canvas = document.getElementById('pongCanvas');
  var ctx = canvas && canvas.getContext && canvas.getContext('2d');
  if (!ctx) return;

  var W = 0, H = 0, dpr = 1;
  var pixels = [], ball = null, paddles = [], raf = 0, visible = true;
  var TRACK = 0.1;                    /* set in build(), see there */

  function letterWidth(ch, px){
    var m = PIXEL_MAP[ch];
    return m ? m[0].length * px : 0;
  }
  /* one path for both lines, spaces included */
  function lineWidth(text, px){
    var w = 0;
    for (var i = 0; i < text.length; i++){
      var ch = text.charAt(i);
      if (ch === ' ') { w += WORD_SPACING * px; continue; }
      if (!PIXEL_MAP[ch]) continue;
      w += letterWidth(ch, px) + LETTER_SPACING * px;
    }
    return w - LETTER_SPACING * px;
  }

  function build(){
    pixels = [];
    var scale = Math.min(W / 1000, H / 1000);
    var big = 8 * scale, small = 4 * scale;

    var wBig = lineWidth(PONG_WORDS[0], big);
    var wSmall = lineWidth(PONG_WORDS[1], small);
    var k = (W * 0.8) / Math.max(wBig, wSmall, 1);
    var pxBig = big * k, pxSmall = small * k;
    /* line + gap + line, checked against the height */
    var stack = 5 * pxBig + 5 * pxBig + 5 * pxSmall;
    if (stack > H * 0.78) { var kh = (H * 0.78) / stack; pxBig *= kh; pxSmall *= kh; }

    var lineBig = 5 * pxBig, lineSmall = 5 * pxSmall, gap = 5 * pxBig;
    var y = (H - (lineBig + gap + lineSmall)) / 2;

    for (var n = 0; n < PONG_WORDS.length; n++){
      var text = PONG_WORDS[n], px = n === 0 ? pxBig : pxSmall;
      var x = (W - lineWidth(text, px)) / 2;
      for (var c = 0; c < text.length; c++){
        var ch = text.charAt(c);
        if (ch === ' ') { x += WORD_SPACING * px; continue; }
        var map = PIXEL_MAP[ch];
        if (!map) continue;
        for (var r = 0; r < map.length; r++){
          for (var q = 0; q < map[r].length; q++){
            if (map[r][q]) pixels.push({ x:x + q * px, y:y + r * px, size:px, hit:false });
          }
        }
        x += (map[0].length + LETTER_SPACING) * px;
      }
      if (n === 0) y += lineBig + gap;
    }

    /* Speed used to be 6 * scale * k, which is derived from the TYPE, not
       from the box the ball has to cover. The type is fitted to 80% of
       the width on every screen, so a phone got a cell a third the size
       of a desktop's and a ball a third as fast, while still having a
       whole hero to sweep. One full pass of the box worked out at 6578
       frames on a phone against 3545 on a desktop, and 9210 on a tall
       phone: the reader was seeing the first fifteen seconds of a rally
       that needed two minutes.

       Tie it to the SHORTER side of the box instead, so the time to cross
       is about the same everywhere. Desktop lands at 10 px per frame,
       near the 11 it had, so the pace nobody complained about is kept. */
    var speed = Math.max(2, Math.min(W, H) / 52);
    /* At that speed the step can exceed a cell, and a ball narrower than
       its own step skips cells between frames and leaves the type moth
       eaten. Never let it be thinner than the ground it covers. */
    ball = { x:W * 0.9, y:H * 0.1, dx:-speed, dy:speed,
             radius:Math.max(2, pxBig / 2, speed * 0.55) };

    var pw = pxBig, pl = 10 * pxBig;
    /* How fast a paddle closes on the ball. It was a flat 0.1, which is a
       lag of roughly speed/rate behind a moving target: about 57px on a
       phone against a paddle only 22px from centre to end, so the paddle
       was permanently further behind than its own length and the ball
       sailed past into the bare wall four times out of five.

       Tie it to speed and paddle length instead, so the lag is always a
       comfortable fraction of the paddle whatever the screen. Capped at
       .5 because a paddle that snaps exactly onto the ball stops reading
       as something playing and starts reading as a rail. */
    TRACK = Math.max(0.1, Math.min(0.5, 3 * speed * Math.SQRT2 / pl));
    paddles = [
      { x:0,          y:H/2 - pl/2, width:pw, height:pl, isVertical:true },
      { x:W - pw,     y:H/2 - pl/2, width:pw, height:pl, isVertical:true },
      { x:W/2 - pl/2, y:0,          width:pl, height:pw, isVertical:false },
      { x:W/2 - pl/2, y:H - pw,     width:pl, height:pw, isVertical:false }
    ];
  }

  function resize(){
    var r = host.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  /* --- collision ------------------------------------------------------
     The component reverses a velocity every frame a collision test is
     true, which is the classic way to make a ball stick. Three separate
     failures came out of it, all fixed here by SETTING a direction and
     separating the ball, rather than negating whatever it had:

     1. PADDLES. The ball advances 0.75 of a paddle's width per frame, so
        it is inside a paddle for two consecutive frames, and the
        paddles track the ball, so they stay on it. Two frames of
        `dx = -dx` cancel out, the ball never leaves, and it vibrates on
        the spot. This is the one you were seeing.
     2. WALLS. A paddle sits flush against each wall, so a ball reaching
        the edge satisfied the wall test AND the paddle test in the same
        frame. Two reversals, net zero, and the ball carried on through
        the edge and off the canvas.
     3. PIXELS. The type is a dense grid and the ball is wider than one
        cell, so it strikes two to four cells in a single frame. Each one
        flipped an axis, so an even number cancelled and the ball passed
        straight through the letter instead of bouncing off it.

     Reflections are now idempotent: hitting the left paddle always sets
     dx positive, never "the opposite of whatever it was". Running the
     test twice cannot undo it. */
  /* Reflections preserve the SIZE of dx and dy exactly, so until now the
     ball kept one slope for its whole life. It starts at 45 degrees, and
     a 45 degree path in a rectangle is a closed billiard: it retraces the
     same handful of diagonals for ever and simply never visits the rest
     of the box. On a phone, where the field is small and the path closes
     quickly, that left the middle of both lines untouched while the edges
     were eaten away.

     So each paddle now returns the ball at a slightly different angle.
     Speed is unchanged, and the signs the bounce just chose are put back
     afterwards so a nudge can never send it back into the paddle it came
     off. The angle is also held about 20 degrees clear of both axes,
     otherwise a shallow return runs flat along a wall and covers nothing. */
  function steer(sx, sy){
    var sp = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy) || 1;
    var a = Math.atan2(ball.dy, ball.dx) + (Math.random() - 0.5) * 0.7;
    var cx = Math.cos(a), cy = Math.sin(a), MIN = 0.35;
    if (Math.abs(cx) < MIN) cx = cx < 0 ? -MIN : MIN;
    if (Math.abs(cy) < MIN) cy = cy < 0 ? -MIN : MIN;
    var n = Math.sqrt(cx * cx + cy * cy);
    var vx = Math.abs(sp * cx / n), vy = Math.abs(sp * cy / n);
    ball.dx = sx ? vx * sx : (ball.dx < 0 ? -vx : vx);
    ball.dy = sy ? vy * sy : (ball.dy < 0 ? -vy : vy);
  }

  function update(){
    ball.x += ball.dx; ball.y += ball.dy;

    /* walls: clamp back inside, then point away from the wall */
    if (ball.y - ball.radius < 0){ ball.y = ball.radius; ball.dy = Math.abs(ball.dy); }
    else if (ball.y + ball.radius > H){ ball.y = H - ball.radius; ball.dy = -Math.abs(ball.dy); }
    if (ball.x - ball.radius < 0){ ball.x = ball.radius; ball.dx = Math.abs(ball.dx); }
    else if (ball.x + ball.radius > W){ ball.x = W - ball.radius; ball.dx = -Math.abs(ball.dx); }

    /* which way the paddles sent it this frame, 0 if none touched it */
    var sx = 0, sy = 0;
    for (var i = 0; i < paddles.length; i++){
      var p = paddles[i];
      if (p.isVertical){
        if (ball.x - ball.radius < p.x + p.width && ball.x + ball.radius > p.x &&
            ball.y > p.y && ball.y < p.y + p.height){
          /* lifted clear of the face it struck, and sent away from it */
          if (p.x < W / 2){ ball.x = p.x + p.width + ball.radius; ball.dx = Math.abs(ball.dx); sx = 1; }
          else { ball.x = p.x - ball.radius; ball.dx = -Math.abs(ball.dx); sx = -1; }
        }
        p.y += (Math.max(0, Math.min(H - p.height, ball.y - p.height / 2)) - p.y) * TRACK;
      } else {
        if (ball.y - ball.radius < p.y + p.height && ball.y + ball.radius > p.y &&
            ball.x > p.x && ball.x < p.x + p.width){
          if (p.y < H / 2){ ball.y = p.y + p.height + ball.radius; ball.dy = Math.abs(ball.dy); sy = 1; }
          else { ball.y = p.y - ball.radius; ball.dy = -Math.abs(ball.dy); sy = -1; }
        }
        p.x += (Math.max(0, Math.min(W - p.width, ball.x - p.width / 2)) - p.x) * TRACK;
      }
    }

    if (sx || sy) steer(sx, sy);

    /* Every cell struck this frame is cleared, but the axis is reversed
       AT MOST ONCE each, so four cells in one frame is still one bounce,
       not four cancelling flips. */
    var flipX = false, flipY = false;
    for (var j = 0; j < pixels.length; j++){
      var px = pixels[j];
      if (!px.hit &&
          ball.x + ball.radius > px.x && ball.x - ball.radius < px.x + px.size &&
          ball.y + ball.radius > px.y && ball.y - ball.radius < px.y + px.size){
        px.hit = true;
        if (Math.abs(ball.x - (px.x + px.size / 2)) > Math.abs(ball.y - (px.y + px.size / 2))) flipX = true;
        else flipY = true;
      }
    }
    if (flipX) ball.dx = -ball.dx;
    if (flipY) ball.dy = -ball.dy;
  }

  function draw(withPlay){
    /* clear, not fill, the page's own colour shows through */
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < pixels.length; i++){
      var p = pixels[i];
      ctx.fillStyle = p.hit ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.94)';
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    if (!withPlay) return;
    ctx.fillStyle = '#ffd400';
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (var k = 0; k < paddles.length; k++){
      var q = paddles[k];
      ctx.fillRect(q.x, q.y, q.width, q.height);
    }
  }

  /* FIXED TIMESTEP.
     This used to call update() once per animation frame, and update()
     moves the ball a whole `speed` per call, so the rally ran at
     whatever the panel refreshes at: 2.4x too fast on a 144Hz desktop,
     4x on a 240Hz one, and the type was cleared before anyone had read
     it. The mark layer had the same bug and was fixed by scaling its
     lerps by dt, but that cure does not work here. Every collision rule
     in update() is written around a step of exactly `speed`: the radius
     is derived from it so the ball can never skip a cell of the type,
     and the paddle and wall reflections assume about one step of
     overlap. A step that changes size frame to frame brings back both
     the tunnelling and the sticky-ball cases the comments above spent
     so long removing.

     So keep the step fixed at 60Hz and let an accumulator decide how
     many steps a frame has earned. 60Hz runs exactly as it always did,
     and every faster panel now matches it. */
  var STEP = 1000 / 60, acc = 0, last = 0;

  function loop(now){
    raf = 0;
    if (!visible) return;
    if (!last) last = now;
    acc += now - last;
    last = now;
    /* Never pay back a long gap all at once. A hidden tab or a stalled
       main thread would otherwise return owing hundreds of steps and
       teleport the ball across the type, clearing it in one frame. */
    if (acc > STEP * 4) acc = STEP * 4;
    while (acc >= STEP){ update(); acc -= STEP; }
    draw(true);
    raf = requestAnimationFrame(loop);
  }

  /* While the hero is on screen the travelling RR mark is held at zero.
     The mark lives behind the page at z-index 5, and this canvas clears
     each frame rather than painting a background, so without this a
     large white mark drifts through the pixel type. Set before the
     reduced-motion return, because the mark moves on scroll whether or
     not this canvas is animating. */
  function heroLive(on){ document.body.classList.toggle('hero-live', !!on); }
  heroLive(true);

  resize();

  if (window.IntersectionObserver){
    new IntersectionObserver(function(es){
      visible = es[0].isIntersecting;
      heroLive(visible);
      /* last=0 so the first frame back measures a fresh dt instead of
         the whole time the hero spent scrolled past */
      if (visible && !raf && !reduce){ last = 0; raf = requestAnimationFrame(loop); }
    }, { rootMargin:'0px' }).observe(host);
  }

  if (reduce){ draw(false); return; }        /* one static frame, no rally */
  raf = requestAnimationFrame(loop);

  var rt = 0;
  window.addEventListener('resize', function(){
    window.clearTimeout(rt);
    rt = window.setTimeout(resize, 150);
  }, { passive:true });
}

/* ==========================================================
   FIT-TO-MEASURE HEADLINES

   Every project title was set at one size, clamp(44px,7.6vw,
   124px), regardless of how long it is. Measured in Poppins on
   a 1440 screen, SELITA filled 24% of the line and RESTAURANT
   CENTRUM filled 89%: a 3.7x spread in the same slot on the
   same page. So the headline was a different size every time
   you opened a project, and the short names read as timid
   rather than as deliberate.

   Fitted instead: the type is sized so the name spans the
   measure, whatever it is. Short names get big, long names get
   smaller, and the page opens on the same confident block of
   type every time, which is the point of a wordmark-sized
   title in the first place.

   Measured on a CANVAS, not in the DOM. The title carries
   data-reveal="words", so by the time this runs its text is cut
   into per-word spans with their own transforms; reading
   scrollWidth off that measures the animation rig, not the
   words. measureText also costs no layout at all, so this can
   run on resize without touching the frame budget.
   ========================================================== */
var fitCtx = null;
function fitHeadlines(){
  var title = document.getElementById('projTitle');
  if (!title) return;
  if (!fitCtx) {
    var cv = document.createElement('canvas');
    fitCtx = cv.getContext && cv.getContext('2d');
    if (!fitCtx) return;                       /* no canvas: keep the clamp */
  }

  function fit(el, fill, cap, hardMax){
    if (!el) return 0;
    var box = el.parentNode;
    var cs = getComputedStyle(box);
    /* The padding is var(--margin). A browser resolves that to px here,
       but anything that hands back the unresolved value gives NaN, and
       NaN silently poisons the whole width, avail becomes NaN, the
       `> 0` test fails, and the headline quietly keeps the old clamp
       with no error to show for it. Treat an unreadable padding as
       zero and still fit. */
    var padL = parseFloat(cs.paddingLeft), padR = parseFloat(cs.paddingRight);
    if (!isFinite(padL)) padL = 0;
    if (!isFinite(padR)) padR = 0;
    var avail = box.clientWidth - padL - padR;
    if (!(avail > 0)) return;
    /* uppercase, because that is what text-transform will render */
    var text = (el.textContent || '').trim().toUpperCase();
    if (!text) return;
    fitCtx.font = '400 100px Poppins, "Helvetica Neue", Helvetica, Arial, sans-serif';
    /* canvas does not apply CSS letter-spacing, and the headline runs at
       -.03em, 3px a character at this measuring size. Left out, every
       title comes back a few percent too small. */
    function widthAt100(str){ return fitCtx.measureText(str).width - str.length * 3; }

    var w = widthAt100(text);
    if (!(w > 0)) return;
    var size = (avail * fill) * 100 / w;

    /* ONE LINE IS NOT ALWAYS THE RIGHT ANSWER. On a phone the measure is
       342px, and holding RESTAURANT CENTRUM to a single line puts it at
       32px, smaller than the body lede beneath it, which is absurd for
       an h1. Below the point where one-lining stops being worth it, size
       to the LONGEST WORD instead and let the name wrap: each line then
       fills the measure properly, and RESTAURANT CENTRUM goes to 57px
       over two lines rather than 32px over one.

       Desktop never reaches this branch, there the whole name fits at a
       size well above the threshold. */
    if (size < 44) {
      var longest = 0, parts = text.split(/\s+/);
      for (var pi = 0; pi < parts.length; pi++) {
        var pw = widthAt100(parts[pi]);
        if (pw > longest) longest = pw;
      }
      if (longest > 0) size = (avail * fill) * 100 / longest;
    }
    /* The cap is what stops a four-letter client turning into a poster:
       tied to viewport width so it scales, floored so a phone still
       gets a headline rather than a caption. */
    size = Math.min(size, Math.max(52, window.innerWidth * 0.17 * (cap || 1)));
    if (hardMax) size = Math.min(size, hardMax);
    /* The floor is applied LAST, so it outranks hardMax. On a phone
       INKFECTION TATTO fits at 46px and 70% of that is 32, below what
       a heading should ever be. It lands at 34 and reads at 74% of the
       title rather than 70%, which is still plainly subordinate.
       Readability wins over the ratio; that is the intended order. */
    size = Math.max(size, 34);
    el.style.fontSize = size.toFixed(1) + 'px';
    return size;
  }

  var titleSize = fit(title, 1, 1);
  /* The next-project title rhymes with it but must stay subordinate, and
     a share of the measure is NOT enough to guarantee that: fitted on
     its own, a short next name reaches its cap while a long current
     title fits small, and the page you are leaving ends up shouting
     quieter than the one you might go to. BAUVISION SANIERUNG fitted to
     138px with SELITA next to it at 152px. So the next title is bound
     to a share of whatever the title above it actually came out at,
     not to a share of the column. */
  fit(document.getElementById('nextTitle'), 0.62, 0.62, titleSize * 0.7);

  if (!fitHeadlines.wired) {
    fitHeadlines.wired = 1;
    /* The first pass can land before Poppins does, and it would then be
       measuring Arial, which is wider, so the title would come out too
       small and stay there. Re-fit once the real face is in. */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHeadlines);
    var rt = 0;
    window.addEventListener('resize', function(){
      window.clearTimeout(rt);
      rt = window.setTimeout(fitHeadlines, 140);
    }, { passive:true });
  }
}

/* ==========================================================
   LIGHTBOX: the photographs at full size.

   The case-study images were capped at whatever the layout
   gave them, and the offset slot is 7 of 12 columns: a print
   was being shown at just over half the screen on the page
   that exists to show the work. Clicking one now fills the
   viewport.

   One overlay and ONE <img>, reused, not one node per photo.
   A project page carries five images; a gallery of five hidden
   full-size copies is five downloads nobody asked for.
   ========================================================== */
function initLightbox(){
  /* the hero and the chapter photographs; the gallery at the foot
     (.proj-more) is browsed in place and does not open full screen */
  var shots = $$('#projHero, #projBody .proj-sec:not(.proj-more) img');
  if (!shots.length) return;

  var box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Image viewer');
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML =
      '<div class="lightbox__scrim"></div>'
    + '<figure class="lightbox__stage"><img alt=""></figure>'
    + '<button class="lightbox__close" type="button">Close</button>'
    + '<button class="lightbox__nav lightbox__nav--prev" type="button" aria-label="Previous image">&#8592;</button>'
    + '<button class="lightbox__nav lightbox__nav--next" type="button" aria-label="Next image">&#8594;</button>'
    + '<p class="lightbox__count label" aria-live="polite"></p>';
  document.body.appendChild(box);

  var img   = box.querySelector('.lightbox__stage img');
  var count = box.querySelector('.lightbox__count');
  var at = -1, opener = null;

  /* currentSrc, not src: an image that fell down the fallback ladder to
     picsum is showing something other than what its src says, and the
     lightbox has to open what is actually on the page. */
  function srcOf(el){ return el.currentSrc || el.src; }

  function show(i){
    at = (i % shots.length + shots.length) % shots.length;
    img.src = srcOf(shots[at]);
    img.alt = shots[at].alt || '';
    count.textContent = (at + 1) + ' / ' + shots.length;
    /* Warm the neighbours. Paging is the whole point of the control, so
       the next one should already be decoded when it is asked for. */
    [at + 1, at - 1].forEach(function(k){
      var s = shots[(k % shots.length + shots.length) % shots.length];
      if (s !== shots[at]) { var pre = new Image(); pre.src = srcOf(s); }
    });
  }
  function open(i){
    opener = document.activeElement;
    show(i);
    box.classList.add('is-open');
    box.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lightbox-open');
    box.querySelector('.lightbox__close').focus();
  }
  function close(){
    box.classList.remove('is-open');
    box.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lightbox-open');
    /* Send focus back where it came from, or a keyboard user lands at
       the top of the document every time they close an image. */
    if (opener && opener.focus) opener.focus();
    opener = null;
  }

  shots.forEach(function(el, i){
    el.setAttribute('data-cursor', 'Expand');
    el.addEventListener('click', function(){ open(i); });
  });
  box.querySelector('.lightbox__scrim').addEventListener('click', close);
  box.querySelector('.lightbox__close').addEventListener('click', close);

  /* An image left open when you navigate away comes back open: the
     bfcache restores this page exactly as it was, and nothing re-runs to
     shut it. The buttons would still work, but arriving back at a
     full-screen photograph you did not ask for is not the page anyone
     pressed Back for. Same reasoning as the homepage's stale card. */
  window.addEventListener('pageshow', function(){
    if (box.classList.contains('is-open')) close();
  });
  box.querySelector('.lightbox__nav--prev').addEventListener('click', function(){ show(at - 1); });
  box.querySelector('.lightbox__nav--next').addEventListener('click', function(){ show(at + 1); });

  document.addEventListener('keydown', function(e){
    if (!box.classList.contains('is-open')) return;
    if (e.key === 'Escape')     { close(); }
    else if (e.key === 'ArrowRight') { show(at + 1); }
    else if (e.key === 'ArrowLeft')  { show(at - 1); }
    else return;
    e.preventDefault();
  });

  /* Swipe, because the side buttons are hidden on a phone, there is no
     room for them beside a full-width image. Horizontal intent only, so
     a scroll that starts on the picture is not read as a page. */
  var tx = 0, ty = 0;
  box.addEventListener('touchstart', function(e){
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive:true });
  box.addEventListener('touchend', function(e){
    var dx = e.changedTouches[0].clientX - tx;
    var dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) show(at - (dx > 0 ? 1 : -1));
  }, { passive:true });
}

/* ==========================================================
   PAPER WAVE: the project photographs, redrawn on WebGL
   K95's project pages give every photograph the same effect:
   scroll, and the prints bulge and sink in soft bands as they
   slide past, like paper lifting off a table, and lie flat again
   the moment you stop. Read out of their build (the app chunk's
   "distort canvas" and its shared-wave shader, itself a port of
   mooh.dev's image material), and rebuilt here without the 3D
   library they load for it.

   How it works, as theirs does: one transparent canvas over the
   page, one sheet per photograph laid exactly over its <img>
   every frame, and the <img> set to opacity 0 underneath. The
   <img> stays in the page: it still holds the layout, still
   takes the click that opens the lightbox, and still carries the
   custom cursor's "zoom". Opacity rather than visibility for
   exactly that reason; visibility:hidden stops the clicks.

   The movement. Each vertex is pushed toward the viewer by
     sin(y * 0.0055 + t * 0.8) * speed * 7.5 px
   where y is its height on the SCREEN, not on the photo, so the
   crests stay put and the page slides through them. speed is
   the scroll's, smoothed and always positive, 0 at rest and 5 at
   a fast flick, so the whole thing only exists while you move.
   At 5 that is 37px of depth, seen from a camera 50 degrees wide:
   a few percent of bulge, enough to bend a straight edge. On top,
   theirs too, a whisper of colour split and a faint violet on the
   crests, both scaled by the same speed.

   Desktop only, as theirs is: they switch it off for touch, and
   a phone would pay a second full-screen canvas for an effect
   that only reads under a wheel. Off for reduced motion. And off
   entirely, photographs untouched, if WebGL is not there or goes
   away.
   ========================================================== */
function initDistort(){
  if (!document.getElementById('projHero')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) { initDistortTouch(); return; }

  var cv = document.createElement('canvas');
  cv.className = 'distort-canvas';
  cv.setAttribute('aria-hidden', 'true');
  var gl = cv.getContext('webgl', { alpha:true, antialias:true, premultipliedAlpha:true });
  if (!gl) return;
  document.body.appendChild(cv);

  var VS =
      'attribute vec2 aPos;'
    + 'uniform vec4 uRect;'                 /* left, top, width, height, CSS px */
    + 'uniform vec2 uView;'
    + 'uniform float uDist, uVel, uTime;'
    + 'varying vec2 vUv; varying float vWave;'
    + 'void main(){'
    + '  vec2 p = uRect.xy + aPos * uRect.zw;'
    + '  float s = sin((uView.y * 0.5 - p.y) * 0.0055 + uTime * 0.8);'
    + '  float z = s * uVel * 7.5;'
    + '  vWave = s * uVel * 0.1;'
    + '  vec2 q = (p - uView * 0.5) * (uDist / (uDist - z)) + uView * 0.5;'
    + '  gl_Position = vec4(q.x / uView.x * 2.0 - 1.0, 1.0 - q.y / uView.y * 2.0, 0.0, 1.0);'
    + '  vUv = aPos;'
    + '}';
  var FS =
      /* highp, not mediump: uVel is declared in both shaders, and GLSL
         refuses to link a uniform whose precision differs between them
         (the vertex shader's default is highp). With mediump here the
         program never linked and the effect quietly stood down. */
      'precision highp float;'
    + 'uniform sampler2D uTex;'
    + 'uniform float uVel, uBox, uImg, uAlpha;'  /* aspect of the box and of the photo */
    + 'varying vec2 vUv; varying float vWave;'
    /* object-fit: cover, done in the lookup so a resize never
       needs a new texture */
    + 'vec2 cover(vec2 uv){'
    + '  if (uBox > uImg) uv.y = 0.5 + (uv.y - 0.5) * (uImg / uBox);'
    + '  else uv.x = 0.5 + (uv.x - 0.5) * (uBox / uImg);'
    + '  return uv;'
    + '}'
    + 'void main(){'
    + '  vec2 uv = vUv;'
    + '  float rv = uVel * 0.015;'
    + '  uv.y += sin(uv.x * 10.0) * rv * 0.05;'
    + '  float sh = rv * 0.02;'
    + '  float r = texture2D(uTex, cover(uv + vec2(sh, 0.0))).r;'
    + '  float g = texture2D(uTex, cover(uv)).g;'
    + '  float b = texture2D(uTex, cover(uv - vec2(sh, 0.0))).b;'
    + '  vec3 c = vec3(r, g, b) + vWave * 0.1 * vec3(0.2, 0.0, 0.3);'
    + '  gl_FragColor = vec4(c * uAlpha, uAlpha);'
    + '}';

  function shader(type, src){
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  }
  var vs = shader(gl.VERTEX_SHADER, VS), fs = shader(gl.FRAGMENT_SHADER, FS);
  var prog = gl.createProgram();
  if (!vs || !fs) { cv.remove(); return; }
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.remove(); return; }
  gl.useProgram(prog);

  /* The sheet: K95's 24 x 48. More rows than columns, since the wave
     runs down the screen and the rows are what have to follow it. */
  var SX = 24, SY = 48, verts = [], idx = [];
  for (var j = 0; j <= SY; j++) for (var i = 0; i <= SX; i++) verts.push(i / SX, j / SY);
  for (var j2 = 0; j2 < SY; j2++) for (var i2 = 0; i2 < SX; i2++) {
    var a = j2 * (SX + 1) + i2, b = a + 1, c = a + SX + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  var aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  var nIdx = idx.length;

  var U = {};
  ['uRect', 'uView', 'uDist', 'uVel', 'uTime', 'uTex', 'uBox', 'uImg', 'uAlpha'].forEach(function(k){
    U[k] = gl.getUniformLocation(prog, k);
  });
  gl.uniform1i(U.uTex, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);           /* premultiplied */

  /* ---- sizing ------------------------------------------------------ */
  var DPR = 1, VW = 0, VH = 0;
  function size(){
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    VW = window.innerWidth; VH = window.innerHeight;
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.uView, VW, VH);
    /* K95's camera: 50 degrees, standing where one unit is one pixel */
    gl.uniform1f(U.uDist, VH / (2 * Math.tan(25 * Math.PI / 180)));
    dirty = true;
  }

  /* ---- the photographs ---------------------------------------------- */
  var items = [];
  [].forEach.call(document.querySelectorAll('#projHero, #projBody .proj-sec img, #projBody .kin__item img'), function(img){
    items.push({ img:img, tex:null, w:0, taken:false, pending:false, solid:false, alpha:0,
                 fade0:1, fadeT:0, clip:img.closest('.kin__item'), last:'' });
  });

  /* uploads are the one heavy step, so they wait for the browser to be
     idle; Safari has no requestIdleCallback, a short timeout stands in */
  var idle = window.requestIdleCallback
    ? function(fn){ window.requestIdleCallback(fn, { timeout:400 }); }
    : function(fn){ window.setTimeout(fn, 60); };

  /* Uploaded at the size it is shown, not the size of the file. A 2800px
     case-study photograph drawn 1200px wide would be minified 2.3x by a
     plain linear lookup, which skips texels and shimmers on every fine
     edge; the browser's own high-quality downscale into a 2D canvas first
     keeps the WebGL copy looking like the <img> it replaces. Redone if a
     resize grows the photograph by more than 15%. */
  function upload(it, rect){
    var im = it.img, want = Math.min(im.naturalWidth, Math.round(rect.width * DPR * 1.1));
    if (!want) return false;
    var src = im;
    if (want < im.naturalWidth * 0.9) {
      var c2 = document.createElement('canvas');
      c2.width = want; c2.height = Math.max(1, Math.round(want * im.naturalHeight / im.naturalWidth));
      var x2 = c2.getContext('2d');
      x2.imageSmoothingQuality = 'high';
      x2.drawImage(im, 0, 0, c2.width, c2.height);
      src = c2;
    }
    var tex = it.tex || gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    } catch (e) { return false; }                          /* a cross-origin fallback */
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    it.tex = tex; it.w = want; it.ar = im.naturalWidth / im.naturalHeight;
    return true;
  }

  /* how visible a photograph's surroundings are: the product of its
     ancestors' opacity, since each figure fades in on its reveal */
  function shown(el){
    var o = 1;
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      o *= +getComputedStyle(n).opacity;
      if (o < 0.999) return o;
    }
    return o;
  }

  function release(){
    items.forEach(function(it){ it.img.classList.remove('gl-hidden'); });
    cancelAnimationFrame(raf); raf = 0;
    cv.remove();
  }
  cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); release(); });

  /* ---- scroll speed, K95's numbers in seconds ---------------------------
     theirs: kick = |velocity * .25| clamped at 5 on every scroll event,
     decaying .965 a frame, followed at .09 a frame. Per second that is
     2.14 and 5.66, so a 120Hz screen moves exactly as a 60Hz one. */
  var kick = 0, vel = 0, lastY = window.scrollY, lastT = 0, t0 = performance.now();
  var raf = 0, dirty = true;

  function frame(now){
    raf = requestAnimationFrame(frame);
    var dt = lastT ? Math.min((now - lastT) / 1000, 0.1) : 1 / 60;
    lastT = now;
    var y = window.scrollY, dy = y - lastY;
    lastY = y;
    if (Math.abs(dy) > VH) dy = 0;                          /* a jump, not a scroll */
    if (dy) kick = Math.min(5, Math.abs(dy / (dt * 60)) * 0.25);
    vel += (kick - vel) * (1 - Math.exp(-5.66 * dt));
    kick *= Math.exp(-2.14 * dt);
    if (vel < 1e-3 && kick < 1e-3) vel = kick = 0;

    var any = false;
    var rects = items.map(function(it){
      var r = it.img.getBoundingClientRect();
      var onScreen = r.bottom > -VH * 0.25 && r.top < VH * 1.25 && r.width > 0;
      /* TAKEN OVER EARLY. First this waited for the photograph to be on
         screen, fully faded in, and the page still, so the swap could
         not be seen; which meant that on an ordinary scroll down the
         page, nothing was ever still in time and no photograph ever
         waved. Now the sheet is made as soon as the file has loaded,
         in idle time, usually well before it comes into view (the
         lazy loader fetches a screen or two ahead), and the sheet does
         the fading itself: the figure's reveal through shown(), and
         the photograph's own .7s load fade picked up at whatever point
         it had reached. The swap happens while it is invisible or out
         of sight, so there is still nothing to see. */
      if (!it.taken && !it.pending && it.img.complete && it.img.naturalWidth && r.width > 0) {
        it.pending = true;
        idle(function(){
          it.pending = false;
          var from = +getComputedStyle(it.img).opacity;
          if (!upload(it, it.img.getBoundingClientRect())) return;
          it.taken = true;
          it.fade0 = from; it.fadeT = performance.now();
          it.img.classList.add('gl-hidden');
          dirty = true;
        });
      }
      if (it.taken && !it.solid) {
        /* the load fade, .7s in the stylesheet, eased out */
        var ft = Math.min(1, (now - it.fadeT) / (700 * Math.max(0.05, 1 - it.fade0)));
        var fade = it.fade0 + (1 - it.fade0) * (1 - Math.pow(1 - ft, 3));
        it.alpha = fade * shown(it.img.parentElement);
        if (it.alpha >= 0.999) { it.alpha = 1; it.solid = true; }
      }
      if (it.taken && r.width * DPR > it.w * 1.15 && it.w < it.img.naturalWidth) upload(it, r);
      var key = r.left.toFixed(1) + ',' + r.top.toFixed(1) + ',' + r.width.toFixed(1) + ',' + r.height.toFixed(1)
        + ',' + (it.alpha || 0).toFixed(3);
      if (key !== it.last) { it.last = key; dirty = true; }
      if (it.taken && onScreen && it.alpha > 0) any = true;
      return r;
    });
    if (!dirty && !vel) return;                             /* nothing has moved */
    dirty = false;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!any) return;
    gl.uniform1f(U.uVel, vel);
    gl.uniform1f(U.uTime, (now - t0) / 1000);
    items.forEach(function(it, k){
      var r = rects[k];
      if (!it.taken || !(it.alpha > 0) || r.bottom < -VH * 0.25 || r.top > VH * 1.25) return;
      /* the thumbnails zoom on hover inside a clipping frame, and the
         sheet has to be cut to the same frame */
      if (it.clip) {
        var cr = it.clip.getBoundingClientRect();
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(Math.round(cr.left * DPR), Math.round((VH - cr.bottom) * DPR),
                   Math.round(cr.width * DPR), Math.round(cr.height * DPR));
      }
      gl.bindTexture(gl.TEXTURE_2D, it.tex);
      gl.uniform4f(U.uRect, r.left, r.top, r.width, r.height);
      gl.uniform1f(U.uBox, r.width / Math.max(r.height, 1));
      gl.uniform1f(U.uImg, it.ar);
      gl.uniform1f(U.uAlpha, it.alpha);
      gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
      if (it.clip) gl.disable(gl.SCISSOR_TEST);
    });
  }

  size();
  var rt = 0;
  window.addEventListener('resize', function(){
    clearTimeout(rt);
    rt = setTimeout(size, 120);
  }, { passive:true });
  raf = requestAnimationFrame(frame);
}

/* PAPER WAVE ON A PHONE. The WebGL version redraws the photographs on a
   fixed canvas every frame, and on iOS the page scrolls on its own thread
   while that canvas is redrawn on the main one, so the photographs would
   trail the text they sit between. K95 simply switch it off on touch.
   Here each photograph bends itself instead: the same wave, the same
   scroll speed, applied as a transform on the <img>, which the browser
   moves with the page, so it can never come adrift. A photograph leans
   toward or away from you by where it sits on the screen,
     sin(y * 0.0055 + t * 0.8) * speed
   so a column of them ripples as it slides past, and all of it lies
   flat the moment the scroll stops. */
function initDistortTouch(){
  var imgs = [].slice.call(document.querySelectorAll('#projHero, #projBody .proj-sec img'));
  if (!imgs.length) return;
  var kick = 0, vel = 0, lastY = window.scrollY, lastT = 0, t0 = performance.now(), raf = 0, flat = true;
  function frame(now){
    var dt = lastT ? Math.min((now - lastT) / 1000, 0.1) : 1 / 60;
    lastT = now;
    var y = window.scrollY, dy = y - lastY;
    lastY = y;
    var vh = window.innerHeight;
    if (Math.abs(dy) > vh) dy = 0;
    if (dy) kick = Math.min(5, Math.abs(dy / (dt * 60)) * 0.25);
    vel += (kick - vel) * (1 - Math.exp(-5.66 * dt));
    kick *= Math.exp(-2.14 * dt);
    if (vel < 2e-3 && kick < 2e-3) vel = kick = 0;
    var t = (now - t0) / 1000;
    if (vel || !flat) {
      imgs.forEach(function(im){
        if (!vel) { im.style.transform = ''; return; }
        var r = im.getBoundingClientRect();
        if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) return;
        var s = Math.sin((vh * 0.5 - (r.top + r.height / 2)) * 0.0055 + t * 0.8);
        /* at full speed: 9 degrees of lean and a 2.5% swell, a sheet of
           paper lifting, not a panel swinging (7 and 2% read a touch shy
           on the phone) */
        var deg = s * vel * 1.8, sc = 1 + Math.abs(s) * vel * 0.005;
        im.style.transform = 'perspective(900px) rotateX(' + deg.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
      });
      flat = !vel;
    }
    raf = (vel || kick) ? requestAnimationFrame(frame) : 0;
    if (!raf) lastT = 0;
  }
  window.addEventListener('scroll', function(){
    if (!raf) raf = requestAnimationFrame(frame);
  }, { passive:true });
}

/* ==========================================================
   STUDIO: the mark, extruded, turning on scroll
   CSS has no solid geometry, so the depth is the same trick the
   homepage uses: one flat copy of the glyph per slice, stacked
   along Z. Under about a pixel apart they read as one object,
   and the slices are the side walls you see as it turns.
   ========================================================== */
function initSiteMark(){
  if (reduce) return;

  var layer = document.createElement('div');
  layer.className = 'mark-layer';
  layer.setAttribute('aria-hidden', 'true');
  var mark = document.createElement('div');
  mark.className = 'mark-layer__mark';
  layer.appendChild(mark);
  document.body.appendChild(layer);

  /* Ramer-Douglas-Peucker, the same pass mark-gl.js runs before it
     extrudes the homepage mark, for a different reason. The trace has
     small stair-steps along its straight runs, a few units up then a few
     along. The homepage needs them gone because its bevel turns each one
     into a ridge; here there is no bevel, but there are fifty-one copies
     of the outline stacked in depth and every step is repeated down all
     of them, so a run that should read as one clean edge reads as a
     chewed one. That raggedness is most of what keeps this looking
     drawn rather than machined. Every point within 2.2 units of the line
     through its neighbours goes, and 2.2 out of 1000 is a quarter of a
     percent of the width, so nothing you can see moves; the real corners
     sit far further off any line and stay sharp. */
  function rdp(pts, eps){
    var keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    var stack = [[0, pts.length - 1]];
    while (stack.length){
      var seg = stack.pop(), a = seg[0], b = seg[1], A = pts[a], B = pts[b];
      var dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy) || 1;
      var far = -1, best = eps;
      for (var i = a + 1; i < b; i++){
        var off = Math.abs(dy * (pts[i][0] - A[0]) - dx * (pts[i][1] - A[1])) / len;
        if (off > best){ best = off; far = i; }
      }
      if (far > 0){ keep[far] = 1; stack.push([a, far], [far, b]); }
    }
    return pts.filter(function(p, i){ return keep[i]; });
  }
  /* MARK_D is straight segments only: "M x,y x,y ... Z" per piece. */
  function simplifyMark(d){
    return d.split(/M/i).map(function(s){ return s.replace(/Z/gi, '').trim(); })
      .filter(Boolean).map(function(s){
        var n = s.split(/[\s,]+/).map(Number), pts = [];
        for (var i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
        if (pts.length >= 4) {
          /* Tolerance scaled to the piece rather than flat. Across a
             letterform 2.2 units is a third of a percent and only ever
             eats stair-steps, but the counters punched through them are a
             seventh the size, and there the same 2.2 cuts the corners off
             a circle and leaves it visibly faceted. */
          var xs = [], ys = [];
          for (var k = 0; k < pts.length; k++){ xs.push(pts[k][0]); ys.push(pts[k][1]); }
          var diag = Math.hypot(Math.max.apply(null, xs) - Math.min.apply(null, xs),
                                Math.max.apply(null, ys) - Math.min.apply(null, ys));
          pts = rdp(pts, Math.max(0.6, Math.min(2.4, diag * 0.0035)));
        }
        return 'M' + pts.map(function(p){ return p[0] + ',' + p[1]; }).join(' ') + 'Z';
      }).join('');
  }

  /* one shared <defs>: 38 copies of a path this long is a lot of DOM,
     so every slice is a <use> of a single definition */
  if (!document.getElementById('rrMarkDefs')){
    var defs = document.createElement('div');
    defs.id = 'rrMarkDefs';
    defs.setAttribute('aria-hidden', 'true');
    defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    defs.innerHTML =
      '<svg width="0" height="0"><defs>'
      /* Chrome is a mirror, so the face is really a reflection: bright sky
         on top, a hard horizon across the middle, dark ground below, then
         a second sky glint. A smooth ramp just looks like grey fill. */
      /* The horizon stays hard, that is the whole read. What it gains is
         structure in the long runs either side of it, which were flat
         enough to pass for grey paint, and a stop a half percent off the
         horizon on each side: at the sizes this paints, a step between
         two stops 4% apart aliases into a visible stair, and a hair of
         ramp kills that without softening the line. Cool above, warm
         below, because the sky a mirror shows is cool and the ground
         bounce is not. */
      /* Range is the whole thing. The ground band used to bottom out at
         #414659, a mid slate, and a mirror whose darkest reflection is a
         mid slate is a grey plastic: there is nothing for the bright
         side to be bright against. It now goes to near black under the
         horizon and stays blown out above it, so the face carries the
         full span from paper white to almost nothing, which is the one
         property polished metal has that paint does not. */
      + '<linearGradient id="rrChrome" x1="0" y1="0" x2=".28" y2="1">'
      +   '<stop offset="0%" stop-color="#ffffff"/>'
      +   '<stop offset="10%" stop-color="#f6f9ff"/>'
      +   '<stop offset="20%" stop-color="#dfe6f5"/>'
      +   '<stop offset="31%" stop-color="#aab4cc"/>'
      +   '<stop offset="40%" stop-color="#79829c"/>'
      +   '<stop offset="46%" stop-color="#3c4356"/>'
      +   '<stop offset="48.8%" stop-color="#1b1f2b"/>'
      +   '<stop offset="50%" stop-color="#101319"/>'
      +   '<stop offset="51.4%" stop-color="#2e3446"/>'
      +   '<stop offset="55%" stop-color="#9fa8bf"/>'
      +   '<stop offset="60%" stop-color="#dde2ee"/>'
      +   '<stop offset="66%" stop-color="#ffffff"/>'
      +   '<stop offset="74%" stop-color="#f0f1f0"/>'
      +   '<stop offset="84%" stop-color="#cfc9be"/>'
      +   '<stop offset="93%" stop-color="#9aa0b2"/>'
      +   '<stop offset="100%" stop-color="#6f7689"/>'
      + '</linearGradient>'
      /* A second reflection, laid over the first and slid at its own
         rate. One band moving across a surface is a gradient; two
         moving at different speeds is parallax, and parallax is the
         thing the eye uses to decide it is looking at a reflection
         rather than at paint. Nearly all transparent, so it reads as a
         highlight passing over the face and not as a stripe on it. */
      + '<linearGradient id="rrSpec" x1="0" y1="0" x2="1" y2=".35">'
      +   '<stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>'
      +   '<stop offset="38%" stop-color="#ffffff" stop-opacity="0"/>'
      +   '<stop offset="45%" stop-color="#ffffff" stop-opacity=".34"/>'
      +   '<stop offset="50%" stop-color="#ffffff" stop-opacity=".60"/>'
      +   '<stop offset="55%" stop-color="#ffffff" stop-opacity=".30"/>'
      +   '<stop offset="62%" stop-color="#ffffff" stop-opacity="0"/>'
      +   '<stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>'
      + '</linearGradient>'
      + '<path id="rrMarkStudio" fill-rule="evenodd" d="' + simplifyMark(MARK_D) + '"/>'
      + '</defs></svg>';
    document.body.appendChild(defs);
  }

  var ASPECT = 516.06 / 1000;
  /* The extruded wall, in chrome rather than a fade to black. A monotonic
     falloff is what makes faux-3D type read as dark plastic: real polished
     metal mirrors its surroundings, so the wall runs bright / shadow /
     bright again down its depth. The darks take a little of the page
     purple, the way a mirror takes the colour of the room. */
  function shade(t){
    /* Symmetric, so the mark is lit from both faces and does not go dark
       for half of every rotation. sin(pi*t), not the triangle 1-|2t-1|
       this used to use: a triangle peaks in a corner, so the wall's
       shading had a crease straight down the middle of the extrusion,
       one hard line reading as a join between two slabs. sin flattens
       out at the peak, so the bright band arrives and leaves smoothly
       and the wall reads as a single curved surface. */
    var d = Math.sin(Math.PI * t);           /* 0 at either face, 1 mid-depth */
    /* Bright rim, a shadow band a third of the way in, lifting to a
       second highlight near mid-depth. Same shape as before, retuned so
       it no longer runs into the clamps: the old curve pinned at 1 for
       the first and last few slices, which left a flat white band
       hugging each face where there should be a falling edge. */
    var v = 0.68 - 0.34 * d + 0.24 * Math.cos(d * Math.PI * 2.2);
    v = Math.max(0.22, Math.min(1, v));
    var k = (1 - v) * 0.45;                 /* environment tint, darks only */
    return 'rgb(' + Math.round(236 * v * (1 - k) + 67 * k) + ','
                  + Math.round(240 * v * (1 - k) + 27 * k) + ','
                  + Math.round(250 * v * (1 - k) + 77 * k) + ')';
  }

  var builtW = -1;
  function build(){
    /* Turned edge-on the silhouette sweeps far wider than the flat face,
       so a mark sized to look right head-on leaves the frame mid-turn.
       Smaller than a section centrepiece, too: this one is over the copy
       for the whole page, not just one moment. */
    var w = Math.min(window.innerWidth * 0.28, 340);
    /* A phone fires resize every time the address bar shows or hides,
       which does not change the width. Rebuilding tens of slices for it,
       mid-scroll, was a hitch for nothing. */
    if (Math.abs(w - builtW) < 0.5) return;
    builtW = w;
    var h = w * ASPECT;
    var depth = w * 0.17;
    /* One slice per ~1.6px of depth, not a flat count, so the smoothness
       holds at every viewport width instead of depending on how big the
       mark happens to be. What sets the step is the wall's shading:
       shade() is sampled once per slice, so a coarse step quantises the
       gradient down the extrusion into bands you can count. At the
       swing's widest the wall projects about 52px across, so this puts
       roughly 1.4px between bands, which is under the threshold.
       It used to be 1.15px, to keep the slices overlapping when the mark
       turned edge-on; it no longer goes there, so those layers were
       being paid for a view that never happens. */
    var layers = Math.round(depth / 1.6) + 1;
    layers = window.innerWidth < 700
      ? Math.max(14, Math.min(20, layers))
      : Math.max(24, Math.min(40, layers));
    var step = depth / (layers - 1);
    var html = '';
    for (var i = 0; i < layers; i++){
      var t = i / (layers - 1);
      html += '<div class="mark-slice" style="width:' + w + 'px;height:' + h
        + 'px;margin-left:' + (-w / 2) + 'px;margin-top:' + (-h / 2)
        + 'px;transform:translateZ(' + (depth / 2 - i * step).toFixed(2) + 'px)">'
        + '<svg viewBox="0 0 1000 516.06">'
        + ((i === 0 || i === layers - 1)
            ? '<use href="#rrMarkStudio" fill="url(#rrChrome)"/>'
              + '<use href="#rrMarkStudio" fill="url(#rrSpec)"/>'   /* the travelling highlight, faces only */
            : '<use href="#rrMarkStudio" fill="' + shade(t) + '"/>')
        + '</svg></div>';
    }
    mark.innerHTML = html;
  }
  build();

  /* ---- where it sits, down the length of the page ------------------
     Waypoints in viewport fractions, so the object crosses the frame
     rather than hanging in one spot. Placed to stay off the reading
     column where the page is text-dense (it is opaque and in front of
     everything) and to come forward at the section breaks. -------- */
  var WAY = [
    { p:0.00, x:0.78, y:0.62, s:1.00 },   /* hero, right of the headline  */
    { p:0.18, x:0.20, y:0.34, s:0.64 },   /* above the reading column      */
    { p:0.36, x:0.52, y:0.26, s:0.92 },   /* over the display heading      */
    { p:0.55, x:0.86, y:0.58, s:0.56 },   /* out to the right margin       */
    { p:0.74, x:0.16, y:0.32, s:0.58 },   /* and the left                  */
    { p:0.90, x:0.84, y:0.62, s:0.62 },
    { p:1.00, x:0.56, y:0.44, s:0.90 }    /* footer, room to be big again */
  ];
  /* Hermite through the waypoints, not straight lines between them.

     This used to lerp each pair and run the result through a smoothstep,
     with a comment claiming that removed the corners at the joins. It
     did the opposite. Smoothstep's derivative is zero at BOTH ends, so
     applying it per segment drove the mark's speed to nothing at every
     waypoint, measured at 7% of cruising at all five interior ones. It
     surged and stalled five times down the page, and that stop-start is
     what read as unsmooth.

     Finite-difference tangents give a curve that passes through the
     same points with continuous, non-zero speed. The tangents are
     divided by the p-gap they span because the waypoints are NOT evenly
     spaced (0, .18, .36, .55, .74, .90, 1), skip that and the long
     segments get overdriven and the curve loops.

     It still eases where the path genuinely doubles back: the mark
     zigzags right-left-right, so at a horizontal extreme the neighbours
     on either side sit almost on top of each other, the tangent there
     is small, and it turns rather than corners. That slowing is the
     shape of the path, not a defect, the difference is that it now
     happens only where there is a turn, instead of everywhere. */
  function tangent(k, key){
    var n = WAY.length;
    if (k <= 0)     return (WAY[1][key] - WAY[0][key]) / (WAY[1].p - WAY[0].p);
    if (k >= n - 1) return (WAY[n-1][key] - WAY[n-2][key]) / (WAY[n-1].p - WAY[n-2].p);
    return (WAY[k+1][key] - WAY[k-1][key]) / (WAY[k+1].p - WAY[k-1].p);
  }
  function sample(p){
    var i = 0;
    while (i < WAY.length - 2 && p > WAY[i + 1].p) i++;
    var A = WAY[i], B = WAY[i + 1];
    var h = B.p - A.p, t = h > 0 ? (p - A.p) / h : 0;
    var t2 = t * t, t3 = t2 * t;
    var h00 = 2*t3 - 3*t2 + 1, h10 = t3 - 2*t2 + t,
        h01 = -2*t3 + 3*t2,    h11 = t3 - t2;
    function at(key){
      return h00 * A[key] + h10 * h * tangent(i, key)
           + h01 * B[key] + h11 * h * tangent(i + 1, key);
    }
    return { x:at('x'), y:at('y'), s:at('s') };
  }

  /* scrollHeight is a layout read. Asking for it inside the frame loop
     forces the browser to flush layout on every single frame, on pages
     that are mostly text, measured or not, that is the wrong place for
     it. Cached, and refreshed only when something can actually have
     changed the height. */
  var docMax = 0;
  function measureDoc(){
    docMax = document.documentElement.scrollHeight - window.innerHeight;
  }
  measureDoc();
  window.addEventListener('load', measureDoc);
  if (window.ResizeObserver) {
    /* images and web fonts land after first paint and move the floor */
    new ResizeObserver(measureDoc).observe(document.body);
  }
  function progress(){
    return docMax > 0 ? Math.min(1, Math.max(0, window.scrollY / docMax)) : 0;
  }

  /* ---- how it gets there --------------------------------------------
     A critically damped spring per channel, where this used to run an
     exponential lerp. A lerp closes a fraction of its remaining gap
     every frame, so its speed is highest at the instant the target moves
     and decays from there: every leg of the journey starts with a lurch
     and ends in a crawl that never quite arrives. That profile is most
     of what reads as unsmooth here, and no amount of retuning the rate
     fixes it, because the shape is wrong rather than the scale.

     A spring carries the velocity it already had, accelerates, then
     eases out, and critically damped it settles without overshoot or
     ring. Same waypoints, roughly the same timings, but it leaves and
     arrives smoothly and it never stalls against a moving target.

     Semi-implicit Euler, velocity before position, which is stable while
     omega*dt stays well under 2: dt is clamped to 1/30 below and the
     stiffest channel is 5, so the worst case is 0.17. */
  function spring(s, target, omega, dt, zeta){
    var z = zeta === undefined ? 1 : zeta;
    s.d += (-2 * z * omega * s.d - omega * omega * (s.v - target)) * dt;
    s.v += s.d * dt;
  }

  /* It swings now, it does not turn. A stack of flat slices has no edge
     to show: past about 80 degrees the slices stop overlapping and the
     mark comes apart into a comb of lines, and by 86 there is nothing
     solid left. Measured on the real stack, not guessed. That zone is
     80 to 100 degrees and again at 260 to 280, so a mark that turns
     right through it spends an eighth of every revolution visibly
     broken, and no slice count fixes it: at 90 degrees a flat plane
     projects to a line however many of them there are. The homepage can
     turn because it is real geometry; this is not.

     So the rotation is mapped through a sine and held inside 58 degrees.
     64 was solid too, but the last few degrees put a faint banding back
     into the narrow strokes, and the angles either side of 50 are the
     best the object ever looks, so there was nothing up there worth
     reaching for. It reads better than
     the full turn did: sine is fastest through face-on, where a flat
     object looks flattest, and slowest at the extremes, where the most
     wall shows and the thing looks most three-dimensional. It dwells on
     its best angle and hurries past its worst.

     SWINGS is how many out-and-back cycles the page is worth. The cap is
     on the phase, so the fastest the mark can actually turn on screen is
     SWING * MAX_SPIN, about 100 degrees a second. */
  var SWINGS = 1.6, SWING = 58, MAX_SPIN = 1.7;   /* deg, and radians per second */
  var cur = null, drift = 0, clock = 0, raf = 0, running = false, last = 0;
  function frame(now){
    now = now || performance.now();
    /* In seconds, not in frames, or the springs run at whatever rate the
       panel refreshes and the mark crosses the page 2.4x faster on a
       144Hz one than on a 60Hz one. Clamped, or a backgrounded tab
       returns with a dt of seconds and the integrator detonates. */
    var dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;

    clock += dt;
    drift += 0.055 * dt;                     /* alive even when nothing scrolls */
    var p = progress(), w = sample(p);
    var tx = w.x * window.innerWidth, ty = w.y * window.innerHeight;
    var trot = p * Math.PI * 2 * SWINGS + drift;
    if (!cur) cur = { x:{v:tx,d:0}, y:{v:ty,d:0}, s:{v:w.s,d:0}, rot:{v:trot,d:0} };
    /* Slower, and no longer quite critically damped. A critically damped
       spring is the fastest arrival with no overshoot, which is correct
       and reads as efficient; a heavy object does not arrive that way.
       At zeta .82 it goes about 1% past and eases back, a settle of a few
       pixels at the end of a long move, and that tiny recovery is what
       carries weight. Rotation stays at 1: a turn that overshoots reads
       as changing its mind. */
    spring(cur.x,   tx,   3.8, dt, 0.82);
    spring(cur.y,   ty,   3.8, dt, 0.82);
    spring(cur.s,   w.s,  4.2, dt, 0.88);
    spring(cur.rot, trot, 2.9, dt);
    if (cur.rot.d >  MAX_SPIN) cur.rot.d =  MAX_SPIN;
    if (cur.rot.d < -MAX_SPIN) cur.rot.d = -MAX_SPIN;

    /* The lean runs on its own clock now. It used to be sin(cur.rot), and
       cur.rot is scroll-driven, so the lean surged and stalled with every
       scroll: two motions on one input, fighting, and the lean lost. Two
       slow periods, 20s and 27s, incommensurate so the pose never
       visibly repeats. */
    var roll = -15 + Math.sin(clock * 0.31) * 6;
    var tilt = -9  + Math.sin(clock * 0.23) * 5;
    var spin = SWING * Math.sin(cur.rot.v);

    /* perspective() here rather than on .mark-layer: see the note there.
       Z leftmost of the rotations so it is the outermost, that is the
       diagonal set on screen. X next, so the spin runs about a tilted
       axis and you get a look at the top face instead of a flat
       silhouette. */
    mark.style.transform =
      'translate3d(' + cur.x.v.toFixed(2) + 'px,' + cur.y.v.toFixed(2) + 'px,0)' +
      ' perspective(1100px)' +
      ' scale(' + cur.s.v.toFixed(4) + ')' +
      ' rotateZ(' + roll.toFixed(2) + 'deg)' +
      ' rotateX(' + tilt.toFixed(2) + 'deg)' +
      ' rotateY(' + spin.toFixed(2) + 'deg)';
    if (grad) sweep(roll, tilt, cur.rot.v);
    raf = running ? requestAnimationFrame(frame) : 0;
  }

  /* ---- the reflection, sliding --------------------------------------
     The face gradient is painted into the glyph, so it turned with it:
     the reflected horizon leaned as the mark leaned, and the highlight
     sat on the same spot of the same letter forever. That is a painted
     gradient. A mirror shows the room, and the room does not lean.
     Counter-rotating the gradient by the mark's own roll holds the
     horizon level while the mark rocks, and sliding it with the spin
     sweeps the highlight across the face as it comes round, which is the
     one cue that reads as polished metal instead of grey fill.

     Only the varying part of the pose is cancelled, not the constant -15
     and -9: the stops were chosen against that base lean and still want
     it. Writing to the gradient repaints the two face slices, so it is
     skipped on touch, where the compositing is already the expensive
     part, and written only once it has actually moved. */
  var grad = document.getElementById('rrChrome');
  var spec = document.getElementById('rrSpec');
  if (window.matchMedia('(hover: none), (pointer: coarse)').matches) grad = spec = null;
  var lastLean = 1e9, lastSlide = 1e9, lastSpec = 1e9;
  function sweep(roll, tilt, rot){
    var a = -(roll + 15) - (tilt + 9) * 0.35;
    if (Math.abs(a - lastLean) > 0.25) {
      lastLean = a;
      grad.setAttribute('gradientTransform', 'rotate(' + a.toFixed(2) + ' .5 .5)');
    }
    var slide = Math.sin(rot) * 0.07;
    if (Math.abs(slide - lastSlide) > 0.004) {
      lastSlide = slide;
      grad.setAttribute('y1', slide.toFixed(3));
      grad.setAttribute('y2', (1 + slide).toFixed(3));
    }
    /* The second band, crossing the first: a different rate and an odd
       phase offset, so the two never travel together and never line up
       twice in the same place. Vector length stays 1, only its origin
       moves, which slides the highlight across the face rather than
       stretching it. */
    if (spec) {
      var sx = Math.sin(rot * 0.7 + 1.1) * 0.55;
      if (Math.abs(sx - lastSpec) > 0.006) {
        lastSpec = sx;
        spec.setAttribute('x1', sx.toFixed(3));
        spec.setAttribute('x2', (sx + 1).toFixed(3));
      }
    }
  }

  /* last=0 so the first frame after a resume measures a fresh dt rather
     than the whole time the tab spent hidden */
  function start(){ if (!running){ running = true; last = 0; raf = requestAnimationFrame(frame); } }
  function stop(){ running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  start();
  /* nothing to animate for a tab nobody is looking at */
  document.addEventListener('visibilitychange', function(){
    if (document.visibilityState === 'hidden') stop(); else start();
  });

  var rw = 0, vw = window.innerWidth, vh = window.innerHeight;
  window.addEventListener('resize', function(){
    window.clearTimeout(rw);
    rw = window.setTimeout(function(){
      /* cur used to be nulled here, which re-seeded it straight onto the
         target: the mark teleported. On a phone resize fires every time
         the address bar shows or hides, mid-scroll, so that jump was a
         normal part of reading the page. Carrying the position across as
         the same fraction of the new viewport leaves it where it visually
         was, and the springs take it the rest of the way. */
      var nw = window.innerWidth, nh = window.innerHeight;
      if (cur && vw && vh) {
        cur.x.v *= nw / vw; cur.x.d *= nw / vw;
        cur.y.v *= nh / vh; cur.y.d *= nh / vh;
      }
      vw = nw; vh = nh;
      build(); measureDoc();
    }, 200);
  }, { passive:true });
}

/* ==========================================================
   MOTION KERNEL: same behaviour as the homepage
   ========================================================== */
function splitWords(el){
  if (el.dataset.split) return;
  el.dataset.split = '1';
  var words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  var line = document.createElement('span');
  line.className = 'reveal-line';
  var step = Math.min(45, 620 / Math.max(words.length - 1, 1));
  words.forEach(function(w, i){
    var s = document.createElement('span');
    s.className = 'reveal-word';
    s.style.setProperty('--d', Math.round(i * step) + 'ms');
    s.textContent = w;
    line.appendChild(s);
    if (i < words.length - 1) line.appendChild(document.createTextNode(' '));
  });
  el.appendChild(line);
}

function rollify(el){
  var text = el.textContent;
  var roll = document.createElement('span');
  roll.className = 'roll';
  roll.setAttribute('aria-hidden', 'true');
  text.split('').forEach(function(ch, i){
    var c = document.createElement('span');
    c.className = 'roll__char';
    c.style.setProperty('--d', (i * 18) + 'ms');
    var glyph = (ch === ' ') ? ' ' : ch;
    var top = document.createElement('span');
    top.className = 'char-top'; top.textContent = glyph;
    var bot = document.createElement('span');
    bot.className = 'char-bot'; bot.textContent = glyph;
    c.appendChild(top); c.appendChild(bot);
    roll.appendChild(c);
  });
  var sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = text;
  el.textContent = '';
  el.appendChild(roll);
  el.appendChild(sr);
}

function initMotion(){
  /* reveals */
  if (!reduce){
    $$('[data-reveal="words"]').forEach(splitWords);
    $$('[data-reveal="up"]').forEach(function(el, i){
      el.classList.add('reveal-up');
      if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', (i % 6 * 60) + 'ms');
    });
  }
  var targets = $$('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)){
    targets.forEach(function(t){ t.classList.add('is-revealed'); });
  } else {
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if (!e.isIntersecting) return;
        e.target.classList.add('is-revealed');
        io.unobserve(e.target);
      });
    }, { rootMargin:'0px 0px -12% 0px', threshold:0.15 });
    targets.forEach(function(t){ io.observe(t); });
  }

  /* character roll-over */
  if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches){
    $$('[data-roll]').forEach(rollify);
  }

  /* nav stuck state */
  var nav = document.getElementById('nav');
  /* A looping page has no top. wrapLoop keeps scrollY inside the middle
     period, so it never returns to 0 and the nav was permanently stuck
     by accident. Say so instead: there is always work running underneath
     it there, so it always needs its backing. */
  function onScroll(){
    if (nav) nav.classList.toggle('is-stuck', !!loop.block || window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive:true });
  onScroll();

  /* menu */
  var btn = document.getElementById('menuBtn');
  var menu = document.getElementById('mobileMenu');
  buildMenuBtn(btn);
  buildMobileMenu(menu);
  function setMenu(open){
    if (!btn || !menu) return;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    /* aria-hidden alone does not remove the links from the tab order.
       Closed, the overlay still held three menu links and three social
       links, so tabbing from the logo went through six things nobody
       could see, on every page. inert takes them out of the tab order,
       the pointer path and the accessibility tree at once. */
    if (open) menu.removeAttribute('inert'); else menu.setAttribute('inert', '');
    btn.setAttribute('aria-expanded', String(open));
    /* a class, NOT textContent, writing text here would throw away the
       two phrases the roll animates between */
    btn.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
  }
  if (btn && menu){
    setMenu(false);                       /* closed, and inert from the start */
    btn.addEventListener('click', function(){ setMenu(!menu.classList.contains('is-open')); });
    /* The wipe holds the old page on screen for most of a second, so a
       menu left open is a menu you watch sit there through the whole
       transition. index.html already did this; parity. */
    menu.addEventListener('click', function(e){
      if (e.target.closest && e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') setMenu(false); });
  }

  /* custom cursor, delegated, so generated cards get it too */
  var cursor = document.getElementById('cursor');
  var cursorLabel = document.getElementById('cursorLabel');
  if (cursor && window.matchMedia('(hover: hover)').matches){
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null, cLast = 0;
    window.addEventListener('mousemove', function(e){
      tx = e.clientX; ty = e.clientY;
      cursor.classList.add('is-visible');
      if (!raf) raf = requestAnimationFrame(chase);
    });
    /* NOT `loop`, that is the module-level { block } this file's
       endless scroll runs on, and a `var loop` anywhere in initMotion
       shadows it for the WHOLE function, including onScroll below.
       Reading loop.block there then threw on every page and took the
       rest of site.js with it. */
    var chase = function(now){
      var dt = cLast ? Math.min((now - cLast) / 1000, 1 / 30) : 1 / 60;
      cLast = now;
      /* In seconds, not in frames. This closed a flat .2 of the gap per
         FRAME, so the dot trailed the pointer half as far on a 144Hz
         panel as on a 60Hz one. Rate is the old factor converted:
         -60*ln(1-.2), same conversion the mark layer uses. */
      var k = 1 - Math.exp(-13.389 * dt);
      cx += (tx - cx) * k;
      cy += (ty - cy) * k;
      cursor.style.transform = 'translate(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px)';
      if (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1){
        raf = requestAnimationFrame(chase);
      } else {
        raf = null; cLast = 0;    /* next flick measures a fresh dt */
      }
    };
    document.addEventListener('mouseleave', function(){ cursor.classList.remove('is-visible'); });
    document.addEventListener('mouseover', function(e){
      var t = e.target.closest && e.target.closest('[data-cursor]');
      if (!t) return;
      cursorLabel.textContent = t.getAttribute('data-cursor');
      cursor.classList.add('is-big');
    });
    document.addEventListener('mouseout', function(e){
      var t = e.target.closest && e.target.closest('[data-cursor]');
      if (t && !(e.relatedTarget && t.contains(e.relatedTarget))) cursor.classList.remove('is-big');
    });
  }

  /* smooth wheel scroll, the Lenis-style glide, wheel only;
     touch and keyboard stay native on these (finite) pages */
  if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches){
    var sm = { t:0, c:0, run:false, raf:0, last:0 };
    var maxS = function(){ return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); };
    var tick = function(now){
      var dt = Math.min((now - sm.last) / 1000, 0.1);
      sm.last = now;
      sm.c += (sm.t - sm.c) * (1 - Math.pow(1 - 0.05, dt * 60));
      if (Math.abs(sm.t - sm.c) < 0.08){
        sm.c = sm.t;
        wrapLoop(sm);
        window.scrollTo(0, sm.c);
        sm.run = false;
        return;
      }
      wrapLoop(sm);
      window.scrollTo(0, sm.c);
      sm.raf = requestAnimationFrame(tick);
    };
    var startS = function(){
      if (sm.run) return;
      sm.run = true;
      sm.last = performance.now();
      sm.raf = requestAnimationFrame(tick);
    };
    window.addEventListener('wheel', function(e){
      if (document.body.classList.contains('menu-open')) return;
      if (e.ctrlKey) return;
      e.preventDefault();
      var d = e.deltaY;
      if (e.deltaMode === 1) d *= 16;
      else if (e.deltaMode === 2) d *= window.innerHeight;
      /* never clamped while looping, wrapLoop() carries it round instead
         of letting it pile up against the end of the document */
      sm.t = loop.block ? sm.t + d : Math.max(0, Math.min(sm.t + d, maxS()));
      startS();
    }, { passive:false });
    window.addEventListener('scroll', function(){
      /* touch, keyboard and find-in-page move the real position without
         going through the scroller, wrap those too */
      if (!sm.run){ wrapLoop(null); sm.t = sm.c = window.scrollY; }
    }, { passive:true });
    sm.t = sm.c = window.scrollY;
  }

  /* ---- page wipe ------------------------------------------------ */
  var wipe = document.getElementById('wipe');

  /* arrival: the head script set html.wipe-in before paint, so the
     sheet is already covering, lift it once we're ready */
  try { sessionStorage.removeItem('k-wipe'); } catch(err){}
  if (document.documentElement.classList.contains('wipe-in')){
    var lifted = false;
    var lift = function(){
      if (lifted) return;
      lifted = true;
      document.documentElement.classList.remove('wipe-in');
      if (wipe) wipe.classList.add('is-out');
    };
    /* double rAF waits for the first paint so the transition runs from
       the covered state, but rAF never fires in a background tab, so a
       timer backstops it or the page would sit covered until focused */
    requestAnimationFrame(function(){ requestAnimationFrame(lift); });
    window.setTimeout(lift, 120);
  }

  /* departure: internal links cover the page, then navigate */
  document.addEventListener('click', function(e){
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank') return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(https?:|mailto:|tel:)/.test(href)) return;
    e.preventDefault();
    if (reduce || !wipe){ location.href = href; return; }
    try { sessionStorage.setItem('k-wipe', '1'); } catch(err){}
    setMenu(false);
    /* reset without animating: the sheet may be parked above from arrival */
    wipe.style.transition = 'none';
    wipe.classList.remove('is-out');
    void wipe.offsetWidth;
    wipe.style.transition = '';
    wipe.classList.add('is-in');
    window.setTimeout(function(){ location.href = href; }, 700);
  });

  /* back/forward: the browser can hand this page back from the bfcache
     exactly as it was left, which is mid-departure, with the sheet
     covering everything at z-index 1150. Nothing re-runs on a bfcache
     restore, so nothing lifts it and the page reads as bare background.
     pageshow is the one event that still fires, so uncover from there,
     on the same double-rAF-plus-timer the arrival path uses. */
  window.addEventListener('pageshow', function(ev){
    if (!ev.persisted || !wipe) return;
    document.documentElement.classList.remove('wipe-in');
    var shown = false;
    var reveal = function(){
      if (shown) return;
      shown = true;
      wipe.classList.remove('is-in');
      wipe.classList.add('is-out');
    };
    requestAnimationFrame(function(){ requestAnimationFrame(reveal); });
    window.setTimeout(reveal, 120);
  });
}

/* ==========================================================
   404: NO SIGNAL
   K95's error page, rebuilt from their bundle (ThreeNoSignalScene,
   ThreeTextDistortScene, TvNoiseOverlay, CrtBulge) in the studio's
   purple. Theirs is three WebGL canvases, a 2D grain canvas redrawn
   pixel by pixel every frame and an SVG displacement filter over the
   lot; here it is one fragment shader, one pass, that does all of it:

   - the screen: a slow liquid warp of the colour, a thick band rolling
     up the picture at 0.12 screens a second, inside it the lines tear
     sideways (a wave plus a random jolt per three-pixel line, re-rolled
     ten times a second) and the tear uncovers white streaks
   - the text: the 404, title and copy, drawn into a texture where the
     page laid them out, and torn by the same band as it passes, sharp
     everywhere else, exactly as theirs is gated
   - over both, their TV noise: most pixels a faint grey speck, one in
     twelve black or white at full strength, and a pale line every
     fourth row; then scanlines and a slight barrel bulge

   The real text stays in the page, hidden (.lost-gl) only once the
   canvas has drawn it. No WebGL, or anything failing, and it is simply
   the page. Reduced motion gets one still frame, band off the text.
   ========================================================== */
function initLost(){
  var cv = document.getElementById('lostScreen');
  if (!cv) return;
  var gl = cv.getContext('webgl', { alpha:false, antialias:false, premultipliedAlpha:false });
  if (!gl) return;

  var VS = 'attribute vec2 p; varying vec2 vUv;'
    + 'void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
  var FS = [
    'precision highp float;',
    'uniform sampler2D uText;',
    'uniform float uTime, uIntensity;',
    'uniform vec2 uRes;',
    'varying vec2 vUv;',
    'float rand(vec2 c){ return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453123); }',
    'void main(){',
    /* the barrel bulge (their CrtBulge), strongest at the corners */
    '  vec2 c = vUv - .5;',
    '  vec2 uv = .5 + c * (1. - .06 * dot(c, c) * 2.);',
    /* liquid warp, their numbers */
    '  vec2 liquid;',
    '  liquid.x = sin(uv.y * 6. + uTime * 1.1) * .022 + sin(uv.y * 13. - uTime * .7) * .012 + sin(uv.x * 4. + uTime * .6) * .010;',
    '  liquid.y = sin(uv.x * 5. - uTime * .9) * .016 + cos(uv.y * 9. + uTime * 1.3) * .010;',
    '  vec2 wv = uv + liquid;',
    /* the rolling band and the tear inside it */
    '  float line = floor(wv.y * uRes.y / 3.);',
    '  float t = floor(uTime * 10.);',
    '  float jitter = (rand(vec2(line, t)) - .5) * .015;',
    '  float bandPos = fract(wv.y * .8 - uTime * .12);',
    '  float band = smoothstep(0., .06, bandPos) * smoothstep(.34, .12, bandPos);',
    '  float wave = sin(wv.y * 7. - uTime * 3.) * .16 + sin(wv.y * 23. - uTime * 6.) * .05;',
    '  float chaos = (rand(vec2(line * .37, t)) - .5) * .22;',
    '  float bigTear = (wave + chaos) * band;',
    /* the colour: theirs swings between two blues around #1500E1; these
       are the same two steps either side of the studio purple #431B4D */
    '  float x = wv.x + (jitter + bigTear) * uIntensity;',
    '  float tone = sin(x * 6.2831 + uTime * .4) * .5 + .5;',
    '  vec3 col = mix(vec3(.17, .055, .20), vec3(.36, .15, .42), tone);',
    '  col *= mix(.78, 1.08, smoothstep(1.1, .18, abs(uv.y - .5)));',
    '  float reveal = band * clamp(abs(wave + chaos) * 3.5, 0., 1.) * uIntensity;',
    '  col = mix(col, vec3(.95, .93, .97), reveal);',
    '  float grainFine = rand(floor(vUv * uRes * .85) + t * 2.3) - .5;',
    '  float grainChunk = rand(floor(vUv * uRes * vec2(.18, .32)) + t * .9) - .5;',
    '  float grain = grainFine * .55 + grainChunk * .45;',
    '  vec3 grainTint = mix(vec3(.03, 0., .05), vec3(.55, .30, .65), grain + .5);',
    '  grainTint = mix(grainTint, vec3(.95, .95, 1.), band * .4);',
    '  col = mix(col, grainTint, .14 + band * .18);',
    /* scanlines, rolling luma, the colour shimmer and their .9
       brightness: the screen's, so they stop at the screen */
    '  col *= .9 + .06 * sin(vUv.y * uRes.y * 1.35) + .04 * sin(vUv.y * uRes.y * .42 - uTime * 6.5);',
    '  col += vec3(.015, .005, .03) * sin(vUv.y * 140. - uTime * 11. + grainChunk * 4.) * (.3 + band * .7);',
    '  col *= .9;',
    /* the text on top of the screen, as their separate canvas sits on
       top of theirs, torn only inside the band */
    '  float shiftX = (bigTear * uIntensity + liquid.x * band) * .6;',
    '  float shiftY = liquid.y * band * .6;',
    '  vec4 tx = texture2D(uText, vec2(uv.x + shiftX, 1. - (uv.y + shiftY)));',
    '  col = mix(col, tx.rgb, tx.a);',
    /* and their TV noise over everything, at its .18 */
    '  float v = rand(floor(gl_FragCoord.xy) + fract(uTime * 7.3) * 91.);',
    '  float nv = v > .92 ? 1. : v < .08 ? 0. : (70. + v * 110.) / 255.;',
    '  float na = (v > .92 || v < .08) ? .18 : .18 * .42;',
    '  col = mix(col, vec3(nv), na);',
    '  col += step(mod(gl_FragCoord.y, 4.), 1.) * .03;',
    '  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);',
    '}'
  ].join('\n');

  function shader(type, src){
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  }
  var vs = shader(gl.VERTEX_SHADER, VS), fs = shader(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var aP = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(aP);
  gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
  var uTime = gl.getUniformLocation(prog, 'uTime'),
      uRes = gl.getUniformLocation(prog, 'uRes'),
      uInt = gl.getUniformLocation(prog, 'uIntensity');
  gl.uniform1i(gl.getUniformLocation(prog, 'uText'), 0);
  gl.uniform1f(uInt, 0.7);

  var tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  /* The three lines drawn where the page put them, in their own font,
     size, spacing and case, wrapped the way the page wrapped them. */
  var textCv = document.createElement('canvas'), tctx = textCv.getContext('2d');
  var DPR = 1;
  function drawText(){
    var W = window.innerWidth, H = window.innerHeight;
    textCv.width = Math.round(W * DPR); textCv.height = Math.round(H * DPR);
    tctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    tctx.clearRect(0, 0, W, H);
    tctx.fillStyle = '#fff';
    tctx.shadowColor = 'rgba(0,0,0,.5)'; tctx.shadowBlur = 18 * DPR; tctx.shadowOffsetY = 2 * DPR;
    tctx.textAlign = 'center'; tctx.textBaseline = 'alphabetic';
    $$('[data-lost-draw]').forEach(function(el){
      var cs = getComputedStyle(el), r = el.getBoundingClientRect();
      var size = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) || size * 1.2;
      tctx.font = cs.fontWeight + ' ' + size + 'px ' + cs.fontFamily;
      if ('letterSpacing' in tctx) tctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      var txt = el.textContent.trim();
      if (cs.textTransform === 'uppercase') txt = txt.toUpperCase();
      /* wrap to the box the page gave it */
      var words = txt.split(/\s+/), lines = [], cur = '';
      words.forEach(function(w){
        var next = cur ? cur + ' ' + w : w;
        if (cur && tctx.measureText(next).width > r.width + 1){ lines.push(cur); cur = w; }
        else cur = next;
      });
      if (cur) lines.push(cur);
      var m = tctx.measureText('H'), asc = m.actualBoundingBoxAscent || size * .72;
      var top = r.top + (r.height - lines.length * lh) / 2;
      lines.forEach(function(ln, k){
        /* centred in its line box the way CSS centres it */
        var y = top + k * lh + (lh - asc) / 2 + asc;
        tctx.fillText(ln, r.left + r.width / 2, y);
      });
    });
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCv);
  }

  function size(){
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(window.innerWidth * DPR);
    cv.height = Math.round(window.innerHeight * DPR);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(uRes, cv.width, cv.height);
    drawText();
  }

  var t0 = performance.now(), raf = 0, shown = false;
  function draw(t){
    gl.uniform1f(uTime, t);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!shown){ shown = true; document.documentElement.classList.add('lost-gl'); }
  }
  function frame(now){
    raf = document.hidden ? 0 : requestAnimationFrame(frame);
    draw((now - t0) / 1000);
  }
  function start(){
    size();
    /* the still frame is taken with the band low on the screen, below
       the text, so nothing is torn in it */
    if (reduce) draw(5.2); else raf = requestAnimationFrame(frame);
  }
  /* the text is drawn in Poppins, so it waits for Poppins */
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);

  var rt = 0;
  window.addEventListener('resize', function(){
    clearTimeout(rt);
    rt = setTimeout(function(){ size(); if (reduce) draw(5.2); }, 120);
  }, { passive:true });
  document.addEventListener('visibilitychange', function(){
    if (!document.hidden && !raf && !reduce) raf = requestAnimationFrame(frame);
  });
  cv.addEventListener('webglcontextlost', function(e){
    e.preventDefault();
    cancelAnimationFrame(raf); raf = 0;
    document.documentElement.classList.remove('lost-gl');   /* the page text comes back */
  });
}

/* ==========================================================
   STUDIO PROCESS
   Five steps, one open at a time. Two panels open at once pushes the
   rest of the page around while someone is reading, and on a phone that
   means the line you were on walks off the screen.
   ========================================================== */
/* ==========================================================
   STUDIO: THE TEAM, PINNED
   K95's studio team, from their bundle, numbers and all. The stage
   sticks for a stretch of scroll and the scroll walks through the
   people. Desktop: the pin runs max(1.5, 0.62 per person) screens,
   the first 12% of it held still; the current portrait is 1.14x,
   one away 0.9x, two away 0.74x, each scaled from its top edge, and
   the strip slides so the current one sits at the middle of the
   screen, the progress eased over about 0.12s. Phone, portrait: 1.1
   screens for each change of person, names in 90px rows, one portrait
   always open under its name, closing as the next one opens while the
   column steps up a row (see drawPhone).
   ========================================================== */
function initTeamScroll(){
  var sec = document.getElementById('team');
  var list = document.getElementById('teamList');
  if (!sec || !list) return;
  var people = $$('.member', list).map(function(f){
    var img = f.querySelector('img');
    return { first:f.dataset.first || '', last:f.dataset.last || '', role:f.dataset.role || '',
             src:img ? img.getAttribute('src') : '' };
  });
  var n = people.length;
  if (n < 2) return;

  function esc(t){ return String(t).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function pic(p){ return p.src ? '<img src="' + esc(p.src) + '" alt="" decoding="async">' : ''; }

  var pin = document.createElement('div');
  pin.className = 'team-pin';
  pin.setAttribute('aria-hidden', 'true');
  pin.innerHTML = '<div class="team-stage">'
    + '<div class="team-desk">'
    +   '<ul class="team-desk__names">' + people.map(function(p){ return '<li class="team-desk__name">' + esc(p.first) + '</li>'; }).join('') + '</ul>'
    +   '<p class="team-desk__surname"></p>'
    +   '<div class="team-desk__photo"><div class="team-desk__viewport"><div class="team-desk__track">'
    +     people.map(function(p, i){
            var g = Math.max(152, 236 - i * 12);
            /* the grey shade is for a missing photo only: behind a photo it
               bleeds through the anti-aliased edge of the scaled frame */
            return '<article class="team-desk__card"' + (p.src ? '' : ' style="--card-bg:rgb(' + g + ',' + g + ',' + g + ')"') + '>'
              + '<figure class="team-desk__media">' + pic(p) + '</figure></article>';
          }).join('')
    +   '</div></div></div>'
    +   '<p class="team-desk__role"></p>'
    + '</div>'
    + '<ul class="team-mob">' + people.map(function(p){
        return '<li class="team-mob__item"><div class="team-mob__head">'
          + '<p class="team-mob__row"><span>' + esc(p.first) + '</span><span>' + esc(p.last) + '</span></p>'
          + '<p class="team-mob__role">' + esc(p.role) + '</p></div>'
          + '<div class="team-mob__wrap"><figure class="team-mob__fig">' + pic(p) + '</figure></div></li>';
      }).join('') + '</ul>'
    + '</div>';
  list.parentNode.insertBefore(pin, list.nextSibling);
  sec.classList.add('team--live');

  var stage = $('.team-stage', pin);
  var names = $$('.team-desk__name', pin), namesUl = $('.team-desk__names', pin);
  var surname = $('.team-desk__surname', pin), role = $('.team-desk__role', pin);
  var vp = $('.team-desk__viewport', pin), track = $('.team-desk__track', pin);
  var cards = $$('.team-desk__card', pin), medias = $$('.team-desk__media', pin);
  var mob = $('.team-mob', pin), mobWraps = $$('.team-mob__wrap', pin), mobFigs = $$('.team-mob__fig', pin);
  var PHONE = '(max-width: 767px) and (orientation: portrait)';
  var ROW = 90, GAP = 15, HOLD = 0.12;

  var phone = false, vh = 0, len = 1, baseH = 0, figH = 0, nameOff = [], listShift = 0;
  var eased = -1, active = -1, lastKey = '';

  function lerp(a, b, t){ return a + (b - a) * t; }
  function size(i, q){ var d = Math.abs(i - q); return d <= 1 ? lerp(1.14, 0.9, d) : d <= 2 ? lerp(0.9, 0.74, d - 1) : 0.74; }
  function zoom(i, q){ var d = Math.abs(i - q); return d <= 1 ? lerp(1.04, 1.07, d) : d <= 2 ? lerp(1.07, 1.1, d - 1) : 1.1; }

  /* the current person's surname and role: the old text leaves, the
     new one arrives, in the same grid cell */
  function swap(el, text){
    var old = $$('span', el);
    old.forEach(function(s){
      if (s.classList.contains('is-off')) { s.remove(); return; }
      s.classList.add('is-off');
      setTimeout(function(){ s.remove(); }, 460);
    });
    var s = document.createElement('span');
    s.className = 'is-off';
    s.textContent = text;
    el.appendChild(s);
    s.getBoundingClientRect();
    s.classList.remove('is-off');
  }
  function setActive(i){
    if (i === active) return;
    active = i;
    names.forEach(function(li, k){ li.classList.toggle('is-active', k === i); });
    swap(surname, people[i].last || people[i].first);
    swap(role, people[i].role);
    /* surname and role line up with the lit name */
    var y = nameOff[i] + listShift;
    surname.style.transform = role.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
  }

  function measure(){
    phone = window.matchMedia(PHONE).matches;
    vh = window.innerHeight;
    /* phone: a screen and a tenth for each change of person, not K95's
       1.5 screens a person, which with every portrait shut in between
       was mostly scrolling past an empty stage */
    len = phone ? (n - 1) * vh * 1.1 : vh * Math.max(1.5, n * 0.62);
    pin.style.height = (stage.offsetHeight + len) + 'px';
    if (phone){
      var w = Math.min(stage.offsetWidth * 0.75, 265);
      figH = Math.round(w * 4 / 3);
      mobFigs.forEach(function(f){ f.style.height = figH + 'px'; });
      /* The last person is left centred on a stage a screen tall, so
         once the pin lets go the empty bottom of that stage scrolled past
         before anything came after it: about 170px of nothing, and the
         footer's own margin on top of that. The next thing up is pulled
         in over it, so after Edison comes the usual gap between sections
         and no more. It only arrives in the last few pixels of the pin,
         while the last portrait is already held still, and clear below it. */
      var endGap = stage.offsetHeight - (vh / 2 + figH / 2 + ROW / 2);
      pin.style.marginBottom = -Math.max(0, Math.round(endGap)) + 'px';
      /* The same at the top: Jozef opens centred too, the same empty
         stretch of stage above him, under the title's own margin. The
         stage is drawn up over it until the space from the title to his
         name is the footer's margin, the gap left after Edison, so the
         section sits between two equal gaps. The stage is see-through,
         and it has scrolled the title away before it pins. */
      var title = $('.display-title', sec);
      var tGap = title ? parseFloat(getComputedStyle(title).marginBottom) || 0 : 0;
      var foot = document.querySelector('#siteFooter > *');
      var want = foot ? parseFloat(getComputedStyle(foot).marginTop) || 0 : 110;
      var head = $('.team-mob__head', pin), row = $('.team-mob__row', pin);
      var inHead = head && row ? row.getBoundingClientRect().top - head.getBoundingClientRect().top : 0;
      var startGap = vh / 2 - figH / 2 - ROW / 2 + inHead;
      pin.style.marginTop = Math.round(want - tGap - startGap) + 'px';
    } else {
      pin.style.marginBottom = pin.style.marginTop = '';
      baseH = vp.clientWidth * 4 / 3;
      track.style.setProperty('--base-h', baseH.toFixed(1) + 'px');
      var mid = namesUl.offsetHeight / 2;
      nameOff = names.map(function(li){ return li.offsetTop + li.offsetHeight / 2 - mid; });
      listShift = window.innerWidth >= 1025 ? vh * 0.1 : 0;
      namesUl.style.transform = 'translate3d(0,' + listShift.toFixed(1) + 'px,0)';
      var a = active; active = -1; setActive(a < 0 ? 0 : a);
    }
    lastKey = '';
  }

  function progress(){
    return Math.max(0, Math.min(1, -pin.getBoundingClientRect().top / len));
  }

  function drawDesk(r){
    var o = n - 1;
    var q = Math.max(0, Math.min(1, (r - HOLD) / (1 - HOLD))) * o;
    var tops = [], mids = [], b = 0;
    for (var i = 0; i < n; i++){
      var k = baseH * size(i, q);
      tops[i] = b + GAP * i;
      mids[i] = tops[i] + k / 2;
      b += k;
    }
    var l = Math.floor(q), a = Math.min(l + 1, o);
    var t = lerp(mids[l], mids[a], q - l);
    track.style.transform = 'translate3d(0,' + (vp.clientHeight / 2 - t).toFixed(2) + 'px,0)';
    for (var j = 0; j < n; j++){
      cards[j].style.transform = 'translate3d(0,' + tops[j].toFixed(2) + 'px,0)';
      medias[j].style.transform = 'scale(' + size(j, q).toFixed(3) + ')';
      var im = medias[j].firstChild;
      if (im) im.style.transform = 'scale(' + zoom(j, q).toFixed(3) + ')';
    }
    setActive(q >= o - 0.02 ? o : Math.round(q));
  }

  function drawPhone(k){
    /* K95 hangs the open row at 40% of the screen and has ten people
       below it; with three the column ran up under the nav and left the
       lower half empty, so the open row (name and portrait) is centred,
       and the column stops stepping once the last person is up */
    /* One portrait is always open. K95 shut each one before opening
       the next, and between people, and before the first and after the
       last, the screen was two thirds empty. Here the next opens as the
       one before it closes, the two always one portrait tall between
       them, so the column only ever slides; the first is open when the
       section arrives and the last is still open as it leaves. Each
       change is held still for a quarter of its stretch at either end. */
    var T = vh * 0.5 - figH / 2;
    var q = k * (n - 1);
    var seg = Math.min(Math.floor(q), n - 2);
    var t = Math.max(0, Math.min(1, (q - seg - 0.25) / 0.5));
    t = t * t * (3 - 2 * t);
    mob.style.transform = 'translate3d(0,' + (T - ROW / 2 - (seg + t) * ROW).toFixed(2) + 'px,0)';
    mobWraps.forEach(function(wrap, i){
      var open = i === seg ? 1 - t : i === seg + 1 ? t : 0;
      wrap.style.height = Math.round(open * figH) + 'px';
    });
  }

  var raf = 0, last = 0, near = false;
  function frame(now){
    raf = 0;
    var dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60;
    last = now;
    var r = progress();
    if (phone || eased < 0) eased = r;
    else eased += (r - eased) * (1 - Math.exp(-dt / 0.12));
    if (Math.abs(r - eased) < 0.0005) eased = r;
    var key = eased.toFixed(4);
    if (key !== lastKey){
      lastKey = key;
      if (phone) drawPhone(eased); else drawDesk(eased);
    }
    if (near || eased !== r) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function kick(){ if (!raf) raf = requestAnimationFrame(frame); }

  measure();
  frame(performance.now());
  if ('IntersectionObserver' in window){
    new IntersectionObserver(function(es){
      near = es[0].isIntersecting;
      if (near) kick();
    }, { rootMargin:'200px 0px' }).observe(pin);
  } else { near = true; kick(); }
  window.addEventListener('scroll', kick, { passive:true });

  /* a phone's toolbar changes the height on every scroll direction
     change; only a real change of shape re-measures */
  var sw = window.innerWidth, sh = window.innerHeight;
  window.addEventListener('resize', function(){
    if (window.innerWidth === sw && Math.abs(window.innerHeight - sh) < 120) return;
    sw = window.innerWidth; sh = window.innerHeight;
    measure(); kick();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ measure(); kick(); });
}

function initStudioSteps(){
  var root = document.getElementById('studioSteps');
  if (!root) return;
  var steps = $$('.step', root);

  steps.forEach(function(step){
    var btn = step.querySelector('.step__btn');
    if (!btn) return;
    btn.addEventListener('click', function(){
      var wasOpen = step.classList.contains('is-open');
      steps.forEach(function(other){
        other.classList.remove('is-open');
        var b = other.querySelector('.step__btn');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      /* clicking the open one shuts it, so the section can be put away */
      if (!wasOpen){
        step.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

/* ==========================================================
   PRIZREN CLOCK
   Kosovo has no zone of its own in the tz database; Europe/Belgrade is
   the one it shares, DST included. If the runtime carries no zone data
   the formatter throws on construction, and the caller keeps whatever
   placeholder is in its markup rather than showing a confident wrong
   time. Used by the studio index card and the contact page.
   ========================================================== */
function startPrizrenClock(onTick, withSeconds){
  var time, parts;
  try {
    time = new Intl.DateTimeFormat('en-GB', {
      timeZone:'Europe/Belgrade', hour12:false,
      hour:'2-digit', minute:'2-digit',
      second: withSeconds ? '2-digit' : undefined
    });
    /* weekday and hour separately: "is anyone in the studio" is a
       question about Prizren's calendar, not the visitor's */
    parts = new Intl.DateTimeFormat('en-GB', {
      timeZone:'Europe/Belgrade', hour12:false, weekday:'short', hour:'2-digit'
    });
    time.format(new Date());
  } catch (err){ return false; }

  function read(){
    var now = new Date(), day = '', hour = -1;
    parts.formatToParts(now).forEach(function(p){
      if (p.type === 'weekday') day = p.value;
      if (p.type === 'hour') hour = parseInt(p.value, 10);
    });
    return { time:time.format(now), iso:now.toISOString(), weekday:day, hour:hour };
  }
  function tick(){ if (!document.hidden) onTick(read()); }

  tick();
  window.setInterval(tick, withSeconds ? 1000 : 15000);
  document.addEventListener('visibilitychange', tick);
  return true;
}

/* ==========================================================
   STUDIO INDEX CARD
   The panel that replaced the studio photograph. Three figures, and
   not one of them is typed into the HTML: they are counted off
   PROJECTS here, so the card and the works page can never disagree
   and nobody has to remember to update it. The numbers in the markup
   are the no-JS fallback.
   ========================================================== */
function initStudioIndex(){
  var card = document.getElementById('studioIndex');
  if (!card) return;

  var cats = {};
  var sites = 0;
  for (var i = 0; i < PROJECTS.length; i++){
    var pr = PROJECTS[i];
    if (pr.url) sites++;
    for (var c = 0; c < pr.cat.length; c++) cats[pr.cat[c]] = 1;
  }
  var totals = {
    projects: PROJECTS.length,
    disciplines: Object.keys(cats).length,
    sites: sites
  };

  /* two digits throughout: the figures are set in tabular numerals and a
     single-digit row next to a double-digit one reads as a typo */
  function pad(n){ return (n < 10 ? '0' : '') + n; }

  var cells = $$('[data-count]', card);
  cells.forEach(function(el){
    var target = totals[el.getAttribute('data-count')];
    if (typeof target !== 'number'){ return; }        /* unknown key: leave the fallback */
    el.textContent = reduce ? pad(target) : pad(0);
    el.setAttribute('data-target', target);
  });

  /* Count up once, when the section arrives. It rides .is-revealed
     rather than opening a second observer, so the figures and the rule
     across the top of the card start on the same frame. */
  function run(){
    cells.forEach(function(el, n){
      var target = +el.getAttribute('data-target');
      if (!(target >= 0)) return;
      var t0 = 0, dur = 900, delay = n * 130;
      function step(t){
        if (!t0) t0 = t;
        var k = (t - t0 - delay) / dur;
        if (k < 0) { requestAnimationFrame(step); return; }
        if (k > 1) k = 1;
        var e = 1 - Math.pow(1 - k, 4);             /* ease-out quart */
        el.textContent = pad(Math.round(target * e));
        if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }
  if (reduce || !window.IntersectionObserver){
    cells.forEach(function(el){
      var t = +el.getAttribute('data-target');
      if (t >= 0) el.textContent = pad(t);
    });
  } else {
    var io = new IntersectionObserver(function(es){
      if (!es[0].isIntersecting) return;
      io.disconnect();
      run();
    }, { threshold:0.35 });
    io.observe(card);
  }

  var clock = document.getElementById('studioClock');
  if (clock) startPrizrenClock(function(t){
    clock.textContent = t.time;
    clock.setAttribute('datetime', t.iso);
  }, true);

  /* Pointer glow. Fine pointers only, a phone has nothing to follow,
     and leaving the custom properties unset keeps the gradient parked
     off-canvas where it costs nothing. */
  if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches){
    card.addEventListener('pointermove', function(e){
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive:true });
    card.addEventListener('pointerleave', function(){
      card.style.removeProperty('--mx');
      card.style.removeProperty('--my');
    }, { passive:true });
  }
}

/* ==========================================================
   CONTACT PAGE
   The form has no back end behind it. On submit it composes the mail and
   hands it to the visitor's own client, which works on a static host with
   nothing signed up for and sends nothing to a third party. Fill in
   CONTACT_ENDPOINT and it POSTs there instead; nothing else changes.

   Sent through FormSubmit (formsubmit.co): no account, the address is
   the endpoint. The FIRST message ever sent does not arrive; FormSubmit
   emails CONTACT_TO an activation link instead, and every message after
   that click is delivered. Once activated, FormSubmit also offers a
   random alias for the address (in that same email); putting the alias
   in place of the address below keeps the address out of the page.
   ========================================================== */
var CONTACT_TO = 'hello@rritukreativ.studio';
var CONTACT_ENDPOINT = 'https://formsubmit.co/ajax/' + CONTACT_TO;

function initContact(){
  /* --- local time, and whether anyone is in --------------------------- */
  var clockEl = document.getElementById('contactClock');
  var stateEl = document.getElementById('contactState');
  var nowEl   = document.getElementById('contactNow');
  if (clockEl && stateEl && nowEl){
    startPrizrenClock(function(t){
      clockEl.textContent = t.time;
      /* the hours printed underneath, read back out of the same clock */
      var open = ['Mon','Tue','Wed','Thu','Fri'].indexOf(t.weekday) > -1 &&
                 t.hour >= 9 && t.hour < 17;
      nowEl.classList.toggle('is-open', open);
      stateEl.textContent = open ? 'In the studio' : 'Out of hours';
    }, false);
  }

  /* --- the form ------------------------------------------------------- */
  var form = document.getElementById('contactForm');
  var eyes = initEyes(document.getElementById('contactEyes'), form);
  if (!form) return;
  var status = document.getElementById('contactStatus');
  var chips  = $$('.chip', form);

  chips.forEach(function(c){
    c.addEventListener('click', function(){
      c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });
  });

  function say(text, kind){
    if (!status) return;
    status.textContent = text;
    status.className = 'form-status' + (kind ? ' is-' + kind : '');
  }
  function val(name){
    var el = form.elements[name];
    return el ? el.value.trim() : '';
  }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    /* the honeypot: a person never sees the field, a bot fills it */
    if (val('company')) return;
    eyes.blink(2);

    var picked = chips.filter(function(c){ return c.getAttribute('aria-pressed') === 'true'; })
                      .map(function(c){ return c.textContent.trim(); });
    var name = val('name'), email = val('email'), message = val('message');

    /* novalidate is on the form so the browser cannot interrupt with its
       own bubble before this runs; the checks are still the browser's */
    if (!name || !email || !message || (form.checkValidity && !form.checkValidity())){
      say('Add your name, an email we can reply to, and a line about the project.', 'bad');
      var bad = form.querySelector(':invalid') ||
                (!name ? form.elements.name : !email ? form.elements.email : form.elements.message);
      if (bad && bad.focus) bad.focus();
      return;
    }

    var subject = 'New project enquiry' + (picked.length ? ' (' + picked.join(', ') + ')' : '');
    var body = 'Name: ' + name + '\n'
             + 'Email: ' + email + '\n'
             + (picked.length ? 'Looking for: ' + picked.join(', ') + '\n' : '')
             + '\n' + message + '\n';

    if (CONTACT_ENDPOINT){
      say('Sending.');
      var btn = form.querySelector('.form-submit');
      if (btn) btn.disabled = true;
      window.fetch(CONTACT_ENDPOINT, {
        method:'POST',
        headers:{ 'Content-Type':'application/json', 'Accept':'application/json' },
        /* FormSubmit's own fields: the subject line, its tidy table
           layout, and replies going to the sender, not to FormSubmit */
        body:JSON.stringify({ name:name, email:email, services:picked.join(', ') || '(none picked)', message:message,
                              _subject:subject, _template:'table', _replyto:email })
      }).then(function(r){
        if (!r.ok) throw new Error(r.status);
        return r.json();
      }).then(function(data){
        /* it answers 200 even when it has not sent, before activation for
           one, and says so in the body */
        if (!data || !(data.success === true || data.success === 'true')) throw new Error(data && data.message);
        form.reset();
        chips.forEach(function(c){ c.setAttribute('aria-pressed', 'false'); });
        say('Thank you. We have it, and we will come back to you.', 'good');
      }).catch(function(err){
        /* FormSubmit says why in words (not activated yet, not opened from
           a web server, ...); shown with the fallback so the reason can be
           read on a phone too, where there is no console */
        var why = err && err.message && !/^\d+$/.test(err.message) ? ' (' + err.message + ')' : '';
        say('That did not send' + why + '. Write to ' + CONTACT_TO + ' and we will pick it up there.', 'bad');
      }).then(function(){ if (btn) btn.disabled = false; });
      return;
    }

    window.location.href = 'mailto:' + CONTACT_TO
      + '?subject=' + encodeURIComponent(subject)
      + '&body=' + encodeURIComponent(body);
    /* Many phones and office machines have no mail app set up, and then
       the mailto opens nothing and the visitor's message is gone. So the
       message stays in the form, and one tap copies all of it, ready to
       paste into whatever they do write from. */
    say('Your mail app should open with all of it filled in. ', 'good');
    if (status){
      var copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'form-copy';
      copy.textContent = 'Nothing opened? Copy the message';
      copy.addEventListener('click', function(){
        var text = 'To: ' + CONTACT_TO + '\nSubject: ' + subject + '\n\n' + body;
        copyText(text, function(ok){
          say(ok ? 'Copied. Paste it into an email to ' : 'Write to ', 'good');
          var a = document.createElement('a');
          a.href = 'mailto:' + CONTACT_TO;
          a.textContent = CONTACT_TO;
          status.appendChild(a);
          status.appendChild(document.createTextNode(ok ? '.' : ' and we will pick it up there.'));
        });
      });
      status.appendChild(copy);
    }
  });

  function copyText(text, done){
    if (navigator.clipboard && window.isSecureContext){
      navigator.clipboard.writeText(text).then(function(){ done(true); }, fallback);
    } else fallback();
    function fallback(){
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      done(ok);
    }
  }
}

/* ==========================================================
   THE EYES
   A pair of eyes, on the contact rail and over the 404. Each eye aims at
   the pointer on its own, so they cross when you come close. While
   something inside `watch` has focus they turn to it instead, to the
   caret end of the text in an input, and follow along as you type. They
   blink every few seconds, and blink() is there for a moment worth one.

   With `wander` (the 404) they are lost: once the pointer has been still
   for a couple of seconds, or has left the window, or on a phone where
   there is no pointer to follow, they look around the room, now and then
   back at you.

   Each pupil is eased towards its target in one rAF loop that stops as
   soon as both have settled, so nothing runs while nothing moves. The
   eye's position is read fresh every frame, which keeps the aim right
   while the page scrolls under a still pointer.
   ========================================================== */
function initEyes(root, watch, opts){
  opts = opts || {};
  var noop = { blink:function(){} };
  if (!root) return noop;
  var eyes = $$('.eye', root).map(function(el){
    return { el:el, pupil:$('.eye__pupil', el), x:0, y:0 };
  });
  if (!eyes.length) return noop;

  var pointer = null;      /* last pointer position, viewport px */
  var focused = null;      /* the element being looked at */
  var gaze = null;         /* where a lost pair is looking: a direction, or null for straight ahead */
  var lastMove = 0;
  var raf = 0;
  var measure = document.createElement('canvas').getContext('2d');
  var WANDER_AFTER = 2400;

  function lost(){ return opts.wander && (!pointer || Date.now() - lastMove > WANDER_AFTER); }

  /* where the eyes should look: a focused element first, then the
     pointer, and a lost pair wherever its gaze has gone */
  function target(){
    if (focused){
      var r = focused.getBoundingClientRect();
      var x = r.left + r.width / 2;
      if (focused.tagName === 'INPUT' && measure){
        var cs = getComputedStyle(focused);
        measure.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        var w = measure.measureText(focused.value || focused.placeholder || '').width;
        x = r.left + Math.min(r.width, w);
      }
      return { x:x, y:r.top + r.height / 2 };
    }
    if (lost()){
      if (!gaze) return null;
      var c = root.getBoundingClientRect();
      return { x:c.left + c.width / 2 + gaze.x * 1e4, y:c.top + c.height / 2 + gaze.y * 1e4 };
    }
    return pointer;
  }

  function tick(){
    raf = 0;
    var t = target();
    var moving = false;
    eyes.forEach(function(e){
      var r = e.el.getBoundingClientRect();
      var max = r.width * .22;
      var tx = 0, ty = 0;
      if (t){
        var dx = t.x - (r.left + r.width / 2);
        var dy = t.y - (r.top + r.height / 2);
        var d = Math.sqrt(dx * dx + dy * dy) || 1;
        /* full reach from a few eye-widths out; closer, the pupil leans
           only part way, so a pointer over the eye is looked AT */
        var k = Math.min(1, d / (r.width * 2.5)) * max / d;
        tx = dx * k; ty = dy * k;
      }
      e.x += (tx - e.x) * (reduce ? 1 : .2);
      e.y += (ty - e.y) * (reduce ? 1 : .2);
      if (Math.abs(tx - e.x) > .1 || Math.abs(ty - e.y) > .1) moving = true;
      e.pupil.style.transform = 'translate3d(' + e.x.toFixed(2) + 'px,' + e.y.toFixed(2) + 'px,0)';
    });
    if (moving) raf = requestAnimationFrame(tick);
  }
  function kick(){ if (!raf) raf = requestAnimationFrame(tick); }

  /* whichever happened last wins: moving the pointer takes the eyes off
     the field, and typing in it brings them back */
  function track(e){
    /* a touch leaves no pointer behind once the finger lifts, so on a
       phone a tap is looked at and then the pair goes back to wandering */
    pointer = { x:e.clientX, y:e.clientY };
    lastMove = Date.now();
    kick();
  }
  window.addEventListener('pointermove', function(e){ focused = null; track(e); }, { passive:true });
  window.addEventListener('pointerdown', track, { passive:true });
  /* out of the window: nothing to follow, so a lost pair is lost at once */
  document.addEventListener('pointerleave', function(){ lastMove = 0; kick(); });
  window.addEventListener('scroll', kick, { passive:true });
  window.addEventListener('resize', kick);

  if (watch){
    watch.addEventListener('focusin', function(e){
      if (e.target.matches('input, textarea, button, a')){ focused = e.target; kick(); }
    });
    watch.addEventListener('focusout', function(){ focused = null; kick(); });
    watch.addEventListener('input', function(e){ focused = e.target; kick(); });
  }

  /* --- looking around ----------------------------------------------------- */
  /* Mostly to the sides and up, the way you look for a way out; about one
     look in four comes back to you. Reduced motion keeps them still. */
  if (opts.wander && !reduce){
    (function look(){
      setTimeout(function(){
        if (!document.hidden && lost()){
          if (Math.random() < .25) gaze = null;
          else {
            var a = (Math.random() < .5 ? Math.PI : 0) + (Math.random() - .5) * 1.6 - .25;
            gaze = { x:Math.cos(a), y:Math.sin(a) * .7 };
          }
          kick();
        }
        look();
      }, 700 + Math.random() * 1500);
    })();
  }

  /* --- blinking --------------------------------------------------------- */
  var blinkTimer = 0;
  function blink(times){
    times = times || 1;
    root.classList.add('is-blinking');
    setTimeout(function(){
      root.classList.remove('is-blinking');
      if (times > 1) setTimeout(function(){ blink(times - 1); }, 140);
    }, 130);
  }
  function scheduleBlink(){
    clearTimeout(blinkTimer);
    blinkTimer = setTimeout(function(){
      if (!document.hidden) blink(Math.random() < .2 ? 2 : 1);
      scheduleBlink();
    }, 2600 + Math.random() * 3400);
  }
  /* A blink every few seconds is motion nobody asked for; with reduced
     motion the eyes still look, but only blink when blink() is called. */
  if (!reduce) scheduleBlink();

  return { blink:blink };
}

/* ==========================================================
   BOOT: builders first, kernel second
   ========================================================== */
buildFooter();
initFooterTicker();
var page = document.body.getAttribute('data-page');
if (page === 'works'){ initWorksBackdrop(); initWorks(); initWorksGL(); initWorksPaper(); }
if (page === 'project'){ initWorksBackdrop(true); initProject(); }
if (page === 'studio'){ initPongHero(); initStudioIndex(); initStudioSteps(); initTeamScroll(); }
if (page === 'contacts') initContact();
if (page === '404'){ initLost(); initEyes(document.getElementById('lostEyes'), document.getElementById('lost'), { wander:true }); }
/* Every sub-page, not just studio, K95 carries the mark on every page.
   The homepage is left out on purpose: its tunnel already holds the same
   mark at the centre of the scene for the whole scroll. */
initSiteMark();
initMotion();

})();
