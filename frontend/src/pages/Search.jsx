import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, formatCount } from '../api';
import { KINDS } from '../brand';
import { useAsync } from '../hooks';
import { useStore } from '../store';
import Icon from '../components/Icon';
import ImageGrid from '../components/ImageGrid';

const SORTS = [
  { value: 'relevance', label: 'Most relevant', needsQuery: true },
  { value: 'newest', label: 'Newest first' },
  { value: 'popular', label: 'Most popular' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

export default function Search() {
  const [params, setParams] = useSearchParams();
  const { cart, saved } = useStore();
  const { data: categories } = useAsync(api.categories, []);
  const { data: collections } = useAsync(api.collections, []);
  const [total, setTotal] = useState(null);

  const q = params.get('q') || '';
  const category = params.get('category') || 'all';
  const collection = params.get('collection') || '';
  const kind = params.get('kind') || 'all';
  const sort = params.get('sort') || (q ? 'relevance' : 'newest');
  const mode = params.get('cart') ? 'cart' : params.get('saved') ? 'saved' : null;

  const [draft, setDraft] = useState(q);
  useEffect(() => setDraft(q), [q]);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v && v !== 'all' ? next.set(k, v) : next.delete(k)));
    // Replace, don't push: Back should leave the results page, not undo each filter click.
    setParams(next, { replace: true });
  };

  const filters = mode
    ? { codes: (mode === 'cart' ? cart : saved).join(','), sort }
    : { q, category, collection, kind, sort };

  const collName = collections?.find((c) => c.slug === collection)?.name;
  const catName = categories?.find((c) => c.slug === category)?.name;
  const heading = mode === 'cart' ? 'Your cart'
    : mode === 'saved' ? 'Your lightbox'
    : q ? <>Results for <em>“{q}”</em></>
    : collName || catName || 'All images';

  return (
    <section className="wrap" style={{ paddingTop: 48, paddingBottom: 96 }}>
      <div className="sec-head">
        <div>
          <Link className="link t-sm crumb" to="/"><Icon name="arrow" className="flip" />Home</Link>
          <p className="eyebrow">{mode ? 'Saved on this device' : collName ? 'Collection' : 'Search'}</p>
          <h1 className="t-h1">{heading}</h1>
          {total !== null && <p className="t-meta" style={{ marginTop: 8 }}>{formatCount(total)} {total === 1 ? 'image' : 'images'}</p>}
        </div>
        {(mode || collection || q || category !== 'all' || kind !== 'all') && (
          <Link className="link t-sm" to="/search" replace>Clear all</Link>
        )}
      </div>

      {!mode && (
        <div className="col g16">
          <form className="bigsearch" role="search" style={{ height: 56, maxWidth: 720 }}
            onSubmit={(e) => { e.preventDefault(); update({ q: draft.trim() }); }}>
            <input aria-label="Search images" placeholder="Search photos, vectors, illustrations" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <button className="btn btn-primary" type="submit" style={{ height: 44 }}><Icon name="search" />Search</button>
          </form>

          <div className="row g12 between" style={{ flexWrap: 'wrap' }}>
            <div className="seg" role="group" aria-label="Image type">
              {KINDS.map((k) => (
                <button key={k.value} type="button" className={k.value === kind ? 'on' : ''} aria-pressed={k.value === kind}
                  onClick={() => update({ kind: k.value })}>{k.label}</button>
              ))}
            </div>
            <div className="selwrap">
              <select className="input select" aria-label="Sort" value={sort} style={{ height: 38, fontSize: 14 }}
                onChange={(e) => update({ sort: e.target.value })}>
                {SORTS.filter((s) => q || !s.needsQuery).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <Icon name="chevron" />
            </div>
          </div>

          <div className="chips" role="toolbar" aria-label="Filter by category">
            {[{ slug: 'all', name: 'All' }, ...(categories || [])].map((c) => (
              <button key={c.slug} type="button" className={`chip ${c.slug === category ? 'is-active' : ''}`}
                aria-pressed={c.slug === category} onClick={() => update({ category: c.slug, collection: '' })}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <ImageGrid
        filters={filters}
        pageSize={16}
        onTotal={setTotal}
        emptyText={mode === 'cart' ? 'Your cart is empty. Add images from any card.'
          : mode === 'saved' ? 'Nothing saved yet. Tap the heart on an image to keep it here.'
          : 'No images match. Try a broader search or another category.'}
      />
    </section>
  );
}
