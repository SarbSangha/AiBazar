import { useId, useState } from 'react';
import { api } from '../api';

/** Newsletter signup used in the newsletter banner and the footer. */
export default function SubscribeForm({ variant = 'banner' }) {
  const id = useId();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState({ kind: 'idle', msg: '' });

  const submit = async (e) => {
    e.preventDefault();
    setStatus({ kind: 'busy', msg: '' });
    try {
      const res = await api.subscribe(email);
      setStatus({ kind: 'ok', msg: res.message });
      setEmail('');
    } catch (err) {
      setStatus({ kind: 'err', msg: err.message });
    }
  };

  const footer = variant === 'footer';
  const busy = status.kind === 'busy';

  return (
    <form className={`col g8 ${footer ? 'sub-footer' : 'sub-banner'}`} onSubmit={submit} noValidate>
      {!footer && <label className="t-label" htmlFor={id} style={{ color: '#F4F1EA' }}>Email address</label>}
      <div className="row g8">
        <input
          className="input"
          id={id}
          type="email"
          required
          aria-label={footer ? 'Email for newsletter' : undefined}
          placeholder="you@company.in"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={status.kind === 'err'}
        />
        <button className={`btn btn-primary ${footer ? 'btn-sm' : ''}`} type="submit" disabled={busy}>
          {busy ? <span className="spinner" /> : 'Subscribe'}
        </button>
      </div>
      <p className="t-meta" role="status" style={{ color: status.kind === 'err' ? '#F3A79F' : footer ? undefined : '#C9C4B8' }}>
        {status.msg || (footer ? '' : 'Unsubscribe anytime.')}
      </p>
    </form>
  );
}
