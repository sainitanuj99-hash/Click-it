import React from 'react';
import { Facebook, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { PLAY_STORE_URL, INSTAGRAM_URL, FACEBOOK_URL } from '../data/mockData';
import { PlayLogo } from '../home/StoreLogos';

const EXT = { target: '_blank', rel: 'noopener noreferrer' };

const FOOTER_LINKS: { tab: string; href: string; label: string }[] = [
  { tab: 'about-us', href: '/about-us', label: 'About Us' },
  { tab: 'driver-faqs', href: '/driver-faqs', label: 'Driver FAQs' },
  { tab: 'driver-agreement', href: '/driver-agreement', label: 'Driver Agreement' },
  { tab: 'help-support', href: '/help-support', label: 'Contact' },
  { tab: 'privacy-policy', href: '/privacy-policy', label: 'Privacy' },
  { tab: 'terms-and-conditions', href: '/terms-and-conditions', label: 'Terms' },
];

// Let Ctrl/Cmd/middle-click open the page in a new tab; otherwise navigate in-app.
const isPlainLeftClick = (e: React.MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** Sits still underneath the page and is uncovered as the page lifts like a shutter (see App.tsx). */
export const Footer: React.FC<{ setActiveTab: (tab: string) => void }> = ({ setActiveTab }) => (
  <footer className="ck-foot">
    <div className="big">
      <img src="/images/home/wordmark.svg" alt="Clickit" />
      <p className="hi" lang="hi-Latn">Samman Apka, Zimmedari Humari</p>
    </div>
    <div className="ft">
      <p>
        <b>Clickit (Jaipur HQ):</b>
        {' '}B 18, Shiv Marg, opp. Dharmans Sansthan, Kanti Nagar, Bani Park, Jaipur, Rajasthan 302016
      </p>
      <div>
        <a href="tel:+919145091460">
          <Phone className="i" size={14} aria-hidden="true" />
          +91 91450 91460
        </a>
        <a href="mailto:support@justclickit.in">
          <Mail className="i" size={14} aria-hidden="true" />
          support@justclickit.in
        </a>
        <a href="https://maps.google.com/?q=Clickit+Bani+Park+Jaipur" {...EXT}>
          <MapPin className="i" size={14} aria-hidden="true" />
          Google Maps
        </a>
      </div>
    </div>
    <div className="ft">
      <div>
        <a className="ch" href={PLAY_STORE_URL} {...EXT}>
          <PlayLogo size={16} />
          Google Play
        </a>
        {INSTAGRAM_URL && (
          <a className="ch" href={INSTAGRAM_URL} {...EXT}>
          <Instagram className="i" size={16} aria-hidden="true" />
          Instagram
        </a>
        )}
        {FACEBOOK_URL && <a className="ch" href={FACEBOOK_URL} {...EXT}><Facebook className="i" size={16} aria-hidden="true" />Facebook</a>}
      </div>
      <nav aria-label="Footer">
        {FOOTER_LINKS.map((l) => (
          <a key={l.href} href={l.href} onClick={(e) => { if (!isPlainLeftClick(e)) return; e.preventDefault(); setActiveTab(l.tab); }}>{l.label}</a>
        ))}
      </nav>
      <p>© {new Date().getFullYear()} Promovers Logistics Solutions Private Limited (Clickit)</p>
    </div>
  </footer>
);
