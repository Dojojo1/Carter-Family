/**
 * Pistes néon de la barre latérale, comme une nappe de circuit imprimé : des pistes parallèles
 * sortent du trait qui sépare le menu du compte, montent côte à côte dans la colonne libre à droite
 * des libellés, et chacune quitte la nappe à 45° pour finir au bout du libellé de son onglet. La
 * piste du haut est la plus à droite : aucune ne croise une autre. Même rendu que les pistes des
 * cadres (halo flou, cœur doré pâle) ; une piste s'allume en arrivant à son onglet, plus fort sur
 * l'onglet actif et au survol.
 */

const NS = 'http://www.w3.org/2000/svg';
/** Écart entre deux pistes de la nappe. */
const STEP = 7;
/** Coin coupé à 45° où une piste quitte la nappe. */
const CUT = 9;
/** Écart entre le bout du libellé le plus long et la première piste de la nappe. */
const CLEAR = 22;
/** Écart entre la fin d'un libellé et le bout de sa piste. */
const GAP = 10;
/** Bord droit de la nappe, au plus : à gauche du voyant de l'onglet actif. */
const RIGHT = 44;
/** Vitesse de pousse (px par ms) : toutes les pistes montent ensemble. */
const SPEED = 0.9;

type Lane = {
  index: number;
  d: string;
  length: number;
  start: number[];
  end: number[];
  on: boolean;
};

function lanes(panel: HTMLElement): Lane[] {
  const W = panel.clientWidth;
  const box = panel.getBoundingClientRect();
  const nav = panel.querySelector('nav');
  if (!nav) return [];
  const view = nav.getBoundingClientRect();
  // le trait qui sépare le menu du compte, d'où sort la nappe
  const floor =
    Math.min(view.bottom, nav.nextElementSibling?.getBoundingClientRect().top ?? view.bottom) -
    box.top;
  const tabs = [...nav.querySelectorAll<HTMLAnchorElement>('li > a')].flatMap((a, index) => {
    const label = a.querySelector('.truncate');
    const r = a.getBoundingClientRect();
    // onglet que le menu a fait défiler hors de vue : pas de piste
    if (!label || !r.height || r.top < view.top - 1 || r.bottom > view.bottom + 1) return [];
    return [
      {
        index,
        x: Math.round(label.getBoundingClientRect().right - box.left + GAP),
        y: Math.round(r.top + r.height / 2 - box.top),
        on: a.getAttribute('aria-current') === 'page',
        // voyant de l'onglet actif ou compteur, rangé au bout de l'onglet
        marker: label.nextElementSibling
          ? Math.round(label.nextElementSibling.getBoundingClientRect().left - box.left)
          : null,
      },
    ];
  });
  if (!tabs.length) return [];
  const x0 = Math.max(...tabs.map((t) => t.x)) + CLEAR;
  // la nappe reste à gauche du voyant et du compteur des onglets : trop large, elle se resserre
  const right = Math.min(
    W - RIGHT,
    ...tabs.flatMap((t) => (t.marker === null ? [] : [t.marker - GAP])),
  );
  const step = Math.max(4, Math.min(STEP, (right - x0) / Math.max(1, tabs.length - 1)));
  return tabs.map((t, i) => {
    const x = Math.round(x0 + (tabs.length - 1 - i) * step);
    const pts: [number, number][] = [
      [x, floor],
      [x, t.y + CUT],
      [x - CUT, t.y],
      [t.x, t.y],
    ];
    let length = 0;
    for (let k = 1; k < pts.length; k++)
      length += Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]);
    return {
      index: t.index,
      d: 'M' + pts.map(([px, py]) => `${px} ${py}`).join('L'),
      length,
      start: pts[0]!,
      end: pts.at(-1)!,
      on: t.on,
    };
  });
}

export function drawSide(panel: HTMLElement, elapsed: number) {
  const W = panel.clientWidth;
  const H = panel.clientHeight;
  const list = lanes(panel);
  let svg = panel.querySelector<SVGSVGElement>(':scope > svg.g-trace-svg');
  if (!svg) {
    svg = document.createElementNS(NS, 'svg');
    svg.classList.add('g-trace-svg');
    svg.setAttribute('aria-hidden', 'true');
    panel.append(svg);
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  // pâle en sortant de la nappe, pleine lumière au bout, contre le libellé
  const grad = (l: Lane, id: string, color: string) =>
    `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${l.start[0]}" y1="${l.start[1]}" x2="${l.end[0]}" y2="${l.end[1]}">` +
    `<stop offset="0" stop-color="${color}" stop-opacity=".15"/><stop offset=".6" stop-color="${color}" stop-opacity=".55"/><stop offset="1" stop-color="${color}"/></linearGradient>`;
  const paths = (prefix: string) =>
    list
      .map(
        (l) =>
          `<path class="l1 g-lane t${l.index}${l.on ? ' on' : ''}" d="${l.d}" pathLength="1" stroke="url(#${prefix}${l.index})"/>`,
      )
      .join('');
  // survol d'un onglet : sa piste s'allume (nth-child suit l'ordre des onglets)
  const hover = list
    .map(
      (l) =>
        `.g-side:has(nav li:nth-child(${l.index + 1}) > a:hover) .g-lane.t${l.index}{opacity:1}`,
    )
    .join('');
  svg.innerHTML =
    `<style>${hover}</style>` +
    `<defs>${list.map((l) => grad(l, `gsh${l.index}`, '#ffb347') + grad(l, `gsc${l.index}`, '#fff3d0')).join('')}</defs>` +
    `<g class="g-trace-halo">${paths('gsh')}</g>` +
    `<g class="g-trace-core">${paths('gsc')}</g>` +
    // une impulsion monte vers l'onglet actif, et de temps en temps vers un autre
    `<g class="g-trace-pulse">${list
      .filter((l, i) => l.on || i % 4 === 1)
      .map((l, i) => {
        const len = Math.round(l.length);
        return (
          `<path class="l1" d="${l.d}" stroke-dasharray="18 ${len + 40}">` +
          `<animate attributeName="stroke-dashoffset" from="18" to="${-len}" dur="${Math.max(1.6, len / 200).toFixed(2)}s" begin="${(1 + i * 1.3).toFixed(1)}s" repeatCount="indefinite"/></path>`
        );
      })
      .join('')}</g>`;
  grow(svg, list, elapsed);
}

/** Au premier tracé, les pistes montent ensemble depuis le trait du bas, puis filent vers leur onglet. */
function grow(svg: SVGSVGElement, list: Lane[], elapsed: number) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const end = Math.max(0, ...list.map((l) => l.length / SPEED));
  if (elapsed >= end) return;
  for (const g of svg.querySelectorAll('.g-trace-halo, .g-trace-core'))
    g.querySelectorAll('path').forEach((path, i) =>
      path.animate(
        [
          { strokeDasharray: '1 1', strokeDashoffset: 1 },
          { strokeDasharray: '1 1', strokeDashoffset: 0 },
        ],
        { duration: list[i]!.length / SPEED, delay: -elapsed, easing: 'linear', fill: 'backwards' },
      ),
    );
  svg.querySelector('.g-trace-pulse')?.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 300,
    delay: end - elapsed,
    fill: 'backwards',
  });
}
