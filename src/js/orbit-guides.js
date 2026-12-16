import roboto from '../fonts/roboto-guides.woff2';

// Keep the dev-only face distinct from any Roboto version the app uses.
// Several inspected shadow roots in the same document can share the font.
const faces = new WeakMap();
const family = 'Orbit Guides Roboto';
const font = '"' + family + '", Roboto, sans-serif';
function useFont(doc) {
  let entry = faces.get(doc);
  if (!entry) {
    const face = new doc.defaultView.FontFace(family, roboto, { weight: '550' });
    doc.fonts.add(face);
    entry = { face, users: 0 };
    faces.set(doc, entry);
  }
  entry.users++;
  return () => {
    if (--entry.users) return;
    doc.fonts.delete(entry.face);
    faces.delete(doc);
  };
}

// Draw in viewport CSS pixels, outside clipped or transformed layouts.
const ns = 'http://www.w3.org/2000/svg';
export const ink = { lane: '#2bbcaf', box: '#829afd', active: '#ffbd59', issue: '#ff665d' };
const dark = '#101720';
const clamp = (n, max) => Math.max(4, Math.min(n, max - 4));
export const fmt = n => String(+n.toFixed(1));

export function createLayer(doc) {
  const releaseFont = useFont(doc);
  const metrics = doc.createElement('canvas').getContext('2d');
  metrics.font = '550 12px ' + font;
  const host = doc.createElement('div');
  host.setAttribute('data-orbit-inspector', '');
  host.setAttribute('data-orbit-measure', '');
  host.setAttribute('aria-hidden', 'true');
  host.inert = true;
  host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important;contain:strict!important';
  const root = host.attachShadow({ mode: 'open' });
  const svg = doc.createElementNS(ns, 'svg');
  svg.style.cssText = 'display:block;width:100%;height:100%;overflow:hidden;pointer-events:none;direction:ltr';
  svg.setAttribute('fill', 'none');
  svg.setAttribute('font-family', font);
  svg.setAttribute('font-size', '12');
  svg.setAttribute('font-weight', '550');
  svg.style.fontVariantNumeric = 'tabular-nums';
  root.append(svg);
  doc.documentElement.append(host);

  const fragment = doc.createDocumentFragment();
  // Draw index badges above selection outlines, below the readout.
  const badges = doc.createDocumentFragment();
  const labels = doc.createDocumentFragment();
  function add(tag, attrs, parent = fragment) {
    const node = doc.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent.append(node);
    return node;
  }
  // Cut the guides around the controls. Keep their text and the native
  // focus indicator legible, even when the page uses a transparent button.
  let mask;
  function protect(rect) {
    if (!mask) {
      mask = add('mask', { id: 'controls', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: '100%', height: '100%' });
      add('rect', { width: '100%', height: '100%', fill: 'white' }, mask);
    }
    add('rect', { x: rect.left, y: rect.top, width: rect.width, height: rect.height, fill: 'black' }, mask);
  }
  function path(d, color, type, dashed = false) {
    if (d) add('path', {
      d, stroke: color, 'stroke-width': type === 'marks' ? 2.5 : 1.25, 'stroke-linecap': 'round',
      'stroke-dasharray': dashed ? '4 3' : 'none', 'data-guide': type,
      mask: type === 'marks' ? 'none' : 'url(#controls)',
    });
  }
  function box(rect, color, type, pad = 1) {
    add('rect', {
      x: rect.left - pad, y: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2,
      rx: 4, stroke: color, 'stroke-width': color === ink.box ? 1 : 2, 'data-guide': type,
    });
  }
  function text(x, y, content, fill, parent, anchor = 'start') {
    add('text', { x, y, fill, 'text-anchor': anchor }, parent).textContent = content;
  }
  function label(x, y, lines, color, type) {
    const width = Math.ceil(Math.max(...lines.map(line => metrics.measureText(line).width))) + 18;
    const height = lines.length * 16 + 8;
    const left = clamp(x - width / 2, doc.documentElement.clientWidth - width);
    const top = clamp(y, doc.documentElement.clientHeight - height);
    const group = add('g', { 'data-guide': type, transform: 'translate(' + left + ' ' + top + ')' }, labels);
    add('rect', { width, height, rx: 5, fill: dark, 'fill-opacity': .97, stroke: color }, group);
    lines.forEach((line, i) => text(8, 16 + i * 16, line, i ? '#edf3fb' : color, group));
  }
  function index(rect, number) {
    const width = 8 + 7 * String(number).length;
    const tiny = rect.width < 26 || rect.height < 26;
    const x = clamp(rect.right + (tiny ? 8 : -2), doc.documentElement.clientWidth - width / 2);
    const y = Math.max(9, rect.top + (tiny ? -8 : 1));
    add('rect', { x: x - width / 2, y: y - 8, width, height: 16, rx: 4, fill: dark, stroke: ink.box }, badges);
    text(x, y + 4, number, '#f1f4ff', badges, 'middle');
  }
  function center({ x, y }) {
    path('M' + (x - 6) + ' ' + y + 'h12 M' + x + ' ' + (y - 6) + 'v12', ink.lane, 'center');
  }
  function paint() {
    if (!mask) for (const path of fragment.querySelectorAll('path')) path.removeAttribute('mask');
    svg.replaceChildren(fragment, badges, labels);
    mask = null;
  }
  function destroy() {
    host.remove();
    releaseFont();
  }
  return { path, box, center, label, index, protect, paint, destroy };
}
