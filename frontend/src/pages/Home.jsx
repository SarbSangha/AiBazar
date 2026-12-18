import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, formatCount, formatINR, mediaUrl } from '../api';
import { KINDS, TRENDING } from '../brand';
import { useAsync } from '../hooks';
import { useStore } from '../store';
import Icon from '../components/Icon';
import ImageGrid from '../components/ImageGrid';
import SubscribeForm from '../components/SubscribeForm';

const m = (file) => mediaUrl(`/media/${file}`);

/* ---------- Hero ---------- */

const HERO_COLUMNS = [
  { offset: 72, tiles: [['e6ec1db368c7dc4b4a5eff8b800e5305.jpg', 300], ['a7c59251a7bb81ffcc1f84fa653ad8a4.jpg', 220], ['16d54c8a60dd02c3cc17357409c22a23.jpg', 200]] },
  { offset: 0, tiles: [['a2d14a2ddefd75f6634afecfe4b01729.jpg', 230], ['b1334f2474f3d3f65e1613c01c85eceb.jpg', 290], ['fda57a19eb69b2fc2e03d2124163a6c2.jpg', 200]] },
  { offset: 128, tiles: [['c364ee9c681748c922148d8551ebb84e.jpg', 220], ['57ba240d70778dfbff9db0ce39aab550.jpg', 300]] },
];

function HeroSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const [open, setOpen] = useState(false);
  const label = KINDS.find((k) => k.value === kind).label;

  const submit = (e) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (q.trim()) qs.set('q', q.trim());
    if (kind !== 'all') qs.set('kind', kind);
    navigate(`/search?${qs}`);
  };

  return (
    <form className="bigsearch" role="search" style={{ marginTop: 36 }} onSubmit={submit}>
      <div className="type-wrap">
        <button className="type" type="button" aria-haspopup="listbox" aria-expanded={open}
          aria-label={`Image type: ${label}`} onClick={() => setOpen((o) => !o)}>
          {label}<Icon name="chevron" />
        </button>
        {open && (
          <ul className="menu" role="listbox" aria-label="Image type">
            {KINDS.map((k) => (
              <li key={k.value} role="option" aria-selected={k.value === kind}>
                <button type="button" onClick={() => { setKind(k.value); setOpen(false); }}>
                  {k.label}{k.value === kind && <Icon name="check" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <input aria-label="Search images" placeholder="Try “Diwali family” or “Kerala”" value={q} onChange={(e) => setQ(e.target.value)} />
      <button className="btn btn-primary" type="submit" style={{ height: 52, padding: '0 24px' }}>
        <Icon name="search" />Search
      </button>
    </form>
  );
}

function HeroFloatCard() {
  const { addToCart } = useStore();
  const { data: img } = useAsync(() => api.image('IB-2410387'), []);
  if (!img) return null;
  return (
    <div className="float-card hero-float" style={{ width: 300, padding: 14, left: -36, bottom: 72 }}>
      <div className="row g12">
        <img src={mediaUrl(img.url)} alt="" style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover' }} />
        <div className="grow">
          <p className="t-meta mono">{img.code}</p>
          <p className="t-sm medium" style={{ lineHeight: 1.3 }}>{img.title}</p>
        </div>
      </div>
      <div className="row between" style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #E3DED3' }}>
        <div>
          <p className="t-meta">Large · Standard license</p>
          <p className="serif" style={{ fontSize: 30, lineHeight: 1 }}>{formatINR(img.price_inr)}</p>
        </div>
        <button className="btn btn-primary btn-sm" type="button" onClick={() => addToCart(img)}>
          <Icon name="cart" />Add
        </button>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="wrap hero">
      <div className="col">
        <p className="eyebrow">Stock photography from India</p>
        <h1 className="t-display">Real India, <em>in every frame.</em></h1>
        <p className="t-lead" style={{ marginTop: 24, maxWidth: 500 }}>
          Search, preview and license high-resolution photos, illustrations and vectors from our own library.
          Clear rupee pricing, GST invoices and instant downloads.
        </p>
        <HeroSearch />
        <div className="row g8" style={{ marginTop: 18, flexWrap: 'wrap' }}>
          <span className="t-meta" style={{ marginRight: 4 }}>Trending</span>
          {TRENDING.map((t) => (
            <Link key={t} className="chip chip-sm chip-soft" to={`/search?q=${encodeURIComponent(t)}`}>{t}</Link>
          ))}
        </div>
      </div>
      <div className="hero-art">
        <div className="hero-mosaic">
          {HERO_COLUMNS.map((col, i) => (
            <div key={i} className="col g16" style={{ marginTop: col.offset }}>
              {col.tiles.map(([file, h]) => (
                <Link key={file} className="coll" to="/search" style={{ height: h, borderRadius: 14 }}>
                  <img src={m(file)} alt="" />
                </Link>
              ))}
            </div>
          ))}
        </div>
        <HeroFloatCard />
        <span className="float-card row g6 t-sm medium" style={{ right: 18, top: 28, padding: '8px 14px 8px 10px', borderRadius: 999 }}>
          <span style={{ color: '#136F4F' }}><Icon name="check" /></span>Model released
        </span>
      </div>
    </section>
  );
}

/* ---------- Featured strip ---------- */

function FeaturedStrip({ collections }) {
  const featured = collections.filter((c) => c.featured);
  if (!featured.length) return null;
  return (
    <div className="wrap">
      <div className="strip">
        <span className="lbl">Featured collections</span>
        {featured.map((c, i) => (
          <span key={c.slug} className="row" style={{ gap: 28 }}>
            {i > 0 && <span className="dot" />}
            <Link className="it" to={`/search?collection=${c.slug}`}>
              <img src={mediaUrl(c.cover_url)} alt="" />{c.name}
            </Link>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Freshly added ---------- */

function FreshlyAdded({ categories }) {
  const [cat, setCat] = useState('all');
  return (
    <section className="wrap sec-pad">
      <div className="sec-head">
        <div>
          <p className="eyebrow">Freshly added</p>
          <h2 className="t-h2">New from this month’s shoots</h2>
        </div>
        <Link className="link t-sm" to="/search?sort=newest">View all new images</Link>
      </div>
      <div className="chips" role="toolbar" aria-label="Filter by category">
        {[{ slug: 'all', name: 'All' }, ...categories].map((c) => (
          <button key={c.slug} className={`chip ${c.slug === cat ? 'is-active' : ''}`} type="button"
            aria-pressed={c.slug === cat} onClick={() => setCat(c.slug)}>
            {c.name}
          </button>
        ))}
      </div>
      <ImageGrid filters={{ category: cat, sort: 'newest' }} pageSize={12} emptyText="No images in this category yet." />
    </section>
  );
}

/* ---------- Curated collections (bento) ---------- */

function Collections({ collections }) {
  const curated = collections.filter((c) => !c.featured).slice(0, 7);
  if (!curated.length) return null;
  const sizeClass = (i) => (i === 0 ? 'big' : i >= 5 ? 'wide' : '');
  return (
    <section id="collections" className="dark wrap sec-pad">
      <div className="sec-head" style={{ marginBottom: 40 }}>
        <div>
          <p className="eyebrow">Curated collections</p>
          <h2 className="t-h2">Ready-made sets for <em>your next campaign</em></h2>
        </div>
        <Link className="btn" to="/search">All collections<Icon name="arrow" /></Link>
      </div>
      <div className="bento">
        {curated.map((c, i) => (
          <Link key={c.slug} className={`coll reveal ${sizeClass(i)}`} to={`/search?collection=${c.slug}`}>
            <img src={mediaUrl(c.cover_url)} alt="" loading="lazy" />
            <div className="coll-label">
              <p className="n" style={i === 0 ? { fontFamily: 'var(--serif)', fontSize: 40, lineHeight: 1, fontWeight: 400 } : undefined}>{c.name}</p>
              <p className="c">{formatCount(c.count)} {c.count === 1 ? 'image' : 'images'}</p>
              <span className="go" aria-hidden="true"><Icon name="arrow" /></span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------- Categories ---------- */

function Categories({ categories }) {
  return (
    <section className="wrap sec-pad cats">
      <div className="col g16">
        <p className="eyebrow" style={{ margin: 0 }}>Popular categories</p>
        <h2 className="t-h2">Browse by subject</h2>
        <p className="t-body muted">
          The subjects buyers ask for most, each shot with real Indian families, workplaces and streets.
        </p>
        <Link className="btn" to="/search" style={{ alignSelf: 'flex-start', marginTop: 8 }}>All categories<Icon name="arrow" /></Link>
      </div>
      <div className="cat-list">
        {categories.map((c) => (
          <Link key={c.slug} className="catrow" to={`/search?category=${c.slug}`}>
            {c.cover_url ? <img src={mediaUrl(c.cover_url)} alt="" loading="lazy" /> : <span className="cat-ph" />}
            <span className="nm grow">{c.name}</span>
            <span className="t-meta mono">{formatCount(c.count)}</span>
            <span className="muted"><Icon name="arrow" /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------- Pricing teaser ---------- */

const PLANS = [
  ['Single image', 'Small to XL, standard or extended', '₹999', ' onwards'],
  ['Image pack', '10 images of any size, valid 12 months', '₹7,999', ''],
  ['Subscription', '25 downloads a month, rolls over once', '₹9,999', ' / month'],
];

function Pricing() {
  return (
    <section id="pricing" className="wrap" style={{ paddingBottom: 96 }}>
      <div className="box pricing-box">
        <div className="pricing-art">
          <img src={m('e90c3ded64c65ece848fd387359a54e3.jpg')} alt="" loading="lazy" />
          <span className="badge b-light" style={{ position: 'absolute', left: 20, top: 20 }}>From ₹999 an image</span>
        </div>
        <div className="col pricing-body">
          <p className="eyebrow">Pricing</p>
          <h2 className="t-h2">Pay per image, or <em>save with a pack</em></h2>
          <div style={{ marginTop: 24 }}>
            {PLANS.map(([name, desc, price, suffix]) => (
              <div key={name} className="row between g16" style={{ padding: '18px 0', borderTop: '1px solid #E3DED3' }}>
                <div>
                  <p className="t-sm medium">{name}</p>
                  <p className="t-meta">{desc}</p>
                </div>
                <p className="price-serif" style={{ fontSize: 44, whiteSpace: 'nowrap' }}>
                  {price}<span className="t-meta" style={{ fontFamily: 'var(--font)', letterSpacing: 0 }}>{suffix}</span>
                </p>
              </div>
            ))}
          </div>
          <div className="row g12" style={{ marginTop: 20, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" type="button">See all plans</button>
            <button className="btn btn-ghost" type="button">How licenses work</button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- How licensing works ---------- */

const STEPS = [
  ['01', 'Find and preview', 'Search the library, compare sizes and download a free watermarked comp to try in your layout.'],
  ['02', 'Choose size and license', 'Pick Small to XL and a standard or extended license. You see the rupee price before checkout.'],
  ['03', 'Pay and download', 'Pay by UPI, card or net banking. Download instantly and receive a GST invoice by email.'],
];

function HowItWorks() {
  return (
    <section className="wrap sec-pad" style={{ background: '#EEEAE2' }}>
      <div className="sec-head" style={{ marginBottom: 48 }}>
        <div>
          <p className="eyebrow">How licensing works</p>
          <h2 className="t-h2">Three steps from search to download</h2>
        </div>
        <a className="link t-sm" href="#">Read the license agreement</a>
      </div>
      <div className="grid grid-3" style={{ gap: 48 }}>
        {STEPS.map(([n, title, body]) => (
          <div key={n} className="col g12 reveal" style={{ paddingTop: 24, borderTop: '1px solid #CEC8BB' }}>
            <span className="serif-num">{n}</span>
            <h3 className="t-h3" style={{ marginTop: 12 }}>{title}</h3>
            <p className="t-body muted">{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- Social proof (placeholders until real clients are confirmed) ---------- */

function SocialProof() {
  return (
    <section className="wrap sec-pad">
      <p className="eyebrow">Used by agencies, publishers and brands</p>
      <div className="clients">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="client">[Client logo]</div>)}
      </div>
      <figure className="col g24" style={{ margin: '72px auto 0', maxWidth: 960, alignItems: 'center', textAlign: 'center' }}>
        <blockquote className="quote" style={{ margin: 0 }}>
          “[Testimonial: one or two lines from a client on what they used the images for and how licensing went.]”
        </blockquote>
        <figcaption className="row g12">
          <span style={{ width: 40, height: 40, borderRadius: 999, background: '#EEEAE2', display: 'grid', placeItems: 'center' }} aria-hidden="true">
            <Icon name="user" />
          </span>
          <div style={{ textAlign: 'left' }}>
            <p className="t-sm medium">[Client name]</p>
            <p className="t-meta">[Role, Company]</p>
          </div>
        </figcaption>
      </figure>
    </section>
  );
}

/* ---------- Newsletter banner ---------- */

function Newsletter() {
  return (
    <section className="wrap" style={{ paddingBottom: 96 }}>
      <div className="nl">
        <img src={m('c44f0df2a353583a40c80180cabce3a8.jpg')} alt="" loading="lazy" className="nl-bg" />
        <div className="nl-shade" />
        <div className="nl-inner">
          <div className="col g12" style={{ maxWidth: 520 }}>
            <p className="eyebrow" style={{ color: '#C9C4B8', margin: 0 }}>Newsletter</p>
            <h2 className="t-h2">New shoots, <em style={{ color: '#7FD8AA' }}>every Friday</em></h2>
            <p className="t-body" style={{ color: '#D9D5CC' }}>
              One short email with fresh images and festival-ready collections ahead of the season.
            </p>
          </div>
          <SubscribeForm />
        </div>
      </div>
    </section>
  );
}

/* ---------- Page ---------- */

export default function Home() {
  const { data: categories } = useAsync(api.categories, []);
  const { data: collections } = useAsync(api.collections, []);

  return (
    <>
      <Hero />
      <FeaturedStrip collections={collections || []} />
      <FreshlyAdded categories={categories || []} />
      <Collections collections={collections || []} />
      <Categories categories={categories || []} />
      <Pricing />
      <HowItWorks />
      <SocialProof />
      <Newsletter />
    </>
  );
}
