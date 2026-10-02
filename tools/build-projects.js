/* ============================================================
   One page per project, at /project/<slug>/.

   project/index.html is the template every case study is laid out in.
   This writes a copy of it into project/<slug>/index.html for each entry
   in PROJECTS (assets/js/site.js), so a project has a short address of
   its own, /project/selita/ rather than /project/?p=selita, and, since
   a link scraper does not run JavaScript, a title, a description and a
   preview picture of its own instead of one card shared by all eleven.

   The copies are GENERATED. Edit project/index.html, never them, then:

       node tools/build-projects.js

   Run it again after anything that changes the template, including the
   ?v= cache stamps on site.css and site.js, and after adding, renaming
   or removing a client. It also keeps sitemap.xml's project addresses
   in step. No dependencies; Node only.

   The preview pictures (assets/img/og/project-<slug>.jpg, 1200x630) are
   cut from each hero photograph separately; a project without one falls
   back to the shared share-project.jpg.
   ============================================================ */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const HOST = 'https://rritukreativ.studio';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* PROJECTS, read straight out of site.js so there is one list */
const js = read('assets/js/site.js');
const a = js.indexOf('var PROJECTS = [');
const b = js.indexOf('\n];', a);
const PROJECTS = (new Function('return ' + js.slice(a + 'var PROJECTS ='.length, b + 2)))();

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const slugOf = p => p.slug || slug(p.title);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* a description a search result can show whole: the intro, cut at a word */
function short(s, n) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.]$/, '') + '…';
}

const template = read('project/index.html');
function must(html, from, to) {
  if (html.indexOf(from) < 0) throw new Error('template no longer contains: ' + from);
  return html.split(from).join(to);
}

/* drop pages for clients that are gone, so no stale address lingers */
const dir = path.join(ROOT, 'project');
const live = new Set(PROJECTS.map(slugOf));
fs.readdirSync(dir, { withFileTypes: true }).forEach(d => {
  if (d.isDirectory() && !live.has(d.name)) fs.rmSync(path.join(dir, d.name), { recursive: true });
});

PROJECTS.forEach(p => {
  const s = slugOf(p);
  const url = HOST + '/project/' + s + '/';
  const title = esc(p.title + ' | Rritu Kreativ Studio');
  const desc = esc(short(p.intro || (p.title + ', a project by Rritu Kreativ Studio.'), 158));
  const hasOg = fs.existsSync(path.join(ROOT, 'assets/img/og/project-' + s + '.jpg'));
  const og = HOST + '/assets/img/og/' + (hasOg ? 'project-' + s : 'share-project') + '.jpg';

  let h = template;
  /* one folder deeper than the template */
  h = must(h, '="../', '="../../');
  h = must(h, '<title>Project | Rritu Kreativ Studio</title>', '<title>' + title + '</title>');
  h = must(h, '<meta name="description" content="A Rritu Kreativ Studio project.">',
              '<meta name="description" content="' + desc + '">\n<link rel="canonical" href="' + url + '">');
  /* the template itself is kept out of search results; its copies are not */
  h = must(h, '<meta name="robots" content="noindex">\n', '');
  h = must(h, '<meta property="og:type" content="article">',
              '<meta property="og:type" content="article">\n<meta property="og:url" content="' + url + '">');
  h = must(h, 'content="Selected work | Rritu Kreativ Studio"', 'content="' + title + '"');
  h = must(h, 'content="A project by Rritu Kreativ Studio."', 'content="' + desc + '"');
  h = must(h, 'content="' + HOST + '/assets/img/og/share-project.jpg"', 'content="' + og + '"');
  h = must(h, '<meta property="og:image:alt" content="Rritu Kreativ Studio">',
              '<meta property="og:image:alt" content="' + esc(p.title) + '">');
  /* the name is in the page before any script runs */
  h = must(h, 'id="projTitle" data-reveal="words">Project</h1>', 'id="projTitle" data-reveal="words">' + esc(p.title) + '</h1>');
  h = must(h, '<!doctype html>', '<!doctype html>\n<!-- GENERATED from project/index.html by tools/build-projects.js. Edit the template, not this file. -->');

  fs.mkdirSync(path.join(dir, s), { recursive: true });
  fs.writeFileSync(path.join(dir, s, 'index.html'), h);
});

/* the sitemap's project addresses, rewritten from the same list */
let map = read('sitemap.xml');
const block = PROJECTS.map(slugOf).sort().map(s =>
  '  <url>\n    <loc>' + HOST + '/project/' + s + '/</loc>\n    <priority>0.7</priority>\n  </url>\n').join('');
const first = map.search(/  <url>\s*<loc>[^<]*\/project\//);
const end = map.indexOf('</urlset>');
if (first > 0 && end > first) {
  map = map.slice(0, first) + block + map.slice(end);
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), map);
}

console.log('built ' + PROJECTS.length + ' project pages: ' + PROJECTS.map(slugOf).join(', '));
