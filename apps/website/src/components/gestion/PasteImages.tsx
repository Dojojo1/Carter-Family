'use client';

import { useEffect } from 'react';

const IMAGE_INPUT = 'input[type="file"][accept*="image"]';

/** Le champ photo d'un élément : lui-même, ou celui de son libellé, de son champ ou de son formulaire. */
function imageInputOf(element: Element | null): HTMLInputElement | null {
  if (!element) return null;
  if (element.matches(IMAGE_INPUT)) return element as HTMLInputElement;
  for (const zone of [element.closest('label'), element.closest('fieldset, form')]) {
    const inputs = zone?.querySelectorAll<HTMLInputElement>(IMAGE_INPUT);
    if (inputs?.length === 1) return inputs[0]!;
  }
  return null;
}

/** Le fichier convient au champ : son type est dans `accept` (image/png, image/*…). */
function accepted(input: HTMLInputElement, file: File) {
  return input.accept.split(',').some((rule) => {
    const type = rule.trim();
    return type.endsWith('/*') ? file.type.startsWith(type.slice(0, -1)) : file.type === type;
  });
}

/**
 * Coller une image (Ctrl+V) dans n'importe quel champ photo de la gestion : celui qu'on vient de
 * survoler ou de cliquer, sinon le seul de la page. L'image remplit le champ comme si on l'avait
 * choisie (aperçus et envois inchangés). Monté une fois, dans la mise en page.
 */
export function PasteImages() {
  useEffect(() => {
    let last: HTMLInputElement | null = null;
    const remember = (e: Event) => {
      const input = imageInputOf(e.target instanceof Element ? e.target : null);
      if (input) last = input;
    };
    const onPaste = (e: ClipboardEvent) => {
      const images = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
      if (images.length === 0) return;
      // fenêtre ouverte : seuls ses champs comptent ; un champ qui gère déjà le collage est laissé
      const scope = document.querySelector('dialog[open]') ?? document;
      const usable = (i: HTMLInputElement | null): i is HTMLInputElement =>
        !!i && i.isConnected && !i.disabled && scope.contains(i);
      const pageInputs = [...scope.querySelectorAll<HTMLInputElement>(IMAGE_INPUT)];
      const input = usable(last) ? last : pageInputs.length === 1 ? pageInputs[0]! : null;
      if (!input || input.closest('[data-own-paste]')) return;
      const files = images.filter((f) => accepted(input, f));
      if (files.length === 0) return;
      e.preventDefault();
      const list = new DataTransfer();
      // plusieurs photos permises : on ajoute à celles déjà choisies
      if (input.multiple) for (const f of input.files ?? []) list.items.add(f);
      for (const f of input.multiple ? files : files.slice(0, 1)) list.items.add(f);
      input.files = list.files;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.focus();
    };
    document.addEventListener('pointerover', remember);
    document.addEventListener('pointerdown', remember);
    document.addEventListener('focusin', remember);
    document.addEventListener('paste', onPaste);
    return () => {
      document.removeEventListener('pointerover', remember);
      document.removeEventListener('pointerdown', remember);
      document.removeEventListener('focusin', remember);
      document.removeEventListener('paste', onPaste);
    };
  }, []);
  return null;
}
