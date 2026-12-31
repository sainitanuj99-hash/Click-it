import React, { useEffect, useRef, useState } from 'react';
import { Building2, Home, Menu, MessageCircle, Route, Smartphone, Truck, X } from 'lucide-react';
import { PLAY_STORE_URL } from '../data/mockData';
import { appLinkForDevice } from '../home/startHome';

const isPlainLeftClick = (e: React.MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** The top edge of the bar is a road: a truck drives along it as the page scrolls, to the pin at the end. */
const Road: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const road = ref.current!;
    const [done, truck, pin] = [...road.children] as HTMLElement[];
    const jump = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let at = -1;
    let frame = 0;
    let prev = 0;
    const drive = (now: number) => {
      const end = document.documentElement.scrollHeight - window.innerHeight;
      const goal = end > 0 ? Math.min(1, Math.max(0, window.scrollY / end)) : 0;
      const dt = Math.min(50, now - prev);
      prev = now;
      const from = at;
      at = at < 0 || jump ? goal : at + (goal - at) * (1 - Math.exp(-dt / 160));
      if (Math.abs(goal - at) < 0.0004) at = goal;
      const run = road.clientWidth - truck.offsetWidth - 22;
      const lean = from < 0 ? 0 : Math.max(-7, Math.min(7, (from - at) * 500));
      truck.style.transform = `translateX(${(at * run).toFixed(1)}px) rotate(${lean.toFixed(1)}deg)`;
      done.style.transform = `scaleX(${((at * run + truck.offsetWidth / 2) / road.clientWidth).toFixed(4)})`;
      pin.classList.toggle('hit', at > 0.985);
      frame = at === goal ? 0 : requestAnimationFrame(drive);
    };
    const wake = () => { if (!frame) { prev = performance.now() - 16; frame = requestAnimationFrame(drive); } };
    wake();
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', wake); window.removeEventListener('resize', wake); };
  }, []);
  return (
    <div className="road" ref={ref} aria-hidden="true">
      <i className="done" />
      <img className="truck" src="/images/home/nav-truck.webp" alt="" width="46" height="28" />
      <img className="pin" src="/images/home/pin.svg" alt="" width="20" height="21" />
    </div>
  );
};

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  /** Scrolls to a homepage section, opening the homepage first if needed. */
  goToSection: (id: string) => void;
  openPartnerModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, goToSection, openPartnerModal }) => {
  const [open, setOpen] = useState(false);
  const [appUrl, setAppUrl] = useState(PLAY_STORE_URL);
  useEffect(() => setAppUrl(appLinkForDevice()), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // On the homepage, "How it works" lights up while that section fills the screen.
  const [inHow, setInHow] = useState(false);
  useEffect(() => {
    setInHow(false);
    const how = activeTab === 'home' ? document.getElementById('how') : null;
    if (!how) return;
    const seen = new IntersectionObserver((e) => setInHow(e[e.length - 1].isIntersecting), { rootMargin: '-45% 0px -45% 0px' });
    seen.observe(how);
    return () => seen.disconnect();
  }, [activeTab]);

  // One highlight slides to the link being pointed at, and rests on the current page.
  const wide = useRef<HTMLElement>(null);
  const glow = useRef<HTMLElement>(null);
  const slide = (to?: Element | null) => {
    const link = (to?.closest('.l') ?? wide.current?.querySelector('[aria-current]')) as HTMLElement | null;
    const g = glow.current;
    if (!g) return;
    g.style.opacity = link ? '1' : '0';
    wide.current!.querySelectorAll('.l').forEach((l) => l.toggleAttribute('data-lit', l === link));
    if (link) { g.style.width = `${link.offsetWidth}px`; g.style.transform = `translateX(${link.offsetLeft}px)`; }
  };
  useEffect(() => {
    slide();
    const again = () => slide();
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, [activeTab, inHow]);

  const go = (run: () => void) => (e: React.MouseEvent) => {
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    setOpen(false);
    run();
  };
  const current = (tab: string) => (activeTab === tab ? ('page' as const) : undefined);

  const links = (
    <>
      <a className="l" href="/" aria-current={inHow ? undefined : current('home')} onClick={go(() => setActiveTab('home'))}><Home aria-hidden="true" />Home</a>
      <a className="l" href="/#how" aria-current={inHow ? 'location' : undefined} onClick={go(() => goToSection('how'))}><Route aria-hidden="true" />How it works</a>
      <a className="l" href="/about-us" aria-current={current('about-us')} onClick={go(() => setActiveTab('about-us'))}><Building2 aria-hidden="true" />About us</a>
      <a className="l" href="/help-support" aria-current={current('help-support')} onClick={go(() => setActiveTab('help-support'))}><MessageCircle aria-hidden="true" />Contact</a>
      <button className="l" type="button" onClick={() => { setOpen(false); openPartnerModal(); }}><Truck aria-hidden="true" />Partner with us</button>
    </>
  );

  return (
    <header className="ck-nav">
      <div className="in">
        <div className="bar">
          <Road />
          <a className="logo" href="/" aria-label="Clickit home" onClick={go(() => setActiveTab('home'))}>
            <img src="/images/home/wordmark.svg" alt="Clickit" width="99" height="30" />
          </a>
          <nav aria-label="Main" className="wide" ref={wide} onPointerOver={(e) => slide(e.target as Element)} onPointerLeave={() => slide()} onFocus={(e) => slide(e.target)} onBlur={() => slide()}>
            <i className="glow" ref={glow} />
            {links}
          </nav>
          <a className="ck-btn s" href={appUrl} target="_blank" rel="noopener noreferrer">
            <Smartphone className="i" size={16} aria-hidden="true" />Download App
          </a>
          <button className="menu" type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
        {open && <nav aria-label="Main" id="mobile-menu" className="drop">{links}</nav>}
      </div>
    </header>
  );
};
