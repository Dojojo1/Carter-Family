'use client';

import { useEffect, useRef, useState } from 'react';
import { dollars } from '@/config/management-labels';
import { cleanFromRate } from '@/utils/laundering';
import { Field } from './bits';
import { inputClass } from './styles';

/** Argent sale donné et taux : l'argent propre attendu s'affiche en direct. */
export function LaunderingFields() {
  const amountRef = useRef<HTMLInputElement>(null);
  const [dirty, setDirty] = useState(0);
  const [rate, setRate] = useState(0);
  const ready = dirty > 0 && rate >= 1 && rate <= 100;

  // le formulaire se vide après l'envoi : l'aperçu aussi
  useEffect(() => {
    const form = amountRef.current?.form;
    const clear = () => {
      setDirty(0);
      setRate(0);
    };
    form?.addEventListener('reset', clear);
    return () => form?.removeEventListener('reset', clear);
  }, []);

  return (
    <>
      <Field label="Argent sale donné ($)">
        <input
          ref={amountRef}
          name="amount"
          type="number"
          min={1}
          required
          onChange={(e) => setDirty(Number(e.target.value))}
          className={inputClass}
        />
      </Field>
      <Field label="Taux rendu (%)">
        <input
          name="rate"
          type="number"
          min={1}
          max={100}
          required
          onChange={(e) => setRate(Number(e.target.value))}
          className={inputClass}
        />
      </Field>
      <p className="text-sm text-mute sm:col-span-2" aria-live="polite">
        Argent propre :{' '}
        <span className="tabular-nums text-ink">
          {ready ? dollars(cleanFromRate(dirty, rate)) : '—'}
        </span>
      </p>
    </>
  );
}
