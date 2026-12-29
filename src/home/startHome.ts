import { APP_STORE_URL, PLAY_STORE_URL } from '../data/mockData';

type View = { setLoad(vehicle: number, fill: number): void; play(on: boolean): void; dispose(): void };

/** iPhones and iPads get the App Store; everything else gets Google Play. */
export const appLinkForDevice = (): string =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    ? APP_STORE_URL
    : PLAY_STORE_URL;

// Each quarter of the slider is one vehicle.
const VEHICLES = [
  { name: '2-wheeler', max: 20, carries: 'Documents, keys, food, small parcels.' },
  { name: '3-wheeler', max: 500, carries: 'A washing machine, a single bed, a dozen cartons.' },
  { name: 'Tata Ace', max: 750, carries: 'Shop stock, fabric bales, about 15 cartons.' },
  { name: '8ft pickup', max: 1500, carries: 'Plywood, tiles, machinery, wholesale loads.' },
];
const LIMITS = [1, ...VEHICLES.map((v) => v.max)];
const vehicleAt = (pos: number) => Math.min(3, Math.floor(pos / 25.01));
const kgAt = (pos: number) => {
  const q = vehicleAt(pos);
  const kg = LIMITS[q] + (LIMITS[q + 1] - LIMITS[q]) * ((pos - q * 25) / 25);
  return kg <= 20 ? Math.max(1, Math.round(kg)) : Math.round(kg / 10) * 10;
};

const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeInOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);

// One vehicle's turn: drive in, fill up, hold.
const DRIVE_IN = 800;
const FILL = 2900;
const LAP = DRIVE_IN + FILL + 1100;
const RESUME_AFTER = 5000;

/** Brings the static homepage markup to life. Returns a function that undoes everything. */
export function startHome(root: HTMLElement): () => void {
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector(sel) as unknown as T;
  const off = new AbortController();
  const { signal } = off;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let view: View | null = null;
  let playing = !still;
  let wanted: [number, number] = [0, 0.12];

  /* ---------- weight slider ---------- */
  const slider = $<HTMLInputElement>('#w');
  const kgOut = $('#kg');
  const fit = $('#fit');
  let shown = -1;
  const update = (vehicle = vehicleAt(+slider.value)) => {
    const pos = +slider.value;
    // While the slider glides back to the first vehicle, never show a weight it cannot carry.
    const kg = kgAt(Math.max(vehicle * 25, Math.min(vehicle * 25 + 25, pos)));
    const v = VEHICLES[vehicle];
    kgOut.textContent = `${kg.toLocaleString('en-IN')} kg`;
    slider.style.setProperty('--p', `${pos}%`);
    slider.setAttribute('aria-valuetext', `${kg} kilograms, ${v.name}`);
    if (shown !== vehicle) {
      shown = vehicle;
      const name = document.createElement('b');
      name.textContent = `${v.name}. `;
      fit.replaceChildren(name, `${v.carries} Up to ${v.max.toLocaleString('en-IN')} kg.`);
    }
    wanted = [vehicle, Math.max(0.12, Math.min(1, (pos - vehicle * 25) / 25))];
    view?.setLoad(...wanted);
  };

  /* The fleet plays by itself in a loop. Touching the slider takes over; the loop
     picks up again a few seconds after the last touch. */
  let auto = !still;
  let car = 0;
  let clock = 0;
  let from = 4;
  let prev = 0;
  let frame = 0;
  let idle = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(60, now - prev);
    prev = now;
    if (!auto || !playing || !view || scrollY > innerHeight * 0.9) return;
    clock += dt;
    if (clock >= LAP) { clock -= LAP; car = (car + 1) % 4; from = +slider.value; }
    const start = car * 25 + 4;
    const end = car * 25 + 23;
    slider.value = String(
      clock < DRIVE_IN
        ? from + (start - from) * easeOut(clock / DRIVE_IN)
        : start + (end - start) * easeInOut(Math.min(1, (clock - DRIVE_IN) / FILL)),
    );
    update(car);
  };
  const takeOver = () => {
    auto = false;
    clearTimeout(idle);
    if (!still) idle = window.setTimeout(() => { car = vehicleAt(+slider.value); clock = LAP; auto = true; }, RESUME_AFTER);
  };
  slider.addEventListener('input', () => { takeOver(); update(); }, { signal });
  slider.addEventListener('pointerdown', takeOver, { signal });
  slider.addEventListener('keydown', takeOver, { signal });
  if (!still) frame = requestAnimationFrame(tick);
  update();

  const pause = $<HTMLButtonElement>('#pause');
  pause.hidden = still;
  pause.addEventListener('click', () => {
    playing = !playing;
    view?.play(playing);
    pause.textContent = playing ? 'Pause motion' : 'Play motion';
  }, { signal });

  /* ---------- booking steps drive the phone ---------- */
  const steps = $('#steps');
  const items = [...steps.children] as HTMLElement[];
  const panes = [...root.querySelectorAll('.pane')];
  const phone = $('#hold');
  const dot = $<SVGGElement>('#dot');
  let step = -1;
  const showStep = (i: number) => {
    if (i === step) return;
    step = i;
    panes.forEach((p, k) => p.classList.toggle('on', k === i));
    phone.style.setProperty('--r', i ? '0' : '.62');
    dot.style.setProperty('offset-distance', `${[0, 0, 62, 100][i]}%`);
  };
  const onScroll = () => {
    const mid = innerHeight * 0.55;
    const centres = items.map((el) => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; });
    const last = centres.length - 1;
    const progress = Math.max(0, Math.min(1, (mid - centres[0]) / (centres[last] - centres[0])));
    steps.style.setProperty('--s', String(progress));
    items.forEach((el, i) => el.classList.toggle('on', i === 0 || centres[i] <= mid + 20));
    if (innerWidth > 860) showStep(Math.round(progress * last));
  };
  addEventListener('scroll', onScroll, { passive: true, signal });
  addEventListener('resize', onScroll, { signal });
  showStep(0);
  onScroll();
  // On small screens the phone sits above the list, so it steps by itself while in view.
  let phoneSeen = false;
  const watcher = new IntersectionObserver((e) => { phoneSeen = e[0].isIntersecting; });
  watcher.observe(phone);
  const stepper = still ? 0 : window.setInterval(() => {
    if (innerWidth <= 860 && phoneSeen && playing) showStep((step + 1) % 4);
  }, 2600);

  /* ---------- photo panels ---------- */
  const panels = [...$('#pan').children];
  const openPanel = (open: Element) => panels.forEach((p) => p.setAttribute('aria-pressed', String(p === open)));
  panels.forEach((p) => p.addEventListener('click', () => openPanel(p), { signal }));
  openPanel(panels[0]);

  /* ---------- 3D street: loaded after the page, which works without it ---------- */
  const canvas = document.createElement('canvas');
  canvas.id = 'cv';
  canvas.setAttribute('aria-hidden', 'true');
  $('#hero').append(canvas);
  let gone = false;
  import('./scene.js')
    .then(({ createScene }) => {
      if (gone) return;
      view = createScene(canvas, { still }) as View;
      view.setLoad(...wanted);
      view.play(playing);
      requestAnimationFrame(() => requestAnimationFrame(() => canvas.classList.add('ok')));
    })
    .catch((err) => {
      // No 3D graphics on this device: show a still of the same street instead.
      console.warn('3D view unavailable', err);
      pause.hidden = true;
      $('#hero').classList.add('still');
    });

  return () => {
    gone = true;
    off.abort();
    cancelAnimationFrame(frame);
    clearTimeout(idle);
    clearInterval(stepper);
    watcher.disconnect();
    view?.dispose();
    canvas.remove();
    $('#hero').classList.remove('still');
  };
}
