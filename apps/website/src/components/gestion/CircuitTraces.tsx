'use client';

import { useEffect } from 'react';

/**
 * Pistes néon « Tron » ramifiées, tracées sous le contenu des cadres et de la barre latérale.
 * Chaque cadre est découpé en grille ; le texte, les boutons, les images et les zones qui défilent
 * y sont des obstacles (avec une marge). Dans la barre latérale, trois troncs la descendent puis se
 * divisent en branches et en rameaux, en lignes droites aux coins coupés à 45°, comme un circuit
 * imprimé ; dans les cadres, il n'en reste qu'un rappel (deux troncs au plus, deux branches chacun).
 * Recalculé seulement quand la mise en page d'un cadre change. À l'arrivée d'un cadre, les pistes
 * poussent : les troncs d'abord, puis chaque branche depuis son point d'attache, puis les rameaux.
 */

const CELL = 8;
const MARGIN = 10;
/**
 * Bande le long du bord d'un cadre où les pistes ne courent pas : collées au bord, l'arrondi des
 * coins (14 px) les coupait. Une piste à 12 px du bord (centre de la première case libre) reste
 * entière jusque dans le coin, à 5 px déjà. Un tronc qui part du bord la traverse tout droit.
 * La barre latérale garde ses pistes au ras du bord.
 */
const EDGE = 8;
/** Distance à une séparation (trait d'en-tête, ligne de liste) le long de laquelle une piste ne court pas. */
const RAIL = 14;
const TRACED = '.g-traced, .g-side';
// un tableau ou un graphique est un bloc entier : une piste entre ses colonnes le rend illisible
const OBSTACLES =
  'table,[role="img"],img,svg:not(.g-trace-svg),input,select,textarea,button,canvas,video,summary';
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
  // une zone qui défile est un obstacle : son contenu bouge sous les pistes. Si elle ne défile qu'en
  // hauteur (le menu de la barre latérale sur un écran bas), son contenu reste dans la même colonne :
  // seule cette colonne est bloquée, sur toute la hauteur de la zone
  const moving = scrollers(panel);
  for (const el of moving) {
    if (!shown(el, panel)) continue;
    const r = el.getBoundingClientRect();
    if (el.scrollWidth > el.clientWidth + 1) {
      push(r);
      continue;
    }
    let left = Infinity;
    let right = -Infinity;
    const take = (c: DOMRect) => {
      if (c.width < 1 || c.height < 1) return;
      left = Math.min(left, c.left);
      right = Math.max(right, c.right);
    };
    const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const span = document.createRange();
    for (let n = texts.nextNode(); n; n = texts.nextNode()) {
      if (!n.textContent?.trim() || !n.parentElement || !shown(n.parentElement, panel)) continue;
      span.selectNodeContents(n);
      for (const c of span.getClientRects()) take(c);
    }
    for (const o of el.querySelectorAll(OBSTACLES))
      if (shown(o, panel)) take(o.getBoundingClientRect());
    if (right > left) push(new DOMRect(left, r.top, right - left, r.height));
  }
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
  /** piste d'où elle part (-1 pour un tronc) et centre de ses points */
  parent: number;
  center: [number, number];
};

/**
 * Longueur de piste visée par px² de cadre : la même partout, un simple rappel de circuit (environ
 * un cinquième de la richesse d'origine). Un cadre chargé en reçoit moins s'il n'a pas la place.
 * La barre latérale n'est pas élaguée.
 */
const DENSITY = 0.003;
/** Rayon dans lequel on mesure l'encombrement autour d'une piste avant d'élaguer. */
const CROWD = 110;

/**
 * Demi-côté (en cases) du plus petit carré libre où une piste a le droit de passer : 2 → 40 px.
 * Plus étroit (entre un titre et sa séparation, à côté d'un bouton), elle ne fait qu'une barre.
 */
const NARROW = 2;

/** Ferme la place libre qu'aucun carré libre de (2r + 1) cases ne couvre (ouverture morphologique). */
function closeNarrow(blocked: Uint8Array, cols: number, rows: number, r: number) {
  // sommes cumulées : nombre de cases marquées dans un rectangle en temps constant
  const sums = (hit: (i: number) => boolean) => {
    const s = new Int32Array((cols + 1) * (rows + 1));
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++)
        s[(y + 1) * (cols + 1) + x + 1] =
          (hit(y * cols + x) ? 1 : 0) +
          s[y * (cols + 1) + x + 1]! +
          s[(y + 1) * (cols + 1) + x]! -
          s[y * (cols + 1) + x]!;
    return (x0: number, y0: number, x1: number, y1: number) =>
      s[(y1 + 1) * (cols + 1) + x1 + 1]! -
      s[y0 * (cols + 1) + x1 + 1]! -
      s[(y1 + 1) * (cols + 1) + x0]! +
      s[y0 * (cols + 1) + x0]!;
  };
  const walls = sums((i) => blocked[i] === 1);
  // centres des carrés entièrement libres (et entièrement dans le cadre)
  const fits = new Uint8Array(cols * rows);
  for (let y = r; y < rows - r; y++)
    for (let x = r; x < cols - r; x++)
      if (!walls(x - r, y - r, x + r, y + r)) fits[y * cols + x] = 1;
  const covered = sums((i) => fits[i] === 1);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (blocked[i] === 1) continue;
      const x0 = Math.max(0, x - r);
      const y0 = Math.max(0, y - r);
      if (!covered(x0, y0, Math.min(cols - 1, x + r), Math.min(rows - 1, y + r))) blocked[i] = 1;
    }
}

/**
 * Longueur de piste au-delà de laquelle un voisinage (disque de rayon CROWD) fait nœud : 2 fois
 * la densité visée. Un cadre où le contenu ne laisse qu'une petite poche n'y entasse plus tout.
 */
const KNOT = Math.PI * CROWD * CROWD * DENSITY * 2;

/**
 * Élague jusqu'à la longueur visée et jusqu'à ce qu'aucun voisinage ne fasse nœud, en retirant
 * toujours une extrémité (rameau, branche ou tronc sans suite) là où les pistes sont le plus
 * serrées ; il en reste toujours une.
 */
function thin(paths: Trace[], target: number): Trace[] {
  let total = paths.reduce((n, p) => n + p.length, 0);
  const gone = new Set<number>();
  const children = paths.map(() => 0);
  for (const p of paths) if (p.parent >= 0) children[p.parent]!++;
  while (gone.size < paths.length - 1) {
    let pick = -1;
    let worst = -1;
    paths.forEach((p, i) => {
      if (gone.has(i) || children[i]) return;
      let crowd = 0;
      paths.forEach((q, j) => {
        if (!gone.has(j))
          if (Math.hypot(q.center[0] - p.center[0], q.center[1] - p.center[1]) < CROWD)
            crowd += q.length;
      });
      if (crowd > worst) {
        worst = crowd;
        pick = i;
      }
    });
    if (pick < 0 || (total <= target && worst <= KNOT)) break;
    gone.add(pick);
    total -= paths[pick]!.length;
    const parent = paths[pick]!.parent;
    if (parent >= 0) children[parent]!--;
  }
  return paths.filter((_, i) => !gone.has(i));
}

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
  for (const o of obstacles(panel))
    mark(o.x - MARGIN, o.y - MARGIN, o.x + o.w + MARGIN, o.y + o.h + MARGIN);
  const inset = side ? 0 : EDGE;
  // les traits d'abord libres seulement : texte et bords restent des obstacles pleins
  if (!side) {
    const lines = dividers(panel);
    // barre de titre (au-dessus du trait d'en-tête) : une piste la traverse tout droit, de haut en
    // bas, au lieu de s'y entasser à côté du titre
    const head = lines
      .filter((l) => l.across === 'y' && l.w >= W * 0.6 && l.y < 140)
      .sort((a, b) => a.y - b.y)[0];
    if (head)
      for (let r = 0; r <= Math.min(rows - 1, Math.floor(head.y / CELL)); r++)
        for (let c = 0; c < cols; c++) if (!blocked[r * cols + c]) blocked[r * cols + c] = 3;
    for (const line of lines) {
      const value = line.across === 'y' ? 3 : 4;
      const c0 = Math.max(0, Math.floor((line.x - RAIL) / CELL));
      const c1 = Math.min(cols - 1, Math.floor((line.x + line.w + RAIL) / CELL));
      const r0 = Math.max(0, Math.floor((line.y - RAIL) / CELL));
      const r1 = Math.min(rows - 1, Math.floor((line.y + line.h + RAIL) / CELL));
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) if (!blocked[r * cols + c]) blocked[r * cols + c] = value;
    }
  }
  if (inset) {
    mark(0, 0, W, inset - 1);
    mark(0, H - inset, W, H);
    mark(0, 0, inset - 1, H);
    mark(W - inset, 0, W, H);
    closeNarrow(blocked, cols, rows, NARROW);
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

  // zones d'un seul tenant : quand le contenu isole des poches (cadre Profil : une ligne libre sous
  // le titre, la place utile en bas), une cible prise dans une poche que rien ne relie au départ
  // fait échouer chaque piste ; un cadre resté vide refait donc ses pistes avec des cibles atteignables
  let reachable = false;
  const zone = new Int32Array(cols * rows).fill(-1);
  for (let i = 0, n = 0; i < zone.length; i++) {
    if (blocked[i] === 1 || zone[i]! >= 0) continue;
    const stack = [i];
    zone[i] = n;
    while (stack.length) {
      const c = stack.pop()!;
      const x = c % cols;
      for (const d of [x > 0 ? c - 1 : -1, x < cols - 1 ? c + 1 : -1, c - cols, c + cols])
        if (d >= 0 && d < zone.length && blocked[d] !== 1 && zone[d]! < 0) {
          zone[d] = n;
          stack.push(d);
        }
    }
    n++;
  }

  const free = (x: number, y: number, from = -1) => {
    // case libre la plus proche du point voulu (dans la zone de `from` au second essai)
    let best = -1;
    let dist = Infinity;
    const cx = Math.min(cols - 1, Math.max(0, Math.round(x / CELL)));
    const cy = Math.min(rows - 1, Math.max(0, Math.round(y / CELL)));
    for (let r = Math.max(0, cy - 12); r <= Math.min(rows - 1, cy + 12); r++)
      for (let c = Math.max(0, cx - 12); c <= Math.min(cols - 1, cx + 12); c++) {
        const d = Math.hypot(c - cx, r - cy);
        const i = r * cols + c;
        if (!blocked[i] && d < dist && (!reachable || from < 0 || zone[i] === zone[from])) {
          dist = d;
          best = i;
        }
      }
    return best;
  };

  const paths: Trace[] = [];
  const trunkCount = () => paths.filter((p) => p.level === 0).length;
  const target = W * H * DENSITY;
  let drawn = 0;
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

  // barre latérale : trois troncs qui descendent, puis des branches et des rameaux ; cadres : deux
  // troncs qui entrent par le bord, chacun avec deux branches, juste l'idée d'un circuit
  const plant = () => {
    const rand = seeded(W * 7919 + H);
    /** `ends` : ancres d'un tronc, pour le brancher au bord du cadre. */
    const grow = (
      start: number,
      goal: number,
      level: number,
      at: number,
      parent: number,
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
      if (!side && cells.length > (level ? 2 : 3) * straight + 4) return;
      const path = corners(cells, cols);
      const head = ends && plug(ends[0], ends[1], path[0]!);
      const tail = ends && plug(ends[2], ends[3], path.at(-1)!);
      if (head) path.unshift(head);
      if (tail) path.push(tail);
      // un tronc presque droit se lit comme un soulignement égaré (son petit coude final disparaît
      // dans le fondu) : sortie par le bord comprise, il doit couvrir un peu de place dans les deux sens
      if (!side && level === 0) {
        const xs = path.map(([x]) => x!);
        const ys = path.map(([, y]) => y!);
        const spread = Math.min(
          Math.max(...xs) - Math.min(...xs),
          Math.max(...ys) - Math.min(...ys),
        );
        if (spread < 32) return;
      }
      claim(cells, 2);
      const pts = chamfer(path).map(([x, y]) => [Math.round(x), Math.round(y)]);
      const d = 'M' + pts.map(([x, y]) => `${x} ${y}`).join('L');
      // longueur calculée ici : la demander au navigateur forcerait un recalcul par piste
      let length = 0;
      for (let i = 1; i < pts.length; i++)
        length += Math.hypot(pts[i]![0]! - pts[i - 1]![0]!, pts[i]![1]! - pts[i - 1]![1]!);
      const dur = GROW[level]!;
      const center: [number, number] = [0, 0];
      for (const [x, y] of pts) {
        center[0] += x! / pts.length;
        center[1] += y! / pts.length;
      }
      const self =
        paths.push({
          d,
          start: pts[0]!,
          end: pts.at(-1)!,
          level,
          length,
          at,
          dur,
          parent,
          center,
        }) - 1;
      drawn += length;
      if (level >= (side ? 2 : 1)) return;
      // barre latérale plus légère qu'à l'origine (9 branches par tronc, 3 rameaux par branche)
      const n = side ? (level === 0 ? 6 : 2) : 2;
      for (let k = 0; k < n; k++) {
        const i = Math.floor(cells.length * (0.12 + (0.8 * (k + rand() * 0.7)) / n));
        const from = cells[i]!;
        const x = (from % cols) * CELL;
        const y = ((from / cols) | 0) * CELL;
        const angle = rand() * Math.PI * 2;
        const len = level === 0 ? 90 + rand() * 160 : 40 + rand() * 80;
        const target = free(x + Math.cos(angle) * len, y + Math.sin(angle) * len, from);
        // la branche part quand la pousse de son parent atteint son point d'attache
        if (target >= 0) grow(from, target, level + 1, at + (dur * i) / cells.length, self);
      }
    };
    const trunks = side
      ? ([
          [W - 2, 1, W * 0.75, H * 0.88],
          [1, H * 0.2, W * 0.85, H * 0.5],
          [W - 2, H * 0.6, W * 0.2, H * 0.9],
        ] as const)
      : ([
          [W - 1, H * 0.2, W * 0.55, H * 0.5],
          [1, H * 0.85, W * 0.45, H * 0.6],
        ] as const);
    for (const anchors of trunks) {
      const start = free(anchors[0], anchors[1]);
      const goal = start >= 0 ? free(anchors[2], anchors[3], start) : -1;
      if (start >= 0 && goal >= 0 && start !== goal) grow(start, goal, 0, 0, -1, anchors);
    }
    // tronc bloqué par le contenu : un autre le remplace (deux au plus), entré lui aussi par le bord
    // du cadre, là où il reste de la place et le plus loin des pistes déjà tracées, puis file vers
    // l'intérieur en biais
    if (!side) {
      const reach = Math.floor((inset + 2 * CELL) / CELL);
      const rim: number[] = [];
      blocked.forEach((b, i) => {
        const c = i % cols;
        const r = (i / cols) | 0;
        if (!b && (c <= reach || r <= reach || c >= cols - 1 - reach || r >= rows - 1 - reach))
          rim.push(i);
      });
      for (let tries = 0; tries < 32 && drawn < target && trunkCount() < 2 && rim.length; tries++) {
        let start = -1;
        let far = -1;
        for (let k = 0; k < 24; k++) {
          const c = rim[Math.floor(rand() * rim.length)]!;
          if (blocked[c]) continue;
          const x = (c % cols) * CELL;
          const y = ((c / cols) | 0) * CELL;
          const near = Math.min(
            Infinity,
            ...paths.map((p) => Math.hypot(p.center[0] - x, p.center[1] - y)),
          );
          if (near > far) {
            far = near;
            start = c;
          }
        }
        if (start < 0) break;
        const x = (start % cols) * CELL;
        const y = ((start / cols) | 0) * CELL;
        // bord le plus proche : point d'entrée et direction vers l'intérieur
        const sides = [
          [x, 1, y, 0],
          [W - x, W - 1, y, Math.PI],
          [y, x, 1, Math.PI / 2],
          [H - y, x, H - 1, -Math.PI / 2],
        ].sort((a, b) => a[0]! - b[0]!);
        const [, ex, ey, inward] = sides[0]!;
        const angle = inward! + (rand() < 0.5 ? -1 : 1) * (Math.PI / 4 + (rand() - 0.5) * 0.4);
        const len = 160 + rand() * 260;
        const gx = x + Math.cos(angle) * len;
        const gy = y + Math.sin(angle) * len;
        const goal = free(gx, gy, start);
        if (goal >= 0 && goal !== start) grow(start, goal, 0, 0, -1, [ex!, ey!, gx, gy]);
      }
    }
  };
  plant();
  if (!paths.length && !side) {
    reachable = true;
    plant();
  }
  const kept = side ? paths : thin(paths, target);

  const svg = panel.querySelector<SVGSVGElement>(':scope > svg.g-trace-svg');
  if (!svg) return;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const id = (svg.dataset.id ||= String(++panelCount));
  const grad = (p: Trace, name: string, color: string) =>
    `<linearGradient id="${name}" gradientUnits="userSpaceOnUse" x1="${p.start[0]}" y1="${p.start[1]}" x2="${p.end[0]}" y2="${p.end[1]}"><stop offset="0" stop-color="${color}"/><stop offset=".7" stop-color="${color}" stop-opacity=".6"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient>`;
  const defs = kept
    .map((p, i) => grad(p, `gh${id}-${i}`, '#ffb347') + grad(p, `gc${id}-${i}`, '#fff3d0'))
    .join('');
  const line = (prefix: string) =>
    kept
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
    `<g class="g-trace-pulse">${kept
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
  growIn(svg, kept, elapsed);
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

/**
 * Emplacement des pistes d'un cadre `.g-traced` ou `.g-side`, rendu par React avec le cadre : les
 * pistes le remplissent sans ajouter d'élément. Un élément ajouté à la main dans une page pas
 * encore activée par React casse son hydratation (React jette alors la page et la refait d'un coup).
 */
export function TraceSlot() {
  return (
    <svg
      className="g-trace-svg"
      aria-hidden
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: '' }}
    />
  );
}

/** Images par seconde visées pour les impulsions : fluide, sans suivre un écran 144 Hz. */
const PULSE_FPS = 60;

/** Au-delà de cette cadence d'écran, on bride les impulsions ; en dessous, le navigateur les anime. */
const FAST_SCREEN_HZ = 90;

/**
 * Les impulsions sont des animations SVG que le navigateur redessine à chaque image de l'écran
 * (jusqu'à 144 par seconde), avec le flou des cadres au-dessus. Sur un écran rapide, on les met en
 * pause et on les fait avancer nous-mêmes une image d'écran sur N, N choisi pour approcher
 * PULSE_FPS (une sur deux à 144 Hz : un pas régulier, là où viser 60 tout rond alternerait 2 et 3). Sur un écran à 60 Hz, le navigateur les anime seul : le faire à sa place n'ajoute que du
 * travail, et des à-coups dès que la page est occupée. La cadence de l'écran est remesurée en
 * continu (la première mesure tombe pendant le chargement). Renvoie de quoi arrêter.
 */
function drivePulses() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  // origine de l'horloge de chaque dessin piloté, prise à sa mise en pause
  const origin = new WeakMap<SVGSVGElement, number>();
  const svgs = () => document.querySelectorAll<SVGSVGElement>('svg.g-trace-svg');
  const gaps: number[] = [];
  // une image d'écran sur `stride` ; 1 : le navigateur anime seul
  let stride = 1;
  let count = 0;
  let previous = 0;
  const release = () => {
    // rendu au navigateur : il repart de là où on l'avait mené
    for (const svg of svgs()) if (origin.has(svg)) svg.unpauseAnimations();
  };
  let frame = requestAnimationFrame(function step(now) {
    frame = requestAnimationFrame(step);
    const gap = now - previous;
    previous = now;
    // onglet caché ou page bloquée : pas une mesure de l'écran
    if (gap > 0 && gap < 100) gaps.push(gap);
    if (gaps.length === 60) {
      const median = gaps.sort((x, y) => x - y)[30]!;
      gaps.length = 0;
      const hz = 1000 / median;
      const next = hz > FAST_SCREEN_HZ ? Math.max(2, Math.round(hz / PULSE_FPS)) : 1;
      if (stride > 1 && next === 1) release();
      stride = next;
    }
    if (stride === 1 || count++ % stride) return;
    const seconds = now / 1000;
    for (const svg of svgs()) {
      let start = origin.get(svg);
      if (start === undefined || !svg.animationsPaused()) {
        svg.pauseAnimations();
        start = seconds - svg.getCurrentTime();
        origin.set(svg, start);
      }
      svg.setCurrentTime(seconds - start);
    }
  });
  return () => {
    cancelAnimationFrame(frame);
    if (stride > 1) release();
  };
}

export function CircuitTraces() {
  useEffect(() => {
    const seen = new WeakMap<HTMLElement, string>();
    // arrivée de chaque cadre : la pousse se mesure depuis là
    const born = new WeakMap<HTMLElement, number>();
    // cadres en train de changer de largeur : retracés seulement à la fin du mouvement
    const resizing = new Set<HTMLElement>();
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
        // cadre masqué ou retiré de la page, ou qui change de largeur : rien à tracer pour l'instant
        if (!panel.isConnected || panel.clientWidth < 40 || resizing.has(panel)) continue;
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
    // cadre qui change de largeur en douceur (barre latérale qui se déplie) : ses pistes s'effacent
    // pendant le mouvement, puis repoussent petit à petit à la nouvelle taille
    const resizedPanel = (e: TransitionEvent) =>
      e.propertyName === 'width' && e.target instanceof HTMLElement && e.target.matches(TRACED)
        ? e.target
        : null;
    const resizeStart = (e: TransitionEvent) => {
      const panel = resizedPanel(e);
      if (!panel || resizing.has(panel)) return;
      resizing.add(panel);
      panel
        .querySelector(':scope > svg.g-trace-svg')
        ?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' });
    };
    const resizeEnd = (e: TransitionEvent) => {
      const panel = resizedPanel(e);
      if (!panel || !resizing.delete(panel)) return;
      panel
        .querySelector(':scope > svg.g-trace-svg')
        ?.getAnimations()
        .forEach((animation) => animation.cancel());
      seen.delete(panel);
      born.set(panel, performance.now());
      schedule(panel, true);
    };
    addEventListener('transitionstart', resizeStart);
    addEventListener('transitionend', resizeEnd);
    addEventListener('transitioncancel', resizeEnd);
    schedule(undefined, true);
    const stopPulses = drivePulses();
    return () => {
      stopPulses();
      mutations.disconnect();
      removeEventListener('resize', all);
      removeEventListener('transitionstart', resizeStart);
      removeEventListener('transitionend', resizeEnd);
      removeEventListener('transitioncancel', resizeEnd);
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
