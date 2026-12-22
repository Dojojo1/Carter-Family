import { plainText } from '@/utils/plain-text';

/**
 * Petit logo d'une drogue, deviné d'après son nom (« Cocaine Pure À 90 », « Pochon De Mexicana »…).
 * Du plus précis au plus large : « crack » passe avant « cocaïne ». Rien de connu : un sachet.
 */
/** Pochon zippé (cocaïne, Mexicana) : le sachet, puis ce qu'il contient ; sa fermeture est rouge. */
const POUCH = 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z';
const ZIP = 'M5 6.5h14';

const ICONS: [string[], string, 'pouch'?][] = [
  // caillou de crack
  [['crack'], 'M7 9l5-5 5 5-1.5 9h-7z M12 4v14 M7 9h10'],
  // pochon de poudre
  [['cocaine', 'coke'], `${POUCH} M7.5 18.5c1.4-2.9 2.9-4.3 4.5-4.3s3.1 1.4 4.5 4.3z`, 'pouch'],
  // pochon d'herbe
  [
    ['mexicana', 'pochon'],
    `${POUCH} M12 19v-2.5 M12 16.5c-1.1-1.9-1.2-4.2 0-7c1.2 2.8 1.1 5.1 0 7z M12 16.5c-2.3-.4-3.9-1.6-4.8-3.6c2.1.2 3.8 1.4 4.8 3.6z M12 16.5c2.3-.4 3.9-1.6 4.8-3.6c-2.1.2-3.8 1.4-4.8 3.6z`,
    'pouch',
  ],
  // seringue
  [
    ['heroine', 'opium'],
    'M18 3l3 3 M16.5 4.5l3 3 M18 6l-9.5 9.5H5.5v-3L15 3 M10 8l1.5 1.5 M8 10l1.5 1.5 M3 21l2.5-2.5',
  ],
  // éclats de cristal
  [['meth'], 'M5 19l3-13 3 6 3-8 3 15z'],
  // cachet
  [['ecstasy', 'mdma'], 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M6.5 8.5l11 7'],
  // feuille
  [
    ['weed', 'cannabis', 'joint', 'salvia'],
    'M12 21v-6 M12 15c-1-4-1-8 0-12c1 4 1 8 0 12z M12 15c-3-2-6-3-9-3c2 2.5 5 3.5 9 3z M12 15c3-2 6-3 9-3c-2 2.5-5 3.5-9 3z M12 15c-2.5-2.5-4-5.5-5-9c3 1.5 4.5 4.5 5 9z M12 15c2.5-2.5 4-5.5 5-9c-3 1.5-4.5 4.5-5 9z',
  ],
  // gobelet
  [['lean'], 'M6 4h12l-1.5 16h-9z M6.5 9h11'],
  // buvard
  [['lsd'], 'M4 4h16v16H4z M12 8c-2 3-3 4.5-3 6a3 3 0 0 0 6 0c0-1.5-1-3-3-6z'],
  // fiole
  [
    ['ketamine', 'tranq'],
    'M9 3h6 M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3 M7.5 15h9',
  ],
  // champignon
  [['sporex', 'champi', 'psilocybe', 'amanita'], 'M3 12a9 7 0 0 1 18 0z M10 12v7a2 2 0 0 0 4 0v-7'],
];
const BAG = 'M6 8h12l-1 12H7z M9 8V6a3 3 0 0 1 6 0v2';

function drugIcon(name: string) {
  const plain = plainText(name);
  const found = ICONS.find(([words]) => words.some((w) => plain.includes(w)));
  return { path: found?.[1] ?? BAG, pouch: found?.[2] === 'pouch' };
}

export function DrugIcon({ name, className }: { name: string; className?: string }) {
  const icon = drugIcon(name);
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={icon.path} />
      {icon.pouch && <path d={ZIP} className="stroke-danger" />}
    </svg>
  );
}
