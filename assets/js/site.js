/* ============================================================
   RRITU KREATIV STUDIO — shared behaviour for the sub-pages.
   Data first, then page builders, then the motion kernel
   (reveals, roll, cursor, smooth wheel, nav, menu, wipe) —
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
var loop = { block:0 };

function wrapLoop(sm){
  var b = loop.block;
  if (!b) return;
  var y = sm ? sm.c : window.scrollY;
  var d = 0;
  if (y >= 2 * b) d = -b;
  else if (y < b) d = b;
  if (!d) return;
  if (sm){ sm.c += d; sm.t += d; }
  /* the scroller writes the position itself on its next line; for native
     scrolling nobody else will, so do it here */
  if (!sm) window.scrollTo(0, y + d);
}

/* ==========================================================
   CONTENT
   The first 13 entries mirror index.html's PROJECTS array in
   the same order — the homepage links to project.html?p=N by
   that index, so the order is load-bearing. The rest exist
   only here (home says "13 / 20 selected works").
   ========================================================== */
var PROJECTS = [
  { title:'Northline',            cat:['Branding','Packaging'],   year:2025 },
  { title:'Vela Card',            cat:['Branding'],               year:2024 },
  { title:'Tap Two',              cat:['Branding','Web Design'],  year:2024 },
  { title:'Passage Weekly',       cat:['Editorial'],              year:2023 },
  { title:'Cosmo Lab',            cat:['Branding'],               year:2025 },
  { title:'Public Health Review', cat:['Editorial'],              year:2022 },
  { title:'Meridian Grotesk',     cat:['Type Design'],            year:2023 },
  { title:'Atlas Invest',         cat:['Branding'],               year:2024 },
  { title:'Cantans Festival',     cat:['Branding'],               year:2021 },
  { title:'Harbour Studio',       cat:['Web Design'],             year:2022 },
  { title:'Ortiga Design Week',   cat:['Branding','Editorial'],   year:2023 },
  { title:'Twelve Archive',       cat:['Editorial'],              year:2021 },
  { title:'Salt Road',            cat:['Editorial','Photography'],year:2020 },
  { title:'Foglio Uno',           cat:['Type Design'],            year:2022 },
  { title:'Brine & Co',           cat:['Branding','Packaging'],   year:2021 },
  { title:'Museo Ferro',          cat:['Editorial'],              year:2020 },
  { title:'Circolo Notte',        cat:['Branding'],               year:2019 },
  { title:'Quartz Radio',         cat:['Web Design'],             year:2020 },
  { title:'Ponte Books',          cat:['Editorial'],              year:2019 },
  { title:'Lira Festival',        cat:['Branding'],               year:2019 }
];

var ROLES = {
  'Branding':    ['Art Direction','Visual Identity','Logo Design','Brand Guidelines'],
  'Packaging':   ['Packaging Design','Print Production'],
  'Editorial':   ['Editorial Design','Typesetting','Print Production'],
  'Type Design': ['Type Design','Font Engineering','Specimen Design'],
  'Web Design':  ['UX / UI Design','Front-end Development'],
  'Photography': ['Photography','Post-production']
};

/* same seeds as the homepage cards, so a project keeps its image
   from the tunnel to the works grid to its own page */
function thumb(i){ return 'https://picsum.photos/seed/kern' + i + '/420/560'; }
function photo(seed, w, h){ return 'https://picsum.photos/seed/' + seed + '/' + w + '/' + h; }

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
   FOOTER — one definition, injected on every page.
   The mark is the same traced RR path the homepage extrudes.
   ========================================================== */
var MARK_D = 'M521.8,2.3 919.7,1.1 926.6,5.7 933.5,5.7 940.4,10.3 945.0,10.3 963.3,21.8 975.9,34.4 975.9,36.7 989.7,52.8 992.0,61.9 996.6,66.5 996.6,73.4 1001.1,80.3 1001.1,107.8 997.7,111.2 995.4,108.9 762.6,110.1 762.6,114.7 776.4,126.1 776.4,128.4 847.5,201.8 847.5,204.1 881.9,238.5 881.9,240.8 891.1,247.7 891.1,250.0 907.1,266.1 907.1,268.3 918.6,277.5 918.6,279.8 950.7,311.9 950.7,314.2 959.9,321.1 959.9,323.4 975.9,339.4 975.9,341.7 979.4,342.9 1001.1,367.0 1001.1,516.1 997.7,517.2 996.6,513.8 975.9,493.1 975.9,490.8 962.2,479.4 962.2,477.1 936.9,451.8 936.9,449.5 927.8,442.7 927.8,440.4 907.1,419.7 907.1,417.4 903.7,416.3 897.9,410.6 897.9,408.3 861.2,371.6 861.2,369.3 849.8,360.1 849.8,357.8 763.8,267.2 753.4,279.8 753.4,282.1 733.9,301.6 731.7,301.6 717.9,313.1 699.5,322.2 695.0,322.2 688.1,326.8 678.9,326.8 676.6,329.1 667.4,329.1 665.1,331.4 651.4,331.4 649.1,329.1 646.8,331.4 639.9,331.4 637.6,329.1 630.7,329.1 628.4,326.8 617.0,326.8 610.1,322.2 605.5,322.2 591.7,315.4 587.2,310.8 580.3,308.5 556.2,286.7 551.6,277.5 537.8,261.5 535.6,252.3 531.0,245.4 531.0,240.8 526.4,233.9 524.1,220.2 521.8,217.9 521.8,162.8 526.4,153.7 526.4,146.8 535.6,128.4 535.6,123.9 542.4,114.7 541.3,108.9 527.5,108.9 525.2,111.2 521.8,107.8 521.8,4.6Z M83.7,2.3 481.7,1.1 482.8,107.8 463.3,108.9 462.2,114.7 466.7,119.3 466.7,123.9 473.6,135.3 473.6,142.2 478.2,146.8 478.2,153.7 480.5,156.0 480.5,162.8 482.8,165.1 482.8,215.6 480.5,217.9 478.2,233.9 473.6,238.5 473.6,245.4 462.2,268.3 448.4,284.4 448.4,286.7 445.0,287.8 443.8,291.3 433.5,301.6 399.1,322.2 392.2,322.2 387.6,326.8 376.1,326.8 373.9,329.1 367.0,329.1 364.7,331.4 357.8,331.4 355.5,329.1 350.9,331.4 339.4,331.4 337.2,329.1 328.0,329.1 325.7,326.8 318.8,326.8 316.5,324.5 305.0,322.2 286.7,313.1 272.9,301.6 270.6,301.6 251.1,282.1 243.1,269.5 238.5,269.5 186.9,323.4 186.9,325.7 173.2,337.2 173.2,339.4 118.1,396.8 118.1,399.1 102.1,412.8 102.1,415.1 37.8,481.7 37.8,483.9 34.4,485.1 31.0,490.8 4.6,517.2 2.3,517.2 1.1,369.3 42.4,325.7 42.4,323.4 47.0,321.1 47.0,318.8 81.4,284.4 81.4,282.1 87.2,278.7 88.3,275.2 118.1,245.4 118.1,243.1 123.9,237.4 126.1,237.4 128.4,232.8 131.9,231.7 131.9,229.4 186.9,172.0 186.9,169.7 196.1,162.8 196.1,160.6 225.9,130.7 225.9,128.4 238.5,115.8 242.0,114.7 240.8,108.9 9.2,108.9 6.9,111.2 2.3,108.9 1.1,103.2 3.4,100.9 3.4,78.0 8.0,73.4 12.6,57.3 24.1,39.0 43.6,19.5 50.5,17.2 59.6,10.3 64.2,10.3 71.1,5.7 78.0,5.7 82.6,3.4Z M647.9,133.0 656.0,131.9 658.3,134.2 667.4,134.2 674.3,138.8 678.9,138.8 685.8,145.6 688.1,145.6 698.4,158.3 705.3,172.0 705.3,208.7 696.1,227.1 678.9,242.0 674.3,242.0 667.4,246.6 660.6,246.6 658.3,248.9 644.5,248.9 642.2,246.6 630.7,244.3 626.1,239.7 619.3,237.4 611.2,229.4 611.2,227.1 602.1,215.6 602.1,211.0 597.5,201.8 597.5,195.0 599.8,192.7 599.8,185.8 597.5,181.2 599.8,178.9 602.1,165.1 617.0,145.6 637.6,134.2 646.8,134.2Z M347.5,133.0 355.5,131.9 357.8,134.2 369.3,134.2 373.9,138.8 378.4,138.8 388.8,146.8 388.8,149.1 397.9,158.3 397.9,162.8 402.5,167.4 402.5,172.0 404.8,174.3 404.8,206.4 397.9,222.5 388.8,231.7 388.8,233.9 378.4,242.0 373.9,242.0 367.0,246.6 360.1,246.6 357.8,248.9 346.3,248.9 344.0,246.6 337.2,246.6 334.9,244.3 325.7,242.0 318.8,235.1 316.5,235.1 303.9,220.2 303.9,215.6 299.3,206.4 299.3,195.0 297.0,192.7 301.6,165.1 310.8,153.7 310.8,151.4 325.7,138.8 330.3,138.8 337.2,134.2 346.3,134.2Z';

function buildFooter(){
  var host = document.getElementById('siteFooter');
  if (!host) return;
  host.innerHTML =
    '<footer class="footer">'
    + '<div class="footer__cta wrap">'
    +   '<p class="footer__kick label" data-reveal="up">Have a project in mind?</p>'
    +   '<a class="footer__mail" href="mailto:hello@rritukreativ.com" data-reveal="up">hello@rritukreativ.com</a>'
    + '</div>'
    + '<div class="footer__cols grid">'
    +   '<div class="fcol" data-reveal="up"><p class="label">Menu</p><ul>'
    +     '<li><a href="index.html"><span data-roll>Home</span></a></li>'
    +     '<li><a href="works.html"><span data-roll>All works</span></a></li>'
    +     '<li><a href="studio.html"><span data-roll>Studio</span></a></li>'
    +     '<li><a href="contacts.html"><span data-roll>Contact</span></a></li>'
    +   '</ul></div>'
    +   '<div class="fcol" data-reveal="up"><p class="label">Studio</p>'
    +     '<p>Rruga Shembull 12<br>1001 Tiranë, AL<br>+355 69 000 0000</p></div>'
    +   '<div class="fcol" data-reveal="up"><p class="label">Social</p><ul>'
    +     '<li><a href="#"><span data-roll>Instagram</span></a></li>'
    +     '<li><a href="#"><span data-roll>LinkedIn</span></a></li>'
    +     '<li><a href="#"><span data-roll>Behance</span></a></li>'
    +   '</ul></div>'
    +   '<div class="fcol" data-reveal="up"><p class="label">Elsewhere</p><ul>'
    +     '<li><a href="#"><span data-roll>Shop</span></a></li>'
    +     '<li><a href="#"><span data-roll>Type foundry</span></a></li>'
    +   '</ul></div>'
    + '</div>'
    + '<div class="footer__legal">'
    +   '<p class="label">© 2026 Rritu Kreativ Studio</p>'
    +   '<p class="label">Brand &amp; digital design</p>'
    +   '<p class="label">NIPT 00000000000</p>'
    + '</div>'
    + '<div class="footer__mark" aria-hidden="true">'
    +   '<svg viewBox="0 0 1000 517"><path fill-rule="evenodd" fill="#e6e415" d="' + MARK_D + '"/></svg>'
    + '</div>'
    + '</footer>';
}

/* ==========================================================
   WORKS PAGE — grid + category filters with live counts
   ========================================================== */
function initWorks(){
  var grid = document.getElementById('worksGrid');
  var list = document.getElementById('worksList');
  var host = document.getElementById('filters');
  if (!grid) return;

  function esc(c){
    return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c;
  }
  /* split per character, the way K95's .works-list__char is, so the title
     can lift in a wave rather than as one block */
  function chars(text){
    return text.split('').map(function(ch, i){
      return '<span class="work-row__char" style="--d:' + (i * 22) + 'ms">'
        + (ch === ' ' ? '&nbsp;' : esc(ch)) + '</span>';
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
  var REPEATS = 3;

  function buildCopy(copy){
    PROJECTS.forEach(function(p, i){
      var label = p.title + ' — ' + p.cat.join(', ');
      var a = document.createElement('a');
      a.className = 'work-card';
      a.href = 'project.html?p=' + i;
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
        + '<img src="' + thumb(i) + '" alt="" loading="lazy" decoding="async"></span>';
      grid.appendChild(a);

      if (!list) return;
      var li = document.createElement('li');
      li.className = 'work-row';
      li.dataset.cats = p.cat.join('|');
      li.dataset.copy = copy;
      if (copy > 0) li.setAttribute('aria-hidden', 'true');
      li.innerHTML =
        '<a class="work-row__link" href="project.html?p=' + i + '" data-i="' + i + '">'
        + '<span class="work-row__title">' + chars(p.title) + '</span>'
        + '<span class="sr-only">' + p.cat.join(', ') + '</span>'
        + '</a>';
      list.appendChild(li);
    });
  }
  for (var c = 0; c < REPEATS; c++) buildCopy(c);

  /* ---- loop measurement ------------------------------------------
     One copy's height, taken between the first still-visible item of
     copy 0 and of copy 1 — filtering hides the same items in every
     copy, so that gap is exactly one period whatever is on screen. */
  function measureLoop(){
    var onList = list && list.classList.contains('is-on');
    var box = onList ? list : grid;
    var items = $$((onList ? '.work-row' : '.work-card') + ':not(.is-hidden)', box);
    var first = null, second = null;
    for (var i = 0; i < items.length; i++){
      var k = +items[i].dataset.copy;
      if (k === 0 && !first) first = items[i];
      else if (k === 1 && !second){ second = items[i]; break; }
    }
    if (!first || !second){ loop.block = 0; return; }
    var h = second.getBoundingClientRect().top - first.getBoundingClientRect().top;
    /* too little content to be worth looping — leave it a normal page */
    loop.block = (h > 40 && h * REPEATS > window.innerHeight * 1.5) ? h : 0;
  }
  /* Only pull the position back when it has actually fallen outside the
     middle copy. Doing it unconditionally means every resize snaps the
     viewer to the top — and on a phone the URL bar collapsing IS a
     resize, so the page fought every attempt to scroll down. */
  function recentre(force){
    if (!loop.block) return;
    var y = window.scrollY;
    if (force || y < loop.block || y >= 2 * loop.block) window.scrollTo(0, loop.block);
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
  window.addEventListener('resize', function(){
    window.clearTimeout(rz);
    rz = window.setTimeout(relayout, 200);
  }, { passive:true });
  /* touch and keyboard scrolling never reach the wheel scroller */
  window.addEventListener('scroll', function(){ wrapLoop(null); }, { passive:true });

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
  function markNear(){
    nearRaf = 0;
    var onList = list && list.classList.contains('is-on');
    var items = $$((onList ? '.work-row' : '.work-card') + ':not(.is-hidden)');
    var mid = window.innerHeight / 2, best = null, bestD = Infinity;
    for (var i = 0; i < items.length; i++){
      var r = items[i].getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) continue;
      var d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bestD){ bestD = d; best = items[i]; }
    }
    items.forEach(function(el){ el.classList.toggle('is-near', el === best); });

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
      /* the pointer is on the switch, not on a row — without this the
         hover lock stays stuck on and the preview never comes back */
      rowHover = false;
      /* the two views have different copy heights */
      relayout();
    }
    vbtns.forEach(function(b){
      b.addEventListener('click', function(){ setView(b.dataset.view); });
    });
    /* Measure now — the buttons are already laid out by the time this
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

  function apply(name){
    var shown = 0;
    $$('.work-card', grid).forEach(function(card){
      var ok = name === 'All' || card.dataset.cats.split('|').indexOf(name) > -1;
      card.classList.toggle('is-hidden', !ok);
      if (ok){
        card.classList.remove('is-revealed');
        card.style.setProperty('--d', (shown % 9 * 50) + 'ms');
        shown++;
      }
    });
    /* reflow so removing and re-adding is-revealed replays the stagger */
    void grid.offsetWidth;
    $$('.work-card:not(.is-hidden)', grid).forEach(function(c){ c.classList.add('is-revealed'); });

    /* the same filter drives both views, so switching layout keeps it */
    if (list){
      $$('.work-row', list).forEach(function(row){
        row.classList.toggle('is-hidden',
          !(name === 'All' || row.dataset.cats.split('|').indexOf(name) > -1));
      });
    }
    /* fewer items means a shorter period */
    relayout();
  }
}

/* ==========================================================
   PROJECT PAGE — one template, filled from ?p=N
   ========================================================== */
function initProject(){
  var title = document.getElementById('projTitle');
  if (!title) return;

  var q = parseInt(new URLSearchParams(location.search).get('p'), 10);
  if (isNaN(q)) q = 0;
  q = ((q % PROJECTS.length) + PROJECTS.length) % PROJECTS.length;
  var p = PROJECTS[q];

  document.title = p.title + ' — Rritu Kreativ Studio';
  title.textContent = p.title;
  $('#projYear').textContent = '[' + p.year + ']';
  $('#projCats').textContent = p.cat.join(', ');
  $('#projHero').src = photo('kern' + q + '-hero', 1800, 1100);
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

  $('#projIntro').textContent =
    p.title + ' is a placeholder case study — a ' + p.cat.join(' and ').toLowerCase()
    + ' project. Real photography and copy drop straight into this template; the layout, '
    + 'type and motion are already doing the job.';

  /* body: three text+image movements, layouts cycling per project
     so consecutive projects don't repeat the same page shape */
  var SECTIONS = [
    { h:'Concept',
      t:'The concept leans on geometric precision, high contrast and an essential visual '
      + 'rhythm. Every decision subtracts rather than adds, so the few elements that '
      + 'remain have to carry the whole voice of the brand.' },
    { h:'Identity',
      t:'The identity system runs on a small set of rules — one typeface, one grid, a '
      + 'colour that behaves the same on screen and on paper. Strict enough to keep '
      + 'everything coherent, loose enough to survive real use.' },
    { h:'In use',
      t:'Applied across print, packaging and screen, the system stays recognisable at '
      + 'every size, from a favicon to a facade. The placeholder photography here stands '
      + 'in for that range.' }
  ];
  var body = document.getElementById('projBody');
  SECTIONS.forEach(function(s, k){
    var sec = document.createElement('section');
    sec.className = 'proj-sec';
    var html =
      '<div class="proj-sec__text wrap">'
      + '<p class="label section__kick" data-reveal="up">' + s.h + '</p>'
      + '<p class="proj-sec__p" data-reveal="words">' + s.t + '</p>'
      + '</div>';
    var variant = ['full','two','offset'][(q + k) % 3];
    var seed = 'kern' + q + '-' + k;
    if (variant === 'full'){
      html += '<figure class="fig-full wrap" data-reveal="up"><img src="'
        + photo(seed + 'a', 1800, 1050) + '" alt="" loading="lazy"></figure>';
    } else if (variant === 'two'){
      html += '<div class="fig-two">'
        + '<figure data-reveal="up"><img src="' + photo(seed + 'a', 760, 950) + '" alt="" loading="lazy"></figure>'
        + '<figure data-reveal="up"><img src="' + photo(seed + 'b', 760, 950) + '" alt="" loading="lazy"></figure>'
        + '</div>';
    } else {
      html += '<div class="fig-offset grid">'
        + '<figure data-reveal="up"><img src="' + photo(seed + 'a', 1100, 1300) + '" alt="" loading="lazy"></figure>'
        + '</div>';
    }
    sec.innerHTML = html;
    body.appendChild(sec);
  });

  var n = (q + 1) % PROJECTS.length;
  var next = document.getElementById('nextLink');
  next.href = 'project.html?p=' + n;
  document.getElementById('nextTitle').textContent = PROJECTS[n].title;
}

/* ==========================================================
   STUDIO — the mark, extruded, turning on scroll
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
      + '<linearGradient id="rrChrome" x1="0" y1="0" x2=".28" y2="1">'
      +   '<stop offset="0%" stop-color="#ffffff"/>'
      +   '<stop offset="26%" stop-color="#e8ecf7"/>'
      +   '<stop offset="46%" stop-color="#9aa1ba"/>'
      +   '<stop offset="50%" stop-color="#414659"/>'
      +   '<stop offset="54%" stop-color="#c6ccde"/>'
      +   '<stop offset="72%" stop-color="#ffffff"/>'
      +   '<stop offset="100%" stop-color="#a7aec2"/>'
      + '</linearGradient>'
      + '<path id="rrMarkStudio" fill-rule="evenodd" d="' + MARK_D + '"/>'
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
    /* symmetric, so the mark is lit from both faces and does not go dark
       for half of every rotation */
    var d = 1 - Math.abs(2 * t - 1);         /* 0 at either face, 1 mid-depth */
    var v = 1 - 0.52 * d + 0.18 * Math.cos(d * Math.PI * 2.5);
    v = Math.max(0.30, Math.min(1, v));
    var k = (1 - v) * 0.45;                 /* environment tint, darks only */
    return 'rgb(' + Math.round(236 * v * (1 - k) + 67 * k) + ','
                  + Math.round(240 * v * (1 - k) + 27 * k) + ','
                  + Math.round(250 * v * (1 - k) + 77 * k) + ')';
  }

  function build(){
    /* Turned edge-on the silhouette sweeps far wider than the flat face,
       so a mark sized to look right head-on leaves the frame mid-turn.
       Smaller than a section centrepiece, too: this one is over the copy
       for the whole page, not just one moment. */
    var w = Math.min(window.innerWidth * 0.28, 340);
    var h = w * ASPECT;
    var depth = w * 0.17;
    /* the edge-on view is the hard case — side on, the slices spread
       across the full depth with nothing overlapping them, so any gap
       shows as banding. Phones get fewer: a third the size needs a
       third the slices, and this is the most expensive thing here. */
    var layers = window.innerWidth < 700 ? 20 : 38;
    var step = depth / (layers - 1);
    var html = '';
    for (var i = 0; i < layers; i++){
      var t = i / (layers - 1);
      html += '<div class="mark-slice" style="width:' + w + 'px;height:' + h
        + 'px;margin-left:' + (-w / 2) + 'px;margin-top:' + (-h / 2)
        + 'px;transform:translateZ(' + (depth / 2 - i * step).toFixed(2) + 'px)">'
        + '<svg viewBox="0 0 1000 516.06"><use href="#rrMarkStudio" fill="'
        + ((i === 0 || i === layers - 1) ? 'url(#rrChrome)' : shade(t)) + '"/></svg></div>';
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
    { p:0.00, x:0.78, y:0.62, s:1.00 },   /* hero — right of the headline  */
    { p:0.18, x:0.20, y:0.34, s:0.64 },   /* above the reading column      */
    { p:0.36, x:0.52, y:0.26, s:0.92 },   /* over the display heading      */
    { p:0.55, x:0.86, y:0.58, s:0.56 },   /* out to the right margin       */
    { p:0.74, x:0.16, y:0.32, s:0.58 },   /* and the left                  */
    { p:0.90, x:0.84, y:0.62, s:0.62 },
    { p:1.00, x:0.56, y:0.44, s:0.90 }    /* footer — room to be big again */
  ];
  function sample(p){
    var a = WAY[0], b = WAY[WAY.length - 1];
    for (var i = 0; i < WAY.length - 1; i++){
      if (p >= WAY[i].p && p <= WAY[i + 1].p){ a = WAY[i]; b = WAY[i + 1]; break; }
    }
    var span = b.p - a.p;
    var t = span > 0 ? (p - a.p) / span : 0;
    t = t * t * (3 - 2 * t);                 /* smoothstep: no corners at the joins */
    return { x:a.x + (b.x - a.x) * t, y:a.y + (b.y - a.y) * t, s:a.s + (b.s - a.s) * t };
  }

  function progress(){
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }

  var cur = null, drift = 0, raf = 0, running = false;
  function frame(){
    drift += 0.0012;                         /* alive even when nothing scrolls */
    var p = progress(), w = sample(p);
    var tx = w.x * window.innerWidth, ty = w.y * window.innerHeight;
    var trot = p * Math.PI * 6 + drift;      /* three turns down the page */
    if (!cur) cur = { x:tx, y:ty, s:w.s, rot:trot };
    cur.x   += (tx - cur.x) * 0.07;
    cur.y   += (ty - cur.y) * 0.07;
    cur.s   += (w.s - cur.s) * 0.07;
    cur.rot += (trot - cur.rot) * 0.08;
    /* Z leftmost so it is the outermost rotation — that is the diagonal
       set on screen. X next, so the spin runs about a tilted axis and
       you get a look at the top face instead of a flat silhouette. */
    var roll = -15 + Math.sin(cur.rot * 0.2) * 6;
    var tilt = -9  + Math.sin(cur.rot * 0.3) * 5;
    mark.style.transform =
      'translate3d(' + cur.x.toFixed(1) + 'px,' + cur.y.toFixed(1) + 'px,0)' +
      ' scale(' + cur.s.toFixed(3) + ')' +
      ' rotateZ(' + roll.toFixed(2) + 'deg)' +
      ' rotateX(' + tilt.toFixed(2) + 'deg)' +
      ' rotateY(' + (cur.rot * 57.2958).toFixed(2) + 'deg)';
    raf = running ? requestAnimationFrame(frame) : 0;
  }

  function start(){ if (!running){ running = true; raf = requestAnimationFrame(frame); } }
  function stop(){ running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  start();
  /* nothing to animate for a tab nobody is looking at */
  document.addEventListener('visibilitychange', function(){
    if (document.visibilityState === 'hidden') stop(); else start();
  });

  var rw = 0;
  window.addEventListener('resize', function(){
    window.clearTimeout(rw);
    rw = window.setTimeout(function(){ build(); cur = null; }, 200);
  }, { passive:true });
}

/* ==========================================================
   MOTION KERNEL — same behaviour as the homepage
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
  function onScroll(){ if (nav) nav.classList.toggle('is-stuck', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive:true });
  onScroll();

  /* mobile menu */
  var btn = document.getElementById('menuBtn');
  var menu = document.getElementById('mobileMenu');
  function setMenu(open){
    if (!btn || !menu) return;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Close' : 'Menu';
    document.body.classList.toggle('menu-open', open);
  }
  if (btn && menu){
    btn.addEventListener('click', function(){ setMenu(!menu.classList.contains('is-open')); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') setMenu(false); });
  }

  /* language toggle (visual state only) */
  var langBtns = $$('.nav__lang-btn');
  langBtns.forEach(function(b){
    b.addEventListener('click', function(){
      langBtns.forEach(function(o){ o.classList.remove('is-active'); });
      b.classList.add('is-active');
    });
  });

  /* custom cursor — delegated, so generated cards get it too */
  var cursor = document.getElementById('cursor');
  var cursorLabel = document.getElementById('cursorLabel');
  if (cursor && window.matchMedia('(hover: hover)').matches){
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    window.addEventListener('mousemove', function(e){
      tx = e.clientX; ty = e.clientY;
      cursor.classList.add('is-visible');
      if (!raf) raf = requestAnimationFrame(loop);
    });
    var loop = function(){
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      cursor.style.transform = 'translate(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px)';
      raf = (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) ? requestAnimationFrame(loop) : null;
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

  /* smooth wheel scroll — the Lenis-style glide, wheel only;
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
      /* never clamped while looping — wrapLoop() carries it round instead
         of letting it pile up against the end of the document */
      sm.t = loop.block ? sm.t + d : Math.max(0, Math.min(sm.t + d, maxS()));
      startS();
    }, { passive:false });
    window.addEventListener('scroll', function(){
      /* touch, keyboard and find-in-page move the real position without
         going through the scroller — wrap those too */
      if (!sm.run){ wrapLoop(null); sm.t = sm.c = window.scrollY; }
    }, { passive:true });
    sm.t = sm.c = window.scrollY;
  }

  /* ---- page wipe ------------------------------------------------ */
  var wipe = document.getElementById('wipe');

  /* arrival: the head script set html.wipe-in before paint, so the
     sheet is already covering — lift it once we're ready */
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
       the covered state — but rAF never fires in a background tab, so a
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
}

/* ==========================================================
   BOOT — builders first, kernel second
   ========================================================== */
buildFooter();
var page = document.body.getAttribute('data-page');
if (page === 'works') initWorks();
if (page === 'project') initProject();
/* Every sub-page, not just studio — K95 carries the mark on every page.
   The homepage is left out on purpose: its tunnel already holds the same
   mark at the centre of the scene for the whole scroll. */
initSiteMark();
initMotion();

})();
