import React, { useEffect, useState } from 'react';
import { Menu, Smartphone, X } from 'lucide-react';
import { PLAY_STORE_URL } from '../data/mockData';
import { appLinkForDevice } from '../home/startHome';

const isPlainLeftClick = (e: React.MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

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

  const go = (run: () => void) => (e: React.MouseEvent) => {
    if (!isPlainLeftClick(e)) return;
    e.preventDefault();
    setOpen(false);
    run();
  };
  const current = (tab: string) => (activeTab === tab ? ('page' as const) : undefined);

  const links = (
    <>
      <a className="l" href="/" aria-current={current('home')} onClick={go(() => setActiveTab('home'))}>Home</a>
      <a className="l" href="/#how" onClick={go(() => goToSection('how'))}>How it works</a>
      <a className="l" href="/about-us" aria-current={current('about-us')} onClick={go(() => setActiveTab('about-us'))}>About us</a>
      <a className="l" href="/help-support" aria-current={current('help-support')} onClick={go(() => setActiveTab('help-support'))}>Contact</a>
      <button className="l" type="button" onClick={() => { setOpen(false); openPartnerModal(); }}>Partner with us</button>
    </>
  );

  return (
    <header className="ck-nav">
      <div className="in">
        <div>
          <a className="logo" href="/" aria-label="Clickit home" onClick={go(() => setActiveTab('home'))}>
            <img src="/images/home/wordmark.svg" alt="Clickit" width="99" height="30" />
          </a>
          <nav aria-label="Main" className="wide">{links}</nav>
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
