/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Home } from './home/Home';
import { appLinkForDevice } from './home/startHome';
import './home/site.css';
import { usePageSeo } from './hooks/usePageSeo';

// Lazy-loaded secondary pages & modals for optimal initial page-load performance
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsAndConditions = lazy(() => import('./pages/TermsAndConditions'));
const AboutUs = lazy(() => import('./pages/AboutUs'));
const HelpSupport = lazy(() => import('./pages/HelpSupport'));
const DriverAgreement = lazy(() => import('./pages/DriverAgreement'));
const DriverFAQs = lazy(() => import('./pages/DriverFAQs'));
const AppDownload = lazy(() => import('./pages/AppDownload'));
const EnterpriseQuoteModal = lazy(() => import('./components/EnterpriseQuoteModal').then(m => ({ default: m.EnterpriseQuoteModal })));
const PartnerModal = lazy(() => import('./components/PartnerModal').then(m => ({ default: m.PartnerModal })));

// Canonical page paths. Old or short URLs (e.g. /about, /terms) are 301-redirected
// to these in vercel.json; the same aliases are accepted here for local development.
const PATH_TO_TAB: Record<string, string> = {
  '/': 'home',
  '/index.html': 'home',
  '/about-us': 'about-us',
  '/help-support': 'help-support',
  '/driver-faqs': 'driver-faqs',
  '/driver-agreement': 'driver-agreement',
  '/terms-and-conditions': 'terms-and-conditions',
  '/privacy-policy': 'privacy-policy',
  '/app': 'app',
  // aliases
  '/about': 'about-us',
  '/help': 'help-support',
  '/support': 'help-support',
  '/contact': 'help-support',
  '/terms': 'terms-and-conditions',
  '/terms-of-service': 'terms-and-conditions',
  '/tos': 'terms-and-conditions',
  '/privacy': 'privacy-policy',
  '/driver-faq': 'driver-faqs',
  '/driver-terms': 'driver-agreement',
  '/partner-agreement': 'driver-agreement',
  '/driver-contract': 'driver-agreement',
  '/download': 'app',
};

// Older links used ?page=privacy or #privacy on the homepage; keep those working.
const getTabFromHomeHint = (hint: string): string => {
  if (hint.includes('driver-agreement') || hint.includes('driver-terms') || hint.includes('partner-agreement') || hint.includes('driver-contract')) return 'driver-agreement';
  if (hint.includes('driver-faq')) return 'driver-faqs';
  if (hint.includes('terms') || hint.includes('condition') || hint.includes('tos')) return 'terms-and-conditions';
  if (hint.includes('privacy')) return 'privacy-policy';
  if (hint.includes('about')) return 'about-us';
  if (hint.includes('help') || hint.includes('support')) return 'help-support';
  if (hint === 'app' || hint.includes('download')) return 'app';
  return 'home';
};

// Helper to determine the current tab from the URL pathname, hash, or query param
const getTabFromLocation = (): string => {
  if (typeof window === 'undefined') return 'home';
  const path = (window.location.pathname || '').toLowerCase().replace(/\/+$/, '') || '/';
  const tab = PATH_TO_TAB[path];
  if (!tab) return 'not-found';
  if (tab !== 'home') return tab;

  const hash = (window.location.hash || '').toLowerCase().replace(/^#\/?/, '');
  const urlParams = new URLSearchParams(window.location.search || '');
  const queryPage = (urlParams.get('page') || urlParams.get('p') || urlParams.get('tab') || '').toLowerCase();
  return getTabFromHomeHint(hash || queryPage);
};

// The homepage and the 404 page are light; the text pages are dark up to the menu.
const LIGHT_TABS = new Set(['home', 'not-found']);

const NotFound: React.FC<{ onHome: () => void }> = ({ onHome }) => (
  <section className="max-w-xl mx-auto px-6 py-24 sm:py-32 text-center space-y-5">
    <p className="text-sm font-bold tracking-widest uppercase text-[#017D8A]">Error 404</p>
    <h1 className="text-3xl sm:text-4xl font-black text-zinc-900">This page doesn't exist</h1>
    <p className="text-zinc-600">
      The link may be old or mistyped. You can book a delivery or learn about Clickit from the homepage.
    </p>
    <a
      href="/"
      onClick={(e) => { e.preventDefault(); onHome(); }}
      className="inline-block bg-[#017D8A] hover:bg-[#046372] text-white text-sm font-bold px-6 py-3 rounded-xl"
    >
      Go to homepage
    </a>
  </section>
);

// Helper to get URL path from tab name
const getPathFromTab = (tab: string): string => {
  if (tab === 'driver-agreement' || tab === 'driver-terms') return '/driver-agreement';
  if (tab === 'driver-faqs' || tab === 'driver-faq') return '/driver-faqs';
  if (tab === 'terms-and-conditions' || tab === 'terms') return '/terms-and-conditions';
  if (tab === 'privacy-policy') return '/privacy-policy';
  if (tab === 'about-us' || tab === 'about') return '/about-us';
  if (tab === 'help-support' || tab === 'help') return '/help-support';
  if (tab === 'app') return '/app';
  return '/';
};

export default function App() {
  const [activeTab, setActiveTabState] = useState<string>(getTabFromLocation());
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
  const [aiAdvisorCargo, setAiAdvisorCargo] = useState<any>(null);

  // Sync document title, canonical link, and OpenGraph metadata per route
  usePageSeo(activeTab);

  // Sync state and push browser history URL
  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    const newPath = getPathFromTab(tab);
    if (window.location.pathname !== newPath) {
      window.history.pushState({ tab }, '', newPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Direct path navigation helper
  const navigateByPath = (path: string) => {
    const cleanPath = path.toLowerCase().replace(/\/$/, '') || '/';
    if (cleanPath.includes('driver-agreement') || cleanPath.includes('driver-terms') || cleanPath.includes('partner-agreement')) setActiveTab('driver-agreement');
    else if (cleanPath.includes('driver-faq') || cleanPath.includes('driver-faqs')) setActiveTab('driver-faqs');
    else if (cleanPath === '/terms-and-conditions' || cleanPath === '/terms' || cleanPath === '/terms-of-service') setActiveTab('terms-and-conditions');
    else if (cleanPath === '/privacy-policy') setActiveTab('privacy-policy');
    else if (cleanPath === '/about-us' || cleanPath === '/about') setActiveTab('about-us');
    else if (cleanPath === '/help-support' || cleanPath === '/help') setActiveTab('help-support');
    else if (cleanPath === '/app') setActiveTab('app');
    else setActiveTab('home');
  };

  // Handle browser back/forward buttons and hash navigation
  useEffect(() => {
    const handlePopState = () => {
      setActiveTabState(getTabFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  // Scroll to a homepage section, opening the homepage first when needed.
  const goToSection = (id: string) => {
    if (activeTab !== 'home') setActiveTab('home');
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), activeTab === 'home' ? 0 : 80);
  };
  const openPartner = () => setIsPartnerModalOpen(true);
  const openQuote = () => { setAiAdvisorCargo(null); setIsQuoteModalOpen(true); };

  // Standalone public route at /app (without navbar, sidebar, or footer)
  if (activeTab === 'app') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-zinc-50 dark:bg-[#01151D] flex items-center justify-center text-zinc-400">Loading…</div>}>
        <AppDownload />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#01151D] text-zinc-900 font-sans selection:bg-[#01C6D7] selection:text-[#022938] w-full relative">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        goToSection={goToSection}
        openPartnerModal={openPartner}
      />

      {/* The page itself: a curtain that lifts like a shutter to uncover the footer (see site.css). */}
      <div className={`ck-page min-h-screen flex flex-col ${LIGHT_TABS.has(activeTab) ? '' : 'dark'}`}>
        <main className={activeTab === 'home' ? 'flex-1' : 'flex-1 pt-24'}>
          {activeTab === 'home' && (
            <Home onPartner={openPartner} onQuote={openQuote} onNavigate={navigateByPath} />
          )}

          <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center text-zinc-400">Loading...</div>}>
            {(activeTab === 'about-us' || activeTab === 'about') && (
              <AboutUs onNavigate={navigateByPath} />
            )}

            {(activeTab === 'driver-agreement' || activeTab === 'driver-terms') && (
              <DriverAgreement onNavigate={navigateByPath} />
            )}

            {(activeTab === 'driver-faqs' || activeTab === 'driver-faq') && (
              <DriverFAQs onNavigate={navigateByPath} />
            )}

            {activeTab === 'privacy-policy' && (
              <PrivacyPolicy onNavigate={navigateByPath} />
            )}

            {(activeTab === 'terms-and-conditions' || activeTab === 'terms') && (
              <TermsAndConditions onNavigate={navigateByPath} />
            )}

            {(activeTab === 'help-support' || activeTab === 'help') && (
              <HelpSupport onNavigate={navigateByPath} />
            )}

            {activeTab === 'not-found' && (
              <NotFound onHome={() => setActiveTab('home')} />
            )}
          </Suspense>
        </main>

        {/* The shutter's bottom edge. */}
        <div className="ck-lip">
          <div className="in">
            <p><b>Clickit Express Fleet</b>10–15 min express pickup in Jaipur</p>
            <div className="bs">
              <a className="ck-btn" href={appLinkForDevice()} target="_blank" rel="noopener noreferrer">Get App</a>
              <button className="ck-btn w" type="button" onClick={openPartner}>Attach Fleet</button>
            </div>
          </div>
        </div>
      </div>

      <Footer setActiveTab={setActiveTab} />

      {/* Lazy Modals */}
      <Suspense fallback={null}>
        {isQuoteModalOpen && (
          <EnterpriseQuoteModal
            isOpen={isQuoteModalOpen}
            onClose={() => setIsQuoteModalOpen(false)}
            initialCargoDetails={aiAdvisorCargo}
          />
        )}

        {isPartnerModalOpen && (
          <PartnerModal
            isOpen={isPartnerModalOpen}
            onClose={() => setIsPartnerModalOpen(false)}
          />
        )}
      </Suspense>

    </div>
  );
}
