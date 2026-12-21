import { OrbitBase } from './orbit-base.js';
import { setAttributeIfChanged, setLayoutProperty } from './orbit-layout.js';
import { svgElement } from './orbit-dom.js';

const styles = `
  :host {
    --o-fill: var(--o-gray-light);
    --o-stroke: var(--o-fill);
    --o-stroke-width: 1;
    --o-back-fill: transparent;
    --o-back-stroke: none;
    --o-back-stroke-width: 1;
  }
  /* The band is drawn clockwise from the start of the range. On a
     counterclockwise ring (.ccw sets --o-direction: -1) it is mirrored, so it
     fills the other way with its ending on the side that grows. */
  svg {
    position: absolute;
    inset: 0;
    width: auto;
    height: auto;
    overflow: visible;
    pointer-events: none;
    scale: clamp(-1, calc(var(--o-direction, 1) * 100000), 1) 1;
  }
  /* On its own the element keeps still, so its content stays upright: the
     band turns to the start of the range in here, under that content. */
  svg.alone {
    rotate: var(--o-from, 0deg);
    z-index: -1;
  }
  /* Display element by default: never steals clicks (see orbit-arc).
     Interaction is opt-in via the "interactive" attribute. */
  svg * {
    pointer-events: none;
  }
  :host([interactive]) svg * {
    pointer-events: visiblePainted;
  }
  /* The touch area covers the whole track, whatever its colors. */
  .hit {
    fill: none;
    stroke: transparent;
  }
  :host([interactive]) .hit {
    pointer-events: stroke;
  }
  :host([interactive]) {
    cursor: pointer;
  }
  .progress-bar {
    fill: var(--o-fill);
    stroke: var(--o-stroke);
    stroke-width: var(--o-stroke-width);
    transition: fill 0.25s, stroke 0.25s;
    stroke-linejoin: round;
  }
  .progress-bg {
    fill: var(--o-back-fill);
    stroke: var(--o-back-stroke);
    stroke-width: var(--o-back-stroke-width);
  }
  /* variant="stroke": the thin, legible gauge.
     The default band is a FILLED donut wedge, so everyone building a
     thin gauge tripped on --o-fill/--o-back-fill. With this variant the
     paths are open arcs and the data color lives where you expect it:
     --o-stroke for the bar, --o-back-stroke for the track. */
  /* The stroke variant draws a 2px bar over a gray 1px track unless you
     set your own values on the element. */
  :host([variant="stroke"]) {
    --o-stroke-width: 2;
    --o-back-stroke: var(--o-gray-light);
  }
  :host([variant="stroke"]) .progress-bar {
    fill: none;
    stroke: var(--o-stroke);
    stroke-width: var(--o-stroke-width, 2);
    stroke-linecap: round;
  }
  :host([variant="stroke"]) .progress-bg {
    fill: none;
    stroke: var(--o-back-stroke, var(--o-gray-light));
    stroke-width: var(--o-back-stroke-width, 1);
    stroke-linecap: round;
  }
`;

function content(doc) {
  const path = (name, attributes) => svgElement(doc, 'path', { class: name, 'vector-effect': 'non-scaling-stroke', ...attributes });
  const precise = { 'shape-rendering': 'geometricPrecision' };
  return svgElement(doc, 'svg', { viewBox: '0 0 100 100' }, [path('hit'), path('progress-bg', precise), path('progress-bar', precise)]);
}

// What gives the element a name, and with it the role of a progress bar.
const NAMES = ['aria-label', 'aria-labelledby', 'title'];

export class OrbitProgress extends OrbitBase {
  static get observedAttributes() {
    return NAMES;
  }

  constructor() {
    super();
    this.buildShadow(styles, content(this.ownerDocument));
    // The content of the element is the label of a gauge on its own. On a
    // ring it is not shown, as before.
    this._label = this.shadowRoot.appendChild(this.ownerDocument.createElement('slot'));
    this._label.hidden = true;
    // What a screen reader is told unless the author says otherwise: a role or
    // an aria-* attribute on the element wins over these.
    try {
      this._internals = this.attachInternals();
    } catch (error) { /* No default semantics in this browser: the author's attributes still work. */ }
  }

  attributeChangedCallback() {
    this.announce();
  }

  connectedCallback() {
    super.connectedCallback();
    // Known before the first drawing, so the label of a gauge does not blink.
    this.stand();
  }

  /**
   * On a ring the element is the band of that ring. Anywhere else it stands
   * on its own: a gauge in its box, with its content as the label.
   */
  stand() {
    const alone = !this.lane;
    this.shadowRoot.querySelector('svg').classList.toggle('alone', alone);
    if (this._label.hidden === alone) this._label.hidden = !alone;
    return alone;
  }

  /**
   * A named progress is a progress bar to assistive technology, as a named
   * <section> is a region. Without a name it stays decoration, so the bands of
   * a chart or a clock add no unnamed progress bars to the page.
   */
  announce() {
    const internals = this._internals;
    if (!internals || !('role' in internals)) return;
    const role = NAMES.some(name => this.hasAttribute(name)) ? 'progressbar' : null;
    if (internals.role !== role) internals.role = role;
  }

  update() {
    const attrs = this.getAttributes();
    this.describe(attrs);
    const isStroke = this.getAttribute('variant') === 'stroke';
    this.stand();
    const dBg = isStroke ? this.calculateStrokeArc(attrs, true) : this.calculateArcParameters(attrs, true);
    const dBar = isStroke ? this.calculateStrokeArc(attrs, false) : this.calculateArcParameters(attrs, false);
    setAttributeIfChanged(this.shadowRoot.querySelector('.progress-bg'), 'd', dBg);
    setAttributeIfChanged(this.shadowRoot.querySelector('.progress-bar'), 'd', dBar);
    this.updateHitArea(this.shadowRoot.querySelector('.hit'), attrs, 0, attrs.range);
    // The angle of the value goes on the ring, so a .satellite.at-value there
    // sits on it. Any other parent gets nothing written on it.
    const ring = this.lane;
    if (this._valueRing && this._valueRing !== ring) this._valueRing.style.removeProperty('--o-value-angle');
    this._valueRing = ring;
    if (ring) setLayoutProperty(ring, '--o-value-angle', `${this.getProgressAngle(attrs, false)}deg`);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._valueRing?.style.removeProperty('--o-value-angle');
    this._valueRing = null;
  }

  /**
   * The value as assistive technology reads it: from 0 to the max, wherever it
   * comes from. It is there for the default role and for one the author sets.
   */
  describe({ progress, maxValue }) {
    const internals = this._internals;
    if (!internals || !('ariaValueNow' in internals)) return;
    const max = maxValue > 0 ? maxValue : 100;
    const now = Math.min(max, Math.max(0, Number.isFinite(progress) ? progress : 0));
    const told = `${now}/${max}`;
    if (this._told === told) return;
    this._told = told;
    internals.ariaValueMin = '0';
    internals.ariaValueMax = String(max);
    internals.ariaValueNow = String(now);
  }

  /**
   * variant="stroke": open arc along the orbit radius (no closed band),
   * stroked by CSS. Same progress math as the band variant.
   */
  calculateStrokeArc(attrs, full) {
    const { realRadius } = attrs;
    const arcAngle = Math.max(0, Math.min(this.getProgressAngle(attrs, full), 360));
    if (!(arcAngle > 0) || !(attrs.orbitRadius > 0)) return '';
    const start = -Math.PI / 2;
    return this.linePath(realRadius, start, start + arcAngle * Math.PI / 180);
  }

  /**
   * Outside a ring the element is the gauge: the band lies inside its own
   * box, a quarter of the radius thick at --o-size-ratio: 1, with its outline
   * inside too. The thin line of variant="stroke" runs along the edge.
   */
  ownGeometry({ size, strokeWidth }) {
    const width = this.clientWidth, height = this.clientHeight;
    const orbitRadius = Math.max(0, Math.min(width, height) / 2);
    const lanes = 4;
    const arcHeight = Math.max(0, orbitRadius / lanes * size - strokeWidth + 0.3);
    const units = orbitRadius > 0 ? 25 / orbitRadius : 0;
    const arcHeightPercentage = Math.min(49.999, arcHeight * units);
    const inset = this.getAttribute('variant') === 'stroke' ? 0 : arcHeightPercentage;
    return { orbitRadius, lanes, arcHeight, arcHeightPercentage, realRadius: 50 - inset - strokeWidth * units,
      margin: [width / 2 - orbitRadius, height / 2 - orbitRadius] };
  }

  getAttributes() {
    const common = super.getCommonAttributes(this);
    if (!this.lane) Object.assign(common, this.ownGeometry(common));
    const range = Math.max(0, Math.min(360, this.readAngle(common.style, '--o-range', 360)));
    const rawValue = common.style.getPropertyValue('--o-progress').trim();
    const progress = rawValue ? this.readNumber(common.style, '--o-progress', 0) : this.readValue();
    const maxValue = this.readMax(common.style);
    
    return {
      ...common,
      range,
      progress,
      maxValue
    };
  }

  getProgressAngle(attrs, full) {
    const { range, progress, maxValue } = attrs;
    return full ? range : super.getProgressAngle(range, progress, maxValue);
  }

  calculateArcParameters(attrs, full) {
    const { shape, realRadius, arcHeightPercentage, lanes, strokeWidth, arcHeight } = attrs;
    const arcAngle = this.getProgressAngle(attrs, full);
    if (!(arcAngle > 0) || !(attrs.orbitRadius > 0)) return '';
    
    const params = super.calculateCommonArcParameters(
      arcAngle, 
      realRadius, 
      arcHeightPercentage, 
      lanes, 
      shape, 
      strokeWidth, 
      arcHeight
    );
    
    return super.generatePathData(shape, params);
  }
}