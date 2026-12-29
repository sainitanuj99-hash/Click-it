// The homepage street: Jaipur skyline and the four Clickit vehicles, drawn with three.js.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Units are metres. Vehicles face +x; the city moves past them towards -x.
export function createScene(canvas, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.55;
  const FOG = new THREE.Color().setRGB(.07, .69, .755, THREE.SRGBColorSpace); scene.fog = new THREE.Fog(FOG, 20, 66);
  const cam = new THREE.PerspectiveCamera(22, 1, 1, 160);

  const sun = new THREE.DirectionalLight(0xeafcff, 2.9); sun.position.set(7, 12, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -4, near: 5, far: 30 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = 5;
  scene.add(sun, new THREE.HemisphereLight(0x9beef7, 0x033445, 0.9));

  /* ---------- materials ---------- */
  const paint = c => new THREE.MeshStandardMaterial({ color: c, roughness: .2, envMapIntensity: 1.15 });
  const M = { or: paint(0x00a9ba), wh: paint(0xf4f1ee), bk: paint(0x021c27),
    trim: new THREE.MeshStandardMaterial({ color: 0x0c1a21, roughness: .62 }), rub: new THREE.MeshStandardMaterial({ color: 0x141211, roughness: .88 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x0c1418, roughness: .04, metalness: .35, envMapIntensity: 2.4 }),
    met: new THREE.MeshStandardMaterial({ color: 0xc9c9cb, roughness: .26, metalness: .95 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0cf, emissiveIntensity: .9, roughness: .15 }), amb: new THREE.MeshStandardMaterial({ color: 0x9df3fa, emissive: 0x01c6d7, emissiveIntensity: .7, roughness: .3 }), red: new THREE.MeshStandardMaterial({ color: 0xc41208, roughness: .25 }),
    box: new THREE.MeshStandardMaterial({ color: 0xc08a55, roughness: .85 }), tape: new THREE.MeshStandardMaterial({ color: 0xe0b988, roughness: .5 }),
    cloth: new THREE.MeshStandardMaterial({ color: 0x07181f, roughness: .9 }), skin: new THREE.MeshStandardMaterial({ color: 0x9a5c38, roughness: .65 }), shoe: new THREE.MeshStandardMaterial({ color: 0xf1eeea, roughness: .7 }) };

  /* ---------- modelling helpers ---------- */
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m };
  const rb = (g, mat, w, h, d, x, y, z, r = .03) => add(g, new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat, x, y, z);
  // a side profile: [x,y] points, or {a:[cx,cy,r]} for a wheel arch travelled front to back
  const prof = pts => { const s = new THREE.Shape(); pts.forEach((p, i) => { if (p.a) s.absarc(p.a[0], p.a[1], p.a[2], 0, Math.PI, false); else if (p.length === 4) s.quadraticCurveTo(...p); else i ? s.lineTo(...p) : s.moveTo(...p) }); s.closePath(); return s };
  const ext = (g, mat, pts, w, b = .05, z = 0) => { const geo = new THREE.ExtrudeGeometry(prof(pts), { depth: w - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 5, curveSegments: 28 }); geo.translate(0, 0, -(w - 2 * b) / 2); return add(g, geo, mat, 0, 0, z) };
  const slab = (g, mat, A, B, w, t, off = 0) => { const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), m = rb(g, mat, L, t, w, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0, t / 2); m.rotation.z = Math.atan2(dy, dx); m.position.x += -dy / L * off; m.position.y += dx / L * off; return m };
  const V3 = (...a) => new THREE.Vector3(...a);
  const limb = (g, mat, p, q, r) => { const a = V3(...p), b = V3(...q), m = add(g, new THREE.CapsuleGeometry(r, a.distanceTo(b), 8, 20), mat); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), b.sub(a).normalize()); return m };
  const cyl = (g, mat, r, h, x, y, z, axis = 'z', r2 = r) => { const m = add(g, new THREE.CylinderGeometry(r2, r, h, 36), mat, x, y, z); if (axis === 'z') m.rotation.x = Math.PI / 2; if (axis === 'x') m.rotation.z = Math.PI / 2; return m };
  const both = (z, f) => { f(z); f(-z) };

  const wheel = (g, x, z, r, w, spoke = 5) => { const o = new THREE.Group(), s = Math.sign(z) || 1; o.position.set(x, r, z);
    const k = w / 2, t = [[r * .62, -k], [r * .86, -k], [r * .97, -k * .72], [r, -k * .3], [r, k * .3], [r * .97, k * .72], [r * .86, k], [r * .62, k]].map(p => new THREE.Vector2(...p));
    add(o, new THREE.LatheGeometry(t, 56), M.rub).rotation.x = Math.PI / 2; cyl(o, M.trim, r * .62, w * .7, 0, 0, 0);
    const rim = add(o, new THREE.TorusGeometry(r * .6, r * .045, 12, 56), M.met, 0, 0, s * k * .92);
    for (let i = 0; i < spoke; i++) { const p = new THREE.Group(); p.rotation.z = i / spoke * Math.PI * 2; rb(p, M.met, r * .17, r * .5, w * .12, 0, r * .34, s * k * .82, .012); o.add(p) }
    cyl(o, M.met, r * .17, w * .16, 0, 0, s * k * .88); if (!z) both(k * .88, q => cyl(o, M.met, r * .17, w * .12, 0, 0, q)); g.add(o); (g.userData.wheels ||= []).push([o, r]); return rim };

  /* ---------- livery drawn from the real logo ---------- */
  const logo = new Image(), pin = new Image(); const panels = [];
  const panel = (g, w, h, x, y, z, draw, px = 512) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const mt = new THREE.MeshStandardMaterial({ map: tx, color: 0xdedede, transparent: true, roughness: .3 }); const f = () => { const k = c.getContext('2d'); k.clearRect(0, 0, c.width, c.height); draw(k, c.width, c.height); tx.needsUpdate = true }; panels.push(f); f();
    both(z, q => { const m = add(g, new THREE.PlaneGeometry(w, h), mt, x, y, q); m.castShadow = false; if (q < 0) m.rotation.y = Math.PI }) };
  const putLogo = (k, W, H, s, cy = .5) => { if (!logo.naturalWidth) return; const w = W * s, h = w * logo.naturalHeight / logo.naturalWidth; k.drawImage(logo, (W - w) / 2, H * cy - h / 2, w, h) };
  // the C-pin above the wordmark, as on the uniforms and trucks in the photos
  const lockup = (k, W, H, cy, h) => { if (!logo.naturalWidth || !pin.naturalWidth) return; const ph = h * .62, pw = ph * 80 / 104, wh = h * .33, ww = wh * logo.naturalWidth / logo.naturalHeight, y = H * cy - h / 2; k.drawImage(pin, (W - pw) / 2, y, pw, ph); k.drawImage(logo, (W - ww) / 2, y + h - wh, ww, wh) };

  const carton = (w, h, d) => { const g = new THREE.Group(); rb(g, M.box, w, h, d, 0, h / 2, 0, .012); rb(g, M.tape, w * 1.004, h * 1.006, .055, 0, h / 2, 0, .004); return g };

  /* ---------- vehicles ---------- */
  // Clickit's own rider artwork, standing in the scene as an upright card that always faces the camera
  function artwork(src, ratio, height, len, az) { const g = new THREE.Group(), b = new THREE.Group(); g.add(b); g.userData.wheels = [];
    const tx = new THREE.TextureLoader().load(src, () => { dirty = true }); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(height * ratio, height); geo.translate(0, height / 2, 0); const card = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, fog: false, depthWrite: false, depthTest: false })); card.renderOrder = 5; b.add(card); card.material.onBeforeCompile = sd => { sd.fragmentShader = sd.fragmentShader.replace('#include <map_fragment>', 'vec4 sampledDiffuseColor = texture2D( map, vMapUv, -0.8 ); diffuseColor *= sampledDiffuseColor;') };
    const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d'), r = k.createRadialGradient(128, 128, 8, 128, 128, 126); r.addColorStop(0, 'rgba(0,8,12,.95)'); r.addColorStop(.45, 'rgba(0,8,12,.6)'); r.addColorStop(1, 'rgba(0,8,12,0)'); k.fillStyle = r; k.fillRect(0, 0, 256, 256);
    const st = new THREE.CanvasTexture(c), sh = (w, d, x, z, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: st, transparent: true, opacity: o, depthWrite: false, depthTest: false, toneMapped: false, fog: false })); m.position.set(x, z, 0); m.rotation.z = -.27; m.renderOrder = 4; pivot.add(m) }, pivot = new THREE.Group(); g.add(pivot);
    return { g, b, card, pivot, len, h: height, az, load: [], sh } }
  // The picture has no wheels: real ones turn behind its fork, mudguard and exhaust. Pixel positions refer to the artwork at half size (656 x 949).
  function rider() { const PW = 656, PH = 949, K = 2.06 / PH, v = artwork('/images/home/rider-hd.webp', PW / PH, 2.06, 2.1, .74); v.sh(1.75, .42, -.02, .13, 1); v.sh(.85, .2, .47, .015, 1); v.sh(.75, .16, -.42, .25, 1);
    const X = px => (px - PW / 2) * K, own = (o, extra) => { const m = new THREE.MeshStandardMaterial(Object.assign({ transparent: true, fog: false }, o, extra)); return m };
    const tc = document.createElement('canvas'); tc.width = 1024; tc.height = 256; const q = tc.getContext('2d'); q.fillStyle = '#1b2429'; q.fillRect(0, 0, 1024, 256);
    for (let n = 0; n < 16; n++) { const x = n * 64; [['#050404', 9, 0], ['#5a7079', 2.5, 7]].forEach(([c, w, o]) => { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.moveTo(x + o + 6, 74); q.lineTo(x + o + 30, 122); q.moveTo(x + o + 38, 182); q.lineTo(x + o + 60, 134); q.stroke() }) } q.fillStyle = '#080707'; q.fillRect(0, 126, 1024, 5);
    const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace; tt.wrapS = THREE.RepeatWrapping; tt.anisotropy = 8;
    const tyre = own({ map: tt, roughness: .72 }), core = own({ color: 0x0b0a0a, roughness: .8 }), alloy = own({ color: 0x74767b, roughness: .32, metalness: .85 }), lip = own({ color: 0xc9cbd0, roughness: .22, metalness: .95 }), tape = own({ color: 0x01c6d7, roughness: .4, emissive: 0x01c6d7, emissiveIntensity: .35 });
    const spin = (px, r, w, yaw) => { const h = new THREE.Group(), o = new THREE.Group(); h.position.set(X(px), r + .004, 0); h.rotation.y = yaw; h.add(o); v.pivot.add(h); const k = w / 2, put = (geo, m, z = 0) => { const e = new THREE.Mesh(geo, m); e.position.z = z; e.renderOrder = 4.5; o.add(e); return e };
      const t = []; for (let i = 0; i <= 20; i++) { const a = -Math.PI * .5 + i / 20 * Math.PI, c = Math.pow(Math.abs(Math.cos(a)), .62); t.push(new THREE.Vector2(r * (.7 + .3 * c), Math.sin(a) * k)) }
      put(new THREE.LatheGeometry(t, 72), tyre).rotation.x = Math.PI / 2; put(new THREE.CylinderGeometry(r * .7, r * .7, w * .55, 48), core).rotation.x = Math.PI / 2;
      put(new THREE.TorusGeometry(r * .69, r * .035, 12, 72), lip, k * .86); put(new THREE.TorusGeometry(r * .6, r * .03, 10, 64), alloy, k * .7);
      for (let i = 0; i < 3; i++) put(new THREE.TorusGeometry(r * .655, r * .022, 8, 20, .8), tape, k * .9).rotation.z = i * Math.PI * 2 / 3;
      for (let i = 0; i < 5; i++) { const a = new THREE.Group(); a.rotation.z = i / 5 * Math.PI * 2; const e = new THREE.Mesh(new RoundedBoxGeometry(r * .15, r * .52, w * .16, 3, .008), alloy); e.position.set(0, r * .37, k * .62); e.renderOrder = 4.5; a.add(e); o.add(a) }
      put(new THREE.CylinderGeometry(r * .2, r * .24, w * .4, 32), alloy, k * .6).rotation.x = Math.PI / 2; v.g.userData.wheels.push([o, r]); return h };
    const well = new THREE.Mesh(new THREE.PlaneGeometry(152 * K, 88 * K), new THREE.MeshBasicMaterial({ color: 0x0b0908, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); well.position.set(X(520), (PH - 746) * K, 0); well.renderOrder = 4.3; v.pivot.add(well);
    spin(546, .266, .185, -.9); const rear = spin(149, .204, .15, -.9); rear.position.y = .443;
    // body picture as a soft sheet: the chassis is stiff, the rider and bag follow a moment later
    const w = 2.06 * PW / PH, geo = new THREE.PlaneGeometry(w, 2.06, 32, 46); geo.translate(0, 1.03, 0); v.card.geometry = geo; const base = geo.attributes.position.array.slice(), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
    const N = base.length / 3, wr = new Float32Array(N), wh = new Float32Array(N); for (let i = 0; i < N; i++) { const px = base[i * 3] / K + PW / 2, py = PH - base[i * 3 + 1] / K; wr[i] = (1 - sm(180, 430, py)) * (1 - sm(330, 470, px)); wh[i] = (1 - sm(150, 215, py)) * (1 - sm(350, 440, px)) }
    const bump = t => Math.sin(t * 7.3) * .5 + Math.sin(t * 11.9 + 1) * .3 + Math.sin(t * 3.1 + 2) * .45, nx = X(268), ny = (PH - 205) * K; let live = 1;
    v.animate = (t, on, dt) => { live += ((on ? 1 : 0) - live) * Math.min(1, dt * 4); const c = bump(t) * live, l = bump(t - .11) * live, y = c * .0075; v.b.position.y = y; v.b.rotation.z = (bump(t + .06) - bump(t - .06)) * .0045 * live; v.sway = Math.sin(t * .62) * .13 * live; v.pivot.position.x = 0;
      const p = geo.attributes.position.array, th = (l * .022 + Math.sin(t * 1.15) * .03) * live, lean = (l * .007 + Math.sin(t * 1.15 - .4) * .006 * live); for (let i = 0; i < N; i++) { const bx = base[i * 3], by = base[i * 3 + 1], h = wh[i] * th; p[i * 3] = bx + wr[i] * lean - (by - ny) * h; p[i * 3 + 1] = by + wr[i] * (l - c) * .011 + (bx - nx) * h } geo.attributes.position.needsUpdate = true };
    return v }

  const cabCommon = (b, x, W, y) => both(W / 2, z => { rb(b, M.trim, .13, .025, .02, x, y, z + Math.sign(z) * .008, .009) });
  function three() { const g = new THREE.Group(), b = new THREE.Group(), W = 1.38; g.add(b);
    both(.56, z => wheel(g, -1.0, z, .25, .15)); wheel(g, 1.22, 0, .25, .14);
    rb(b, M.trim, 2.7, .1, .5, -.2, .4, 0, .03); limb(b, M.met, [-1, .27, -.5], [-1, .27, .5], .04);
    ext(b, M.bk, [[.42, .4], [.42, 1.7], [.42, 1.8, .52, 1.8], [1.02, 1.8], [1.14, 1.8, 1.19, 1.68], [1.47, 1.02], [1.55, .86, 1.55, .7], [1.54, .46], [1.5, .4]], W * .94, .075);
    ext(b, M.glass, [[.98, 1.06], [.98, 1.62], [1.1, 1.62], [1.33, 1.06]], W * .945, .008); ext(b, M.glass, [[.54, 1.06], [.54, 1.62], [.92, 1.62], [.92, 1.06]], W * .945, .008); both(W * .47, z => { const s = Math.sign(z) * .004; rb(b, M.trim, .008, 1.2, .006, .95, 1.06, z + s, .002); rb(b, M.or, 1.0, .07, .012, .97, .9, z + s, .005) });
    slab(b, M.glass, [1.2, 1.66], [1.45, 1.07], W * .8, .02, .012); rb(b, M.or, .2, .09, W * .955, 1.42, .83, 0, .02); 
    const w = slab(b, M.trim, [1.42, 1.1], [1.33, 1.4], .012, .012, -.03); w.position.z = .16;
    both(.45, z => { cyl(b, M.met, .1, .05, 1.53, .66, z, 'x'); cyl(b, M.lamp, .08, .06, 1.54, .66, z, 'x'); rb(b, M.amb, .03, .05, .09, 1.535, .5, z, .012); limb(b, M.trim, [1.3, 1.3, z * 1.42], [1.3, 1.4, z * 1.72], .012); rb(b, M.trim, .03, .2, .12, 1.3, 1.42, z * 1.76, .014) });
    ext(b, M.trim, [[.92, .4], [.94, .55, 1.04, .57], [1.42, .57], [1.51, .55, 1.52, .4]], .3, .03); rb(b, M.trim, .05, .11, W * .7, 1.55, .41, 0, .02);
    bed(b, -1.6, .34, .54, W, .33); both(W / 2, z => rb(b, M.red, .02, .1, .12, -1.625, .62, z * .82, .008));
    return { g, b, len: 3.3, h: 1.85, load: loads(b, -1.5, .56, [[.42, .42, .5], [.5, .55, .55], [.45, .38, .5], [.4, .45, .5], [.42, .34, .46], [.4, .36, .42]], W, 1.72) } }
  function bed(b, x0, x1, y, W, h) { const L = x1 - x0, c = (x0 + x1) / 2; rb(b, M.trim, L, .06, W, c, y - .02, 0, .015); both(W / 2 - .02, z => { rb(b, M.or, L, h, .045, c, y + h / 2, z, .014); for (let i = 0; i <= 5; i++) rb(b, M.or, .035, h, .07, x0 + .06 + i * (L - .12) / 5, y + h / 2, z, .01); rb(b, M.or, L, .035, .075, c, y + h, z, .014) }); [x0 + .02, x1 - .02].forEach(x => rb(b, M.or, .045, h, W, x, y + h / 2, 0, .014));
    rb(b, M.bk, h * 2.05, h * .72, .012, c, y + h * .5, W / 2 + .013, .005); rb(b, M.bk, h * 2.05, h * .72, .012, c, y + h * .5, -W / 2 - .013, .005); panel(b, h * 1.9, h * .6, c, y + h * .5, W / 2 + .021, (k, w, H) => putLogo(k, w, H, .86), 512) }
  function loads(b, x0, y, list, W, L) { let x = 0, z = -1, row = 0, top = []; return list.map(([w, h, d], i) => { const c = carton(w, h, d); if (i % 2 === 0 && i) x += row + .03, row = 0; row = Math.max(row, w); z = i % 2 ? -1 : 1; c.position.set(x0 + x + w / 2, y, z * (W / 4 - .02)); c.rotation.y = (i % 3 - 1) * .03; c.userData.y = y; c.visible = false; b.add(c); return c }) }

  function ace() { const g = new THREE.Group(), b = new THREE.Group(), W = 1.52; g.add(b);
    both(.62, z => { wheel(g, -1.12, z, .29, .19, 6); wheel(g, 1.3, z, .29, .19, 6) });
    both(.34, z => rb(b, M.trim, 3.5, .12, .08, -.05, .5, z, .02)); limb(b, M.met, [-1.12, .3, -.5], [-1.12, .3, .5], .05); rb(b, M.trim, .55, .26, .3, -.2, .42, .5, .05);
    ext(b, M.wh, [[.74, .42], [.74, 1.78], [.74, 1.88, .84, 1.88], [1.28, 1.88], [1.42, 1.88, 1.49, 1.76], [1.8, 1.16], [1.92, 1.06, 1.93, .92], [1.94, .44], [1.7, .43], { a: [1.3, .43, .37] }, [.9, .43]], W, .07);
    ext(b, M.glass, [[.98, 1.2], [.98, 1.72], [1.35, 1.72], [1.4, 1.7, 1.43, 1.64], [1.66, 1.2]], W + .012, .006); rb(b, M.wh, .035, .54, W + .016, 1.42, 1.44, 0, .008);
    both(W / 2, z => { const s = Math.sign(z) * .004; rb(b, M.trim, .008, 1.2, .006, .92, 1.16, z + s, .002); rb(b, M.trim, .008, .42, .006, 1.72, .93, z + s, .002); rb(b, M.or, 1.17, .07, .012, 1.33, 1.0, z + s, .005) }); cabCommon(b, 1.06, W, 1.12);
    slab(b, M.glass, [1.5, 1.74], [1.79, 1.19], W * .85, .02, .014); [-.3, .22].forEach(z => { slab(b, M.trim, [1.76, 1.22], [1.62, 1.5], .012, .014, -.035).position.z = z });
    rb(b, M.trim, .05, .13, W * .52, 1.925, .86, 0, .02); panel2(b, 1.958, .86, .3); rb(b, M.trim, .1, .2, W * .98, 1.93, .5, 0, .04); rb(b, M.wh, .02, .09, .4, 1.985, .5, 0, .008);
    both(.57, z => { rb(b, M.met, .05, .19, .27, 1.92, .85, z, .04); rb(b, M.lamp, .05, .14, .15, 1.932, .86, z * .95, .03); rb(b, M.amb, .05, .12, .055, 1.928, .86, z * 1.17, .02); cyl(b, M.lamp, .042, .03, 1.98, .49, z, 'x'); limb(b, M.trim, [1.62, 1.35, z * 1.3], [1.68, 1.42, z * 1.56], .014); rb(b, M.trim, .05, .27, .14, 1.68, 1.42, z * 1.62, .022) });
    rb(b, M.bk, 2.44, 1.72, W + .16, -.55, 1.46, 0, .035); const cx = -.55; both((W + .16) / 2, z => { [.6, 2.32].forEach(y => rb(b, M.trim, 2.46, .05, .04, cx, y, z, .012)); [-1.77, .67].forEach(x => rb(b, M.trim, .045, 1.74, .04, x, 1.46, z, .012)); for (let i = 0; i < 4; i++) rb(b, M.amb, .07, .035, .015, -1.5 + i * .64, .6, z + Math.sign(z) * .022, .006) });
    panel(b, 2.34, 1.64, cx, 1.46, (W + .16) / 2 + .006, (k, w, h) => { k.fillStyle = '#022938'; k.fillRect(0, 0, w, h); { const q = k.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#0290a3'); q.addColorStop(1, '#01c6d7'); k.fillStyle = q }; k.beginPath(); k.moveTo(0, h * .8); k.lineTo(w * .56, h * .8); k.lineTo(w, h * .6); k.lineTo(w, h); k.lineTo(0, h); k.fill(); lockup(k, w, h, .37, h * .6) }, 1400);
    both(.66, z => { rb(b, M.red, .03, .2, .12, -1.79, .7, z, .012); rb(b, M.trim, .02, .26, .24, -1.52, .3, z * .94, .005) }); both(W / 2 - .02, z => rb(b, M.met, 1.25, .035, .02, -.08, .42, z, .01));
    return { g, b, len: 3.85, h: 2.35, load: [] } }
  function panel2(b, x, y, s) { const c = document.createElement('canvas'); c.width = 384; c.height = 120; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; panels.push(() => { const k = c.getContext('2d'); k.clearRect(0, 0, 384, 120); putLogo(k, 384, 120, .9); t.needsUpdate = true }); const m = add(b, new THREE.PlaneGeometry(s, s * .3125), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .4 }), x, y, 0); m.rotation.y = Math.PI / 2; m.castShadow = false }

  function pickup() { const g = new THREE.Group(), b = new THREE.Group(), W = 1.7; g.add(b);
    both(.72, z => { wheel(g, -1.35, z, .36, .23, 6); wheel(g, 1.62, z, .36, .23, 6) });
    both(.42, z => rb(b, M.trim, 4.5, .13, .09, -.05, .62, z, .02)); limb(b, M.met, [-1.35, .37, -.6], [-1.35, .37, .6], .06);
    ext(b, M.wh, [[.02, .52], [.02, 1.82], [.02, 1.95, .14, 1.95], [.82, 1.95], [.95, 1.95, 1.02, 1.84], [1.34, 1.32], [2.12, 1.24], [2.26, 1.22, 2.27, 1.08], [2.28, .56], [2.12, .51], { a: [1.62, .51, .45] }, [1.12, .51]], W, .075);
    ext(b, M.glass, [[.2, 1.3], [.2, 1.8], [.84, 1.8], [.9, 1.8, .94, 1.73], [1.19, 1.3]], W + .012, .006); rb(b, M.wh, .045, .54, W + .018, .9, 1.55, 0, .008).rotation.z = 0;
    both(W / 2, z => { const s = Math.sign(z) * .004; [[.13, 1.17, 1.2], [1.18, .93, .72]].forEach(([x, y, h]) => rb(b, M.trim, .009, h, .006, x, y, z + s, .002)); rb(b, M.trim, 1.05, .009, .006, .65, .58, z + s, .002); rb(b, M.or, 2.2, .085, .012, 1.13, 1.06, z + s, .005); const f = add(b, new THREE.TorusGeometry(.46, .035, 12, 48, Math.PI), M.trim, 1.62, .51, z); f.scale.z = 1.3; rb(b, M.trim, .95, .05, .16, .62, .47, z, .02) }); cabCommon(b, .34, W, 1.19);
    slab(b, M.glass, [1.03, 1.82], [1.33, 1.34], W * .85, .02, .014); [-.32, .24].forEach(z => { slab(b, M.trim, [1.31, 1.37], [1.15, 1.6], .012, .014, -.035).position.z = z }); slab(b, M.wh, [1.42, 1.32], [2.1, 1.25], W * .5, .035, .008);
    rb(b, M.trim, .05, .24, W * .56, 2.26, .99, 0, .02); for (let i = 0; i < 6; i++) rb(b, M.met, .025, .2, .03, 2.287, .99, -.36 + i * .144, .008); rb(b, M.trim, .16, .22, W * 1.02, 2.29, .63, 0, .05); rb(b, M.wh, .02, .1, .46, 2.375, .63, 0, .008);
    both(.66, z => { rb(b, M.met, .06, .24, .28, 2.245, .99, z, .05); rb(b, M.lamp, .05, .17, .17, 2.264, 1.0, z * .97, .035); rb(b, M.amb, .06, .15, .05, 2.25, 1.0, z * 1.17, .02); cyl(b, M.lamp, .05, .03, 2.37, .64, z, 'x'); limb(b, M.trim, [1.12, 1.4, z * 1.25], [1.15, 1.44, z * 1.45], .016); rb(b, M.trim, .07, .2, .2, 1.15, 1.46, z * 1.54, .035) });
    bed(b, -2.5, -.04, .8, W + .04, .42); both(W / 2, z => { rb(b, M.red, .02, .13, .14, -2.53, .72, z * .85, .01); limb(b, M.trim, [-.06, 1.2, z * .93], [-.06, 1.9, z * .93], .025) }); limb(b, M.trim, [-.06, 1.9, -W / 2 * .93], [-.06, 1.9, W / 2 * .93], .025); rb(b, M.trim, .03, .3, .3, -1.88, .42, .72, .006);
    return { g, b, len: 4.9, h: 2, load: loads(b, -2.4, .83, [[.6, .55, .66], [.6, .7, .66], [.55, .8, .7], [.55, .52, .66], [.5, .6, .62], [.5, .74, .66], [.42, .5, .6], [.42, .62, .6]], W, 2.3) } }

  const fleet = [rider(), three(), ace(), pickup()]; // Fuse each vehicle's many small parts into one mesh per material: same look, far fewer draws.
  const fuse = root => { root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = [];
    const walk = o => { for (const c of o.children) { if (c.isMesh && !c.material.map && !c.children.length) { by.has(c.material) || by.set(c.material, []); const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); g.clearGroups(); g.applyMatrix4(inv.clone().multiply(c.matrixWorld)); by.get(c.material).push(g); gone.push(c) } else if (!c.userData.keep) walk(c) } };
    walk(root); gone.forEach(m => { m.removeFromParent(); m.geometry.dispose() }); by.forEach((list, mat) => { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = true; root.add(m); list.forEach(g => g.dispose()) }) };
  fleet.slice(1).forEach(v => { v.load.forEach(c => { c.userData.keep = true; fuse(c) }); fuse(v.b); v.g.userData.wheels.forEach(([w]) => fuse(w)) });
  fleet.forEach(v => { v.g.visible = false; scene.add(v.g); v.x = 0; v.drop = v.load.map(() => 0) });
  for (const [im, src] of [[logo, '/images/home/wordmark.svg'], [pin, '/images/home/pin.svg']]) { im.onload = () => { panels.forEach(f => f()); dirty = true }; im.src = src }

  /* ---------- Jaipur, one merged clay model per tone ----------
     The background is matte, so it uses plain diffuse shading. Reflections and live
     shadows are kept for the vehicles: together that halves the cost on laptop graphics. */
  const lift = (hex, k) => new THREE.Color(hex).multiplyScalar(k), matte = (hex, k = 1.2) => new THREE.MeshLambertMaterial({ color: lift(hex, k) });
  const P = 72, bag = { a: [], b: [], c: [], d: [], e: [], f: [] };
  const mat4 = new THREE.Matrix4(); const put = (k, geo, x, y, z, ry = 0) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(mat4.makeRotationY(ry).setPosition(x, y, z)); for (const n of Object.keys(geo.attributes)) if (n !== 'position' && n !== 'normal') geo.deleteAttribute(n); bag[k].push(geo) };
  const B = (k, w, h, d, x, y, z) => put(k, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z);
  const domeG = r => new THREE.LatheGeometry([[1.0, 0], [1.12, .1], [1.14, .3], [1.02, .58], [.74, .86], [.4, 1.06], [.15, 1.2], [.07, 1.34], [.12, 1.42], [.05, 1.5], [.02, 1.78], [0, 1.8]].map(p => new THREE.Vector2(p[0] * r, p[1] * r)), 12);
  const chh = (k, x, y, z, r) => { put(k, new THREE.CylinderGeometry(r * 1.2, r * 1.2, r * .16, 8), x, y + r * .08, z); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; put(k, new THREE.CylinderGeometry(r * .07, r * .09, r * 1.25, 8), x + Math.cos(a) * r, y + r * .78, z + Math.sin(a) * r) } put(k, new THREE.CylinderGeometry(r * 1.02, r * 1.42, r * .16, 24), x, y + r * 1.46, z); put(k, domeG(r * .92), x, y + r * 1.54, z) };
  const ogee = (s, w, h) => { s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h * .58); s.bezierCurveTo(-w / 2, h * .82, -w * .2, h * .84, 0, h); s.bezierCurveTo(w * .2, h * .84, w / 2, h * .82, w / 2, h * .58); s.lineTo(w / 2, 0); s.closePath(); return s };
  const niche = (k, w, h, x, y, z) => { if (w > .9 || h > 1.2) k = 'f'; put(k, new THREE.ExtrudeGeometry(ogee(new THREE.Shape(), w, h), { depth: .03, bevelEnabled: false, curveSegments: 5 }), x, y, z) };
  const frame = (k, w, h, x, y, z) => { const s = ogee(new THREE.Shape(), w * 1.36, h * 1.16); s.holes.push(ogee(new THREE.Path(), w, h)); put(k, new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false, curveSegments: 5 }), x, y, z) };
  const merl = (k, x0, x1, y, z) => { const s = ogee(new THREE.Shape(), .34, .46), n = Math.floor((x1 - x0) / .46); for (let i = 0; i < n; i++) put(k, new THREE.ExtrudeGeometry(s, { depth: .16, bevelEnabled: false, curveSegments: 2 }), x0 + (i + .5) * (x1 - x0) / n, y, z - .08) };
  const cornice = (k, w, d, x, y, z) => { B(k, w + .3, .12, d + .3, x, y, z); B(k, w + .14, .1, d + .14, x, y - .1, z) };
  // Hawa Mahal: stepped tiers of projecting half-octagon windows, each with its own little roof
  const hawa = (x, z) => { [[13, 0], [13, 1.55], [10.4, 3.1], [7.8, 4.65], [5.2, 6.2]].forEach(([w, y], t) => { B('a', w, 1.55, 2.4 - t * .25, x, y, z - .2); B('b', w + .16, .09, 2.6 - t * .25, x, y + 1.46, z - .2); const n = Math.round(w / 1.3), f = z - .2 + (2.4 - t * .25) / 2; for (let i = 0; i < n; i++) { const px = x + (i + .5 - n / 2) * 1.3; if (!t) { frame('b', .62, 1.15, px, 0, f); niche('c', .62, 1.15, px, 0, f); continue }
      put('a', new THREE.CylinderGeometry(.46, .46, .98, 8, 1), px, y + .55, f, Math.PI / 8); put('b', new THREE.CylinderGeometry(.5, .32, .16, 8), px, y + .06, f, Math.PI / 8); put('b', new THREE.CylinderGeometry(.42, .58, .08, 16), px, y + 1.07, f); put('b', domeG(.36), px, y + 1.1, f); niche('c', .22, .6, px, y + .3, f + .415); [-1, 1].forEach(s => put('c', new THREE.BoxGeometry(.16, .5, .02), px + s * .305, y + .57, f + .305, s * Math.PI / 4)) } }); [-1.3, 0, 1.3].forEach(o => chh('b', x + o, 7.75, z - .1, .42 + (o ? 0 : .1))) };
  // city gate
  const gate = (x, z) => { const s = new THREE.Shape([[-4.2, 0], [-4.2, 6], [4.2, 6], [4.2, 0]].map(p => new THREE.Vector2(...p))); s.holes.push(ogee(new THREE.Path(), 3, 4.5)); put('a', new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false, curveSegments: 20 }), x, 0, z - 1.2); frame('b', 3.05, 4.55, x, 0, z + 1.18); cornice('b', 8.4, 2.4, x, 5.9, z); merl('a', x - 4.2, x + 4.2, 6.05, z + 1.15); [-3.1, 3.1].forEach(o => { [.5, 2.3, 4.1].forEach(y => { frame('b', .8, 1.3, x + o, y, z + 1.18); niche('c', .8, 1.3, x + o, y, z + 1.19) }); chh('b', x + o, 6.05, z, .78) }); [-1.2, 0, 1.2].forEach(o => chh('b', x + o, 6.05, z, .46)); [-4.5, 4.5].forEach(o => { put('a', new THREE.CylinderGeometry(.72, .95, 6.6, 8), x + o, 3.3, z); put('b', new THREE.CylinderGeometry(.95, .8, .22, 8), x + o, 6.6, z); chh('b', x + o, 6.7, z, .62) }) };
  // bazaar terrace with arcade and shutters
  const row = (x, z, n, h) => { const w = n * 1.9; B('a', w, h, 3, x, 0, z); cornice('b', w, 3, x, h, z); merl('a', x - w / 2, x + w / 2, h + .12, z + 1.5); B('b', w + .1, .12, 3.9, x, 2.35, z); for (let i = 0; i < n; i++) { const px = x + (i + .5 - n / 2) * 1.9; frame('b', 1.2, 1.95, px, 0, z + 1.5); niche('c', 1.2, 1.95, px, 0, z + 1.5); for (let y = 2.75; y < h - 1.3; y += 1.75) { frame('b', .62, 1.15, px, y, z + 1.5); niche('c', .62, 1.15, px, y, z + 1.5); B('b', .95, .09, .42, px, y - .12, z + 1.6) } } };
  hawa(-24, -10.5); row(-12.5, -10.4, 5, 4.6); chh('b', -14.5, 4.72, -10, .6); chh('b', -10.5, 4.72, -10, .6); gate(-2, -10.8); row(8.3, -10.4, 5, 6.2); chh('b', 8.3, 6.3, -10, .8); row(18, -10.6, 4, 4.4); gate(27, -11.4); row(35, -10.4, 3, 5.4); row(-34, -10.4, 3, 4.6);
  // fort on the far ridge
  const hill = (x, z, w, h, d) => { const g = new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(w, h, d); put('d', g, x, 0, z) }; hill(-10, -40, 26, 8, 9); hill(20, -44, 24, 10, 9);
  const fort = (x, y, w, h) => { B('e', w, h + 5, 3, x, y - 5, -39); merl('e', x - w / 2, x + w / 2, y + h, -37.5); for (let i = 0; i <= w / 4; i++) put('e', new THREE.CylinderGeometry(.8, 1, h + 6, 14), x - w / 2 + i * 4, y + h / 2 - 2.6, -37.6); chh('e', x - w / 4, y + h, -38.5, 1); chh('e', x + w / 4, y + h, -38.5, 1) }; fort(-14, 7, 16, 2.4); fort(-10, 9.4, 7, 2); fort(18, 8.8, 20, 2.6); fort(22, 11.4, 8, 2);
  // kerb, lamps, trees
  const city = new THREE.Group(), tones = { a: 0x0a5468, b: 0x12788d, c: 0x8df3fb, d: 0x0c6c80, e: 0x107c90, f: 0x033040 };
  const clay = Object.entries(tones).map(([k, c]) => { const m = new THREE.Mesh(mergeGeometries(bag[k]), new THREE.MeshLambertMaterial({ color: lift(c, 1.55), emissive: k === 'c' ? 0x46dbe6 : 0x000000, emissiveIntensity: .75 })); if (k === 'd' || k === 'e') m.scale.y = .62; return m });
  const street = new THREE.Group(); const inst = (geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length), t = new THREE.Matrix4(); list.forEach((p, i) => m.setMatrixAt(i, t.makeTranslation(...p))); street.add(m) };
  const kerbW = matte(0xe9f7f9, 1.35), dark = matte(0x0c1a21, 1.3), n = P / 1.2; inst(new RoundedBoxGeometry(1.19, .2, .26, 2, .03), kerbW, Array.from({ length: n / 2 }, (_, i) => [i * 2.4 - P / 2, .1, -3.2])); inst(new RoundedBoxGeometry(1.19, .2, .26, 2, .03), dark, Array.from({ length: n / 2 }, (_, i) => [i * 2.4 + 1.2 - P / 2, .1, -3.2]));
  inst(new THREE.BoxGeometry(2.2, .012, .13), kerbW, Array.from({ length: P / 4.5 }, (_, i) => [i * 4.5 - P / 2, .006, 2.05]));
  const posts = Array.from({ length: 6 }, (_, i) => i * 12 - P / 2 + 3); inst(new THREE.CylinderGeometry(.032, .055, 2.5, 14), dark, posts.map(x => [x, 1.25, -4])); inst(new THREE.CylinderGeometry(.1, .13, .22, 16), dark, posts.map(x => [x, .3, -4])); const arm = new THREE.TorusGeometry(.26, .024, 10, 24, Math.PI); inst(arm, dark, posts.map(x => [x + .26, 2.5, -4])); inst(domeG(.11), dark, posts.map(x => [x + .52, 2.42, -4])); inst(new THREE.SphereGeometry(.085, 20, 14), M.lamp, posts.map(x => [x + .52, 2.4, -4]));
  const leaf = matte(0x0a7f92, 1.7), trees = posts.map((x, i) => x + 6 + (i % 2)); inst(new THREE.CylinderGeometry(.045, .08, 1.1, 10), dark, trees.map(x => [x, .55, -6.5])); [[0, 1.4, 0, .46], [.33, 1.25, .1, .33], [-.33, 1.28, -.1, .34], [.05, 1.72, 0, .3]].forEach(([a, y, z, r]) => inst(new THREE.IcosahedronGeometry(r, 2), leaf, trees.map(x => [x + a, y, -6.5 + z])));
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; { const k = gc.getContext('2d'), r = k.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.12, 'rgba(214,250,255,.75)'); r.addColorStop(.4, 'rgba(90,226,238,.2)'); r.addColorStop(1, 'rgba(1,198,215,0)'); k.fillStyle = r; k.fillRect(0, 0, 128, 128) }
  const glowT = new THREE.CanvasTexture(gc), glow = op => new THREE.SpriteMaterial({ map: glowT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false, toneMapped: false });
  const halo = glow(.85); posts.forEach(x => { const m = new THREE.Sprite(halo); m.position.set(x + .52, 2.38, -3.95); m.scale.setScalar(1.7); street.add(m) });
  const beam = new THREE.Sprite(glow(.7)); beam.material.depthTest = false; beam.renderOrder = 6; beam.scale.setScalar(.95); beam.position.set((473 - 328) * 2.06 / 949, (949 - 377) * 2.06 / 949, .02); fleet[0].b.add(beam);
  city.add(...clay); const CS = .4, CP = P * CS; const lay = (src, period, z, ids) => ids.map(i => { const c = i ? src.clone() : src; Object.assign(c.userData, { o: i * period, p: period }); c.position.z = z; scene.add(c); return c }); city.scale.setScalar(CS); const tiles = [...lay(street, P, 0, [-1, 0, 1]), ...lay(city, CP, -15, [-3, -2, -1, 0, 1, 2])];
  const road = new THREE.Mesh(new THREE.PlaneGeometry(260, 40), matte(0x12242d, 2.1)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 16.9); road.receiveShadow = true;
  const land = new THREE.Mesh(new THREE.PlaneGeometry(260, 90), matte(0x0b6175, 1.5)); land.rotation.x = -Math.PI / 2; land.position.set(0, .1, -48.2); scene.add(road, land);

  /* ---------- state ---------- */
  let azBase = .44, cur = -1, prev = -1, speed = 8, base = 8, off = 0, sink = 0, sinkV = 0, load = 0, dirty = true, playing = !still, mx = 0, my = 0, ax = 0, ay = 0, D = 15, W = 1, H = 1, T = 0; const moves = [];
  const outExpo = k => 1 - Math.pow(2, -10 * k), inCubic = k => k * k * k;
  const span = () => D * Math.tan(cam.fov * Math.PI / 360) * cam.aspect + 5;
  function setLoad(i, kgFraction) { const ch = i !== cur; load = kgFraction; if (ch) { const up = i > cur, o = fleet[cur], v = fleet[i]; moves.length = 0; fleet.forEach(f => { if (f !== o && f !== v) f.g.visible = false }); v.g.visible = true; v.drop.fill(0); prev = cur; cur = i;
      if (still) { if (o) o.g.visible = false; v.x = 0 } else { const S = span() + 2; v.x = up ? -S : S; moves.push({ v, a: v.x, b: 0, t: -(o ? .28 : 0), d: 1.5, e: outExpo }); if (o) moves.push({ v: o, a: o.x, b: up ? S : -S, t: 0, d: .62, e: inCubic, hide: 1 }) } }
    dirty = true }
  let quality = 1, slow = 0, lite = 0; // slow devices lose a little resolution, never below one pixel per pixel
  const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return; renderer.setPixelRatio(Math.max(1, Math.min(devicePixelRatio, 2) * quality)); renderer.setSize(W, H, false); cam.aspect = W / H; dirty = true };
  const sizer = new ResizeObserver(size); sizer.observe(canvas); size();
  const onMove = e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5 } }; addEventListener('pointermove', onMove, { passive: true });
  let zoom = 0;
  function step(dt) { T += dt;
    for (let i = moves.length - 1; i >= 0; i--) { const m = moves[i]; m.t += dt; const k = Math.min(1, Math.max(0, m.t / m.d)); m.v.x = m.a + (m.b - m.a) * m.e(k); if (k >= 1) { if (m.hide) m.v.g.visible = false; moves.splice(i, 1) } }
    speed += ((moves.length ? base * 1.5 : base) - speed) * Math.min(1, dt * 3); const go = playing ? speed * dt : 0; off = (off + go) % (P * 2); tiles.forEach(c => { c.position.x = c.userData.o - off % c.userData.p });
    const v = fleet[cur]; if (!v) return;
    sun.position.x = 7 + v.x; sun.target.position.x = v.x; sun.target.updateMatrixWorld();
    fleet.forEach(f => { if (!f.g.visible) return; const dx = f.x - (f.px ?? f.x); f.px = f.x; f.g.position.x = f.x + (f.sway || 0); f.g.userData.wheels.forEach(([w, r]) => { w.rotation.z -= (go + dx) / r });
      const acc = dt ? dx / dt : 0; f.pitch = (f.pitch || 0) + (THREE.MathUtils.clamp(acc * .0016, -.022, .022) - (f.pitch || 0)) * Math.min(1, dt * 5); if (!f.animate) f.b.rotation.z = f.pitch + (playing ? Math.sin(T * 9.1) * .0012 : 0) });
    // springs settle under the load; cartons fall in one after another
    const want = -.045 * load; sinkV += ((want - sink) * 190 - sinkV * 15) * dt; sink += sinkV * dt; if (v.animate) v.animate(T, playing, dt); else v.b.position.y = (still ? want : sink) + (playing ? Math.sin(T * 13) * .0022 : 0);
    const nShow = Math.round(load * v.load.length); v.load.forEach((c, i) => { const d = i < nShow ? 1 : 0; if (still) v.drop[i] = d; else if (d) { const was = v.drop[i]; if (Math.abs(v.x) < 1.2 || was) v.drop[i] = Math.min(1, was + (i && v.drop[i - 1] < .35 ? 0 : dt * 2.4)); if (was < 1 && v.drop[i] === 1) sinkV -= .1 } else v.drop[i] = Math.max(0, v.drop[i] - dt * 6);
      const k = v.drop[i]; c.visible = k > .001; c.position.y = c.userData.y + 1.5 * (1 - k * k); c.scale.setScalar(Math.min(1, .5 + k * 1.2)) });
    ax += (mx - ax) * Math.min(1, dt * 3); ay += (my - ay) * Math.min(1, dt * 3);
    const tan = Math.tan(cam.fov * Math.PI / 360), need = Math.max(cam.aspect > 1 ? (v.card ? 9.4 : 10.6) + v.len * .85 : 0, (v.len * 1.0 + 1.0) / (2 * tan * cam.aspect)); zoom ||= need; zoom += (need - zoom) * (still ? 1 : Math.min(1, dt * 2.6)); D = zoom; scene.fog.near = D + 5; scene.fog.far = D + 50;
    azBase += ((v.az || .44) - azBase) * (still ? 1 : Math.min(1, dt * 2.2)); const az = azBase + ax * (v.card ? -.07 : -.16), el = .078 + ay * .035; cam.position.set(Math.sin(az) * Math.cos(el) * D, .95 + Math.sin(el) * D, Math.cos(az) * Math.cos(el) * D); cam.lookAt(0, .95, 0); fleet.forEach(f => { if (f.card) f.card.rotation.y = f.pivot.rotation.y = az });
    cam.setViewOffset(W, H, 0, -H * (cam.aspect > 1 ? .262 : .25), W, H) }
  // Prepare every vehicle's materials and textures up front, so none is built mid-scroll.
  let warm = false;
  const withAll = f => { const was = fleet.map(v => v.g.visible); fleet.forEach(v => { v.g.visible = true }); try { return f() } finally { fleet.forEach((v, i) => { v.g.visible = was[i] }) } };
  const start = () => { if (raf < 0) return; withAll(() => renderer.render(scene, cam)); warm = true; dirty = true };
  let last = performance.now(), vis = true, raf = 0; let full = true; const seen = new IntersectionObserver(e => { const r = e[e.length - 1].intersectionRatio; vis = r > .4; full = r > .9 }, { threshold: [0, .4, .9] }); seen.observe(canvas);
  const busy = () => moves.length || Math.abs(sinkV) > .002 || (fleet[cur] && fleet[cur].drop.some(k => k > 0 && k < 1));
  const tick = t => { const raw = (t - last) / 1000, dt = Math.min(.05, Math.max(0, raw)); last = t; if (full && playing && raw > 0 && raw < .5) { slow += raw > .023 ? 1 : -.5; slow = Math.max(0, slow); if (slow > 45 && lite < 3) { lite++; slow = 0; quality -= .2; size() /* never toggle shadows here: that recompiles every material and freezes the page */ } } if (warm && vis && (playing || busy() || dirty)) { dirty = false; step(dt || .016); renderer.render(scene, cam) } raf = requestAnimationFrame(tick) };
  raf = requestAnimationFrame(tick);
  const ready = withAll(() => renderer.compileAsync(scene, cam)).then(start, start);
  return {
    ready,
    setLoad,
    play(p) { playing = p; dirty = true },
    dispose() {
      cancelAnimationFrame(raf); raf = -1; sizer.disconnect(); seen.disconnect(); removeEventListener('pointermove', onMove);
      scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose() } });
      scene.environment?.dispose(); pm.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
