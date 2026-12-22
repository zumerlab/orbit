// Editor metadata for Orbit's custom elements. The build turns it into a
// Custom Elements Manifest and a VS Code HTML custom data file.

const shapes = ['none', 'rounded', 'circle', 'circle-a', 'circle-b', 'bullet', 'arrow', 'slash', 'backslash', 'zigzag'];

const layouts = [
  'orbit', 'flex', 'ring', 'grid', 'list', 'fit', 'force', 'sphere', 'cube', 'cartesian', 'helix', 'spiral',
  'logarithmic', 'superellipse', 'torus', 'fibonacci', 'bezier', 'path',
];

const common = {
  value: { type: 'number', description: 'Value relative to max.' },
  max: { type: 'number', default: '100', description: 'Value that fills the ring\'s range. Must be positive. Without it, --o-max of the ring or system.' },
  shape: { type: shapes.map(shape => `'${shape}'`).join(' | '), default: 'none', values: shapes, description: 'Ending of the band.' },
  interactive: { type: 'boolean', description: 'Let the band receive pointer events, even where it is transparent. Decorative by default.' },
  'hit-width': { type: 'number', default: '0', description: 'Extra touch area in px on each side of an interactive band.' },
};

const colors = [
  ['--o-fill', 'Band color.'],
  ['--o-stroke', 'Outline color.'],
  ['--o-stroke-width', 'Outline width, unitless.'],
];

export const elements = [
  {
    name: 'o-arc',
    className: 'OrbitArc',
    description: 'A segment of its ring. Without value, sibling arcs split the range equally; with value, they stack in DOM order. Text content is drawn along the arc. Place it directly in a ring.',
    attributes: {
      ...common,
      value: { type: 'number', description: 'Share of the ring\'s range, relative to max. Without it, sibling arcs split the range equally.' },
      'o-repeat': { type: 'number', description: 'Total number of arcs to create, including this one. Omit value and start for equal segments.' },
      start: { type: 'number', description: 'Where the arc begins, on the same scale as value. A placed arc takes no slot and moves no other arc: text over a ring that already has arcs, or segments on a timeline.' },
      'text-anchor': { type: "'start' | 'middle' | 'end'", default: 'middle', values: ['start', 'middle', 'end'], description: 'Where curved text sits on the arc. With range="auto", an explicit value anchors the arc at its angle: middle centers it, end ends it there.' },
      flip: { type: "boolean | 'auto'", values: ['auto'], description: 'Reverse the direction of curved text, so it reads upright at the bottom of a ring. flip="auto" does it only for an arc whose middle sits on the lower half, and follows the arc when it moves.' },
      'fit-range': { type: 'boolean', description: 'Squeeze curved text to the length of the arc.' },
      range: { type: "'auto'", values: ['auto'], description: 'Size the arc to its text. Consecutive range="auto" arcs follow each other.' },
    },
    cssProperties: [
      ...colors,
      ['--o-index', 'Zero-based index among arcs of the same kind. Placed arcs form a separate group.'],
      ['--o-count', 'Number of arcs in this group.'],
      ['--o-fraction', 'Position in the group from 0 to 1. A single arc has fraction 0.'],
      ['--o-color', 'Text color.'],
      ['--o-gap', 'Space between sibling arcs. Default 1; cascades from the ring or system.'],
      ['--o-max', 'Value that fills the range when there is no max attribute. Default 100; cascades from the ring or system.'],
      ['--o-ripple-color', 'Color of the .ripple wave. Default --o-fill.'],
      ['--o-ripple-duration', 'One wave of .ripple. Default 1.6s.'],
      ['--o-ripple-scale', 'How far a .ripple wave grows, from the center of the ring. Default 1.14.'],
    ],
  },
  {
    name: 'o-progress',
    className: 'OrbitProgress',
    description: 'A progress band over a background track. Directly in a ring it spans the range of that ring. Anywhere else it is a gauge in a box of its own, 5em wide unless you size it, with its content as the label. With aria-label, aria-labelledby or title it is a progress bar to screen readers.',
    attributes: {
      ...common,
      variant: { type: "'stroke'", values: ['stroke'], description: 'Draw open lines colored by --o-stroke and --o-back-stroke instead of filled bands.' },
    },
    cssProperties: [
      ...colors,
      ['--o-index', 'Zero-based index among progress bands on this ring.'],
      ['--o-count', 'Number of progress bands on this ring.'],
      ['--o-fraction', 'Position among progress bands from 0 to 1. A single band has fraction 0.'],
      ['--o-back-fill', 'Track color.'],
      ['--o-back-stroke', 'Track outline color.'],
      ['--o-back-stroke-width', 'Track outline width, unitless.'],
      ['--o-progress', 'Progress value; overrides the value attribute.'],
      ['--o-max', 'Value that fills the range when there is no max attribute. Default 100; cascades from the ring or system.'],
    ],
  },
];

export function customElementsManifest(version) {
  return {
    schemaVersion: '1.0.0',
    readme: '',
    modules: [{
      kind: 'javascript-module',
      path: 'dist/orbit.mjs',
      declarations: elements.map(element => ({
        kind: 'class',
        name: element.className,
        tagName: element.name,
        customElement: true,
        description: element.description,
        superclass: { name: 'HTMLElement' },
        attributes: Object.entries(element.attributes).map(([name, attribute]) => ({
          name,
          description: attribute.description,
          type: { text: attribute.type },
          ...(attribute.default ? { default: attribute.default } : {}),
        })),
        cssProperties: element.cssProperties.map(([name, description]) => ({ name, description })),
        events: [{ name: 'o-rendered', description: 'Fired after the element redraws. Bubbles and crosses shadow roots.' }],
      })),
      exports: elements.flatMap(element => [
        { kind: 'js', name: element.className, declaration: { name: element.className, module: 'dist/orbit.mjs' } },
        { kind: 'custom-element-definition', name: element.name, declaration: { name: element.className, module: 'dist/orbit.mjs' } },
      ]),
    }],
    package: { name: '@zumer/orbit', version },
  };
}

export function vscodeHtmlData() {
  return {
    version: 1.1,
    globalAttributes: [
      { name: 'o-repeat', description: 'Total number of scene points or ring elements (.vector, .satellite, .side or <o-arc>), including this one. Integer from 1 to 10000.' },
      { name: 'o-weight', description: 'Relative size of the gap after a .satellite or .vector. Positive number, default 1.' },
      { name: 'o-layout', description: 'Choose a layout for a container or lane. Space-separated scene layouts expose CSS transforms such as --o-cube and --o-sphere. The first is the resting shape.', values: layouts.map(name => ({ name })) },
      { name: 'o-columns', description: 'Positive number of columns for a grid. Defaults to the square root of the satellite count, rounded up.' },
      { name: 'o-transition', description: 'Animate changes in satellite position. Use a CSS duration such as 300ms or 1s. Default 500ms when present.' },
      { name: 'o-fit-gap', description: 'Minimum space in CSS pixels between items on a fit ring. Defaults to --o-fit-gap or 8px.' },
      { name: 'o-position', description: 'Cartesian x y or x y z in scene radii, positive right, down and toward the viewer.' },
      { name: 'o-reset', description: 'On a button, restore the camera with this ID. On a timed lane without a camera, go back to its start: the angle of its o-phase, or the o-progress it was written with.' },
      { name: 'o-toggle', description: 'On a button, toggle a boolean Orbit attribute, for example fleet:o-paused.' },
      { name: 'o-progress', description: 'Seek a timed lane from 0 to 1. Exposes progress without rotating the lane.' },
      { name: 'o-bind', description: 'Connect an input, select or button to its target. Use id:name, where the name is an o-* attribute (dial:o-layout), a --o-* property (gauge:--o-progress), or the value or max of an o-arc or o-progress (meter:value).' },

      { name: 'o-turns', description: 'Number of turns of a spiral or logarithmic layout, from 0 to 100. Default 2.' },
      { name: 'o-path-ratio', description: 'Starting radius of a spiral or logarithmic layout, or tube radius of a torus, as a fraction of the ring radius.' },
      { name: 'o-exponent', description: 'Superellipse exponent from 0.5 to 16. Use 1 for a diamond, 2 for a circle or 4 for a rounded square.' },
      { name: 'o-bezier', description: 'Four x,y pairs defining the start, two control points and end of a cubic Bézier curve.' },
      { name: 'o-at', description: 'Position this satellite at a fraction of the path or Bézier length, from 0 to 1. Other satellites keep their spacing.' },
      { name: 'o-path', description: 'SVG path data for a path layout. End with Z to close the curve.' },

      { name: 'o-gravity', description: 'Pull force-layout satellites toward the center. Range 0 to 20, default 1.' },
      { name: 'o-repel', description: 'Repulsion between satellites in a force layout. Range 0 to 20, default 1.' },
      { name: 'o-mass', description: 'Satellite mass in a force layout. Range 0.1 to 20, default 1.' },
      { name: 'o-attract', description: 'Connect this satellite by a spring to the sibling with this ID.' },
      { name: 'o-pin', description: 'Fix a satellite at x y in ring radii, for example 0 0 for the center. Leave empty to hold its starting position.' },

      { name: 'o-center', description: 'Center this .gravity-spot on the element with this ID.' },
      { name: 'o-aim', description: 'Aim this satellite or vector at the element with this ID.' },
      { name: 'o-anchor', values: [{ name: 'mid' }], description: 'Use mid with o-aim to point to the midpoint of an <o-arc>.' },
      { name: 'o-link', description: 'Draw a line between the centers of two elements. Supply two IDs separated by a space.' },
      { name: 'o-render', description: 'Paint the satellites and vectors of this ring on a canvas, instead of laying them out as boxes. The systems inside its satellites are painted too.', values: [{ name: 'canvas' }] },

      { name: 'o-period', description: 'Time for one turn at normal speed. Use ms, s, m or h. A bare number means seconds.' },
      { name: 'o-phase', description: 'Initial angle or phase offset of a timed ring. A bare number means degrees.' },
      { name: 'o-direction', description: 'Direction of motion for a timed ring. Default clockwise.', values: [{ name: 'cw' }, { name: 'ccw' }] },
      { name: 'o-speed', description: 'Speed multiplier for a timed ring. Negative values reverse motion. Default 1.' },
      { name: 'o-acceleration', description: 'Change in speed multiplier per second of active time. Default 0.' },
      { name: 'o-paused', description: 'Pause motion and acceleration. Remove the attribute to resume.', valueSet: 'v' },
      { name: 'o-sync', description: 'Follow the angle of the timed ring with this ID in the same document or shadow root.' },
      { name: 'o-ratio', description: 'Turns per turn of the driving ring. Use a signed number or a fraction such as 1/12. Default 1.' },
      { name: 'o-travel', description: 'The clock of this path, bezier, spiral, logarithmic or superellipse lane takes its satellites along the curve, once around for each turn, instead of turning the lane. With once they show only while they are on it.', values: [{ name: 'once' }], valueSet: 'v' },

      { name: 'o-camera', description: 'Rotate and scale the 3D projection of one .bigbang or compact scene. The value names what the visitor changes by hand: yaw, pitch and zoom, several of them, or none. Empty means all three. Each change fires an o-camera event.', valueSet: 'v', values: [{ name: 'yaw' }, { name: 'pitch' }, { name: 'zoom' }, { name: 'none' }] },
      { name: 'o-yaw', description: 'Initial camera rotation around the vertical axis: degrees as a bare number, or a CSS angle.' },
      { name: 'o-pitch', description: 'Initial camera tilt around the horizontal axis, from -89 to 89 degrees: a bare number, or a CSS angle.' },
      { name: 'o-zoom', description: 'Initial camera magnification, any positive number. By hand the visitor goes up to ten times closer or farther.' },
      { name: 'o-pan-x', description: 'Point the camera looks at, in radii of the universe: 0 is the center and 1 the right edge of orbit-12.' },
      { name: 'o-pan-y', description: 'Point the camera looks at, in radii of the universe: 0 is the center and 1 the bottom edge of orbit-12.' },
      { name: 'o-look', description: 'Keep the mark with this ID in the middle of the camera, also while it moves. With o-transition the camera travels to it.' },
      { name: 'o-perspective', description: 'Camera perspective distance in CSS pixels, from 1 to 100000.' },
      { name: 'data-depth', description: 'Depth steps behind the front plane for a layer, satellite or vector in .depth.', values: Array.from({ length: 9 }, (_, n) => ({ name: String(n) })) },
    ],
    tags: elements.map(element => ({
      name: element.name,
      description: element.description,
      attributes: Object.entries(element.attributes).map(([name, attribute]) => ({
        name,
        description: attribute.description + (attribute.default ? ` Default: ${attribute.default}.` : ''),
        ...(attribute.values ? { values: attribute.values.map(value => ({ name: value })) } : {}),
        ...(attribute.type === 'boolean' ? { valueSet: 'v' } : {}),
      })),
    })),
  };
}
