const STEP_MS = 4600;
const HOLD_AFTER_CLICK = 9000;
// How the handset turns for each step: [rotateX, rotateY, rotateZ] in degrees.
const POSES = [[7, -24, 3], [5, 23, -2], [9, -18, 2], [4, 15, -1]];

/** Plays the booking demo by itself while it is on screen. Clicking a step jumps to it. */
export function startPhone(root: HTMLElement, still: boolean, isPlaying: () => boolean): () => void {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const off = new AbortController();
  const { signal } = off;
  const stage = $('#hold');
  const phone = $('#ph');
  const fare = $('#fare');
  const eta = $('#eta');
  const items = [...$('#steps').children] as HTMLElement[];
  const panes = [...root.querySelectorAll('.pane')];
  const pops = [...root.querySelectorAll('.pop')];

  let step = 0;
  let time = 0;
  let wait = 0;
  let prev = 0;
  let frame = 0;
  let seen = false;
  let entered = still;
  const mouse = [0, 0];
  const pose = [16, -78, 8]; // starts edge-on, then swings round to face you

  const show = (next: number) => {
    time = 0;
    if (next !== step) {
      panes.forEach((p, k) => { p.classList.toggle('was', k === step); p.classList.toggle('on', k === next); });
      pops.forEach((p, k) => p.classList.toggle('on', k === next));
      step = next;
    }
    items.forEach((el, k) => {
      el.classList.toggle('on', k === step);
      el.style.setProperty('--s', still && k === step ? '1' : '0');
    });
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(60, now - prev);
    prev = now;
    if (!isPlaying()) return;
    if (wait > 0) wait -= dt;
    time += dt;
    if (time >= STEP_MS && wait <= 0) show((step + 1) % 4);
    items[step].style.setProperty('--s', Math.min(1, time / STEP_MS).toFixed(3));

    if (step === 1) {
      const k = Math.max(0, Math.min(1, (time - 1000) / 900));
      fare.textContent = `₹${(182 * (1 - (1 - k) ** 3)).toFixed(2)}`;
    }
    if (step === 2) eta.textContent = `${Math.round(18 - 12 * Math.min(1, time / 3800))} min`;

    const ease = 1 - Math.exp(-dt / 380);
    const goal = [
      POSES[step][0] - mouse[1] * 7 + Math.sin(now / 1700) * 1.4,
      POSES[step][1] + mouse[0] * 10 + Math.sin(now / 2300) * 2.6,
      POSES[step][2],
    ];
    pose.forEach((v, i) => { pose[i] = v + (goal[i] - v) * ease; });
    phone.style.transform =
      `translateY(${(Math.sin(now / 1500) * 6).toFixed(2)}px) rotateX(${pose[0].toFixed(2)}deg) rotateY(${pose[1].toFixed(2)}deg) rotateZ(${pose[2].toFixed(2)}deg)`;
    phone.style.setProperty('--g', `${(pose[1] * 2.2).toFixed(1)}%`);
  };

  const run = (on: boolean) => {
    if (still || on === seen) return;
    seen = on;
    cancelAnimationFrame(frame);
    if (!on) return;
    if (!entered) { entered = true; time = 0; stage.classList.add('in-view'); }
    prev = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const watcher = new IntersectionObserver((e) => run(e[e.length - 1].isIntersecting), { threshold: 0.2 });
  watcher.observe(stage);

  items.forEach((el, k) => el.querySelector('button')!.addEventListener('click', () => { wait = HOLD_AFTER_CLICK; show(k); }, { signal }));
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const b = stage.getBoundingClientRect();
    mouse[0] = ((e.clientX - b.left) / b.width) * 2 - 1;
    mouse[1] = ((e.clientY - b.top) / b.height) * 2 - 1;
  }, { signal });
  stage.addEventListener('pointerleave', () => { mouse[0] = 0; mouse[1] = 0; }, { signal });
  if (still) { stage.classList.add('in-view'); show(0); }

  return () => { off.abort(); watcher.disconnect(); cancelAnimationFrame(frame); };
}
