'use client';

import { useEffect } from 'react';

/**
 * Pistes néon « Tron » ramifiées, tracées sous le contenu des cadres et de la barre latérale.
 * Chaque cadre est découpé en grille ; le texte, les boutons, les images et les zones qui défilent
 * y sont des obstacles (avec une marge). Trois troncs traversent le cadre, puis se divisent en
 * branches et en rameaux, en lignes droites aux coins coupés à 45°, comme un circuit imprimé.
 * Recalculé seulement quand la mise en page d'un cadre change. À l'arrivée d'un cadre, les pistes
 * poussent : les troncs d'abord, puis chaque branche depuis son point d'attache, puis les rameaux.
 */

const CELL = 8;
const MARGIN = 10;
/**
 * Bande le long du bord d'un cadre où les pistes ne courent pas : collées au bord, elles suivaient
 * la bordure puis l'arrondi des coins les coupait. Un tronc qui part du bord la traverse tout droit.
 * Au moins le rayon des coins (14 px). La barre latérale garde ses pistes au ras du bord.
 */
const EDGE = 16;
/** Distance à une séparation (trait d'en-tête, ligne de liste) le long de laquelle une piste ne court pas. */
const RAIL = 14;
const TRACED = '.g-traced, .g-side';
// un tableau ou un graphique est un bloc entier : une piste entre ses colonnes le rend illisible
const OBSTACLES =
  'table,[role="img"],img,svg:not(.g-trace-svg),input,select,textarea,button,canvas,video,summary';
const NS = 'http://www.w3.org/2000/svg';
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

type Rect = { x: number; y: number; w: number; h: number };

let panelCount = 0;

/**
 * Les menus fermés (cachés, ou transparents à l'intérieur du cadre) ne gênent pas les pistes. Un
 * contenu transparent parce qu'il est en plein fondu d'entrée compte, lui : il va apparaître.
 */
function shown(el: Element, panel: Element) {
  if (!el.checkVisibility({ visibilityProperty: true })) return false;
  for (let e: Element | null = el; e && e !== panel; e = e.parentElement)
    if (getComputedStyle(e).opacity === '0' && !e.getAnimations().length) return false;
  return true;
}

/** Zones qui défilent dans le cadre (tableaux longs ou larges) : leur contenu bouge sous les pistes. */
function scrollers(panel: HTMLElement) {
  return [...panel.querySelectorAll<HTMLElement>('*')].filter((el) => {
    const y = el.scrollHeight > el.clientHeight + 1;
    const x = el.scrollWidth > el.clientWidth + 1;
    if (!x && !y) return false;
    const style = getComputedStyle(el);
    const scrolls = (v: string) => v === 'auto' || v === 'scroll';
    return (y && scrolls(style.overflowY)) || (x && scrolls(style.overflowX));
  });
}

/**
 * Traits de séparation (bordure d'un élément) : une piste peut les croiser, jamais les longer.
 * `across` : sens dans lequel on a le droit de les traverser.
 */
function dividers(panel: HTMLElement) {
  const box = panel.getBoundingClientRect();
  const out: { x: number; y: number; w: number; h: number; across: 'x' | 'y' }[] = [];
  for (const el of panel.querySelectorAll<HTMLElement>('*')) {
    if (el.closest('.g-trace-svg, table')) continue;
    const style = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || !shown(el, panel)) continue;
    const x = r.left - box.left;
    const y = r.top - box.top;
    const line = (side: 'Top' | 'Bottom' | 'Left' | 'Right') =>
      parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== 'none';
    if (r.width > 40) {
      if (line('Top')) out.push({ x, y, w: r.width, h: 0, across: 'y' });
      if (line('Bottom')) out.push({ x, y: y + r.height, w: r.width, h: 0, across: 'y' });
    }
    if (r.height > 24) {
      if (line('Left')) out.push({ x, y, w: 0, h: r.height, across: 'x' });
      if (line('Right')) out.push({ x: x + r.width, y, w: 0, h: r.height, across: 'x' });
    }
  }
  return out;
}

function obstacles(panel: HTMLElement): Rect[] {
  const box = panel.getBoundingClientRect();
  const out: Rect[] = [];
  const push = (r: DOMRect) => {
    if (r.width < 1 || r.height < 1) return;
    out.push({ x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height });
  };
  // une zone qui défile est un obstacle entier : son texte peut passer n'importe où dedans
  const moving = scrollers(panel);
  for (const el of moving) if (shown(el, panel)) push(el.getBoundingClientRect());
  const inside = (el: Element) => moving.some((m) => m.contains(el));
  const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (
      !n.textContent?.trim() ||
      !el ||
      el.closest('.g-trace-svg') ||
      inside(el) ||
      !shown(el, panel)
    )
      continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) push(r);
  }
  for (const el of panel.querySelectorAll<HTMLElement>(OBSTACLES))
    if (!inside(el) && shown(el, panel)) push(el.getBoundingClientRect());
  return out;
}

class Heap {
  private items: [number, number][] = [];
  get size() {
    return this.items.length;
  }
  push(item: [number, number]) {
    const a = this.items;
    a.push(item);
    for (let i = a.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (a[p]![0] <= a[i]![0]) break;
      [a[p], a[i]] = [a[i]!, a[p]!];
      i = p;
    }
  }
  pop() {
    const a = this.items;
    const top = a[0]!;
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      for (let i = 0; ;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l]![0] < a[m]![0]) m = l;
        if (r < a.length && a[r]![0] < a[m]![0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i]!, a[m]!];
        i = m;
      }
    }
    return top;
  }
}

/** Mémoire de recherche partagée par tous les tracés d'un cadre, remise à zéro par génération. */
type Scratch = { cost: Float32Array; from: Int32Array; stamp: Uint32Array; gen: number };
const scratch = (states: number): Scratch => ({
  cost: new Float32Array(states),
  from: new Int32Array(states),
  stamp: new Uint32Array(states),
  gen: 0,
});
/** Poids du cap vers le but : > 1 explore beaucoup moins, pour un chemin à peine plus long. */
const GREED = 2.5;

/**
 * Chemin court en 8 directions, qui préfère les longues lignes droites (virages et diagonales
 * pénalisés). blocked : 0 libre, 1 obstacle (texte…), 2 piste déjà tracée, 3 trait horizontal
 * (traversé seulement à la verticale), 4 trait vertical (seulement à l'horizontale). Une branche peut
 * traverser les pistes seulement près de son départ, pour se détacher de son tronc.
 */
function route(
  mem: Scratch,
  blocked: Uint8Array,
  cols: number,
  rows: number,
  start: number,
  goal: number,
  branch: boolean,
) {
  const gen = ++mem.gen;
  const { cost, from, stamp } = mem;
  const known = (s: number) => (stamp[s] === gen ? cost[s]! : Infinity);
  const sx = start % cols;
  const sy = (start / cols) | 0;
  const gx = goal % cols;
  const gy = (goal / cols) | 0;
  const h = (c: number) => GREED * Math.hypot((c % cols) - gx, ((c / cols) | 0) - gy);
  const heap = new Heap();
  for (let d = 0; d < 8; d++) {
    const s = start * 8 + d;
    stamp[s] = gen;
    cost[s] = 0;
    from[s] = -1;
    heap.push([h(start), s]);
  }
  // effort borné selon la distance : une branche sans issue abandonne vite au lieu de fouiller
  // tout le cadre
  const budget = Math.min(60_000, 300 + 120 * Math.hypot(sx - gx, sy - gy));
  let found = -1;
  let guard = 0;
  while (heap.size && guard++ < budget) {
    const [f, state] = heap.pop();
    const cell = (state / 8) | 0;
    // entrée périmée : un chemin moins cher vers cet état a déjà été trouvé
    if (f > known(state) + h(cell) + 1e-3) continue;
    if (cell === goal) {
      found = state;
      break;
    }
    const dir = state % 8;
    const x = cell % cols;
    const y = (cell / cols) | 0;
    for (let d = 0; d < 8; d++) {
      const [dx, dy] = DIRS[d]!;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const next = ny * cols + nx;
      const b = blocked[next];
      if (b === 1 || (b === 2 && (!branch || Math.abs(nx - sx) + Math.abs(ny - sy) > 3))) continue;
      if ((b === 3 && dx) || (b === 4 && dy)) continue;
      const ns = next * 8 + d;
      const c = cost[state]! + (dx && dy ? 2.6 : 1) + (d === dir ? 0 : 6);
      if (c < known(ns)) {
        stamp[ns] = gen;
        cost[ns] = c;
        from[ns] = state;
        heap.push([c + h(next), ns]);
      }
    }
  }
  if (found < 0) return null;
  const cells: number[] = [];
  for (let s = found; s >= 0; s = from[s]!) cells.push((s / 8) | 0);
  return cells.reverse();
}

/** Garde seulement les points où la direction change. */
function corners(cells: number[], cols: number) {
  const pts = cells.map((c): [number, number] => [
    (c % cols) * CELL + CELL / 2,
    ((c / cols) | 0) * CELL + CELL / 2,
  ]);
  const out = [pts[0]!];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1]!;
    const [bx, by] = pts[i]!;
    const [cx, cy] = pts[i + 1]!;
    if (Math.sign(bx - ax) !== Math.sign(cx - bx) || Math.sign(by - ay) !== Math.sign(cy - by))
      out.push(pts[i]!);
  }
  out.push(pts.at(-1)!);
  return out;
}

/** Hasard reproductible : le même cadre garde les mêmes pistes d'un rendu à l'autre. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Coins à 45° : chaque angle droit est coupé, comme une piste de circuit imprimé. */
function chamfer(pts: [number, number][]) {
  const CUT = 10;
  const out: [number, number][] = [pts[0]!];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1]!;
    const [bx, by] = pts[i]!;
    const [cx, cy] = pts[i + 1]!;
    const l1 = Math.hypot(bx - ax, by - ay);
    const l2 = Math.hypot(cx - bx, cy - by);
    const cut = Math.min(CUT, l1 / 2, l2 / 2);
    out.push([bx - ((bx - ax) / l1) * cut, by - ((by - ay) / l1) * cut]);
    out.push([bx + ((cx - bx) / l2) * cut, by + ((cy - by) / l2) * cut]);
  }
  out.push(pts.at(-1)!);
  return out;
}

type Trace = {
  d: string;
  start: number[];
  end: number[];
  level: number;
  length: number;
  /** début de la pousse (ms après l'arrivée du cadre) et sa durée */
  at: number;
  dur: number;
};

/** Durée de pousse par niveau : tronc, branche, rameau (moins d'une seconde en tout). */
const GROW = [420, 260, 200];

/**
 * Fait pousser les pistes, en reprenant où elles en sont : un recalcul pendant la pousse la
 * poursuit au lieu de la relancer ; après, les pistes changent sans animation.
 */
function growIn(svg: SVGSVGElement, paths: Trace[], elapsed: number) {
  const end = Math.max(0, ...paths.map((p) => p.at + p.dur));
  if (elapsed >= end || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const g of svg.querySelectorAll('.g-trace-halo, .g-trace-core'))
    g.querySelectorAll('path').forEach((path, i) => {
      const p = paths[i]!;
      path.animate(
        [
          { strokeDasharray: '1 1', strokeDashoffset: 1 },
          { strokeDasharray: '1 1', strokeDashoffset: 0 },
        ],
        { duration: p.dur, delay: p.at - elapsed, easing: 'ease-out', fill: 'backwards' },
      );
    });
  // les impulsions arrivent une fois le circuit dessiné
  svg.querySelector('.g-trace-pulse')?.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 300,
    delay: end - elapsed,
    fill: 'backwards',
  });
}

function draw(panel: HTMLElement, elapsed: number) {
  const W = panel.clientWidth;
  const H = panel.clientHeight;
  const cols = Math.max(1, Math.floor(W / CELL));
  const rows = Math.max(1, Math.floor(H / CELL));
  const blocked = new Uint8Array(cols * rows);
  const mem = scratch(cols * rows * 8);
  const mark = (x0: number, y0: number, x1: number, y1: number) => {
    const c0 = Math.max(0, Math.floor(x0 / CELL));
    const c1 = Math.min(cols - 1, Math.floor(x1 / CELL));
    const r0 = Math.max(0, Math.floor(y0 / CELL));
    const r1 = Math.min(rows - 1, Math.floor(y1 / CELL));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) blocked[r * cols + c] = 1;
  };
  const side = panel.matches('.g-side');
  // dans les cadres, une marge un peu plus large : une piste ne se glisse plus dans l'interstice
  // entre deux lignes d'une liste, au ras du trait qui les sépare
  const margin = side ? MARGIN : MARGIN + 4;
  for (const o of obstacles(panel))
    mark(o.x - margin, o.y - margin, o.x + o.w + margin, o.y + o.h + margin);
  const inset = side ? 0 : EDGE;
  // les traits d'abord libres seulement : texte et bords restent des obstacles pleins
  if (!side)
    for (const line of dividers(panel)) {
      const value = line.across === 'y' ? 3 : 4;
      const c0 = Math.max(0, Math.floor((line.x - RAIL) / CELL));
      const c1 = Math.min(cols - 1, Math.floor((line.x + line.w + RAIL) / CELL));
      const r0 = Math.max(0, Math.floor((line.y - RAIL) / CELL));
      const r1 = Math.min(rows - 1, Math.floor((line.y + line.h + RAIL) / CELL));
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) if (!blocked[r * cols + c]) blocked[r * cols + c] = value;
    }
  if (inset) {
    mark(0, 0, W, inset - 1);
    mark(0, H - inset, W, H);
    mark(0, 0, inset - 1, H);
    mark(W - inset, 0, W, H);
  }
  /**
   * Point du bord en face de `pt`, si l'ancre (sx, sy) est sur un bord et que le segment reste
   * dans la bande (pas de texte traversé) ; sinon null.
   */
  const plug = (sx: number, sy: number, [px, py]: number[]): [number, number] | null => {
    if (!inset) return null;
    const edge: [number, number] | null =
      sx <= 2
        ? [0, py!]
        : sx >= W - 2
          ? [W, py!]
          : sy <= 2
            ? [px!, 0]
            : sy >= H - 2
              ? [px!, H]
              : null;
    return edge && Math.hypot(edge[0] - px!, edge[1] - py!) <= inset + 2 * CELL ? edge : null;
  };

  const free = (x: number, y: number) => {
    // case libre la plus proche du point voulu
    let best = -1;
    let dist = Infinity;
    const cx = Math.min(cols - 1, Math.max(0, Math.round(x / CELL)));
    const cy = Math.min(rows - 1, Math.max(0, Math.round(y / CELL)));
    for (let r = Math.max(0, cy - 12); r <= Math.min(rows - 1, cy + 12); r++)
      for (let c = Math.max(0, cx - 12); c <= Math.min(cols - 1, cx + 12); c++) {
        const d = Math.hypot(c - cx, r - cy);
        if (!blocked[r * cols + c] && d < dist) {
          dist = d;
          best = r * cols + c;
        }
      }
    return best;
  };

  const paths: Trace[] = [];
  const claim = (cells: number[], value: number) => {
    // la piste devient un obstacle (et son voisinage) pour les suivantes
    for (const c of cells) {
      const x = c % cols;
      const y = (c / cols) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !blocked[ny * cols + nx])
            blocked[ny * cols + nx] = value;
        }
    }
  };

  // trois troncs qui traversent le cadre, puis des branches et des rameaux de plus en plus fins
  {
    const rand = seeded(W * 7919 + H);
    // cadre en hauteur (barre latérale) : les troncs descendent, avec toutes leurs branches ;
    // ailleurs ils traversent, avec un peu moins de branches pour ne pas charger le contenu
    const tall = H > W * 1.5;
    /** `ends` : ancres d'un tronc, pour le brancher au bord du cadre. */
    const grow = (
      start: number,
      goal: number,
      level: number,
      at: number,
      ends?: readonly [number, number, number, number],
    ) => {
      const cells = route(mem, blocked, cols, rows, start, goal, level > 0);
      if (!cells || cells.length < (level ? 5 : 10)) return;
      // dans les cadres, une piste qui fait un grand détour (boucles, tour complet du contenu) est
      // écartée : sur un circuit, une piste va droit à sa cible (barre latérale inchangée)
      const straight = Math.hypot(
        (start % cols) - (goal % cols),
        ((start / cols) | 0) - ((goal / cols) | 0),
      );
      if (!side && cells.length > (level ? 1.5 : 2) * straight + 4) return;
      claim(cells, 2);
      const path = corners(cells, cols);
      if (ends) {
        const head = plug(ends[0], ends[1], path[0]!);
        const tail = plug(ends[2], ends[3], path.at(-1)!);
        if (head) path.unshift(head);
        if (tail) path.push(tail);
      }
      const pts = chamfer(path).map(([x, y]) => [Math.round(x), Math.round(y)]);
      const d = 'M' + pts.map(([x, y]) => `${x} ${y}`).join('L');
      // longueur calculée ici : la demander au navigateur forcerait un recalcul par piste
      let length = 0;
      for (let i = 1; i < pts.length; i++)
        length += Math.hypot(pts[i]![0]! - pts[i - 1]![0]!, pts[i]![1]! - pts[i - 1]![1]!);
      const dur = GROW[level]!;
      paths.push({ d, start: pts[0]!, end: pts.at(-1)!, level, length, at, dur });
      if (level >= 2) return;
      const n = level === 0 ? (tall ? 9 : 7) : 3;
      for (let k = 0; k < n; k++) {
        const i = Math.floor(cells.length * (0.12 + (0.8 * (k + rand() * 0.7)) / n));
        const from = cells[i]!;
        const x = (from % cols) * CELL;
        const y = ((from / cols) | 0) * CELL;
        const angle = rand() * Math.PI * 2;
        const len = level === 0 ? 90 + rand() * 160 : 40 + rand() * 80;
        const target = free(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
        // la branche part quand la pousse de son parent atteint son point d'attache
        if (target >= 0) grow(from, target, level + 1, at + (dur * i) / cells.length);
      }
    };
    const trunks = tall
      ? ([
          [W - 2, 1, W * 0.75, H * 0.88],
          [1, H * 0.2, W * 0.85, H * 0.5],
          [W - 2, H * 0.6, W * 0.2, H * 0.9],
        ] as const)
      : ([
          [W - 1, H * 0.2, W * 0.06, H * 0.5],
          [1, H * 0.85, W * 0.94, H * 0.6],
          [W * 0.5, 1, W * 0.62, H - 2],
        ] as const);
    for (const anchors of trunks) {
      const start = free(anchors[0], anchors[1]);
      const goal = free(anchors[2], anchors[3]);
      if (start >= 0 && goal >= 0 && start !== goal) grow(start, goal, 0, 0, anchors);
    }
  }

  let svg = panel.querySelector<SVGSVGElement>(':scope > svg.g-trace-svg');
  if (!svg) {
    svg = document.createElementNS(NS, 'svg');
    svg.classList.add('g-trace-svg');
    svg.setAttribute('aria-hidden', 'true');
    panel.append(svg);
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const id = (svg.dataset.id ||= String(++panelCount));
  const grad = (p: (typeof paths)[number], name: string, color: string) =>
    `<linearGradient id="${name}" gradientUnits="userSpaceOnUse" x1="${p.start[0]}" y1="${p.start[1]}" x2="${p.end[0]}" y2="${p.end[1]}"><stop offset="0" stop-color="${color}"/><stop offset=".7" stop-color="${color}" stop-opacity=".6"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient>`;
  const defs = paths
    .map((p, i) => grad(p, `gh${id}-${i}`, '#ffb347') + grad(p, `gc${id}-${i}`, '#fff3d0'))
    .join('');
  const line = (prefix: string) =>
    paths
      .map(
        (p, i) =>
          `<path class="l${p.level}" d="${p.d}" pathLength="1" stroke="url(#${prefix}${id}-${i})"/>`,
      )
      .join('');
  svg.innerHTML =
    `<defs>${defs}</defs>` +
    `<g class="g-trace-halo">${line('gh')}</g>` +
    `<g class="g-trace-core">${line('gc')}</g>` +
    // impulsions lumineuses sur les troncs et les branches (pas sur les rameaux), écrites d'un
    // seul bloc avec leur animation
    `<g class="g-trace-pulse">${paths
      .filter((p) => p.level < 2)
      .map((p, i) => {
        const dur = Math.max(2, p.length / 160).toFixed(2);
        const begin = (i * 0.9).toFixed(1);
        return (
          `<path class="l${p.level}" d="${p.d}" stroke-dasharray="22 ${Math.round(p.length + 40)}">` +
          `<animate attributeName="stroke-dashoffset" from="${Math.round(p.length + 22)}" to="-22" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></path>`
        );
      })
      .join('')}</g>`;
  growIn(svg, paths, elapsed);
}

function signature(panel: HTMLElement) {
  return (
    panel.clientWidth +
    'x' +
    panel.clientHeight +
    ':' +
    obstacles(panel)
      .map((o) => `${Math.round(o.x / 4)},${Math.round(o.y / 4)},${Math.round(o.w / 4)}`)
      .join(';')
  );
}

export function CircuitTraces() {
  useEffect(() => {
    const seen = new WeakMap<HTMLElement, string>();
    // arrivée de chaque cadre : la pousse se mesure depuis là
    const born = new WeakMap<HTMLElement, number>();
    // cadres à revérifier ; null = tous (premier rendu, redimensionnement, éléments ajoutés)
    let dirty: Set<HTMLElement> | null = null;
    let timer = 0;
    let frame = 0;
    const update = () => {
      const panels = dirty ?? document.querySelectorAll<HTMLElement>(TRACED);
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      timer = frame = 0;
      dirty = new Set();
      for (const panel of panels) {
        // cadre masqué (barre latérale sur téléphone) ou retiré de la page : rien à tracer
        if (!panel.isConnected || panel.clientWidth < 40) continue;
        const sig = signature(panel);
        if (seen.get(panel) === sig) continue;
        seen.set(panel, sig);
        if (!born.has(panel)) born.set(panel, performance.now());
        draw(panel, performance.now() - born.get(panel)!);
      }
    };
    // `soon` : nouvelle page ou nouveau cadre, tracé dès l'image suivante ; sinon (texte qui
    // change, fenêtre qu'on redimensionne) on attend que ça se calme
    const schedule = (panel?: HTMLElement, soon = false) => {
      if (!panel) dirty = null;
      else dirty?.add(panel);
      if (soon) frame ||= requestAnimationFrame(update);
      else timer ||= window.setTimeout(update, 250);
    };
    const all = () => schedule();
    // un texte qui change (l'horloge…) ne revérifie que son cadre ; les pistes elles-mêmes et ce
    // qui est hors des cadres sont ignorés ; un élément ajouté ou retiré peut tout déplacer
    const mutations = new MutationObserver((list) => {
      for (const m of list) {
        const el = m.target instanceof Element ? m.target : m.target.parentElement;
        if (!el || el.closest('.g-trace-svg')) continue;
        if (m.type === 'childList') schedule(undefined, true);
        else {
          const panel = el.closest<HTMLElement>(TRACED);
          if (panel) schedule(panel);
        }
      }
    });
    // ouvrir un menu ou un bloc repliable change la place du texte : les pistes suivent
    mutations.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['open', 'class', 'hidden'],
    });
    addEventListener('resize', all);
    schedule(undefined, true);
    return () => {
      mutations.disconnect();
      removeEventListener('resize', all);
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
