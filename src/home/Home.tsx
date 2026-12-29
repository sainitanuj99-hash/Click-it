import React, { useEffect, useRef } from 'react';
import { ChevronRight, CircleCheck, FileText, QrCode, ShieldCheck, Smartphone, Sparkles, Truck, X, Zap } from 'lucide-react';
import { APP_STORE_URL, PLAY_STORE_URL } from '../data/mockData';
import { FAQSection } from '../components/FAQSection';
import { AppleLogo, PlayLogo } from './StoreLogos';
import { startHome } from './startHome';
import './home.css';

const EXT = { target: '_blank', rel: 'noopener noreferrer' };

interface HomeProps {
  onPartner: () => void;
  onQuote: () => void;
  onNavigate: (path: string) => void;
}

const QrCard: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <div className="qr">
    {children}
    <div className="who">
      <i><img src="/images/home/pin.svg" alt="" /></i>
      <div><b>Clickit Delivery</b><small>com.clickit.in</small><small>On Google Play &amp; App Store</small></div>
    </div>
    <img src="/images/home/app-qr.svg" width="224" height="224" alt="QR code to install the Clickit app on Android or iPhone" />
    <p>
      <b>
        <QrCode className="i" size={16} aria-hidden="true" />
        Scan with your phone to install
      </b>
      Point your phone camera at the code. It works on Android and iPhone.
    </p>
    <div className="ln"><a href={PLAY_STORE_URL} {...EXT}>Google Play</a><a href={APP_STORE_URL} {...EXT}>App Store</a></div>
  </div>
);

/**
 * Homepage. The markup is static; startHome() adds the 3D street, the self-playing
 * weight slider, the booking phone and the photo panels, and undoes it all on unmount.
 */
export const Home: React.FC<HomeProps> = ({ onPartner, onQuote, onNavigate }) => {
  const root = useRef<HTMLDivElement>(null);
  const qr = useRef<HTMLDialogElement>(null);

  useEffect(() => startHome(root.current!), []);

  // Ctrl/Cmd/middle-click keeps the browser's own behaviour.
  const link = (path: string) => (e: React.MouseEvent) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <>
    <div className="home" ref={root}>
      <section className="hero" id="hero">
        <div className="in top">
          <div className="lead">
            <h1>Deliver anything<br />across Jaipur.</h1>
            <div className="cta">
              <a className="ck-btn s" href={PLAY_STORE_URL} {...EXT}>
                <Smartphone className="i" size={16} aria-hidden="true" />
                <span><span className="dl">Download on </span>Google Play</span>
                <hr />
                <small>Live now</small>
              </a>
              <a className="ck-btn w mob" href={APP_STORE_URL} {...EXT}>
                <AppleLogo size={18} />
                App Store
              </a>
              <button className="ck-btn w scan" type="button" onClick={() => qr.current?.showModal()}>
                <QrCode className="i" size={16} aria-hidden="true" />
                Scan QR
              </button>
            </div>
          </div>
          <div className="pick">
            <label htmlFor="w"><span>How heavy is it?</span><output id="kg" htmlFor="w" aria-live="off">4 kg</output></label>
            <input type="range" id="w" min="0" max="100" step="any"  defaultValue={4} aria-describedby="fit" />
            <p id="fit" />
            <button className="at" type="button" onClick={onPartner}>
              <Truck className="i" size={16} aria-hidden="true" />
              Attach vehicle &amp; earn ₹45,000+
              <ChevronRight className="i" size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
        <ul className="tr">
          <li>
            <CircleCheck className="i" size={16} aria-hidden="true" />
            500+ completed deliveries
          </li>
          <li>
            <ShieldCheck className="i" size={16} aria-hidden="true" />
            Verified drivers
          </li>
          <li>
            <FileText className="i" size={16} aria-hidden="true" />
            100% GST invoicing
          </li>
        </ul>
        <button id="pause" type="button">Pause motion</button>
      </section>

      <section id="how" className="band">
        <div className="in">
          <h2>From your door to theirs.</h2>
          <div className="how">
            <ol className="steps" id="steps">
              <li className="on">
                <h3>Set pickup and drop</h3>
                <p>Pin both ends on the map. Add up to 10 stops when one trip has to cover several shops.</p>
              </li>
              <li>
                <h3>Pick a vehicle, see the fare</h3>
                <p>The full fare shows before you book. It depends on the vehicle and the distance.</p>
              </li>
              <li>
                <h3>Follow the driver live</h3>
                <p>A driver usually reaches you in 10 to 15 minutes. You and the receiver both get the tracking link.</p>
              </li>
              <li>
                <h3>Hand over with an OTP</h3>
                <p>The driver needs the receiver’s 4-digit code before the goods change hands.</p>
              </li>
            </ol>
            <div>
              <div className="hold" id="hold" aria-hidden="true">
                <div className="ph">
                  <div className="scr">
                    <svg viewBox="0 0 256 546" preserveAspectRatio="xMidYMin slice">
                      <rect width="256" height="546" fill="#e3f8fa" />
                      <g stroke="#fff" fill="none">
                        <path strokeWidth="13" d="M-10 95 270 60M-10 215 270 235M70-10 62 330M196-10 205 330M-10 320 270 300" />
                        <path strokeWidth="6" d="M130-10 135 330M-10 150 270 150M20 0 25 330M240 0 235 330" />
                      </g>
                      <path d="M84 105h36v32H84zM146 170h42v45h-42z" fill="#a9e6ec" />
                      <path id="route" pathLength="1" d="M70 215 C70 150 150 190 160 130 S210 90 196 52" fill="none" stroke="#01c6d7" strokeWidth="6" strokeLinecap="round" />
                      <circle cx="70" cy="215" r="9" fill="#022938" stroke="#fff" strokeWidth="4" />
                      <g transform="translate(173 11) scale(.46)">
                        <circle cx="50" cy="40" r="11" fill="#fff" />
                        <path fill="#01C6D7" d="M 82.88 25.36 A 36 36 0 1 0 21.2 61.6 L 50 100 L 78.8 61.6 A 36 36 0 0 0 81.79 56.9 L 66.77 48.92 A 19 19 0 1 1 67.35 32.27 Z" />
                      </g>
                      <g id="dot"><circle r="13" fill="#022938" /><circle r="5" fill="#01c6d7" /></g>
                    </svg>
                    <div className="pane on">
                      <strong>Where to?</strong>
                      <div className="row">MI Road</div>
                      <div className="row pk">Malviya Nagar</div>
                      <div className="go">Choose vehicle</div>
                    </div>
                    <div className="pane">
                      <strong>Choose vehicle</strong>
                      <div className="row"><span>2-wheeler</span><span>20 kg</span></div>
                      <div className="row"><span>3-wheeler</span><span>500 kg</span></div>
                      <div className="row pk"><span>Tata Ace</span><span>750 kg</span></div>
                      <div className="row"><span>8ft pickup</span><span>1,500 kg</span></div>
                      <div className="go">Book Tata Ace</div>
                    </div>
                    <div className="pane">
                      <strong>On the way</strong>
                      <div className="row pk">Heading to Malviya Nagar</div>
                      <div className="go">Share tracking link</div>
                    </div>
                    <div className="pane">
                      <strong>Delivery code</strong>
                      <div className="otp"><i>4</i><i>8</i><i>2</i><i>1</i></div>
                      <div className="go">Delivered</div>
                    </div>
                  </div>
                </div>
              </div>
              <p className="note">Example trip. Screens are simplified from the app.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="who" className="band">
        <div className="in">
          <h2>One parcel, or the whole shop.</h2>
          <div className="pan" id="pan">
            <button type="button">
              <img src="/images/home/retailers-wholesalers-c.webp" alt="A Clickit driver handing a carton to a shopkeeper" />
              <span>
                <b>Shops and wholesalers</b>
                <em>Restock several stores in one trip, plan drops ahead and get a GST invoice for each booking.</em>
              </span>
            </button>
            <button type="button">
              <img src="/images/home/individuals-c.webp" alt="A Clickit rider delivering a parcel at a front gate" />
              <span><b>People at home</b><em>Gifts, documents, a tiffin, or the charger you left behind.</em></span>
            </button>
            <button type="button">
              <img src="/images/home/house-shifting-c.webp" alt="Two Clickit crew loading a wrapped sofa into a truck" />
              <span><b>House shifting</b><em>Furniture and cartons in a truck sized to the load.</em></span>
            </button>
          </div>
          <div className="bs more">
            <button className="ck-btn k" type="button" onClick={onQuote}><FileText className="i" size={16} aria-hidden="true" />Request B2B rate card</button>
          </div>
        </div>
      </section>

      <section id="drive">
        <div className="dr">
          <div>
            <h2>Have a vehicle? Put it to work.</h2>
            <p>Two-wheelers, three-wheelers, Tata Ace and pickups can join as Clickit driver partners.</p>
            <div className="bs">
              <button className="ck-btn k" type="button" onClick={onPartner}>
                <Truck className="i" size={16} aria-hidden="true" />
                Become a partner driver
              </button>
              <a className="ck-btn w" href="/driver-agreement" onClick={link('/driver-agreement')}>
                <FileText className="i" size={16} aria-hidden="true" />
                Driver agreement
              </a>
            </div>
          </div>
          <img src="/images/home/2w-express-hd.webp" alt="Illustrated Clickit rider on a cyan scooter below a Jaipur fort" />
        </div>
      </section>
    </div>

    <div id="faq">
      <FAQSection onNavigate={onNavigate} onOpenQuoteModal={onQuote} onOpenPartnerModal={onPartner} />
    </div>

    <div className="home">
      <section id="mobile-app-download" className="band">
        <div className="in ap">
          <div>
            <span className="live">
              <Sparkles className="i" size={14} aria-hidden="true" />
              Now live on Google Play &amp; App Store
            </span>
            <h2>Clickit mobile app<br /><span>is officially launched!</span></h2>
            <p>Book 2-wheelers, 3-wheeler loaders, Tata Ace and pickup trucks from your phone, with live GPS tracking.</p>
            <div className="bs">
              <a className="ck-store" href={PLAY_STORE_URL} {...EXT}>
                <PlayLogo size={24} />
                <span><small>Get it on</small>Google Play</span>
              </a>
              <a className="ck-store" href={APP_STORE_URL} {...EXT}>
                <AppleLogo size={24} />
                <span><small>Download on the</small>App Store</span>
              </a>
              <button className="ck-btn w" type="button" onClick={onPartner}>Become a partner driver</button>
            </div>
            <ul className="chk">
              <li>
                <Zap className="i" size={16} aria-hidden="true" />
                10–15 min driver pickup
              </li>
              <li>
                <ShieldCheck className="i" size={16} aria-hidden="true" />
                Free to download
              </li>
              <li>
                <CircleCheck className="i" size={16} aria-hidden="true" />
                Live GPS and OTP handover
              </li>
              <li>
                <FileText className="i" size={16} aria-hidden="true" />
                GST invoice on completion
              </li>
            </ul>
          </div>
          <QrCard />
        </div>
      </section>

      <dialog ref={qr} aria-label="Scan to install Clickit" onClick={(e) => { if (e.target === qr.current) qr.current?.close(); }}>
        <QrCard>
          <button type="button" aria-label="Close" onClick={() => qr.current?.close()}><X size={20} aria-hidden="true" /></button>
        </QrCard>
      </dialog>
    </div>
    </>
  );
};
