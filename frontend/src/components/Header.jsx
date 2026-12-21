import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BRAND } from '../brand';
import { useStore } from '../store';
import Icon from './Icon';

export function Logo() {
  return (
    <Link className="logo" to="/">
      <span className="logo-mark"><i /></span>{BRAND}
    </Link>
  );
}

export function TopBar() {
  return (
    <div className="topbar">
      <span className="pill">NEW</span>
      <span className="topbar-text">Festive season 2026 collection is live, with fresh Diwali, wedding and winter shoots.</span>
      <Link to="/search?collection=festive-season-2026">Explore it</Link>
    </div>
  );
}

export default function Header() {
  const { cart, saved } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [q, setQ] = useState('');

  const submit = (e) => {
    e.preventDefault();
    // A new search from the results page replaces it, so Back still returns to where you were before.
    navigate(`/search?q=${encodeURIComponent(q.trim())}`, { replace: pathname === '/search' });
  };

  return (
    <header className="hdr wrap">
      <Logo />
      <form className="hsearch" role="search" onSubmit={submit}>
        <Icon name="search" />
        <input
          aria-label="Search images"
          placeholder="Search photos, vectors, illustrations"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </form>
      <nav className="nav" aria-label="Main">
        <NavLink to="/search" className="row g4">Categories<Icon name="chevron" /></NavLink>
        <Link to="/#collections">Collections</Link>
        <Link to="/#pricing">Pricing</Link>
      </nav>
      <div className="grow" />
      <div className="row g4">
        <Link className="icon-btn" to="/search?saved=1" aria-label={`Lightbox, ${saved.length} saved`}>
          <Icon name="heart" size="" />
          {saved.length > 0 && <span className="count">{saved.length}</span>}
        </Link>
        <Link className="icon-btn" to="/search?cart=1" aria-label={`Cart, ${cart.length} items`}>
          <Icon name="cart" size="" />
          {cart.length > 0 && <span className="count">{cart.length}</span>}
        </Link>
      </div>
      <div className="row g8 hdr-auth">
        <button className="btn btn-ghost btn-sm" type="button">Log in</button>
        <button className="btn btn-primary btn-sm" type="button">Sign up</button>
      </div>
    </header>
  );
}
