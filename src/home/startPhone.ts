const TIMELINE = 4500; // length of one step's own timeline (the delays in phone.css)
const SPEED = 1.9; // and how much faster than that it plays
const SLIDE_MS = 700;
const LOCK_MS = 850; // one scroll cannot move two steps
// How the handset turns for each step: [rotateX, rotateY, rotateZ] in degrees.
const POSES = [[7, -24, 3], [5, 23, -2], [9, -18, 2], [4, 15, -1]];
const EDGE_ON = [18, -82, 10];
// When each step's floating piece appears, in timeline milliseconds.
const POP_AT = [1300, 1900, 900, 2400];

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const smooth = (k: number) => { const c = clamp(k); return c * c * (3 - 2 * c); };

/** Pins the booking section: each scroll moves one step, and every step plays through to its end.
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
  /* ---------- what the phone shows ---------- */
  // Take over every screen's CSS animations once, so each frame only has to set their time.
  const clips = panes.map((p) => p.getAnimations({ subtree: true }).map((anim) => {
    anim.pause();
    const t = anim.effect!.getComputedTiming();
    return { anim, from: t.delay ?? 0, to: t.endTime as number, at: -1 };
  }));
  const seek = (i: number, time: number) => clips[i].forEach((c) => {
    const at = clamp(time, c.from, c.to);
    if (at !== c.at) { c.at = at; c.anim.currentTime = at; }
  });
  const glare = $('#glare');
  const last = panes.length - 1;
  let step = 0;
  let time = 0; // position in the current step's timeline
  let view = 0; // which screen is showing; fractions are mid-slide
  let slideFrom = 0;
  let slideAt = 1;
  const pose = [...EDGE_ON];
  const mouse = [0, 0];
  let prev = 0;
  let frame = 0;
  const texts = ['', ''];

  const goTo = (k: number, replay = k > step) => {
    if (k === step) return;
    seek(step, TIMELINE); // the screen being left is always complete
    slideFrom = Math.abs(k - view) > 1 ? k - Math.sign(k - view) : view;
    slideAt = 0;
    step = k;
    time = replay ? 0 : TIMELINE;
    seek(k, time);
  };

  const draw = () => {
    const base = Math.min(last, Math.floor(view));
    const part = view - base;
    // All four screens stay laid out, stacked in order, so the next one is already drawn when it slides in.
    panes.forEach((p, i) => {
      p.classList.toggle('on', i === step);
      const x = i > base + 1 ? 100 : i > base ? 100 - part * 100 : i === base ? part * -28 : -28;
      const t = `translateX(${x.toFixed(2)}%)`;
      if (p.style.transform !== t) p.style.transform = t;
    });
    items.forEach((el, i) => {
      el.classList.toggle('on', i === step);
      const s = (i < step ? 1 : i > step ? 0 : clamp(time / TIMELINE)).toFixed(3);
      if (el.dataset.s !== s) { el.dataset.s = s; el.style.setProperty('--s', s); }
    });
    pops.forEach((p, i) => p.classList.toggle('on', i === step && time > POP_AT[i]));
    const f = `₹${(182 * (step > 1 ? 1 : 1 - (1 - clamp((time - 1000) / 900)) ** 3)).toFixed(2)}`;
    if (step && f !== texts[0]) fare.textContent = texts[0] = f;
    const m = `${Math.round(18 - 12 * (step > 2 ? 1 : clamp((time - 500) / 3900)))} min`;
    if (step > 1 && m !== texts[1]) eta.textContent = texts[1] = m;
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(50, now - prev);
    prev = now;
    const top = section.getBoundingClientRect().top;
    // The handset swings round as the section arrives, then turns for each step.
    const arrive = smooth(1 - top / (height * 0.85));
    if (slideAt < 1) {
      slideAt = Math.min(1, slideAt + dt / SLIDE_MS);
      view = slideFrom + (step - slideFrom) * (1 - (1 - slideAt) ** 3);
    }
    if (time < TIMELINE && arrive > 0.6) { time = Math.min(TIMELINE, time + dt * SPEED); seek(step, time); }
    draw();

    const alive = isPlaying() ? 1 : 0;
    const ease = 1 - Math.exp(-dt / 230);
    const goal = [
      POSES[step][0] - mouse[1] * 7 + Math.sin(now / 1700) * alive,
      POSES[step][1] + mouse[0] * 10 + Math.sin(now / 2300) * 1.6 * alive,
      POSES[step][2],
    ];
    if (arrive < 0.02) goal.forEach((v, i) => { pose[i] = v; });
    pose.forEach((v, i) => { pose[i] = v + (goal[i] - v) * ease; });
    const [rx, ry, rz] = pose.map((v, i) => EDGE_ON[i] + (v - EDGE_ON[i]) * arrive);
    const y = (1 - arrive) * 170 + Math.sin(now / 1500) * 4 * alive;
    phone.style.transform = `translateY(${y.toFixed(2)}px) scale(${(0.82 + 0.18 * arrive).toFixed(3)}) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
    glare.style.transform = `translateX(${(ry * 1.6).toFixed(1)}%)`;
  };

  /* ---------- one scroll, one step ----------
     The section is pinned over a stretch of page with one resting point per step. While it holds,
     a wheel flick, swipe or key press moves exactly one resting point, whatever its size. The page
     position inside that stretch is invisible, so putting it back on a resting point never shows. */
  let height = 0;
  let gap = 1;
  let held = false;
  let leaving = false; // the visitor scrolled past the first or last step
  let way = 0; // and in which direction
  let lockedUntil = 0;
  let inputUntil = 0; // scrolling before this moment comes from a wheel, swipe or key
  let jumpTo = -1;
  let from = 0; // the step to start on when the section is reached
  let settle = 0;
  let wheelAt = 0;
  let wheelSize = 0;

  const depth = () => -section.getBoundingClientRect().top;
  const inside = (d = depth()) => d > 1 && d < gap * last - 1;
  // Pinned, counting the two edges themselves.
  const pinned = (d = depth()) => d > -2 && d < gap * last + 2;
  const place = (k: number) => scrollTo({ top: scrollY - depth() + k * gap, behavior: 'instant' });
  const locked = () => performance.now() < lockedUntil;
  const hold = (k: number, lock = LOCK_MS) => {
    held = true;
    leaving = false;
    jumpTo = -1;
    lockedUntil = performance.now() + lock;
    goTo(k);
    place(k);
  };
  /** Moves one step, or lets the page scroll on when there is no step that way. */
  const advance = (dir: number): boolean => {
    const k = step + dir;
    if (k < 0 || k > last) { held = false; leaving = true; way = dir; return false; }
    hold(k);
    return true;
  };
  const letGo = () => { held = false; leaving = false; inputUntil = 0; };

  const onScroll = () => {
    const d = depth();
    if (!inside(d)) {
      if (held && Math.abs(d - step * gap) <= 2) return;
      if (held && performance.now() < inputUntil) { place(step); return; }
      held = false;
      leaving = false;
      from = d > gap ? last : 0;
      return;
    }
    if (leaving) return;
    if (held) { if (Math.abs(d - step * gap) > 1) place(step); return; }
    if (performance.now() < inputUntil) { hold(from, 450); return; }
    // Scrollbar, menu link or restored position: follow it, then rest on the nearest step.
    if (jumpTo < 0) goTo(clamp(Math.round(d / gap), 0, last));
    clearTimeout(settle);
    settle = window.setTimeout(() => { if (inside()) hold(jumpTo < 0 ? step : jumpTo, 0); }, 180);
  };

  const onWheel = (e: WheelEvent) => {
    const target = e.target as Element;
    if (e.ctrlKey || !e.deltaY || !(section.contains(target) || target.closest('.ck-nav'))) return;
    const now = performance.now();
    const size = Math.abs(e.deltaY) * (e.deltaMode ? 40 : 1);
    // A touchpad keeps sending ever smaller events after the fingers lift; those are not a new scroll.
    const fresh = now - wheelAt > 160 || (size >= 60 && size >= wheelSize) || size > wheelSize * 1.6;
    wheelAt = now;
    wheelSize = size;
    inputUntil = now + 700;
    if (leaving && Math.sign(e.deltaY) !== way) leaving = false;
    if (leaving || (!held && !pinned())) return;
    if (locked() || !fresh) { e.preventDefault(); return; }
    if (advance(Math.sign(e.deltaY))) e.preventDefault();
  };

  let touchY = 0;
  let swiped = false;
  const onTouchStart = (e: TouchEvent) => { touchY = e.touches[0].clientY; swiped = false; };
  const onTouchMove = (e: TouchEvent) => {
    inputUntil = performance.now() + 2500; // covers the glide after the finger lifts
    if (e.touches.length > 1 || !e.cancelable || leaving || (!held && !pinned())) return;
    const move = touchY - e.touches[0].clientY;
    if (swiped || locked()) { e.preventDefault(); return; }
    const k = step + Math.sign(move);
    if (k < 0 || k > last) { advance(Math.sign(move)); return; }
    e.preventDefault();
    if (Math.abs(move) > 24) { swiped = true; advance(Math.sign(move)); }
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Tab') { letGo(); return; }
    const onControl = (e.target as Element).closest?.('input, textarea, select, button, a, [role=dialog], dialog');
    const dir = ['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey && !onControl) ? 1
      : ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && !onControl) ? -1 : 0;
    if (!dir) { if (e.key === 'Home' || e.key === 'End') letGo(); return; }
    if (onControl && !section.contains(onControl)) return;
    inputUntil = performance.now() + 700;
    if (leaving || (!held && !pinned())) return;
    if (locked() || advance(dir)) e.preventDefault();
  };

  // clientHeight does not jump when a phone browser hides its address bar.
  const fit = () => {
    height = document.documentElement.clientHeight;
    section.style.setProperty('--fit', clamp((height - (innerWidth <= 860 ? 236 : 140)) / 700, 0.55, 1).toFixed(3));
    gap = (section.offsetHeight - height) / last;
    if (held) place(step);
  };

  fit();
  draw();
  addEventListener('resize', fit, { signal });
  addEventListener('scroll', onScroll, { signal, passive: true });
  addEventListener('wheel', onWheel, { signal, passive: false });
  addEventListener('keydown', onKey, { signal });
  // Any click may be a link that scrolls elsewhere, and a press beside the page is the scrollbar.
  addEventListener('click', letGo, { signal, capture: true });
  addEventListener('mousedown', (e) => { if (e.clientX >= document.documentElement.clientWidth) letGo(); }, { signal, capture: true });
  section.addEventListener('touchstart', onTouchStart, { signal, passive: true });
  section.addEventListener('touchmove', onTouchMove, { signal, passive: false });
  addEventListener('touchmove', () => { inputUntil = performance.now() + 2500; }, { signal, passive: true });

  const watcher = new IntersectionObserver((e) => {
    cancelAnimationFrame(frame);
    const now = e[e.length - 1];
    if (now.isIntersecting) { prev = performance.now(); frame = requestAnimationFrame(tick); return; }
    // Out of sight: get ready for the next visit from either side.
    const above = now.boundingClientRect.top > 0;
    from = above ? 0 : last;
    step = view = from;
    slideAt = 1;
    time = above ? 0 : TIMELINE;
    clips.forEach((_, i) => seek(i, i < from ? TIMELINE : i === from ? time : 0));
    draw();
  });
  watcher.observe(section);

  items.forEach((el, k) => el.querySelector('button')!.addEventListener('click', () => {
    goTo(k, true);
    if (pinned()) { hold(k, 300); return; }
    jumpTo = k;
    scrollTo({ top: scrollY - depth() + k * gap, behavior: 'smooth' });
  }, { signal }));
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const b = stage.getBoundingClientRect();
    mouse[0] = ((e.clientX - b.left) / b.width) * 2 - 1;
    mouse[1] = ((e.clientY - b.top) / b.height) * 2 - 1;
  }, { signal });
  stage.addEventListener('pointerleave', () => { mouse[0] = 0; mouse[1] = 0; }, { signal });

  return () => { off.abort(); watcher.disconnect(); clearTimeout(settle); cancelAnimationFrame(frame); section.classList.remove('scrub'); };
}
