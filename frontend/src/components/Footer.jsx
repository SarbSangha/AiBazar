import { Link } from 'react-router-dom';
import { BRAND, TAGLINE } from '../brand';
import { Logo } from './Header';
import SubscribeForm from './SubscribeForm';

const COLUMNS = [
  ['Explore', [['Categories', '/search'], ['Collections', '/#collections'], ['Freshly added', '/search?sort=newest'], ['Trending searches', '/search?q=Diwali']]],
  ['Licensing', [['Pricing', '/#pricing'], ['License agreement', '#'], ['Standard vs extended', '#'], ['GST invoices', '#']]],
  ['Company', [['About', '#'], ['Contributors', '/admin'], ['Contact', '#'], ['Careers', '#']]],
  ['Help', [['FAQ', '#'], ['Refund policy', '#'], ['Privacy', '#'], ['Terms of use', '#']]],
];

export default function Footer() {
  return (
    <footer className="ftr wrap">
      <div className="row g48 ftr-top">
        <div className="col g16 ftr-brand">
          <Logo />
          <p className="t-sm" style={{ maxWidth: 320 }}>Photographs of everyday India, licensed simply.</p>
          <SubscribeForm variant="footer" />
        </div>
        <div className="ftr-cols">
          {COLUMNS.map(([title, links]) => (
            <div key={title}>
              <h4>{title}</h4>
              <div className="links">
                {links.map(([label, href]) =>
                  href.startsWith('/') && !href.includes('#')
                    ? <Link key={label} to={href}>{label}</Link>
                    : <a key={label} href={href}>{label}</a>,
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="big" aria-hidden="true" style={{ marginTop: 72 }}>{TAGLINE}</p>
      <div className="row between ftr-base" style={{ marginTop: 40, paddingTop: 24 }}>
        <p className="t-meta">© 2026 {BRAND}. All images are licensed, not sold. Prices shown before 18% GST.</p>
        <p className="t-meta">Made in India · ₹ INR</p>
      </div>
    </footer>
  );
}
