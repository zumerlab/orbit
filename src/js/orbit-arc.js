import { OrbitBase } from './orbit-base.js';
import { cssNumber, setAttributeIfChanged, setLayoutProperty } from './orbit-layout.js';
import { HIDDEN, svgElement, warnOnce } from './orbit-dom.js';

const styles = `
  :host {
    --o-fill: var(--o-gray-light);
    --o-stroke: var(--o-fill);
    --o-stroke-width: 1;
    --o-color: currentcolor;
  }
  svg {
    position: absolute;
    inset: 0;
    width: auto;
    height: auto;
    overflow: visible;
    pointer-events: none;
  }
  /* Arcs are display elements by default: they must NOT steal clicks from
     satellites/controls nearby (a painted arc used to capture clicks even
     at opacity 0, and pointer-events:none on the host could not pierce the
     shadow). Interaction is opt-in via the "interactive" attribute. */
  svg * {
    pointer-events: none;
  }
  :host([interactive]) svg * {
    pointer-events: visiblePainted;
  }
  /* Text lets the pointer through to the band under it: WebKit fires no
     click on SVG text inside a shadow root. */
  :host([interactive]) svg text,
  :host([interactive]) svg textPath {
    pointer-events: none;
  }
  /* The touch area catches the pointer even where the band is transparent. */
  #orbitHit {
    fill: none;
    stroke: transparent;
  }
  :host([interactive]) #orbitHit {
    pointer-events: stroke;
  }
  :host([interactive]) {
    cursor: pointer;
  }
  #orbitShape {
    fill: var(--o-fill);
    stroke: var(--o-stroke);
    stroke-width: var(--o-stroke-width);
    transition: fill 0.25s, stroke 0.25s;
  }
  text {
    fill: var(--o-color);
  }
  /* Guides for text: never painted and never under the pointer. */
  #orbitPath, #measure {
    fill: none;
    stroke: none;
    pointer-events: none;
  }
  /* .ripple: a copy of the band grows out from the center of the ring and
     fades, over and over. The band itself stays. */
  #orbitWave {
    display: none;
    fill: var(--o-ripple-color, var(--o-fill));
    stroke: none;
    pointer-events: none;
    transform-origin: 50px 50px;
  }
  :host(.ripple) #orbitWave {
    display: inline;
    animation: orbit-ripple var(--o-ripple-duration, 1.6s) ease-out infinite;
  }
  @keyframes orbit-ripple {
    from { transform: scale(1); opacity: .9; }
    to { transform: scale(var(--o-ripple-scale, 1.14)); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    :host(.ripple) #orbitWave {
      display: none;
    }
  }
`;

function content(doc) {
  const path = (id, attributes) => svgElement(doc, 'path', { id, ...attributes });
  const precise = { 'shape-rendering': 'geometricPrecision' };
  const steady = { 'vector-effect': 'non-scaling-stroke' };
  return svgElement(doc, 'svg', { viewBox: '0 0 100 100' }, [
    path('orbitHit', steady),
    path('orbitWave', precise),
    path('orbitShape', { ...precise, ...steady }),
    path('orbitPath', { ...precise, ...steady }),
    svgElement(doc, 'text', {}, [svgElement(doc, 'textPath', { href: '#orbitPath', 'alignment-baseline': 'middle' })]),
    svgElement(doc, 'text', { id: 'measure', visibility: 'hidden', 'aria-hidden': 'true' }),
  ]);
}

export class OrbitArc extends OrbitBase {
  constructor() {
    super();
    this.buildShadow(styles, content(this.ownerDocument));
  }

  update(arcStacks) {
    if (!this.lane) {
      warnOnce(this, 'no-ring', '<o-arc> is drawn on a ring and its parent is not one, so nothing shows. ' +
        'Put it in a ring: <div class="gravity-spot"><div class="orbit-6"><o-arc>…</o-arc></div></div>.');
    }
    const attrs = this.getAttributes(arcStacks);
    // Center of the painted band in the SVG's own coordinate space.
    this._midpoint = this.id && attrs.arcAngle > 0 && attrs.orbitRadius > 0
      ? this.arcPoint(attrs.realRadius, (attrs.arcAngle / 2 - 90) * Math.PI / 180)
      : null;
    const { fitRange, stacked } = attrs;
    if (stacked && this.lane) {
      // An auto arc with an explicit text-anchor is anchored at its angle:
      // "middle" centers it there, "end" ends it there. Without one, it starts
      // there, so consecutive auto arcs follow each other.
      const anchor = attrs.auto && this.hasAttribute('text-anchor')
        ? { middle: -.5, end: -1 }[attrs.textAnchor] || 0
        : 0;
      // The band always runs clockwise. On a counterclockwise ring (.ccw) the
      // stack grows the other way, so each arc starts where it would end.
      const start = attrs.ccw
        ? -(attrs.stackOffset + (1 + anchor) * attrs.arcAngle)
        : attrs.stackOffset + anchor * attrs.arcAngle;
      setLayoutProperty(this, '--o-arc-start', `${start}deg`);
      // The same shift on its own, for an arc whose angle comes from angle-N:
      // that class replaces --o-arc-start, and the anchor must survive it.
      if (anchor) setLayoutProperty(this, '--o-arc-anchor', `${anchor * attrs.arcAngle}deg`);
      else this.style.removeProperty('--o-arc-anchor');
      setLayoutProperty(this, '--o_stack', attrs.stackOffset + attrs.arcAngle);
    } else {
      this.style.removeProperty('--o-arc-start');
      this.style.removeProperty('--o-arc-anchor');
      this.style.removeProperty('--o_stack');
    }
    // flip="auto": decided once the arc has its place on the ring.
    if (attrs.flipAuto) attrs.flip = this.readsUpsideDown(attrs);
    const orbitPath = this.shadowRoot.querySelector('#orbitPath');
    const orbitShape = this.shadowRoot.querySelector('#orbitShape');
    const textPath = this.shadowRoot.querySelector('textPath');

    const { dShape } = this.calculateArcParameters(attrs);
    // What o-grain fills: the band and its reach, in units of the drawing.
    this._band = { d: dShape, angle: attrs.arcAngle, middle: attrs.realRadius, half: attrs.arcHeightPercentage, radius: attrs.orbitRadius };
    setAttributeIfChanged(orbitShape, 'd', dShape);
    setAttributeIfChanged(this.shadowRoot.querySelector('#orbitWave'), 'd', dShape);
    setAttributeIfChanged(orbitPath, 'd', this.calculateTextArcParameters(attrs).dPath);
    this.updateHitArea(this.shadowRoot.querySelector('#orbitHit'), attrs, 0, attrs.arcAngle);
    const textAnchor = attrs.textAnchor;

    const startOffset = { start: '0%', middle: '50%', end: '100%' }[textAnchor];
    if (startOffset) {
      setAttributeIfChanged(textPath, 'startOffset', startOffset);
      // SVG anchors text by its reading direction: under direction: rtl
      // "start" is the right end of the text. Swap it, so the text keeps its
      // place on the arc in both directions.
      const anchor = attrs.rtl ? { start: 'end', end: 'start' }[textAnchor] || textAnchor : textAnchor;
      setAttributeIfChanged(textPath, 'text-anchor', anchor);
    }

    if (fitRange) {
      setAttributeIfChanged(textPath.parentElement, 'textLength', orbitPath.getTotalLength());
    } else {
      textPath.parentElement.removeAttribute('textLength');
    }

    setLayoutProperty(textPath.parentElement, 'font-size', attrs.svgFontSize);
    if (textPath.textContent !== this.textContent) textPath.textContent = this.textContent;
    if (!attrs.auto) this.warnIfTextOverflows(orbitPath, textPath, fitRange);
  }

  /**
   * Curved text has an explicit angular budget: glyphs past the end of the
   * arc path are clipped SILENTLY by SVG. Measure and warn so nobody loses
   * time to invisible truncation (~20 chars in 96° at default sizes).
   * fit-range squeezes the text to the path via textLength, so it never clips.
   */
  warnIfTextOverflows(orbitPath, textPath, fitRange) {
    const raw = (this.textContent || '').trim();
    if (!raw || fitRange || !this.isConnected) return;
    if (this._textFrame) this.ownerDocument.defaultView.cancelAnimationFrame(this._textFrame);
    this._textFrame = this.ownerDocument.defaultView.requestAnimationFrame(() => {
      this._textFrame = 0;
      if (!this.isConnected) return;
      try {
        const pathLen = orbitPath.getTotalLength();
        const textLen = textPath.parentElement.getComputedTextLength();
        if (pathLen > 0 && textLen > pathLen && this._truncWarned !== raw) {
          this._truncWarned = raw;
          console.warn(
            `[orbit] <o-arc> text "${raw.length > 34 ? raw.slice(0, 34) + '…' : raw}" ` +
            `overflows its arc (${Math.round(textLen)} > ${Math.round(pathLen)} units) and will clip. ` +
            'Shorten the text, widen --o-range, add range="auto" to fit the arc to the text, or fit-range to squeeze it.'
          );
        }
      } catch (e) { /* not measurable (hidden/detached) — skip */ }
    });
  }

  getAttributes(arcStacks) {
    const common = super.getCommonAttributes(this);
    const { style } = common;
    const range = Math.max(0, Math.min(360, this.readAngle(style, '--o-range', 360)));
    // flip="auto" (or .flip-auto) flips the text only where it would read
    // upside down; any other flip always does.
    const flipAuto = this.getAttribute('flip') === 'auto' || this.classList.contains('flip-auto');
    const flip = !flipAuto && (this.hasAttribute('flip') || this.classList.contains('flip'));
    const fitRange = this.hasAttribute('fit-range') || this.classList.contains('fit-range');
    const length = common.orbitRadius * 24 / common.orbitNumber || 100;
    const textAnchor = this.getAttribute('text-anchor') || 'middle';
    const fontSize = style.fontSize || '16px';
    const gap = Math.max(0, this.readNumber(style, '--o-gap', 1));
    const ccw = this.readNumber(style, '--o-direction', 1) < 0;
    const rtl = style.direction === 'rtl';
    // Font size in viewBox units: the same px size on every ring.
    const svgFontSize = `calc(${fontSize} * (100 / (${length}) * (12 / var(--o-orbit-number)))`;
    const auto = this.getAttribute('range') === 'auto';
    const valued = this.hasAttribute('value');
    const placed = this.hasAttribute('start');
    const stacked = auto || valued || placed;
    const max = this.readMax(style);
    const slot = !auto && !valued ? this.readAngle(style, '--o-angle', 0) : null;
    // How far a ripple grows past the band, so the canvas covers it.
    const reach = this.classList.contains('ripple') ? Math.max(1, this.readNumber(style, '--o-ripple-scale', 1.14)) : 1;
    let arcAngle;
    // The browser lays out text for the size of the canvas on screen. Give
    // the canvas its final size first, so the first measure is the lasting one.
    if (auto) this.fitCanvas({ ...common, reach }, this.hitMargin());
    if (auto) arcAngle = this.measureTextAngle(svgFontSize, common.realRadius, gap);
    else if (valued) arcAngle = super.getProgressAngle(range, this.readValue(), max);
    else arcAngle = Math.max(0, Math.min(360, slot));
    this._autoAngle = auto ? arcAngle : 0;
    let stackOffset = 0;
    if (placed) {
      // start puts the arc at a point of the ring's scale, out of the flow of
      // its siblings: it takes no slot and moves no other arc.
      stackOffset = max > 0 ? this.readStart() / max * range : 0;
      // A segment stays inside a partial range; on a full ring it wraps around.
      if (!auto && range < 360) {
        const end = Math.min(range, stackOffset + arcAngle);
        stackOffset = Math.max(0, stackOffset);
        arcAngle = Math.max(0, end - stackOffset);
      }
    } else if (stacked || arcStacks) {
      // Each flush visits arcs in DOM order. Keep one running total per
      // parent, skipping placed and hidden arcs and counting plain arcs by
      // their slot. Only partial redraws or a manual update() need to measure
      // a prefix.
      const stack = arcStacks?.get(this.parentNode);
      let offset = stack?.end ?? 0;
      for (let prev = this.previousElementSibling; prev && prev !== stack?.last; prev = prev.previousElementSibling) {
        if (prev.localName !== 'o-arc' || prev.hasAttribute('start') || prev.matches(HIDDEN)) continue;
        const previousStyle = this.ownerDocument.defaultView.getComputedStyle(prev);
        if (prev.getAttribute('range') === 'auto') offset += prev._autoAngle || 0;
        else if (prev.hasAttribute('value')) {
          const prevMax = this.readMax.call(prev, previousStyle);
          const prevRange = cssNumber(prev, previousStyle.getPropertyValue('--o-range'), range, 'angle');
          offset += super.getProgressAngle(prevRange, Number(prev.getAttribute('value')), prevMax);
        } else offset += cssNumber(prev, previousStyle.getPropertyValue('--o-angle'), 0, 'angle');
      }
      if (stacked) stackOffset = offset;
      arcStacks?.set(this.parentNode, { last: this, end: offset + (this.matches(HIDDEN) ? 0 : slot ?? arcAngle) });
    }
    return { ...common, gap, max, arcAngle, stackOffset, flip, flipAuto, fitRange, length, fontSize, svgFontSize, textAnchor, auto, placed, stacked, reach, ccw, rtl };
  }

  /** The start attribute: where a placed arc begins, on the ring's scale. */
  readStart() {
    const raw = this.getAttribute('start');
    const start = Number(raw);
    if (Number.isFinite(start)) return start;
    warnOnce(this, 'start:' + raw, `<o-arc start="${raw}"> is not a number, so the arc starts at 0.`);
    return 0;
  }

  /** range="auto": the angle that fits this arc's text, with half an em of room at each end. */
  measureTextAngle(svgFontSize, radius, gap) {
    const text = (this.textContent || '').trim();
    if (!text || !(radius > 0)) return 0;
    const measure = this.shadowRoot.querySelector('#measure');
    measure.style.fontSize = svgFontSize;
    measure.textContent = text;
    let length = 0;
    try {
      length = measure.getComputedTextLength() + parseFloat(this.ownerDocument.defaultView.getComputedStyle(measure).fontSize);
    } catch (e) { /* not measurable while hidden */ }
    if (!(length > 0)) return 0;
    return Math.min(360, length / radius * 180 / Math.PI + gap);
  }

  calculateArcParameters(attrs) {
    const { arcAngle, realRadius, arcHeightPercentage, lanes, shape, strokeWidth, arcHeight, gap } = attrs;
    if (!(arcAngle > 0) || !(attrs.orbitRadius > 0)) return { dShape: '' };
    
    const params = super.calculateCommonArcParameters(
      arcAngle, 
      realRadius, 
      arcHeightPercentage, 
      lanes, 
      shape, 
      strokeWidth, 
      arcHeight, 
      gap
    );
    
    const dShape = super.generatePathData(shape, params);
    
    return { dShape };
  }

  /**
   * Whether the middle of the arc sits on the lower half of its ring, where
   * clockwise text reads upside down. The arc's own turn (the ring's --o-from
   * plus its place among its siblings, as the stylesheet resolves it) says
   * where it starts; a rotation of an ancestor is not seen from here.
   */
  readsUpsideDown(attrs) {
    const turn = attrs.style.rotate;
    const start = !turn || turn === 'none' ? 0 : cssNumber(this, turn, 0, 'angle');
    const middle = (((start + attrs.arcAngle / 2) % 360) + 360) % 360;
    return middle > 90 && middle < 270;
  }

  calculateTextArcParameters(attrs) {
    const { arcAngle, realRadius, gap, flip } = attrs;
    if (!(arcAngle > 0)) return { dPath: '' };
    const adjustedGap = Math.min(gap * 0.5, arcAngle * .49);
    const start = (adjustedGap - 90) * Math.PI / 180;
    const end = (arcAngle - adjustedGap - 90) * Math.PI / 180;
    // flip runs the text the other way, so it reads upright at the bottom.
    return { dPath: flip ? this.linePath(realRadius, end, start) : this.linePath(realRadius, start, end) };
  }

  resolveAngle(cssExpression) {
    return cssNumber(this, cssExpression, 0, 'angle');
  }

  /** @deprecated Use resolveAngle(). */
  calcularExpresionCSS(cssExpression) {
    return this.resolveAngle(cssExpression);
  }
}
