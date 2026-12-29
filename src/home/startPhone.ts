// Length of one step's own timeline (the delays in phone.css), played by scrolling.
const TIMELINE = 4500;
const SLIDE = 0.18; // share of a step spent pushing the new screen in
// How the handset turns for each step: [rotateX, rotateY, rotateZ] in degrees.
const POSES = [[7, -24, 3], [5, 23, -2], [9, -18, 2], [4, 15, -1]];
const EDGE_ON = [18, -82, 10];
// When each step's floating piece appears, in timeline milliseconds.
const POP_AT = [1300, 1900, 900, 2400];

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const smooth = (k: number) => { const c = clamp(k); return c * c * (3 - 2 * c); };

/** Pins the booking section and plays its demo from the scroll position, in both directions.
    With reduced motion it stays an ordinary section and the steps are just buttons. */
export function startPhone(root: HTMLElement, still: boolean, isPlaying: () => boolean): () => void {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const off = new AbortController();
  const { signal } = off;
  const section = $('#how');
  const stage = $('#hold');
  const phone = $('#ph');
  const fare = $('#fare');
  const eta = $('#eta');
  const items = [...$('#steps').children] as HTMLElement[];
  const panes = [...root.querySelectorAll<HTMLElement>('.pane')];
  const pops = [...root.querySelectorAll('.pop')];
  stage.classList.add('in-view');

  if (still) {
    const show = (k: number) => [items, panes, pops].forEach((set) => set.forEach((el, i) => {
      el.classList.toggle('on', i === k);
      if (set === items) (el as HTMLElement).style.setProperty('--s', i === k ? '1' : '0');
    }));
    items.forEach((el, k) => el.querySelector('button')!.addEventListener('click', () => show(k), { signal }));
    show(0);
    return () => off.abort();
  }

  section.classList.add('scrub');
  let step = -1;
  // Take over every screen's CSS animations once, so scrolling only has to set their time.
  const clips = panes.map((p) => p.getAnimations({ subtree: true }).map((anim) => {
    anim.pause();
    const t = anim.effect!.getComputedTiming();
    return { anim, from: t.delay ?? 0, to: t.endTime as number, at: -1 };
  }));
  const glare = $('#glare');
  let filled = '';
  let shownFare = '';
  let shownEta = '';
  let length = 0;
  let height = 0;
  let pos = NaN;
  let prev = 0;
  let frame = 0;
  const mouse = [0, 0];
  const lean = [0, 0];

  // clientHeight does not jump when a phone browser hides its address bar.
  const fit = () => {
    height = document.documentElement.clientHeight;
    const narrow = innerWidth <= 860;
    section.style.setProperty('--fit', clamp((height - (narrow ? 236 : 140)) / 700, 0.55, 1).toFixed(3));
    length = (section.offsetHeight - height) / 4;
  };

  const setStep = (k: number) => {
    step = k;
    panes.forEach((p, i) => { p.classList.toggle('on', i === k); p.classList.toggle('was', i === k - 1); p.style.transform = ''; });
    items.forEach((el, i) => el.classList.toggle('on', i === k));
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(60, now - prev);
    prev = now;
    const top = section.getBoundingClientRect().top;
    const part = length;
    const goal = clamp(-top / part, -1, 4);
    pos = Number.isNaN(pos) ? goal : pos + (goal - pos) * (1 - Math.exp(-dt / 55));
    if (Math.abs(goal - pos) < 0.0005) pos = goal;

    const k = clamp(Math.floor(pos), 0, 3);
    const local = pos - k;
    if (k !== step) setStep(k);

    // The first screen starts filling just before the section locks in place.
    const time = clamp(k ? (local + 0.03) / 0.85 : (local + 0.3) / 1.12) * TIMELINE;
    // Touch only what changed: an animation outside its own window costs nothing.
    clips[k].forEach((c) => {
      const at = clamp(time, c.from, c.to);
      if (at !== c.at) { c.at = at; c.anim.currentTime = at; }
    });
    const bar = `${k} ${clamp(local).toFixed(3)}`;
    if (bar !== filled) {
      filled = bar;
      items.forEach((el, i) => el.style.setProperty('--s', (i < k ? 1 : i > k ? 0 : clamp(local)).toFixed(3)));
    }
    pops.forEach((p, i) => p.classList.toggle('on', i === k && time > POP_AT[k]));
    if (k) {
      const slide = 1 - (1 - clamp(local / SLIDE)) ** 3;
      panes[k].style.transform = `translateX(${(100 - slide * 100).toFixed(2)}%)`;
      panes[k - 1].style.transform = `translateX(${(slide * -28).toFixed(2)}%)`;
    }
    const f = `₹${(182 * (1 - (1 - clamp((time - 1000) / 900)) ** 3)).toFixed(2)}`;
    if (k === 1 && f !== shownFare) fare.textContent = shownFare = f;
    const m = `${Math.round(18 - 12 * clamp((time - 500) / 3900))} min`;
    if (k === 2 && m !== shownEta) eta.textContent = shownEta = m;

    // The handset swings round as the section arrives, then turns between steps.
    const arrive = smooth(1 + (pos * part) / (height * 0.85));
    const turn = smooth((local - 0.72) / 0.28);
    const next = POSES[Math.min(3, k + 1)];
    const alive = isPlaying() ? 1 : 0;
    mouse.forEach((v, i) => { lean[i] += (v - lean[i]) * (1 - Math.exp(-dt / 300)); });
    const r = POSES[k].map((v, i) => EDGE_ON[i] + (v + (next[i] - v) * turn - EDGE_ON[i]) * arrive);
    const rx = r[0] - lean[1] * 7 + Math.sin(now / 1700) * alive;
    const ry = r[1] + lean[0] * 10 + Math.sin(now / 2300) * 1.6 * alive;
    const y = (1 - arrive) * 170 + Math.sin(now / 1500) * 4 * alive;
    phone.style.transform = `translateY(${y.toFixed(2)}px) scale(${(0.82 + 0.18 * arrive).toFixed(3)}) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${r[2].toFixed(2)}deg)`;
    glare.style.transform = `translateX(${(ry * 1.6).toFixed(1)}%)`;
  };

  fit();
  addEventListener('resize', fit, { signal });
  const watcher = new IntersectionObserver((e) => {
    cancelAnimationFrame(frame);
    if (!e[e.length - 1].isIntersecting) return;
    pos = NaN;
    prev = performance.now();
    frame = requestAnimationFrame(tick);
  });
  watcher.observe(section);

  // Clicking a step scrolls to the point where it has finished playing.
  items.forEach((el, k) => el.querySelector('button')!.addEventListener('click', () => {
    const part = (section.offsetHeight - height) / 4;
    scrollTo({ top: section.getBoundingClientRect().top + scrollY + (k + 0.8) * part, behavior: 'smooth' });
  }, { signal }));
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const b = stage.getBoundingClientRect();
    mouse[0] = ((e.clientX - b.left) / b.width) * 2 - 1;
    mouse[1] = ((e.clientY - b.top) / b.height) * 2 - 1;
  }, { signal });
  stage.addEventListener('pointerleave', () => { mouse[0] = 0; mouse[1] = 0; }, { signal });

  return () => { off.abort(); watcher.disconnect(); cancelAnimationFrame(frame); section.classList.remove('scrub'); };
}
