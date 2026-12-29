import { ArrowRight, BatteryFull, Check, ChevronLeft, Phone, Signal, Wifi } from 'lucide-react';

/* The demo trip mirrors the app's own Play Store screens: same screen names, sample fare and code. */
const ROUTE = 'M48 214 L74 186 L66 150 L112 132 L128 160 L170 138 L160 96 L206 70';

const STEPS = [
  ['Set pickup and drop', 'Pin both ends on the map. Add up to 10 stops when one trip has to cover several shops.'],
  ['Pick a vehicle, see the fare', 'The full fare shows before you book. It depends on the vehicle and the distance.'],
  ['Follow the driver live', 'A driver usually reaches you in 10 to 15 minutes. You and the receiver both get the tracking link.'],
  ['Hand over with an OTP', 'The driver needs the receiver’s 4-digit code before the goods change hands.'],
];

const FLEET = [
  ['scooter', '2 Wheeler', '20 kg'],
  ['three-wheeler', '3 Wheeler', '500 kg'],
  ['tata-ace', 'Tata Ace', '750 kg'],
  ['pickup', '8ft Pickup', '1,500 kg'],
];

/* Two stacked drawings: the city never changes, so only the light route layer is redrawn while it plays. */
const CityMap = ({ live = false }: { live?: boolean }) => (<>
  <svg viewBox="0 0 256 260" preserveAspectRatio="xMidYMid slice">
    <rect width="256" height="260" fill="#e9f3f5" />
    <path d="M0 40h58v52H0zM176 176h80v52h-80z" fill="#bfe8d4" />
    <path d="M-10 250C60 232 40 176 96 190s70 60 170 40" fill="none" stroke="#a5dcec" strokeWidth="15" />
    <g fill="none" stroke="#fff" strokeLinecap="round">
      <path strokeWidth="11" d="M-10 118 270 58M20-10 88 270M-10 200 270 128M150-10 214 270" />
      <path strokeWidth="5" d="M-10 20 270-20M60-10 128 270M196-10 260 180M-10 160 270 92M-10 80 200 20M20 260 270 190M110-10 176 270" />
    </g>
    <path d={ROUTE} fill="none" stroke="#02293833" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
  </svg>
  <svg viewBox="0 0 256 260" preserveAspectRatio="xMidYMid slice">
    <path className="rt" pathLength="1" d={ROUTE} fill="none" stroke={live ? '#01a9ba' : '#022938'} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx="48" cy="214" r="7" fill="#fff" stroke="#022938" strokeWidth="4" />
    <circle className="stop" cx="128" cy="160" r="6" fill="#fff" stroke="#01a9ba" strokeWidth="4" />
    {live && <g transform="translate(184 22) scale(.44)">
      <circle cx="50" cy="40" r="22" fill="#fff" />
      <path fill="#01A9BA" d="M 82.88 25.36 A 36 36 0 1 0 21.2 61.6 L 50 100 L 78.8 61.6 A 36 36 0 0 0 81.79 56.9 L 66.77 48.92 A 19 19 0 1 1 67.35 32.27 Z" />
    </g>}
    {live && <g className="van"><circle className="ping" r="19" fill="#01c6d7" /><circle r="11" fill="#022938" stroke="#fff" strokeWidth="3" /><circle r="4" fill="#01c6d7" /></g>}
  </svg>
</>);

const Bar = ({ title }: { title: string }) => <div className="bar"><i><ChevronLeft size={16} /></i><b>{title}</b></div>;

export default function BookingPhone() {
  return (
    <section id="how" className="band">
      <div className="in how">
        <h2>From your door to theirs.</h2>
        <ol className="steps" id="steps">
          {STEPS.map(([title, text], i) => (
            <li key={title} className={i ? '' : 'on'}>
              <h3><button type="button" aria-label={`${title}. Show this step on the phone`}>{title}</button></h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <div className="demo">
          <div className="hold" id="hold" aria-hidden="true">
            <div className="ph" id="ph">
              {Array.from({ length: 6 }, (_, i) => <i key={i} className="edge" style={{ transform: `translateZ(${i * 4.6 - 12}px)` }} />)}
              <div className="face">
                <div className="scr">
                  <div className="pane on">
                    <Bar title="Select Location" />
                    <div className="card stops">
                      <span><i />MI Road, Jaipur</span>
                      <span><i />Raja Park, Jaipur</span>
                      <span><i />Malviya Nagar, Jaipur</span>
                    </div>
                    <div className="map"><CityMap /></div>
                    <div className="go">Select Vehicle</div>
                  </div>
                  <div className="pane">
                    <Bar title="Select Vehicle" />
                    <div className="fleet">
                      {FLEET.map(([img, name, kg]) => (
                        <div key={img} className={`card${img === 'three-wheeler' ? ' pk' : ''}`}>
                          <img src={`/images/home/v-${img}.webp`} alt="" loading="lazy" />
                          <b>{name}</b><span>{kg}</span>
                        </div>
                      ))}
                    </div>
                    <div className="card pay"><span>Total payable</span><b id="fare">₹182.00</b></div>
                    <div className="go">Book 3 Wheeler</div>
                  </div>
                  <div className="pane">
                    <Bar title="Live Tracking" />
                    <div className="map livemap"><CityMap live /><span className="eta">In transit, <b id="eta">6 min</b></span></div>
                    <div className="card drv">
                      <img src="/images/home/v-three-wheeler.webp" alt="" loading="lazy" />
                      <div><b>Ravi Kumar</b><span>3 Wheeler</span></div>
                      <i><Phone size={16} /></i>
                    </div>
                    <div className="card stat"><i /><b>Pickup verified</b><i /><b>Heading to Malviya Nagar</b></div>
                  </div>
                  <div className="pane">
                    <Bar title="Delivery OTP" />
                    <div className="tick"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="42" pathLength="1" /><path d="M30 50l13 13 24-28" pathLength="1" /></svg></div>
                    <b className="big">Delivered</b>
                    <p>Code matched at Malviya Nagar</p>
                    <div className="otp"><i>4</i><i>8</i><i>9</i><i>2</i></div>
                    <div className="card stat"><i /><b>Pickup verified</b><i /><b>In transit</b><i /><b>Handed over</b></div>
                  </div>
                  <div className="sys"><b>9:41</b><span><Signal size={14} /><Wifi size={14} /><BatteryFull size={18} /></span></div>
                  <i className="isle" /><i className="home-bar" />
                </div>
                <div className="glare"><i id="glare" /></div>
              </div>
              <div className="pop pin on"><img src="/images/home/pin-3d.svg" alt="" loading="lazy" /></div>
              <div className="pop van3"><img src="/images/home/v-three-wheeler.webp" alt="" loading="lazy" /></div>
              <div className="pop chip"><i><ArrowRight size={18} /></i><span>Tracking link sent<br />to the receiver</span></div>
              <div className="pop chip"><i><Check size={18} strokeWidth={3} /></i><span>Goods handed over</span></div>
            </div>
          </div>
          <p className="note">Example trip and fare. Screens are simplified from the app.</p>
        </div>
      </div>
    </section>
  );
}
