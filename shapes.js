// Белые 3D-фигуры на первом экране: каждая услуга показывает свою, между ними облако точек
import * as T from "./lib/three.module.min.js";
const stage = document.getElementById("stage"), links = [...document.querySelectorAll("#menu a")];
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
let gl;
try { gl = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { stage.remove(); }
if (gl) {
  stage.append(gl.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 50), root = new T.Group();
  cam.position.z = 9;
  scene.add(root, new T.HemisphereLight(0xffffff, 0xd9cfc6, 1.9));
  const sun = new T.DirectionalLight(0xffffff, 2.4); sun.position.set(-4, 6, 5); scene.add(sun);
  const clay = new T.MeshStandardMaterial({ color: 0xf1eeea, roughness: .75 }), red = new T.MeshStandardMaterial({ color: 0xd2320f, roughness: .6 });
  const mesh = (g, m = clay, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
  const slab = (pts, depth, bevel = .09) => {
    const s = new T.Shape(pts.map(p => new T.Vector2(...p)));
    return new T.ExtrudeGeometry(s, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5 }).translate(0, 0, -depth / 2);
  };
  const round = (w, h, r, depth) => {
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return new T.ExtrudeGeometry(s, { depth, bevelSize: .05, bevelThickness: .05, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -depth / 2);
  };
  const group = (...m) => { const g = new T.Group(); g.add(...m); return g; };
  const wing = (...p) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
  const paper = clay.clone(); paper.side = T.DoubleSide; paper.color.set(0xcfc8bf); const fold = red.clone(); fold.side = T.DoubleSide;
  const star = r => {
    const s = new T.Shape(), k = r * .1;
    s.moveTo(0, r); s.quadraticCurveTo(k, k, r, 0); s.quadraticCurveTo(k, -k, 0, -r); s.quadraticCurveTo(-k, -k, -r, 0); s.quadraticCurveTo(-k, k, 0, r);
    return new T.ExtrudeGeometry(s, { depth: r * .25, bevelSize: r * .05, bevelThickness: r * .07, bevelSegments: 4, curveSegments: 20 }).translate(0, 0, -r * .125);
  };
  const shapes = [
    // Видео: кольцо и треугольник воспроизведения
    group(mesh(new T.TorusGeometry(1.75, .24, 28, 90)), mesh(slab([[-.5, -.85], [-.5, .85], [.95, 0]], .4), red)),
    // Сайт: окно браузера
    group(mesh(round(3.8, 2.7, .22, .25)), mesh(round(3.4, .16, .07, .06), clay, 0, .95, .22), mesh(round(1.5, 1.2, .08, .1), red, -.9, -.2, .22),
      mesh(round(1.5, .16, .07, .1), clay, .95, .3, .22), mesh(round(1.5, .16, .07, .1), clay, .95, -.1, .22), mesh(round(.9, .3, .1, .1), red, .65, -.62, .22)),
    // Telegram: бумажный самолётик
    group(mesh(wing(2.1, 1.1, 0, -2.1, .3, .7, -.6, -.35, .05), paper), mesh(wing(2.1, 1.1, 0, -.1, -.6, .05, .9, -1.5, .7), paper),
      mesh(wing(2.1, 1.1, 0, -.6, -.35, .05, -.5, -1.45, -.25), fold), mesh(wing(2.1, 1.1, 0, -.5, -1.45, -.25, -.1, -.6, .05), fold)),
    // Программа: столбцы отчёта
    group(...[1.1, 1.8, 1.4, 2.9].map((h, i) => mesh(round(.66, h, .1, .6), i === 3 ? red : clay, -1.4 + i * .93, h / 2 - 1.3, 0)), mesh(round(4, .18, .07, .95), clay, 0, -1.5, 0)),
    // Обучение ИИ: искра
    group(mesh(star(2), red, -.35, -.15, 0), mesh(star(.85), clay, 1.6, 1.25, .2), mesh(star(.55), clay, 1.55, -1.35, .1)),
  ];
  // Точки на поверхности каждой фигуры
  const N = 2600, clouds = shapes.map(g => {
    const tris = []; let area = 0; const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    g.updateMatrixWorld(true);
    g.children.forEach(m => {
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = geo.attributes.position;
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(p, i + 1).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(p, i + 2).applyMatrix4(m.matrixWorld);
        area += b.clone().sub(a).cross(c.clone().sub(a)).length(); tris.push([area, a.clone(), b.clone(), c.clone()]);
      }
    });
    const out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const r = Math.random() * area; let lo = 0, hi = tris.length - 1;
      while (lo < hi) { const m = lo + hi >> 1; tris[m][0] < r ? lo = m + 1 : hi = m; }
      let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const [, p, q, s] = tris[lo];
      ["x", "y", "z"].forEach((k, j) => out[i * 3 + j] = p[k] + (q[k] - p[k]) * u + (s[k] - p[k]) * v);
    }
    return out;
  });
  const noise = Float32Array.from({ length: N * 3 }, () => (Math.random() - .5) * 2.4);
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(clouds[0].slice(), 3));
  const dots = new T.Points(geo, new T.PointsMaterial({ color: 0x3b3835, size: .022, transparent: true, opacity: 0 })); dots.frustumCulled = false;
  root.add(dots, ...shapes);
  let cur = 0, from = 0, t = 1, hold = 0, held = false, seen = true, last = 0, mx = 0, my = 0;
  const mark = () => links.forEach((l, i) => l.classList.toggle("on", i === cur));
  const go = i => { if (i === cur) return; from = cur; cur = i; t = calm ? 1 : 0; hold = 0; mark(); if (calm) draw(0); };
  const ease = x => x * x * (3 - 2 * x), clamp = x => Math.min(1, Math.max(0, x));
  function draw(dt) {
    t = Math.min(1, t + dt / 1.5);
    const out = 1 - ease(clamp(t / .25)), inn = ease(clamp((t - .72) / .28)), k = ease(clamp((t - .12) / .7)), burst = Math.sin(Math.PI * k);
    shapes.forEach((s, i) => { const v = i === cur ? (t >= 1 ? 1 : inn) : i === from && t < 1 ? out : 0; s.visible = v > .01; s.scale.setScalar(.82 + .18 * v);
      s.children.forEach(m => m.scale.setScalar(Math.max(v, .001))); });
    dots.material.opacity = t >= 1 ? 0 : Math.min(1, 4 * Math.min(t, 1 - t)); dots.visible = t < 1;
    if (t < 1) { const p = geo.attributes.position.array, A = clouds[from], B = clouds[cur]; for (let i = 0; i < p.length; i++) p[i] = A[i] + (B[i] - A[i]) * k + noise[i] * burst * .55; geo.attributes.position.needsUpdate = true; }
    const s = last / 1000; root.rotation.y = calm ? -.4 : -.15 + Math.sin(s * .55) * .5 + mx * .35; root.rotation.x = .14 + (calm ? 0 : Math.sin(s * .4) * .08 + my * .2); root.position.y = calm ? 0 : Math.sin(s * .9) * .07;
    gl.render(scene, cam);
  }
  new ResizeObserver(([e]) => { const { width: w, height: h } = e.contentRect; if (!w || !h) return; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.position.z = Math.max(9, 9.6 / cam.aspect); cam.updateProjectionMatrix(); draw(0); }).observe(stage);
  links.forEach((l, i) => { const on = () => { held = true; go(i); }, off = () => { held = false; hold = 0; }; l.addEventListener("pointerenter", on); l.addEventListener("focus", on); l.addEventListener("pointerleave", off); l.addEventListener("blur", off); });
  addEventListener("pointermove", e => { mx += (e.clientX / innerWidth - .5 - mx) * .1; my += (e.clientY / innerHeight - .5 - my) * .1; }, { passive: true });
  mark();
  if (!calm) {
    let id = 0;
    const tick = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!held && t >= 1 && (hold += dt) > 3.6) go((cur + 1) % shapes.length); draw(dt); id = requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => { cancelAnimationFrame(id); if (e.isIntersecting) id = requestAnimationFrame(tick); }).observe(stage);
  }
}
