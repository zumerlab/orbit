/** Ending of an arc or progress band. */
export type OrbitShape =
  | 'none'
  | 'rounded'
  | 'circle'
  | 'circle-a'
  | 'circle-b'
  | 'bullet'
  | 'arrow'
  | 'slash'
  | 'backslash'
  | 'zigzag';

type Numeric = number | `${number}`;
type BooleanAttribute = boolean | '' | undefined;

/** Attributes of `<o-arc>`. */
export interface OrbitArcAttributes {
  /** Share of the ring's range, relative to `max`. Without it, sibling arcs split the range equally. */
  value?: Numeric;
  /** Value that fills the whole range. Default `--o-max` of the ring or system, else `100`. */
  max?: Numeric;
  /**
   * Where the arc begins, on the same scale as `value` (0 is the start of the range).
   * A placed arc takes no slot and moves no other arc, so it can sit over a ring that already has arcs.
   */
  start?: Numeric;
  /** Number of arcs including this one. Omit value and start for equal segments. */
  'o-repeat'?: Numeric;
  shape?: OrbitShape;
  /**
   * Where curved text sits on the arc. Default `middle`.
   * With `range="auto"`, an explicit value also anchors the arc at its angle:
   * `middle` centers it there, `end` ends it there.
   */
  'text-anchor'?: 'start' | 'middle' | 'end';
  /**
   * Reverse the direction of curved text, so it reads upright at the bottom of a ring.
   * `auto` does it only for an arc whose middle sits on the lower half.
   */
  flip?: BooleanAttribute | 'auto';
  /** Squeeze curved text to the length of the arc. */
  'fit-range'?: BooleanAttribute;
  /** Size the arc to its text. Consecutive `range="auto"` arcs follow each other. */
  range?: 'auto';
  /** Let the band receive pointer events, even where it is transparent. Arcs are decorative by default. */
  interactive?: BooleanAttribute;
  /** Extra touch area in px on each side of an interactive band. */
  'hit-width'?: Numeric;
}

/**
 * Attributes of `<o-progress>`. Directly in a ring it is the band of that ring. Anywhere else
 * it is a gauge in a box of its own, 5em wide unless you size it, with its content as the label.
 * With `aria-label`, `aria-labelledby` or `title` it is a progress bar to screen readers.
 */
export interface OrbitProgressAttributes {
  /** Progress relative to `max`. `--o-progress` overrides it. */
  value?: Numeric;
  /** Value that fills the whole range. Default `--o-max` of the ring or system, else `100`. */
  max?: Numeric;
  shape?: OrbitShape;
  /** `stroke` draws open lines colored by `--o-stroke` and `--o-back-stroke`. */
  variant?: 'stroke';
  /** Let the whole track receive pointer events, whatever its colors. Progress is decorative by default. */
  interactive?: BooleanAttribute;
  /** Extra touch area in px on each side of an interactive track. */
  'hit-width'?: Numeric;
}

export declare class OrbitArc extends HTMLElement {
  /** Mirrors the `value` attribute; null when it is not set. Setting it redraws. */
  value: number | null;
  /** Mirrors the `max` attribute (default 100). Setting it redraws. */
  max: number;
  /** Redraw now. The runtime calls this when the arc or its layout changes. */
  update(): void;
}

export declare class OrbitProgress extends HTMLElement {
  /** Mirrors the `value` attribute; null when it is not set. Setting it redraws. */
  value: number | null;
  /** Mirrors the `max` attribute (default 100). Setting it redraws. */
  max: number;
  /**
   * Redraw now. The runtime calls this when the progress or its layout changes.
   * It also writes `--o-value-angle` on its ring, where a `.satellite.at-value` sits and a
   * `.vector.at-value` points.
   */
  update(): void;
}

/** A point in CSS pixels, relative to the center of an Orbit ring. */
export interface OrbitPoint {
  x: number;
  y: number;
}
export interface OrbitPolarPoint extends OrbitPoint {
  angle: number;
  /** Distance in the XY plane, in CSS pixels. */
  radius: number;
}
export interface OrbitPosition extends OrbitPolarPoint {
  /** Depth along the ring's own Z axis. Positive points toward the viewer. */
  z: number;
}
export type OrbitClientPoint = Pick<MouseEvent, 'clientX' | 'clientY'>;
/** Snapshot of one plane. Measure again after scrolling or moving the camera. */
export interface OrbitPlane {
  readonly pointer: (event: OrbitClientPoint) => OrbitPolarPoint | null;
  readonly project: (point: OrbitPoint) => OrbitClientPoint | null;
}
export interface OrbitCameraState {
  /** Rotation about the Y axis in degrees. */
  yaw: number;
  /** Rotation about the X axis in degrees. */
  pitch: number;
  zoom: number;
  /** Distance to the viewer in CSS pixels. */
  perspective: number;
  /** The point the camera looks at, in radii of the universe: 0 is its center and 1 the edge of orbit-12. */
  panX?: number;
  panY?: number;
  panZ?: number;
}
export interface OrbitCameraOptions extends Partial<OrbitCameraState> {
  /**
   * What the visitor changes by hand, as in the `o-camera` attribute: `"yaw"`, `"pitch"`
   * and `"zoom"`, several of them separated by spaces, or `"none"`. `true` (default) is
   * all three and `false` adds no pointer or keyboard control.
   */
  interactive?: boolean | string;
  onChange?: (state: OrbitCameraState) => void;
}
export interface OrbitCamera {
  readonly state: OrbitCameraState;
  set(changes: Partial<OrbitCameraState>): void;
  reset(): void;
  destroy(): void;
}

export interface OrbitApi {
  /**
   * Measure from the center of the element's bounding box in CSS pixels.
   * The angle runs clockwise from the top in [0, 360), with 0 at the center.
   * Positive x points right and positive y points down.
   */
  pointer(element: Element, event: OrbitClientPoint): OrbitPolarPoint;
  /** Intersect the pointer with a local plane. Edge-on planes return null. */
  pointer(element: HTMLElement, event: OrbitClientPoint, options: { space: 'local'; z?: number }): OrbitPolarPoint | null;
  /** Read the translation of a satellite or vector in its own ring. */
  position(mark: Element): OrbitPosition | null;
  /** Project a point from local coordinates to the viewport. */
  project(element: HTMLElement, point: OrbitPoint & { z?: number }): OrbitClientPoint | null;
  plane(element: HTMLElement, z?: number): OrbitPlane | null;
  /**
   * Rotate and zoom a .bigbang with a direct .gravity-spot.depth child.
   * Each change of the view fires a bubbling `o-camera` event on it, with the state in `detail`.
   */
  camera(bigbang: HTMLElement, options?: OrbitCameraOptions): OrbitCamera;
  /** Shortest signed turn in degrees, in [-180, 180). */
  angleDelta(from: number, to: number): number;
  /** Interpolate along the shortest turn, without wrapping the result at 360°. */
  lerpAngle(from: number, to: number, t: number): number;
  /** Expand repeated elements in the given subtree. Defaults to the document. */
  repeat(root?: ParentNode): void;
  /** Update layouts now, after changes Orbit cannot observe (for example CSSOM edits). Defaults to the document. */
  refresh(root?: Element | Document | ShadowRoot): void;
  /**
   * Resolves when pending layouts of `root` (default: the document) are drawn.
   * Each `<o-arc>` and `<o-progress>` also fires a bubbling `o-rendered` event after it redraws.
   */
  ready(root?: Element | Document | ShadowRoot): Promise<void>;
  /**
   * Scale systems that set a fixed px `--o-force` with a container's width (500px = 1).
   * Not needed for the default `--o-force`, which follows its `.bigbang`.
   * Returns a function that stops observing.
   */
  resize(target: string | Element): () => void;
}

export declare const Orbit: OrbitApi;

/**
 * Define `<o-arc>` and `<o-progress>` and register Orbit's custom properties
 * (`@property` in a stylesheet inside a shadow root registers nothing).
 * Runs on import; repeated calls are safe.
 */
export declare function registerOrbit(): void;

declare global {
  interface HTMLElementTagNameMap {
    'o-arc': OrbitArc;
    'o-progress': OrbitProgress;
  }
  interface Window {
    Orbit: OrbitApi;
  }
  interface HTMLElementEventMap {
    'o-rendered': Event;
    'o-tick': CustomEvent<{ progress: number; seconds: number; duration: number }>;
    /** A camera changed its view. Fired on its universe; it bubbles. */
    'o-camera': CustomEvent<OrbitCameraState>;
  }
}
