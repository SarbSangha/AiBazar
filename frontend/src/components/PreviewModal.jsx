import { useEffect, useRef } from 'react';
import { formatINR, mediaUrl } from '../api';
import { useStore } from '../store';
import Icon from './Icon';

export default function PreviewModal({ image, onClose }) {
  const { cart, saved, addToCart, toggleSaved } = useStore();
  const closeRef = useRef(null);
  const inCart = cart.includes(image.code);
  const isSaved = saved.includes(image.code);

  useEffect(() => {
    const prev = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="pv-title">
      <div className="scrim" onClick={onClose} />
      <div className="modal preview">
        <div className="wm preview-media">
          {/* The watermark is baked into preview_url by the server. */}
          <img src={mediaUrl(image.preview_url)} alt={image.title} style={{ backgroundColor: image.color }} />
        </div>
        <div className="col g16 preview-side">
          <div className="row between">
            <span className="badge b-neutral mono">{image.code}</span>
            <button ref={closeRef} className="icon-btn" type="button" aria-label="Close preview" onClick={onClose}>
              <Icon name="close" size="" />
            </button>
          </div>
          <h2 id="pv-title" className="t-h3">{image.title}</h2>
          <div className="row g8" style={{ flexWrap: 'wrap' }}>
            <span className="badge b-outline">{image.category}</span>
            <span className="badge b-outline" style={{ textTransform: 'capitalize' }}>{image.kind}</span>
            {image.model_released && <span className="badge b-accent"><Icon name="check" />Model released</span>}
          </div>
          {image.width && (
            <p className="t-meta">Original {image.width} × {image.height} px</p>
          )}
          {image.tags.length > 0 && (
            <p className="t-meta">Tags: {image.tags.join(', ')}</p>
          )}
          <div className="row between" style={{ paddingTop: 16, borderTop: '1px solid var(--line)', marginTop: 'auto' }}>
            <div>
              <p className="t-meta">Large · Standard license</p>
              <p className="serif" style={{ fontSize: 34, lineHeight: 1 }}>{formatINR(image.price_inr)}</p>
            </div>
            <div className="row g8">
              <button className={`btn ${isSaved ? 'btn-primary' : ''}`} type="button" aria-pressed={isSaved}
                aria-label={isSaved ? 'Remove from lightbox' : 'Save to lightbox'} onClick={() => toggleSaved(image.code)}>
                <Icon name="heart" />
              </button>
              <button className="btn btn-primary" type="button" disabled={inCart} onClick={() => addToCart(image)}>
                <Icon name={inCart ? 'check' : 'cart'} />{inCart ? 'In cart' : 'Add to cart'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
