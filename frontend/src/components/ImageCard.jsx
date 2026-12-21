import { mediaUrl } from '../api';
import { useStore } from '../store';
import Icon from './Icon';

export default function ImageCard({ image, onPreview }) {
  const { saved, cart, toggleSaved, addToCart } = useStore();
  const isSaved = saved.includes(image.code);
  const inCart = cart.includes(image.code);

  return (
    <article className="card reveal">
      <button type="button" className="card-media" onClick={() => onPreview(image)} aria-label={`Preview ${image.title}`}>
        <img src={mediaUrl(image.thumb_url)} srcSet={`${mediaUrl(image.thumb_url)} 480w, ${mediaUrl(image.url)} 960w`}
          sizes="(max-width: 640px) 100vw, 360px" width={image.width} height={image.height}
          alt={image.title} loading="lazy" decoding="async" style={{ backgroundColor: image.color }} />
        <span className="card-res badge b-dark mono">{image.code}</span>
      </button>
      <div className="card-actions">
        <button className={`act ${isSaved ? 'on' : ''}`} type="button" aria-pressed={isSaved}
          aria-label={isSaved ? 'Remove from lightbox' : 'Save to lightbox'} onClick={() => toggleSaved(image.code)}>
          <Icon name="heart" />
        </button>
        <button className={`act ${inCart ? 'on' : ''}`} type="button"
          aria-label={inCart ? 'In cart' : 'Add to cart'} onClick={() => addToCart(image)}>
          <Icon name="cart" />
        </button>
        <button className="act" type="button" aria-label="Quick preview" onClick={() => onPreview(image)}>
          <Icon name="eye" />
        </button>
      </div>
      <div className="card-meta">
        <p className="card-title">{image.title}</p>
        <p className="card-cat">{image.category}</p>
      </div>
    </article>
  );
}

export function CardSkeleton() {
  return (
    <div className="card" aria-hidden="true">
      <div className="card-media skel" style={{ borderRadius: 0 }} />
      <div className="card-meta">
        <div className="skel" style={{ height: 14, width: '75%' }} />
        <div className="skel" style={{ height: 11, width: '35%', marginTop: 6 }} />
      </div>
    </div>
  );
}
