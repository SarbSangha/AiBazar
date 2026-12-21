import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import Footer from './components/Footer';
import Header, { TopBar } from './components/Header';
import Toast from './components/Toast';
import Admin from './pages/Admin';
import Home from './pages/Home';
import Search from './pages/Search';

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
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
