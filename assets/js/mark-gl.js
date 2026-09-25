/* ============================================================
   THE RR MARK, SOLID. Homepage only.

   The mark in index.html is 40 flat copies of the glyph stacked in
   depth, which is as far as CSS goes: turned edge-on the stack shows
   as stripes, and the gold is a painted gradient that cannot catch a
   light. This builds the real object instead, the way K95 build their
   centrepiece: the traced RR outline (#rrMark in the page) extruded
   into a solid with a rounded bevel on every edge, in polished gold
   with a clear-coat, lit by a studio environment so the faces and the
   bevels pick up highlights as it turns.

   It does not move itself. The page's render loop still decides the
   pose, spin, tumble, lean and swell, and publishes it as
   window.__markPose every frame; this reads it and draws. The canvas
   sits in the 3D scene where the mark is, a plane at the centre of the
   ring, so the prints still pass in front of it and behind it.

   Loaded after the page is up. Until it has drawn its first frame the
   stacked mark stays; then the two crossfade and the stack is removed.
   No WebGL, or anything failing here, and the stacked mark simply
   stays.
   ============================================================ */
import * as THREE from '../vendor/three/three.module.min.js';

const mark = document.getElementById('mark3d');
const world = document.getElementById('world');
const path = document.getElementById('rrMark');
if (mark && world && path && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  try { start(); } catch (e) { /* the stacked mark stays */ }
}

/* The trace has small stair-steps along its straight runs, a few units
   up then a few along, which the bevel turned into ridges catching the
   light down every edge. Ramer-Douglas-Peucker drops every point that
   sits within 2.2 units of the line through its neighbours: the steps
   go, the real corners (far more than 2.2 off any line) stay sharp. */
function simplify(pts, eps) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const A = pts[a], B = pts[b];
    const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
    let far = -1, best = eps;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * (pts[i].x - A.x) - dx * (pts[i].y - A.y)) / len;
      if (d > best) { best = d; far = i; }
    }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((p, i) => keep[i]);
}

/* #rrMark is straight segments only: "M x,y x,y ... Z" per piece. Four
   pieces, the two letters and the two counters punched through them;
   a piece lying inside another is that one's hole. */
function shapesFromPath(d) {
  const polys = d.split(/M/i).map(s => s.replace(/Z/gi, '').trim()).filter(Boolean).map(s => {
    const n = s.split(/[\s,]+/).map(Number);
    const pts = [];
    for (let i = 0; i + 1 < n.length; i += 2) pts.push(new THREE.Vector2(n[i], -n[i + 1]));   /* SVG y runs down */
    return simplify(pts, 2.2);
  });
  const inside = (p, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  };
  const outers = [], holes = [];
  polys.forEach((poly, i) => {
    const host = polys.findIndex((o, k) => k !== i && inside(poly[0], o));
    (host < 0 ? outers : holes).push({ poly, host, i });
  });
  /* A hole has to wind the opposite way to its outline. ExtrudeGeometry
     only checks the holes when it has had to turn the OUTLINE round, and
     the trace draws both in the same direction, so the holes' inner
     walls came out facing into the metal and were culled: the counters
     read as flat cut-outs, sky straight through, no wall inside. */
  const cw = THREE.ShapeUtils.isClockWise;
  return outers.map(o => {
    const shape = new THREE.Shape(o.poly);
    holes.filter(h => h.host === o.i).forEach(h => {
      const pts = cw(h.poly) === cw(o.poly) ? h.poly.slice().reverse() : h.poly;
      shape.holes.push(new THREE.Path(pts));
    });
    return shape;
  });
}

function start() {
  const cv = document.createElement('canvas');
  cv.className = 'mark-gl';
  cv.setAttribute('aria-hidden', 'true');

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  /* AgX, not ACES: ACES bends a saturated yellow toward orange, and the
     gold came out copper whenever a face was half lit */
  renderer.toneMapping = THREE.AgXToneMapping;
  /* 0.95, and every lamp below a pale gold rather than white. At 1.25
     with white softboxes, a face caught square to a lamp, or edge on,
     where polished metal mirrors the room almost untinted, went past
     what AgX keeps saturated and bleached to cream: measured over 75
     poses, 16% of the mark on average and nearly half of it at worst.
     Now under 1% on average, and the brightest face stays gold. The
     clear-coat is down to 0.3 for the same reason: it reflects the
     lamps colourless, a white film over the gold. */
  renderer.toneMappingExposure = 0.95;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  /* The room the metal reflects, and the whole of the look. Polished
     metal has no colour of its own to show, only its surroundings, so
     an evenly lit room (three.js's RoomEnvironment, tried first) left
     it a pale, even gold. This is a product studio instead: a dark room
     in the page's own purple, with long softboxes, a broad one overhead,
     a tall strip either side (the right one warm) and a low fill in
     front. The walls a warm neutral grey: purple walls, the page's own
     colour, mixed into the gold and turned it copper. Bright bands sliding over deep shadow as it turns is what
     reads as expensive. */
  const studio = new THREE.Scene();
  studio.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16),
    new THREE.MeshBasicMaterial({ color: 0x3d3634, side: THREE.BackSide })));
  function softbox(w, h, x, y, z, hex, power) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  }
  /* Behind the viewer, where a face turned toward the screen looks:
     two broad panels with a dark gap between them, which lays a
     horizon across the face, bright gold above and below a darker
     band, the look polished metal is known by. The first version left
     this side of the room dark and the face read as bronze. */
  softbox(60, 16, 0, 11, 34, 0xffe7b4, 1.7);    /* front, upper */
  softbox(60, 14, 0, -14, 34, 0xffecc4, 1.5);   /* front, lower */
  softbox(34, 7, 0, 24, 4, 0xffe4ac, 2.0);      /* overhead */
  softbox(5, 30, -22, 2, 10, 0xffe7b4, 2.4);    /* key strip, left */
  softbox(5, 26, 22, -1, 6, 0xffe2b8, 1.8);     /* warm strip, right */
  softbox(40, 10, 0, -28, -4, 0x8a4a9a, 0.6);   /* a touch of the page's purple, bounced up */
  /* and round the back and underneath, so no angle of the tumble looks
     into nothing: with only the front lit, turned faces went chocolate */
  softbox(50, 18, 0, 4, -36, 0xffe4b0, 1.4);    /* behind */
  softbox(40, 30, 0, -34, 14, 0xffe7b8, 0.9);   /* floor bounce */
  softbox(6, 30, -30, 0, -14, 0xffe7b4, 1.6);   /* back left strip */
  softbox(6, 30, 30, 0, -14, 0xffe2b8, 1.6);    /* back right strip */
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, 0.02).texture;
  /* two lamps for the specular glints the soft room cannot give */
  const key = new THREE.DirectionalLight(0xffe6b8, 1.4); key.position.set(-5, 4, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc08a, 1.0); rim.position.set(6, 1, -4); scene.add(rim);

  /* in the path's own units (1000 wide); the bevel rounds every edge,
     the thing that catches a line of light as it turns */
  const geo = new THREE.ExtrudeGeometry(shapesFromPath(path.getAttribute('d')), {
    depth: 120, bevelEnabled: true, bevelThickness: 16, bevelSize: 7, bevelSegments: 6, curveSegments: 1
  });
  geo.center();
  const coarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const mat = coarse
    ? new THREE.MeshStandardMaterial({ color: 0xffcc2a, metalness: 1, roughness: 0.16, envMapIntensity: 1.4 })
    : new THREE.MeshPhysicalMaterial({
        color: 0xffcc2a, metalness: 1, roughness: 0.1, envMapIntensity: 1.45,
        clearcoat: 0.3, clearcoatRoughness: 0.04
      });
  const mesh = new THREE.Mesh(geo, mat);
  const pose = new THREE.Group();
  pose.add(mesh);
  scene.add(pose);

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 100000);

  /* sized off the page's own numbers: the mark's width and the scene's
     perspective, so it stands exactly where and as large as the stacked
     one did, seen through the same lens */
  let side = 0, lastKey = '';
  function fit() {
    const d = window.__markDims;
    if (!d || !d.w || !d.persp) return false;
    const key = d.w.toFixed(1) + '|' + d.persp.toFixed(1);
    if (key === lastKey) return true;
    lastKey = key;
    side = Math.ceil(d.w * 1.45);                       /* room for the tumble and the swell */
    cv.style.width = cv.style.height = side + 'px';
    cv.style.left = cv.style.top = (-side / 2) + 'px';
    renderer.setSize(side, side, false);
    camera.fov = 2 * Math.atan(side / 2 / d.persp) * 180 / Math.PI;
    camera.position.set(0, 0, d.persp);
    camera.near = d.persp * 0.05; camera.far = d.persp * 4;
    camera.updateProjectionMatrix();
    mesh.scale.setScalar(d.w / 1000);
    return true;
  }

  /* The page's pose, turned into three.js terms. CSS applies
     rotateZ(roll) rotateX(pitch) rotateY(spin) with y running DOWN;
     with y up, the X and Z turns change sign and Y does not, and the
     'ZXY' order composes them in the same sequence. */
  const RAD = Math.PI / 180;
  let lastT = -1, shown = false;
  function frame() {
    requestAnimationFrame(frame);
    const p = window.__markPose;
    if (!p || p.t === lastT || !fit()) return;
    lastT = p.t;
    pose.rotation.set(-p.pitch * RAD, p.spin * RAD, -p.roll * RAD, 'ZXY');
    pose.scale.setScalar(p.swell);
    renderer.render(scene, camera);
    if (!shown) {
      shown = true;
      world.appendChild(cv);
      /* crossfade: the solid comes up while the stack goes, then the
         stack is removed and the page stops turning it */
      requestAnimationFrame(() => {
        mark.classList.add('is-leaving');
        cv.classList.add('is-on');
        setTimeout(() => {
          window.__markGL = true;
          mark.querySelectorAll('.logo3d__layer').forEach(el => el.remove());
        }, 700);
      });
    }
  }
  cv.addEventListener('webglcontextlost', e => {
    /* hand the mark back: the page rebuilds the stack on its next resize,
       and meanwhile shows nothing broken */
    e.preventDefault();
    window.__markGL = false;
    cv.remove();
    mark.classList.remove('is-leaving');
    window.dispatchEvent(new Event('resize'));
  });
  requestAnimationFrame(frame);
}
