import { useEffect, type ReactNode } from 'react';

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="backdrop" onClick={onClose}>
      <div className={`modal${wide ? ' modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">×</button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function StarRating({ value, onChange, readOnly }: { value: number | null; onChange?: (v: number | null) => void; readOnly?: boolean }) {
  return (
    <span className="stars" role={readOnly ? 'img' : 'radiogroup'} aria-label={value ? `${value} out of 5 stars` : 'No rating'}>
      {[1, 2, 3, 4, 5].map((n) =>
        readOnly ? (
          <span key={n} className={n <= (value ?? 0) ? 'star on' : 'star'}>★</span>
        ) : (
          <button
            key={n}
            type="button"
            className={n <= (value ?? 0) ? 'star on' : 'star'}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            aria-checked={value === n}
            role="radio"
            onClick={() => onChange?.(value === n ? null : n)}
          >
            ★
          </button>
        ),
      )}
    </span>
  );
}
