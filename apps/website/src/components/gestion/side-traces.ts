/**
 * Pistes de la barre latérale : un bus vertical court le long du bord droit, et une dérivation en
 * part vers chaque onglet du menu, coin coupé à 45°, jusqu'à une pastille posée juste après le
 * libellé (ou contre le voyant ou le compteur de l'onglet). L'onglet actif est allumé, les autres
 * s'allument au survol. Au premier tracé, le bus descend puis chaque dérivation pousse vers son
 * libellé.
 */

const NS = 'http://www.w3.org/2000/svg';
/** Distance du bus au bord droit de la barre. */
const BUS = 8;
/** Longueur du coin à 45° où une dérivation quitte le bus. */
const JOG = 12;
/** Écart entre la fin du libellé (ou du voyant) et la pastille. */
const GAP = 12;
/** Le bus dépasse le premier et le dernier onglet de cette longueur, en fondu. */
const OVERRUN = 36;
const BUS_MS = 520;
const TAP_MS = 260;

type Tap = { index: number; y: number; x: number; active: boolean };

function taps(panel: HTMLElement, W: number): { list: Tap[]; top: number; bottom: number } {
  const box = panel.getBoundingClientRect();
  const nav = panel.querySelector('nav');
  const list: Tap[] = [];
  if (!nav) return { list, top: 0, bottom: 0 };
  const view = nav.getBoundingClientRect();
  const links = nav.querySelectorAll<HTMLAnchorElement>('li > a');
  links.forEach((a, index) => {
    const r = a.getBoundingClientRect();
    // onglet hors de la zone visible du menu (menu qui défile sur un écran bas)
    if (r.top < view.top - 1 || r.bottom > view.bottom + 1 || !r.height) return;
    // le dernier élément de l'onglet (libellé, voyant ou compteur) : la pastille se pose après
    const last = [...a.children].filter((c) => c.getBoundingClientRect().width).at(-1);
    if (!last) return;
    const x = last.getBoundingClientRect().right - box.left + GAP;
    // pas la place de dériver (libellé qui va jusqu'au bus)
    if (x > W - BUS - JOG - 8) return;
    list.push({
      index,
      y: Math.round(r.top + r.height / 2 - box.top),
      x: Math.round(x),
      active: a.getAttribute('aria-current') === 'page',
    });
  });
  return {
    list,
    top: Math.max(0, view.top - box.top),
    bottom: Math.min(panel.clientHeight, view.bottom - box.top),
  };
}

export function drawSide(panel: HTMLElement, elapsed: number) {
  const W = panel.clientWidth;
  const H = panel.clientHeight;
  const { list, top, bottom } = taps(panel, W);
  let svg = panel.querySelector<SVGSVGElement>(':scope > svg.g-trace-svg');
  if (!svg) {
    svg = document.createElementNS(NS, 'svg');
    svg.classList.add('g-trace-svg', 'g-side-svg');
    svg.setAttribute('aria-hidden', 'true');
    panel.append(svg);
  }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (!list.length) {
    svg.innerHTML = '';
    return;
  }
  const bx = W - BUS;
  const y0 = Math.max(top, list[0]!.y - OVERRUN);
  const y1 = Math.min(bottom, list.at(-1)!.y + OVERRUN);
  const busD = `M${bx} ${y0}L${bx} ${y1}`;
  // la dérivation quitte le bus sous l'onglet et remonte en biais jusqu'à sa hauteur
  const tapD = (t: Tap) => `M${bx} ${t.y + JOG}L${bx - JOG} ${t.y}L${t.x} ${t.y}`;
  const tapLength = (t: Tap) => Math.SQRT2 * JOG + (bx - JOG - t.x);
  const fade = (y: number) => (((y - y0) / (y1 - y0)) * 100).toFixed(1);

  const pair = (d: string, cls: string, stroke: string) =>
    `<g class="g-trace-halo"><path class="${cls}" d="${d}" pathLength="1" stroke="${stroke}"/></g>` +
    `<g class="g-trace-core"><path class="${cls}" d="${d}" pathLength="1" stroke="${stroke}"/></g>`;
  // survol d'un onglet : sa dérivation s'allume (nth-child suit l'ordre des onglets)
  const hover = list
    .map(
      (t) =>
        `.g-side:has(nav li:nth-child(${t.index + 1}) > a:hover) .g-tap.t${t.index}{opacity:1}`,
    )
    .join('');

  svg.innerHTML =
    `<style>${hover}</style>` +
    `<defs><linearGradient id="g-bus" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${y1}">` +
    `<stop offset="0" stop-color="#ffb347" stop-opacity="0"/>` +
    `<stop offset="${fade(list[0]!.y)}%" stop-color="#ffb347"/>` +
    `<stop offset="${fade(list.at(-1)!.y)}%" stop-color="#ffb347"/>` +
    `<stop offset="1" stop-color="#ffb347" stop-opacity="0"/></linearGradient></defs>` +
    `<g class="g-bus">${pair(busD, 'l0', 'url(#g-bus)')}</g>` +
    list
      .map(
        (t) =>
          `<g class="g-tap t${t.index}${t.active ? ' on' : ''}">` +
          pair(tapD(t), 'l1', '#ffb347') +
          `<circle class="g-pad" cx="${t.x}" cy="${t.y}" r="${t.active ? 3 : 2.2}"/>` +
          (t.active
            ? `<g class="g-trace-pulse"><path class="l1" d="${tapD(t)}" stroke-dasharray="16 ${Math.round(tapLength(t) + 40)}">` +
              `<animate attributeName="stroke-dashoffset" from="16" to="${-Math.round(tapLength(t))}" dur="1.6s" begin="1s" repeatCount="indefinite"/></path></g>`
            : '') +
          `</g>`,
      )
      .join('');
  grow(svg, list, y0, y1, elapsed);
}

/** Au premier tracé : le bus descend, puis chaque dérivation pousse quand il passe à sa hauteur. */
function grow(svg: SVGSVGElement, list: Tap[], y0: number, y1: number, elapsed: number) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const end = BUS_MS + TAP_MS;
  if (elapsed >= end) return;
  const draw = [
    { strokeDasharray: '1 1', strokeDashoffset: 1 },
    { strokeDasharray: '1 1', strokeDashoffset: 0 },
  ];
  const run = (el: Element, keys: Keyframe[], duration: number, at: number) =>
    el.animate(keys, {
      duration,
      delay: at - elapsed,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'backwards',
    });
  svg.querySelectorAll('.g-bus path').forEach((p) => run(p, draw, BUS_MS, 0));
  svg.querySelectorAll<SVGGElement>('.g-tap').forEach((g, i) => {
    const at = (BUS_MS * (list[i]!.y - y0)) / (y1 - y0);
    g.querySelectorAll('.g-trace-halo path, .g-trace-core path').forEach((p) =>
      run(p, draw, TAP_MS, at),
    );
    const pad = g.querySelector('.g-pad');
    if (pad)
      run(
        pad,
        [
          { opacity: 0, transform: 'scale(0.2)' },
          { opacity: 1, transform: 'none' },
        ],
        240,
        at + TAP_MS,
      );
  });
}
