import { useEffect, useRef } from 'react';
import { Link, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import Footer from './components/Footer';
import Header, { TopBar } from './components/Header';
import Toast from './components/Toast';
import Admin from './pages/Admin';
import Home from './pages/Home';
import Search from './pages/Search';

// We restore scroll ourselves (after async content loads), so the browser should not.
if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

const scrollPositions = new Map(); // history entry key -> scrollY

/** Scroll to a section, and keep it in place while content above it is still loading
 *  (images and API data change the page height for a moment). Stops if the visitor scrolls. */
function scrollToSection(id) {
  let frame;
  let settled = 0;
  const started = performance.now();
  const tick = () => {
    const el = document.getElementById(id);
    if (el) {
      const offset = el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).scrollMarginTop || 0);
      if (Math.abs(offset) > 2) { window.scrollTo(0, window.scrollY + offset); settled = 0; } else settled += 1;
    }
    if (settled < 20 && performance.now() - started < 3000) frame = requestAnimationFrame(tick);
  };
  const stop = () => cancelAnimationFrame(frame);
  tick();
  window.addEventListener('wheel', stop, { once: true, passive: true });
  window.addEventListener('touchstart', stop, { once: true, passive: true });
  return () => {
    stop();
    window.removeEventListener('wheel', stop);
    window.removeEventListener('touchstart', stop);
  };
}

/** New pages start at the top; Back/Forward return to where you were on that page. */
function ScrollManager() {
  const { pathname, hash, key } = useLocation();
  const navType = useNavigationType();
  const last = useRef({ pathname: null, hash: null });
  const prevKey = useRef(key);

  // Remember where the page we are leaving was scrolled. This runs during render, before the
  // new page replaces the old one, so the browser has not yet clamped the scroll position.
  if (prevKey.current !== key) {
    scrollPositions.set(prevKey.current, window.scrollY);
    prevKey.current = key;
  }

  useEffect(() => {
    if (navType === 'POP' && scrollPositions.has(key)) {
      last.current = { pathname, hash };
      // The page may still be loading its content; keep trying (up to ~3 s) until it is tall
      // enough, unless the visitor starts scrolling themselves.
      const target = scrollPositions.get(key);
      let tries = 0;
      let frame;
      const stop = () => cancelAnimationFrame(frame);
      const restore = () => {
        window.scrollTo(0, target);
        if (Math.abs(window.scrollY - target) > 2 && tries++ < 180) frame = requestAnimationFrame(restore);
      };
      restore();
      window.addEventListener('wheel', stop, { once: true, passive: true });
      window.addEventListener('touchstart', stop, { once: true, passive: true });
      return () => {
        stop();
        window.removeEventListener('wheel', stop);
        window.removeEventListener('touchstart', stop);
      };
    }
    const samePage = last.current.pathname === pathname && last.current.hash === hash;
    last.current = { pathname, hash };
    if (hash) return scrollToSection(hash.slice(1)); // also when clicking the same link again
    if (!samePage) window.scrollTo(0, 0); // a filter change on the results page stays put
    return undefined;
  }, [pathname, hash, key, navType]);
  return null;
}

function NotFound() {
  return (
    <section className="wrap sec-pad col g16" style={{ alignItems: 'flex-start' }}>
      <p className="eyebrow">404</p>
      <h1 className="t-h1">This frame is <em>empty.</em></h1>
      <Link className="btn btn-primary" to="/">Back to home</Link>
    </section>
  );
}

export default function App() {
  return (
    <div className="page">
      <ScrollManager />
      <TopBar />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <Toast />
    </div>
  );
}
