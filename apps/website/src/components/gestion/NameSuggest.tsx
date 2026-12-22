'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';
import { matchesSearch, plainText } from '@/utils/plain-text';

const MAX_SHOWN = 8;

/**
 * Noms déjà connus proposés en boutons sous le champ, filtrés pendant la frappe (accents et
 * majuscules ignorés). Un nom nouveau se tape simplement : il est enregistré à l'envoi (ADR 0027).
 */
export function Suggestions({
  names,
  value,
  onPick,
  className,
}: {
  names: string[];
  value: string;
  onPick: (name: string) => void;
  className?: string;
}) {
  const typed = value.trim();
  const shown = names
    .filter((n) => matchesSearch(n, typed) && plainText(n) !== plainText(typed))
    .slice(0, MAX_SHOWN);
  if (shown.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Noms déjà enregistrés"
      className={cn('flex flex-wrap gap-2', className)}
    >
      {shown.map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onPick(n)}
          className="h-9 rounded-full px-3.5 text-[0.9rem] text-ink shadow-[inset_0_0_0_1px_var(--color-line)] transition-[box-shadow,scale] duration-150 hover:shadow-[inset_0_0_0_1px_var(--color-mute)] active:scale-[0.96]"
        >
          {n}
        </button>
      ))}
    </div>
  );
}

/** Champ de formulaire classique (envoyé sous `name`) avec ses suggestions. */
export function SuggestField({
  name,
  names,
  defaultValue = '',
  placeholder,
  className,
}: {
  name: string;
  names: string[];
  defaultValue?: string;
  placeholder?: string;
  className?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const input = useRef<HTMLInputElement>(null);
  // Le formulaire se vide après un ajout : le champ aussi.
  useEffect(() => {
    const form = input.current?.form;
    const reset = () => setValue(defaultValue);
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, [defaultValue]);
  return (
    <>
      <input
        ref={input}
        name={name}
        required
        maxLength={60}
        autoComplete="off"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className={className}
      />
      <Suggestions names={names} value={value} onPick={setValue} className="mt-2" />
    </>
  );
}
