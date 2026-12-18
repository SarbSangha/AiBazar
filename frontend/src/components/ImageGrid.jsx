import { useEffect, useState } from 'react';
import { api } from '../api';
import ImageCard, { CardSkeleton } from './ImageCard';
import PreviewModal from './PreviewModal';

/**
 * Paged image grid backed by GET /api/images.
 * `filters` changes reset the list; "Load more" appends the next page.
 */
export default function ImageGrid({ filters, pageSize = 12, emptyText = 'No images match yet.', onTotal }) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [preview, setPreview] = useState(null);
  const key = JSON.stringify(filters);

  // New filters start again from page 1 (reset during render, before the fetch effect runs).
  const [prevKey, setPrevKey] = useState(key);
  if (key !== prevKey) {
    setPrevKey(key);
    setPage(1);
  }

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    api.images({ ...filters, page, page_size: pageSize })
      .then((res) => {
        if (!live) return;
        setItems((prev) => (page === 1 ? res.items : [...prev, ...res.items]));
        setHasMore(res.has_more);
        onTotal?.(res.total);
      })
      .catch((err) => live && setError(err))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, page, pageSize]);

  const first = loading && page === 1;

  return (
    <>
      <div className="grid" style={{ marginTop: 28 }} aria-busy={loading}>
        {first
          ? Array.from({ length: Math.min(pageSize, 8) }, (_, i) => <CardSkeleton key={i} />)
          : items.map((img) => <ImageCard key={img.code} image={img} onPreview={setPreview} />)}
      </div>

      {error && (
        <div className="notice notice-err" role="alert">
          Couldn’t load images: {error.message}. Is the API running on port 8000?
        </div>
      )}
      {!first && !error && items.length === 0 && <div className="notice">{emptyText}</div>}

      {hasMore && (
        <div className="row" style={{ justifyContent: 'center', marginTop: 40 }}>
          <button className="btn" type="button" disabled={loading} onClick={() => setPage((p) => p + 1)}>
            {loading ? <span className="spinner dark" /> : 'Load more'}
          </button>
        </div>
      )}

      {preview && <PreviewModal image={preview} onClose={() => setPreview(null)} />}
    </>
  );
}
