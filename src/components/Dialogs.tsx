import { useState } from 'react';
import type { Suggestion, Trophy as TrophyRecord } from '../game/types';
import { Modal, StarRating } from './Modal';
import { Poster } from './FilmCard';
import { Stamp } from './Stamp';
import { Trophy } from './Trophy';

export function LogFilmDialog({
  suggestion,
  countryName,
  onCancel,
  onConfirm,
}: {
  suggestion: Suggestion;
  countryName: string;
  onCancel: () => void;
  onConfirm: (rating: number | null, note: string) => void;
}) {
  const [rating, setRating] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const { film } = suggestion;

  return (
    <Modal title="Log it in your journal" onClose={onCancel}>
      <div className="log-film">
        <Poster film={film} size="w154" />
        <div>
          <h3>{film.title}</h3>
          <p className="muted">{countryName}{film.year ? ` · ${film.year}` : ''}</p>
        </div>
      </div>
      <label className="field">
        <span>Your rating (optional)</span>
        <StarRating value={rating} onChange={setRating} />
      </label>
      <label className="field">
        <span>A note for your journal (optional)</span>
        <textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What stayed with you?" />
      </label>
      <p className="hint">Honour system: films you'd already seen count too.</p>
      <div className="dialog-actions">
        <button className="btn" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" onClick={() => onConfirm(rating, note)}>Log it and get my stamp</button>
      </div>
    </Modal>
  );
}

export function RevealDialog({
  code,
  countryName,
  stampNumber,
  date,
  trophy,
  onClose,
}: {
  code: string;
  countryName: string;
  stampNumber: number;
  date: string;
  trophy: TrophyRecord | null;
  onClose: () => void;
}) {
  const [step, setStep] = useState<'stamp' | 'trophy'>('stamp');
  const next = () => (step === 'stamp' && trophy ? setStep('trophy') : onClose());

  return (
    <Modal title={step === 'stamp' ? 'Passport stamped' : 'Trophy earned'} onClose={onClose}>
      <div className="reveal">
        {step === 'stamp' ? (
          <>
            <div className="stamp-in" key="stamp">
              <Stamp code={code} name={countryName} date={date} size={180} />
            </div>
            <h3>{countryName}</h3>
            <p className="muted">Stamp number {stampNumber} in your passport.</p>
          </>
        ) : (
          <>
            <div className="stamp-in" key="trophy">
              <Trophy milestone={trophy!.milestone} earned size={140} />
            </div>
            <h3>{trophy!.milestone} countries!</h3>
            <p className="muted">You've collected {trophy!.milestone} stamps. Keep travelling.</p>
          </>
        )}
        <button className="btn btn-primary" onClick={next} autoFocus>
          {step === 'stamp' && trophy ? 'Continue' : 'Plan my next move'}
        </button>
      </div>
    </Modal>
  );
}
