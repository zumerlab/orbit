// Thousands of round marks are thousands of orders for a canvas, and a phone
// sends each one to another process. Here they are written as pixels, and the
// canvas gets a single picture.
const FEW = 600; // up to here, the orders are cheaper than the picture
const WIDE = 12; // the largest radius in pixels
const PHASES = 4; // places inside a pixel where a mark can start, on each axis
const FINE = 4; // points of each pixel, on each axis, to tell how much of it a mark covers

/** Is every mark of this ring a plain disc? */
export const areDots = marks => marks.length > FEW &&
  marks.every(mark => !mark || mark.point && mark.fill && !mark.border && !mark.arc && !mark.text && !mark.inner && !mark.dx && !mark.dy);

// The canvas reads any CSS color. Take each one from it as bytes, once.
function tint(doc, marks) {
  const known = new Map(), fills = [...new Set(marks.map(mark => mark?.fill))].filter(Boolean);
  const canvas = doc.createElement('canvas');
  canvas.width = fills.length;
  canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  fills.forEach((fill, i) => {
    context.fillStyle = fill;
    context.fillRect(i, 0, 1, 1);
  });
  const { data } = context.getImageData(0, 0, fills.length, 1);
  fills.forEach((fill, i) => known.set(fill, i * 4));
  const colors = new Uint32Array(marks.length), alphas = new Float32Array(marks.length);
  marks.forEach((mark, i) => {
    if (!mark) return;
    const at = known.get(mark.fill);
    colors[i] = data[at] | data[at + 1] << 8 | data[at + 2] << 16;
    alphas[i] = data[at + 3] / 255 * mark.alpha;
  });
  return { colors, alphas };
}

// How much of each pixel a disc covers, for every place it can start at.
// Only the pixels it touches, as steps from its corner in a picture this wide.
export function stampFor(radius, width) {
  const reach = Math.ceil(radius), size = 2 * reach + 1, all = [];
  const spots = Array.from({ length: PHASES }, (_, i) => reach + (i + .5) / PHASES);
  for (const cy of spots) for (const cx of spots) {
    const steps = [], lights = [];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let inside = 0;
      for (let i = 0; i < FINE; i++) for (let j = 0; j < FINE; j++) {
        const u = x + (i + .5) / FINE - cx, v = y + (j + .5) / FINE - cy;
        // The edge is as soft as the points are apart.
        inside += Math.max(0, Math.min(1, (radius - Math.hypot(u, v)) * FINE + .5));
      }
      const light = Math.round(inside / FINE ** 2 * 255);
      if (!light) continue;
      steps.push(y * width + x);
      lights.push(light);
    }
    all.push({ steps: Int32Array.from(steps), lights: Uint8Array.from(lights) });
  }
  return { radius, reach, size, all };
}

function layerFor(surface, w, h) {
  let layer = surface.dots;
  if (layer?.canvas.width === w && layer.canvas.height === h) return layer;
  const canvas = surface.canvas.ownerDocument.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d'), image = context.createImageData(w, h);
  layer = surface.dots = { canvas, context, image, pixels: new Uint32Array(image.data.buffer), stamps: new Map(), top: 0, bottom: 0 };
  return layer;
}

/** One disc on the pixels, over what they have. */
export function press(pixels, w, h, stamp, sx, sy, color, alpha) {
  const px = Math.floor(sx), py = Math.floor(sy), { reach, size: side } = stamp;
  const { steps, lights } = stamp.all[((sy - py) * PHASES | 0) * PHASES + ((sx - px) * PHASES | 0)];
  const x0 = px - reach, y0 = py - reach, x1 = x0 + side, y1 = y0 + side;
  if (x1 <= 0 || y1 <= 0 || x0 >= w || y0 >= h) return;
  const whole = x0 >= 0 && y0 >= 0 && x1 <= w && y1 <= h;
  const corner = y0 * w + x0;
  for (let n = 0; n < steps.length; n++) {
    const step = steps[n];
    if (!whole) {
      const v = step / w | 0, u = x0 + step - v * w;
      if (u < 0 || u >= w || y0 + v < 0 || y0 + v >= h) continue;
    }
    const at = corner + step, under = pixels[at], own = lights[n] * alpha;
    if (own > 254.5) pixels[at] = color | 0xff000000;
    else if (!under) pixels[at] = color | own + .5 << 24;
    else {
      // One color over another, neither of them multiplied by its alpha.
      const rest = (under >>> 24) * (1 - own / 255), both = own + rest, part = own / both;
      const red = under & 255, green = under >>> 8 & 255, blue = under >>> 16 & 255;
      pixels[at] = red + ((color & 255) - red) * part + .5 | (green + ((color >>> 8 & 255) - green) * part + .5) << 8 |
        (blue + ((color >>> 16 & 255) - blue) * part + .5) << 16 | both + .5 << 24;
    }
  }
}

/** Paint the marks as one picture. False when there are few in view, or when they are large. */
export function drawDots(context, surface, record, { a, b, c, d, e, f, size, scale, w, h, opacity }) {
  const { marks, x, y, order, places } = record;
  const { length } = marks, seen = record.seen ??= new Uint32Array(length), cx = w / 2, cy = h / 2, s = size * scale;
  let count = 0;
  for (let k = 0; k < length; k++) {
    const i = order ? order[k] : k, mark = marks[i];
    if (!mark || places?.[i] === null) continue;
    const radius = mark.w / 2 * s, sx = cx + (a * x[i] + c * y[i] + e) * scale, sy = cy + (b * x[i] + d * y[i] + f) * scale;
    if (sx + radius < 0 || sx - radius > w || sy + radius < 0 || sy - radius > h) continue;
    if (radius > WIDE) return false;
    seen[count++] = i;
  }
  if (count <= FEW) return false;

  const { colors, alphas } = record.tints ??= tint(surface.canvas.ownerDocument, marks);
  const layer = layerFor(surface, w, h), { pixels, stamps } = layer;
  pixels.fill(0, layer.top * w, layer.bottom * w);
  let left = w, right = 0, top = h, bottom = 0;
  // While the camera moves, every frame has a size of its own.
  if (stamps.size > 64) stamps.clear();
  let stamp = null;
  for (let k = 0; k < count; k++) {
    const i = seen[k], radius = marks[i].w / 2 * s;
    if (stamp?.radius !== radius) {
      stamp = stamps.get(radius);
      if (!stamp) stamps.set(radius, stamp = stampFor(radius, w));
    }
    const sx = cx + (a * x[i] + c * y[i] + e) * scale, sy = cy + (b * x[i] + d * y[i] + f) * scale;
    press(pixels, w, h, stamp, sx, sy, colors[i], alphas[i]);
    const { reach } = stamp;
    if (sx - reach < left) left = Math.floor(sx) - reach;
    if (sx + reach + 1 > right) right = Math.floor(sx) + reach + 1;
    if (sy - reach < top) top = Math.floor(sy) - reach;
    if (sy + reach + 1 > bottom) bottom = Math.floor(sy) + reach + 1;
  }
  left = Math.max(0, left);
  top = Math.max(0, top);
  right = Math.min(w, right);
  bottom = Math.min(h, bottom);
  layer.top = Math.min(top, bottom);
  layer.bottom = bottom;
  const wide = right - left, high = bottom - top;
  if (wide <= 0 || high <= 0) return true;
  layer.context.putImageData(layer.image, 0, 0, left, top, wide, high);
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalAlpha = opacity;
  context.drawImage(layer.canvas, left, top, wide, high, left, top, wide, high);
  context.globalAlpha = 1;
  return true;
}
