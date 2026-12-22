/*
* orbit
* v.3.8.0
* Author Juan Martin Muda - Zumerlab
* License MIT
*/
(() => {
  // src/js/orbit-dom.js
  function orbitNumber(element) {
    for (const token of element.classList || []) {
      if (/^orbit-\d+$/.test(token)) return Number(token.slice(6));
    }
    return element.classList?.contains("orbit") ? null : void 0;
  }
  var HIDDEN = '[hidden]:not([hidden="until-found" i])';
  var WARNED = Symbol.for("zumer.orbit.warned.v1");
  function warnOnce(element, key, message) {
    const seen = element[WARNED] || (element[WARNED] = /* @__PURE__ */ new Set());
    if (seen.has(key)) return;
    seen.add(key);
    console.warn(`[orbit] ${message}`);
  }
  function composedClosest(element, selector) {
    for (let current = element; current; current = current.parentElement || current.getRootNode?.().host) {
      if (current.matches?.(selector)) return current;
    }
    return null;
  }
  var SVG = "http://www.w3.org/2000/svg";
  function svgElement(doc, name2, attributes2 = {}, children = []) {
    const element = doc.createElementNS(SVG, name2);
    for (const key of Object.keys(attributes2)) element.setAttribute(key, attributes2[key]);
    element.append(...children);
    return element;
  }
  var SHEETS = /* @__PURE__ */ new WeakMap();
  function adoptStyles(root, css) {
    const doc = root.ownerDocument;
    try {
      let known = SHEETS.get(doc);
      if (!known) SHEETS.set(doc, known = /* @__PURE__ */ new Map());
      let sheet = known.get(css);
      if (!sheet) {
        sheet = new doc.defaultView.CSSStyleSheet();
        sheet.replaceSync(css);
        known.set(css, sheet);
      }
      if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [sheet, ...root.adoptedStyleSheets];
      root.querySelector("style[data-orbit-styles]")?.remove();
      return;
    } catch (error) {
    }
    if (root.querySelector("style[data-orbit-styles]")) return;
    const style = doc.createElement("style");
    style.setAttribute("data-orbit-styles", "");
    style.textContent = css;
    root.prepend(style);
  }

  // src/js/orbit-properties.js
  var ORBIT_PROPERTIES = [
    { name: "--o-dir-x", syntax: "<number>", inherits: true, initialValue: "0" },
    { name: "--o-dir-y", syntax: "<number>", inherits: true, initialValue: "0" },
    { name: "--o-value-angle", syntax: "<angle>", inherits: true, initialValue: "0deg" },
    { name: "--o-ellipse-x", syntax: "<number>", inherits: true, initialValue: "1" },
    { name: "--o-ellipse-y", syntax: "<number>", inherits: true, initialValue: "1" },
    ...["view-x", "view-y", "view-z", "sphere-x", "sphere-y", "sphere-z", "view-depth"].map((key) => ({
      name: "--o-" + key,
      syntax: "<number>",
      inherits: true,
      initialValue: key === "view-z" ? "1" : "0"
    }))
  ];
  var REGISTERED = Symbol.for("zumer.orbit.properties.v1");
  function registerProperties(view = globalThis) {
    const css = view?.CSS;
    if (!css?.registerProperty || view[REGISTERED]) return;
    Object.defineProperty(view, REGISTERED, { value: true, configurable: true });
    for (const property of ORBIT_PROPERTIES) {
      try {
        css.registerProperty(property);
      } catch (e) {
      }
    }
  }

  // src/js/orbit-hints.js
  var CLOCK = ["o-speed", "o-acceleration", "o-phase", "o-paused", "o-ratio", "o-direction", "o-progress"];
  var CAMERA = ["o-yaw", "o-pitch", "o-zoom", "o-pan-x", "o-pan-y", "o-look", "o-perspective"];
  var SHAPE = {
    "o-turns": "spiral",
    "o-path-ratio": "spiral",
    "o-exponent": "superellipse",
    "o-path": "path",
    "o-bezier": "bezier",
    "o-columns": "grid",
    "o-gravity": "force",
    "o-repel": "force",
    "o-fit-gap": "fit"
  };
  var MARK = { "o-at": "path", "o-mass": "force", "o-pin": "force", "o-attract": "force", "o-position": "cartesian" };
  var REFERENCE = { "o-aim": 1, "o-center": 1, "o-attract": 1, "o-link": 2 };
  var KNOWN = [
    ...CLOCK,
    ...CAMERA,
    ...Object.keys(SHAPE),
    ...Object.keys(MARK),
    ...Object.keys(REFERENCE),
    "o-period",
    "o-sync",
    "o-travel",
    "o-layout",
    "o-render",
    "o-transition",
    "o-camera",
    "o-repeat",
    "o-weight",
    "o-anchor",
    "o-bind",
    "o-toggle",
    "o-reset"
  ];
  var ANGLES = ["--o-from", "--o-range"];
  var LENGTHS = ["--o-force", "--o-alignment"];
  var NUMBERS = ["--o-size-ratio", "--o-ellipse-x", "--o-ellipse-y", "--o-fit-range", "--o-direction", "--o-gap", "--o-max", "--o-progress", "--o-zoom-grow"];
  var PROPERTIES = [
    ...ANGLES,
    ...LENGTHS,
    ...NUMBERS,
    "--o-track",
    "--o-track-width",
    "--o-trail",
    "--o-trail-width",
    "--o-fill",
    "--o-stroke",
    "--o-stroke-width",
    "--o-back-fill",
    "--o-back-stroke",
    "--o-color",
    "--o-z",
    "--o-angle",
    "--o-offset",
    "--o-tilt-x",
    "--o-tilt-y",
    "--o-tilt-z",
    "--o-transform-custom",
    "--o-fit-gap",
    "--o-scene-radius"
  ];
  var OWN = ["--o-force", "--o-from", "--o-range", "--o-size-ratio", "--o-gap", "--o-max", "--o-direction", "--o-fit-range", "--o-ellipse-x", "--o-ellipse-y"];
  var LINES = ["--o-track", "--o-track-width", "--o-zoom-grow"];
  var WRITES = /--o-(?!layout-)/;
  var NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
  function isTypo(a, b) {
    let from = 0, to = 0;
    while (from < a.length && a[from] === b[from]) from++;
    while (to < Math.min(a.length, b.length) - from && a.at(-1 - to) === b.at(-1 - to)) to++;
    const left = a.slice(from, a.length - to), right = b.slice(from, b.length - to);
    return Math.max(left.length, right.length) === 1 || left.length === 2 && left === right[1] + right[0];
  }
  var meant = (name2, list) => list.includes(name2) ? null : list.find((known) => isTypo(name2, known));
  var name = (element) => `<${element.localName}${[...element.classList].slice(0, 3).map((token) => " ." + token).join("")}>`;
  function attributes(state, element) {
    let names = element.getAttributeNames();
    if (!names.some((key) => key.startsWith("o-"))) return;
    names = names.filter((key) => key.startsWith("o-"));
    const has = (key) => element.hasAttribute(key), parent = element.parentElement;
    const said = /* @__PURE__ */ new Set();
    const say = (key, text) => {
      said.add(key);
      warnOnce(element, "hint:" + key, `${key} on ${name(element)} does nothing: ${text}`);
    };
    const ring = state.rings.has(element), item = state.rings.has(parent);
    const universe = element.matches(".bigbang, [data-orbit-scene]");
    for (const key of names) {
      if (!KNOWN.includes(key)) {
        const near = meant(key, KNOWN);
        if (near) say(key, `did you mean ${near}?`);
        else if (PROPERTIES.includes("--" + key)) say(key, `it is a CSS property. Write style="--${key}: ${element.getAttribute(key) || "\u2026"}${ANGLES.includes("--" + key) && NUMBER.test(element.getAttribute(key)) ? "deg" : ""}".`);
      } else if (CLOCK.includes(key) || ["o-period", "o-sync", "o-travel"].includes(key)) {
        if (!ring) say(key, "a clock goes on a ring, such as .orbit-8, and takes everything on it.");
        else if (CLOCK.includes(key) && !has("o-period") && !has("o-sync")) say(key, 'the ring has no clock. Add o-period="10s", or o-sync with the ID of a ring that has one.');
      } else if (CAMERA.includes(key)) {
        if (!universe) say(key, "the camera goes on the .bigbang, with o-camera.");
        else if (!has("o-camera")) say(key, 'it needs o-camera on the same element. With o-camera="none" the visitor cannot move the view by hand.');
      } else if (key === "o-camera") {
        if (!universe) say(key, "the camera goes on the .bigbang.");
      } else if (SHAPE[key]) {
        if (!ring) say(key, "it goes on a ring, such as .orbit-8.");
        else if (!has("o-layout") && !element.matches(".auto-fit")) say(key, `it needs o-layout="${SHAPE[key]}" on the same ring.`);
      } else if (MARK[key]) {
        if (!item) say(key, `it goes on a .satellite of a ring with o-layout="${MARK[key]}".`);
        else if (!parent.hasAttribute("o-layout")) say(key, `its ring needs o-layout="${MARK[key]}".`);
      } else if (key === "o-render") {
        if (!ring && !element.matches(".bigbang")) say(key, "it goes on a ring, such as .orbit-8, or on the .bigbang for all of its rings.");
        else if (element.getAttribute(key).trim() !== "canvas") say(key, 'its value is canvas. Write o-render="canvas".');
      } else if (key === "o-layout") {
        if (!ring && element.matches(".gravity-spot, .bigbang")) say(key, "the layout goes on a ring inside it, such as .orbit-8.");
      } else if (key === "o-weight") {
        if (ring && !item) say(key, "it goes on each .satellite or .vector, and is the gap after it.");
      } else if (key === "o-anchor") {
        if (!has("o-aim")) say(key, "it needs o-aim on the same element, with the ID of an <o-arc>.");
      } else if (key === "o-aim") {
        if (!element.matches(".satellite, .vector")) say(key, "it goes on a .satellite or a .vector.");
      } else if (key === "o-center") {
        if (!element.matches(".gravity-spot")) say(key, "it goes on a .gravity-spot.");
      } else if (key === "o-transition") {
        if (ring && !/^\s*(?:(?:\d*\.)?\d+m?s\s*)?$/.test(element.getAttribute(key))) warnOnce(element, "hint:" + key, `o-transition="${element.getAttribute(key)}" needs a time such as 400ms. Using 500ms.`);
        else if (element.matches(".bigbang") && !has("o-camera")) say(key, "on a .bigbang it eases the camera, and there is no o-camera.");
      }
      if (REFERENCE[key] && !said.has(key)) references(state, element, key);
    }
  }
  function references(state, element, key) {
    const ids = element.getAttribute(key).trim().split(/\s+/).filter(Boolean);
    if (ids.length !== REFERENCE[key]) {
      warnOnce(element, "hint-id:" + key, `${key}="${element.getAttribute(key)}" needs ${REFERENCE[key] === 2 ? "two IDs, separated by a space" : "one ID"}.`);
      return;
    }
    const missing = ids.find((id) => !state.scope.getElementById(id.replace(/^#/, "")));
    if (missing) warnOnce(element, "hint-id:" + key, `${key}="${element.getAttribute(key)}": there is no element with the ID ${missing.replace(/^#/, "")} yet.`);
  }
  function properties(element, above, mark2) {
    const view = element.ownerDocument.defaultView, styles3 = mark2 ? null : view.getComputedStyle(element), outer = above && view.getComputedStyle(above);
    const read2 = (key) => {
      const own = element.style.getPropertyValue(key).trim();
      if (own || !styles3) return own;
      const value = styles3.getPropertyValue(key).trim();
      return outer && outer.getPropertyValue(key).trim() === value ? "" : value;
    };
    const say = (key, text) => warnOnce(element, "hint:" + key, `${key}: ${read2(key)} on ${name(element)} ${text}`);
    for (const key of ANGLES) if (NUMBER.test(read2(key))) say(key, `needs a unit: ${key}: ${read2(key)}deg.`);
    for (const key of LENGTHS) {
      const value = read2(key);
      if (NUMBER.test(value)) say(key, `needs a unit: ${key}: ${value}px.`);
      else if (key === "--o-force" && /^[\d.]+%$/.test(value)) say(key, `cannot be a percentage. Use a length, or a part of the universe: ${key}: ${parseFloat(value)}cqmin.`);
    }
    for (const key of NUMBERS) {
      const value = read2(key);
      if (/^[+-]?[\d.]+(?:%|[a-z]+)$/i.test(value) || /^(?:c?cw|true|false|reverse)$/.test(value)) say(key, `needs a number without a unit${key === "--o-direction" ? ": 1 or -1" : ""}.`);
    }
    for (const key of element.style) if (key.startsWith("--o-") && !key.startsWith("--o-layout-")) {
      const near = meant(key, PROPERTIES);
      if (near) say(key, `does nothing: did you mean ${near}?`);
    }
  }
  function misplaced(element, keys, text) {
    for (const key of keys) if (element.style.getPropertyValue(key)) warnOnce(element, "hint:" + key, `${key} on ${name(element)} does nothing: ${text}`);
  }
  function scales(element) {
    for (const token of element.classList) {
      const [, scale, degrees2] = token.match(/^(range|from|angle)-(\d+(?:\.\d+)?)$/) || [];
      if (scale && (degrees2 > 360 || degrees2 % 1)) {
        warnOnce(element, "class:" + token, `.${token} on ${name(element)} ${scale === "angle" ? "does not place it" : "does nothing"}: ${scale}-N goes from 0 to 360` + (scale === "angle" ? "." : `, in whole degrees. For another angle, write style="--o-${scale}: ${degrees2}deg".`));
      }
    }
  }
  function trails(ring) {
    if (!ring.style.getPropertyValue("--o-trail") || ring.matches("[o-period], [o-sync]") || ring.querySelector("[o-period], [o-sync]")) return;
    warnOnce(ring, "hint:--o-trail", `--o-trail on ${name(ring)} does nothing: a trail is where the clock brings a mark from. Add o-period="10s".`);
  }
  function unplaced(ring) {
    if (ring.hasAttribute("data-orbit-scene")) return;
    const children = [...ring.children].filter((child) => !child.matches("[data-orbit-measure], [o-link], script, style, template"));
    if (!children.length || children.some((child) => child.matches(".satellite, .vector, .side, o-arc, o-progress") || orbitNumber(child) !== void 0)) return;
    warnOnce(children[0], "ring-child", `Nothing on ${name(ring)} is placed: a ring holds .satellite, .vector, .side, <o-arc> and <o-progress>, and it has ${name(children[0])}. ` + (children[0].localName === "button" || children[0].localName === "a" ? `Add the class: <${children[0].localName} class="satellite">.` : 'Wrap it: <div class="satellite">\u2026</div>.'));
  }
  function hint(state, fresh) {
    const around2 = /* @__PURE__ */ new Set();
    for (const ring of fresh) {
      attributes(state, ring);
      trails(ring);
      scales(ring);
      unplaced(ring);
      const spot = ring.parentElement, box = spot?.closest(".bigbang");
      if (spot?.matches(".gravity-spot") && !around2.has(spot)) {
        around2.add(spot);
        attributes(state, spot);
        properties(spot, null);
      }
      properties(ring, spot);
      if (box && !around2.has(box)) {
        around2.add(box);
        attributes(state, box);
        if (!box.matches(".gravity-spot")) misplaced(box, OWN, "every .gravity-spot starts over. Write it there.");
      }
      for (const mark2 of ring.children) if (!mark2.hasAttribute("data-orbit-copy")) {
        attributes(state, mark2);
        if (WRITES.test(mark2.getAttribute("style"))) {
          properties(mark2, null, true);
          if (!mark2.querySelector(".gravity-spot")) misplaced(mark2, LINES, "it goes on the ring.");
        }
        if (mark2.classList.length > 1) scales(mark2);
      }
    }
  }
  function hintOutside(state) {
    for (const flow2 of state.flows) {
      attributes(state, flow2);
      for (const key of ["--o-track", "--o-trail"]) if (flow2.style.getPropertyValue(key)) warnOnce(flow2, "hint:" + key, `${key} on ${name(flow2)} does nothing: it draws on the rings of a .gravity-spot, such as .orbit-8.`);
    }
    if (state.doc.readyState === "loading") return;
    for (const child of state.scope.querySelectorAll('.bigbang:not(.gravity-spot) > :is(.orbit, [class*="orbit-"]), .gravity-spot > .satellite')) {
      if (child.matches(".satellite") && child.parentElement.matches(".gravity-spot")) {
        warnOnce(child, "spot-child", `${name(child)} is in a .gravity-spot but not on a ring, so nothing places it. Put it on one: <div class="orbit-6">\u2026</div>.`);
      } else if (orbitNumber(child) !== void 0 && !child.matches(".gravity-spot")) {
        warnOnce(child, "hint:spot", `${name(child)} is straight in a .bigbang, so it is not a ring yet. Put a <div class="gravity-spot"> between them.`);
      }
    }
    for (const line2 of state.scope.querySelectorAll("[o-link]")) references(state, line2, "o-link");
    for (const node of state.scope.querySelectorAll("[o-bind]:not(button, input, select), :is([o-toggle], [o-reset]):not(button)")) {
      const key = ["o-bind", "o-toggle", "o-reset"].find((known) => node.hasAttribute(known));
      warnOnce(node, "hint:" + key, `${key} on ${name(node)} does nothing: it goes on a <button>${key === "o-bind" ? ", an <input> or a <select>" : ""}.`);
    }
  }

  // src/js/orbit-travel.js
  var AWAY = "data-orbit-away";
  var TURN = 2 * Math.PI;
  var SIZES = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
  var PARAMETERS = ["o-layout", "o-path", "o-bezier", "o-turns", "o-path-ratio", "o-exponent"];
  var lanes = /* @__PURE__ */ new WeakMap();
  function line(x, y, tx, ty) {
    const length = Math.hypot(tx - x, ty - y);
    const at = (s) => [x + (tx - x) * s / length, y + (ty - y) * s / length];
    return { length, at, trace: (pen, from, to) => pen.line(at(from), at(to)) };
  }
  function measured(point) {
    const steps = 128, lengths = new Float64Array(steps + 1);
    let last = point(0);
    for (let i = 1; i <= steps; i++) {
      const next = point(i / steps);
      lengths[i] = lengths[i - 1] + Math.hypot(next[0] - last[0], next[1] - last[1]);
      last = next;
    }
    const part = (s) => {
      let low = 0, high = steps;
      while (high - low > 1) {
        const middle = low + high >> 1;
        if (lengths[middle] <= s) low = middle;
        else high = middle;
      }
      return (low + Math.min(1, (s - lengths[low]) / (lengths[high] - lengths[low] || 1))) / steps;
    };
    return { length: lengths[steps], part };
  }
  function arc(cx, cy, radius, start, sweep) {
    const length = radius * Math.abs(sweep), angle = (s) => start + sweep * s / length;
    return {
      length,
      at: (s) => [cx + radius * Math.cos(angle(s)), cy + radius * Math.sin(angle(s))],
      trace: (pen, from, to) => pen.arc(cx, cy, radius, angle(from), angle(to))
    };
  }
  function quarter(from, to) {
    const reach = 4 / 3 * Math.tan((to - from) / 4), [c, s, C, S] = [Math.cos(from), Math.sin(from), Math.cos(to), Math.sin(to)];
    return [[c, s], [c - reach * s, s + reach * c], [C + reach * S, S - reach * C], [C, S]];
  }
  var quarters = (from, to) => {
    const count = Math.max(1, Math.ceil(Math.abs(to - from) / (TURN / 8) - 1e-9)), step = (to - from) / count;
    return Array.from({ length: count }, (_, i) => quarter(from + step * i, from + step * (i + 1)));
  };
  function cubic(points) {
    const mix = (a, b, c) => [0, 1].map((axis) => {
      let row = points.map((point) => point[axis]);
      for (const t of [a, b, c]) row = row.slice(1).map((value, i) => row[i] + (value - row[i]) * t);
      return row[0];
    });
    const { length, part } = measured((t) => mix(t, t, t));
    return {
      length,
      at: (s) => {
        const t = part(s);
        return mix(t, t, t);
      },
      trace: (pen, from, to) => {
        const a = part(from), b = part(to);
        pen.curve(mix(a, a, a), mix(a, a, b), mix(a, b, b), mix(b, b, b));
      }
    };
  }
  function arcBetween(x, y, [rx, ry, degrees2, large, clockwise, tx, ty]) {
    rx = Math.abs(rx);
    ry = Math.abs(ry);
    if (!rx || !ry) return [line(x, y, tx, ty)];
    if (x === tx && y === ty) return [];
    const tilt = degrees2 * Math.PI / 180, cos = Math.cos(tilt), sin = Math.sin(tilt);
    const dx = (x - tx) / 2, dy = (y - ty) / 2;
    const u = cos * dx + sin * dy, v = cos * dy - sin * dx;
    const grow = Math.sqrt(Math.max(1, (u / rx) ** 2 + (v / ry) ** 2));
    rx *= grow;
    ry *= grow;
    const far = (rx * v) ** 2 + (ry * u) ** 2;
    const side = (large === clockwise ? -1 : 1) * Math.sqrt(Math.max(0, (rx * ry) ** 2 / far - 1));
    const cu = side * rx * v / ry, cv = -side * ry * u / rx;
    const start = Math.atan2((v - cv) / ry, (u - cu) / rx), end = Math.atan2((-v - cv) / ry, (-u - cu) / rx);
    let sweep = (end - start) % TURN;
    if (clockwise && sweep < 0) sweep += TURN;
    if (!clockwise && sweep > 0) sweep -= TURN;
    const cx = cos * cu - sin * cv + (x + tx) / 2, cy = sin * cu + cos * cv + (y + ty) / 2;
    if (rx === ry) return [arc(cx, cy, rx, start + tilt, sweep)];
    return quarters(start, start + sweep).map((points) => cubic(points.map(([u2, v2]) => [cx + rx * u2 * cos - ry * v2 * sin, cy + rx * u2 * sin + ry * v2 * cos])));
  }
  function commands(d) {
    const patterns = { letter: /[\s,]*([a-z])/iy, number: /[\s,]*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/iy, flag: /[\s,]*([01])/y };
    const list = [];
    let place4 = 0, name2 = "";
    const take = (kind) => {
      const pattern = patterns[kind];
      pattern.lastIndex = place4;
      const match = pattern.exec(d);
      if (match) place4 = pattern.lastIndex;
      return match?.[1];
    };
    for (; ; ) {
      const letter = take("letter");
      if (letter) name2 = letter;
      else if (!name2 || name2.toLowerCase() === "z") return list;
      const values = [];
      for (let i = 0; i < SIZES[name2.toLowerCase()]; i++) {
        const value = take(name2.toLowerCase() === "a" && (i === 3 || i === 4) ? "flag" : "number");
        if (value === void 0) return list;
        values.push(Number(value));
      }
      list.push([name2, values]);
      if (name2 === "M") name2 = "L";
      if (name2 === "m") name2 = "l";
    }
  }
  function* walk(d) {
    let x = 0, y = 0, x0 = 0, y0 = 0, hx = 0, hy = 0, last = "";
    for (const [name2, values] of commands(d)) {
      const kind = name2.toLowerCase(), own = name2 === kind;
      const v = own ? values.map((value, i) => kind === "a" && i < 5 ? value : value + (kind === "v" || (kind === "a" ? i === 6 : kind !== "h" && i % 2) ? y : x)) : values;
      const [tx, ty] = kind === "z" ? [x0, y0] : kind === "h" ? [v[0], y] : kind === "v" ? [x, v[0]] : v.slice(-2);
      if (kind === "m") [x0, y0] = [tx, ty];
      else if (kind === "a") yield ["a", [x, y], [tx, ty], v];
      else if ("csqt".includes(kind)) {
        const mirrored = (kind === "s" ? /[cs]/ : /[qt]/).test(last) ? [2 * x - hx, 2 * y - hy] : [x, y];
        const first = kind === "s" || kind === "t" ? mirrored : [v[0], v[1]];
        const second = kind === "c" ? [v[2], v[3]] : kind === "s" ? [v[0], v[1]] : first;
        [hx, hy] = second;
        const quadratic = kind === "q" || kind === "t";
        const near = (point, end) => quadratic ? [end[0] + (point[0] - end[0]) * 2 / 3, end[1] + (point[1] - end[1]) * 2 / 3] : point;
        yield ["c", [x, y], [tx, ty], [[x, y], near(first, [x, y]), near(second, [tx, ty]), [tx, ty]]];
      } else yield ["l", [x, y], [tx, ty]];
      [x, y, last] = [tx, ty, kind];
    }
  }
  var build = ([kind, from, to, values]) => kind === "a" ? arcBetween(...from, values) : [kind === "c" ? cubic(values) : line(...from, ...to)];
  function fromPath(d) {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    const pieces = [...walk(d)];
    for (const { length, at } of pieces.flatMap(build)) {
      if (!length) continue;
      for (let i = 0, steps = 90; i <= steps; i++) {
        const [x, y] = at(length * i / steps);
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
    const scale = Math.max(right - left, bottom - top) / 2, cx = (left + right) / 2, cy = (top + bottom) / 2;
    if (!(scale > 0)) return null;
    const move2 = ([x, y]) => [(x - cx) / scale, (y - cy) / scale];
    return pieces.flatMap(([kind, from, to, values]) => build([
      kind,
      move2(from),
      move2(to),
      kind === "c" ? values.map(move2) : values && [values[0] / scale, values[1] / scale, values[2], values[3], values[4], ...move2([values[5], values[6]])]
    ])).filter((piece) => piece.length);
  }
  function sampled(point, turns) {
    const steps = Math.max(48, Math.ceil(96 * turns)), pieces = [];
    let last = point(0);
    for (let i = 1; i <= steps; i++) {
      const next = point(i / steps);
      const piece = line(...last, ...next);
      if (piece.length) pieces.push(piece);
      last = next;
    }
    return pieces;
  }
  function make(ring, layout2) {
    const polar2 = (angle, radius) => [radius * Math.sin(angle), -radius * Math.cos(angle)];
    if (layout2 === "path" || layout2 === "bezier") {
      const numbers = (ring.getAttribute("o-bezier") ?? "0 80 25 -120 75 200 100 0").trim().split(/[\s,]+/);
      const d = layout2 === "path" ? ring.getAttribute("o-path")?.trim() || "" : `M${numbers.slice(0, 2)} C${numbers.slice(2)}`;
      return fromPath(d);
    }
    if (layout2 === "spiral" || layout2 === "logarithmic") {
      const turns = number(ring, "o-turns", 2, 0, 100), log = layout2 === "logarithmic";
      const start = log ? number(ring, "o-path-ratio", 0.08, 1e-3, 1) : number(ring, "o-path-ratio", 0, 0, 1);
      return sampled((t) => polar2(TURN * turns * t, log ? start ** (1 - t) : start + (1 - start) * t), turns);
    }
    if (layout2 === "superellipse") {
      const n = number(ring, "o-exponent", 4, 0.5, 16);
      return sampled((t) => polar2(TURN * t, (Math.abs(Math.sin(TURN * t)) ** n + Math.abs(Math.cos(TURN * t)) ** n) ** (-1 / n)), 2);
    }
    return null;
  }
  function before(list, value) {
    let low = 0, high = list.length - 1;
    while (high - low > 1) {
      const middle = low + high >> 1;
      if (list[middle] <= value) low = middle;
      else high = middle;
    }
    return low;
  }
  function laneFrom(pieces) {
    const starts2 = new Float64Array(pieces.length + 1);
    pieces.forEach((piece, i) => {
      starts2[i + 1] = starts2[i] + piece.length;
    });
    const length = starts2[pieces.length];
    const heading = ({ at, length: length2 }, from, to) => {
      const [x, y] = at(length2 * from), [u, v] = at(length2 * to);
      return Math.atan2(v - y, u - x);
    };
    const corners = [0];
    for (let i = 1; i < pieces.length; i++) {
      if (Math.cos(heading(pieces[i], 0, 0.01) - heading(pieces[i - 1], 0.99, 1)) < 0.8) corners.push(starts2[i]);
    }
    corners.push(length);
    return {
      length,
      corners,
      at(s) {
        const i = before(starts2, s);
        return pieces[i].at(Math.min(pieces[i].length, s - starts2[i]));
      },
      /** How far the lane goes on from here without a corner, back to its start or on to its end. */
      straight(s, back) {
        const i = before(corners, s);
        return back ? s - corners[i] || s - corners[i - 1] : corners[i + 1] - s;
      },
      /** Draw the part between two distances with a pen. */
      trace(pen, from, to) {
        for (let i = before(starts2, from); i < pieces.length && starts2[i] < to; i++) {
          const a = Math.max(0, from - starts2[i]), b = Math.min(pieces[i].length, to - starts2[i]);
          if (b - a > 1e-7) pieces[i].trace(pen, a, b);
        }
      }
    };
  }
  var circle = () => laneFrom([arc(0, 0, 1, -TURN / 4, TURN)]);
  function penFor(context, { a, b, c, d, e, f }) {
    const to = ([x2, y2]) => [a * x2 + c * y2 + e, b * x2 + d * y2 + f];
    const scale = Math.hypot(a, b), side = Math.sign(a * d - b * c), turn = Math.atan2(b, a);
    const round = Math.hypot(c + side * b, d - side * a) < 1e-6 * scale;
    let x = NaN, y = NaN;
    const start = ([u, v]) => {
      if (!(Math.abs(u - x) + Math.abs(v - y) < 0.01)) context.moveTo(u, v);
    };
    const pen = {
      /** Where a point of the lane is on the canvas. */
      at: to,
      /** A new line, from wherever the next piece starts. */
      begin() {
        context.beginPath();
        x = y = NaN;
      },
      line(from, end) {
        start(to(from));
        [x, y] = to(end);
        context.lineTo(x, y);
      },
      curve(from, one, two, end) {
        start(to(from));
        [x, y] = to(end);
        context.bezierCurveTo(...to(one), ...to(two), x, y);
      },
      arc(cx, cy, radius, from, end) {
        if (!round) {
          for (const points of quarters(from, end)) pen.curve(...points.map(([u2, v2]) => [cx + radius * u2, cy + radius * v2]));
          return;
        }
        const [u, v] = to([cx + radius * Math.cos(from), cy + radius * Math.sin(from)]);
        if (x === x) start([u, v]);
        [x, y] = to([cx + radius * Math.cos(end), cy + radius * Math.sin(end)]);
        context.arc(...to([cx, cy]), radius * scale, turn + side * from, turn + side * end, end < from !== side < 0);
      }
    };
    return pen;
  }
  function laneOf(ring) {
    const key = JSON.stringify(PARAMETERS.map((name2) => ring.getAttribute(name2)));
    const known = lanes.get(ring);
    if (known?.key === key) return known.lane;
    const pieces = make(ring, ring.getAttribute("o-layout"));
    const lane2 = pieces?.length ? laneFrom(pieces) : null;
    lanes.set(ring, { key, lane: lane2 });
    return lane2;
  }
  var LANES = ["path", "bezier", "spiral", "logarithmic", "superellipse"];
  var travels = (ring) => ring.hasAttribute("o-travel") && ring.matches("[o-period], [o-sync]") && LANES.includes(ring.getAttribute("o-layout"));
  var leaves = (ring) => ring.getAttribute("o-travel")?.trim().toLowerCase() === "once";
  var starts = (marks, places) => marks.map((_, i) => places[i] ?? i / marks.length);
  function along(start, turns, once) {
    const t = start + turns;
    return once ? t >= 0 && t <= 1 ? t : null : t - Math.floor(t);
  }
  function polarAt(lane2, t) {
    const [x, y] = lane2.at(t * lane2.length);
    return [Math.atan2(x, -y) * 180 / Math.PI, Math.hypot(x, y)];
  }
  function travel(state, ring, turns) {
    const record = state.paths?.get(ring);
    if (!record?.lane) return;
    const once = leaves(ring);
    record.marks.forEach((mark2, i) => {
      const t = along(record.positions[i], turns, once);
      if (t === null !== mark2.hasAttribute(AWAY)) mark2.toggleAttribute(AWAY);
      if (t === null) return;
      const [angle, radius] = polarAt(record.lane, t);
      setLayoutProperty(mark2, "--o-layout-travel-angle", `${angle}deg`);
      setLayoutProperty(mark2, "--o-layout-travel-radius", radius);
    });
  }
  function settleDown(mark2) {
    if (mark2.hasAttribute(AWAY)) mark2.removeAttribute(AWAY);
    for (const key of ["--o-layout-travel-angle", "--o-layout-travel-radius"]) mark2.style.removeProperty(key);
  }

  // src/js/orbit-paths.js
  var layouts = /* @__PURE__ */ new Set(["spiral", "logarithmic", "superellipse", "fibonacci", "torus", "bezier", "path"]);
  var parameters = ["o-turns", "o-path-ratio", "o-exponent", "o-bezier", "o-path"];
  var goldenAngle = 180 * (3 - Math.sqrt(5));
  var radians = Math.PI / 180;
  var svgNS = "http://www.w3.org/2000/svg";
  function number(ring, name2, fallback, min, max) {
    const raw = ring.getAttribute(name2);
    if (raw === null) return fallback;
    const value = Number(raw);
    if (raw.trim() && value >= min && value <= max) return value;
    warnOnce(ring, name2, `${name2} needs a number from ${min} to ${max}. Using ${fallback}.`);
    return fallback;
  }
  function samples(ring, layout2, count, marks) {
    const points = [];
    if (layout2 === "path" || layout2 === "bezier") {
      const fractions = marks ? marks.map(pathFraction) : Array(count).fill(null);
      return curve(ring, layout2, distances(ring, layout2, fractions));
    }
    if (layout2 === "spiral" || layout2 === "logarithmic") {
      const turns = number(ring, "o-turns", 2, 0, 100);
      const log = layout2 === "logarithmic";
      const start = log ? number(ring, "o-path-ratio", 0.08, 1e-3, 1) : number(ring, "o-path-ratio", 0, 0, 1);
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        points.push([360 * turns * t, log ? start ** (1 - t) : start + (1 - start) * t]);
      }
    } else if (layout2 === "superellipse") {
      const n = number(ring, "o-exponent", 4, 0.5, 16);
      for (let i = 0; i < count; i++) {
        const angle = 360 * i / count;
        const x = Math.abs(Math.sin(angle * radians)), y = Math.abs(Math.cos(angle * radians));
        points.push([angle, (x ** n + y ** n) ** (-1 / n)]);
      }
    } else if (layout2 === "torus") {
      const tube = number(ring, "o-path-ratio", 0.28, 0, 0.5);
      for (let i = 0; i < count; i++) {
        const phase = i * goldenAngle * radians;
        points.push([360 * i / count, 1 - tube + tube * Math.cos(phase), tube * Math.sin(phase)]);
      }
    } else {
      for (let i = 0; i < count; i++) points.push([i * goldenAngle, Math.sqrt((i + 0.5) / count)]);
    }
    return points;
  }
  function cubic2(ring) {
    const raw = ring.getAttribute("o-bezier") ?? "0 80 25 -120 75 200 100 0";
    const values = raw.trim().split(/[\s,]+/).map(Number);
    if (values.length !== 8 || !values.every(Number.isFinite)) return "";
    return `M${values[0]} ${values[1]} C${values.slice(2).join(" ")}`;
  }
  function pathFraction(mark2) {
    const raw = mark2.getAttribute("o-at");
    if (raw === null) return null;
    const t = Number(raw);
    if (raw.trim() && t >= 0 && t <= 1) return t;
    warnOnce(mark2, "o-at", "o-at needs a number from 0 to 1. Using automatic spacing.");
    return null;
  }
  function distances(ring, layout2, values) {
    const closed = layout2 === "path" && /z$/i.test(ring.getAttribute("o-path")?.trim());
    const slots2 = values.filter((t) => t === null).length;
    let i = 0;
    return values.map((t) => {
      if (t !== null) return t;
      if (closed) return i++ / slots2;
      return slots2 === 1 ? 0.5 : i++ / (slots2 - 1);
    });
  }
  function curve(ring, layout2, positions, previous) {
    if (previous?.points === null) return null;
    const points = positions.map((t, i) => previous?.positions?.[i] === t ? previous.points[i] : null);
    if (points.every(Boolean)) return points;
    const doc = ring.ownerDocument;
    const d = layout2 === "bezier" ? cubic2(ring) : ring.getAttribute("o-path")?.trim().replace(/\s+/g, " ");
    if (!d || !/^[Mm][0-9aAcChHlLmMqQsStTvVzZeE+., -]+$/.test(d)) return null;
    const css = doc.defaultView.CSS;
    if (css.supports("offset-path", 'path("M0 0L1 1")') && !css.supports("offset-path", `path("${d}")`)) return null;
    const svg = doc.createElementNS(svgNS, "svg");
    const path = doc.createElementNS(svgNS, "path");
    svg.setAttribute("data-orbit-measure", "");
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;width:0;height:0";
    path.setAttribute("d", d);
    svg.append(path);
    doc.documentElement.append(svg);
    try {
      const length = path.getTotalLength();
      const { x, y, width, height } = path.getBBox();
      const scale = Math.max(width, height) / 2;
      if (!(length > 0 && scale > 0)) return null;
      for (let i = 0; i < positions.length; i++) {
        if (points[i]) continue;
        const point = path.getPointAtLength(positions[i] * length);
        const dx = (point.x - x - width / 2) / scale;
        const dy = (point.y - y - height / 2) / scale;
        if (!Number.isFinite(dx) || !Number.isFinite(dy)) return null;
        points[i] = [Math.atan2(dx, -dy) / radians, Math.hypot(dx, dy)];
      }
      return points;
    } catch {
      return null;
    } finally {
      svg.remove();
    }
  }
  function clear(mark2) {
    for (const key of ["--o-path-angle", "--o-path-radius", "--o-path-z"]) mark2.style.removeProperty(key);
    settleDown(mark2);
  }
  function release(ring, record, keep) {
    if (!keep) ring.removeAttribute("data-orbit-path");
    for (const mark2 of record.marks) {
      if (keep?.has(mark2)) continue;
      const parent = mark2.parentElement;
      if (parent === ring || !layouts.has(parent?.getAttribute("o-layout"))) clear(mark2);
    }
  }
  function disposePaths(state) {
    if (!state.paths) return;
    for (const [ring, record] of state.paths) release(ring, record);
    state.paths.clear();
  }
  function updatePaths(state, rings) {
    if (state.paths) for (const [ring, record] of state.paths) {
      if (!state.rings.has(ring)) {
        release(ring, record);
        state.paths.delete(ring);
      }
    }
    for (const ring of rings) {
      const layout2 = ring.getAttribute("o-layout");
      if (ring.hasAttribute("o-travel") && !travels(ring)) {
        warnOnce(ring, "o-travel", 'o-travel needs a clock (o-period or o-sync) and a curve: o-layout="path", bezier, spiral, logarithmic or superellipse.');
      }
      const previous = state.paths?.get(ring);
      if (!layouts.has(layout2) || ring.hasAttribute("data-orbit-poses")) {
        if (previous) {
          release(ring, previous);
          state.paths.delete(ring);
        } else if (ring.hasAttribute("data-orbit-path")) {
          ring.removeAttribute("data-orbit-path");
        }
        continue;
      }
      const marks = [...ring.querySelectorAll(`:scope > .satellite:not(.at-center, .at-value, ${HIDDEN})`)];
      const lane2 = travels(ring) ? laneOf(ring) : null;
      const key = JSON.stringify([layout2, marks.length, !!lane2, ...parameters.map((name2) => ring.getAttribute(name2))]);
      const cached = previous?.key === key ? previous : null;
      const positions = lane2 ? starts(marks, marks.map(pathFraction)) : layout2 === "path" || layout2 === "bezier" ? distances(ring, layout2, marks.map(pathFraction)) : null;
      const points = lane2 ? positions.map((t) => polarAt(lane2, t)) : positions ? curve(ring, layout2, positions, cached) : cached ? cached.points : samples(ring, layout2, marks.length);
      if (previous) release(ring, previous, new Set(marks));
      state.paths ?? (state.paths = /* @__PURE__ */ new Map());
      state.paths.set(ring, { key, marks, positions, points, lane: lane2 });
      if (!lane2) marks.forEach(settleDown);
      if (!points) {
        ring.removeAttribute("data-orbit-path");
        warnOnce(ring, layout2, `Invalid or empty ${layout2} geometry. Using ordinary ring positions.`);
        marks.forEach(clear);
        continue;
      }
      setAttributeIfChanged(ring, "data-orbit-path", "");
      marks.forEach((mark2, index) => {
        const [angle, radius, z = 0] = points[index];
        setLayoutProperty(mark2, "--o-path-angle", `${angle}deg`);
        setLayoutProperty(mark2, "--o-path-radius", radius);
        setLayoutProperty(mark2, "--o-path-z", z);
      });
    }
  }

  // src/js/orbit-scenes.js
  var curves = ["torus", "fibonacci", "spiral", "logarithmic", "superellipse", "path", "bezier"];
  var shapes = /* @__PURE__ */ new Set(["sphere", "cube", "helix", "cartesian", "grid", "list", "ring", ...curves]);
  var slots = /* @__PURE__ */ new WeakMap();
  var owner = /* @__PURE__ */ new WeakMap();
  function sceneModes(ring) {
    const names = ring.getAttribute("o-layout")?.trim().split(/\s+/) || [];
    if (!names.length || !names.every((name2) => shapes.has(name2))) return null;
    const explicit = ring.parentElement?.classList.contains("gravity-spot");
    if (names.length === 1 && names[0] !== "cartesian") {
      if (explicit || !["sphere", "cube", "helix", "torus"].includes(names[0])) return null;
    }
    return [...new Set(names)];
  }
  function isScene(el) {
    return el?.hasAttribute("o-layout") && !el.parentElement?.classList.contains("gravity-spot") && !!sceneModes(el);
  }
  function sceneChild(el) {
    return el.style && !el.matches("script, style, template, link, .at-center, .at-value, [data-orbit-measure], [o-link], " + HIDDEN);
  }
  function clear2(point, compact) {
    point.removeAttribute("data-orbit-point");
    for (const key of [...point.style]) {
      if (key.startsWith("--o-layout-pose-") || key.startsWith("--o-layout-cube-") || compact && ["--o-index", "--o-count", "--o-fraction", "--o-layout-index"].includes(key)) {
        point.style.removeProperty(key);
      }
    }
    owner.delete(point);
  }
  function releaseScene(ring, keep) {
    const record = slots.get(ring);
    if (!record) return;
    for (const point of record.points) {
      if (owner.get(point) === ring && !keep?.has(point)) clear2(point, record.compact);
    }
    if (!keep) {
      ring.removeAttribute("data-orbit-poses");
      ring.removeAttribute("data-orbit-scene");
      slots.delete(ring);
    }
  }
  function cartesian(point) {
    const raw = point.getAttribute("o-position")?.trim();
    const xyz = raw?.split(/\s+/).map(Number);
    if (raw && (xyz.length === 2 || xyz.length === 3) && xyz.every(Number.isFinite)) return xyz;
    if (raw != null) warnOnce(point, "o-position", 'Use o-position="x y z" with finite coordinates in radii.');
    return [0, 0, 0];
  }
  function coordinates(point, name2, x, y, z = 0) {
    setLayoutProperty(point, "--o-layout-pose-" + name2 + "-x", x);
    setLayoutProperty(point, "--o-layout-pose-" + name2 + "-y", y);
    setLayoutProperty(point, "--o-layout-pose-" + name2 + "-z", z);
  }
  function configureScene(ring, modes2, marks, compact) {
    const names = modes2.join(" ");
    const previous = slots.get(ring);
    if (previous && (previous.names !== names || previous.compact !== compact)) releaseScene(ring);
    const points = new Set(marks);
    releaseScene(ring, points);
    slots.set(ring, { points, compact, names });
    setAttributeIfChanged(ring, "data-orbit-poses", names);
    if (compact) setAttributeIfChanged(ring, "data-orbit-scene", "");
    const count = marks.length;
    for (const [i, point] of marks.entries()) {
      owner.set(point, ring);
      setAttributeIfChanged(point, "data-orbit-point", "");
      setLayoutProperty(point, "--o-layout-pose-default", "var(--o-" + modes2[0] + ")");
      setLayoutProperty(point, "--o-layout-pose-depth", "var(--o-" + modes2[0] + "-depth)");
      if (modes2.includes("cartesian")) coordinates(point, "cartesian", ...cartesian(point));
      if (modes2.includes("list")) coordinates(point, "list", 0, (2 * i + 1 - count) / count);
    }
    for (const name2 of modes2) {
      if (!curves.includes(name2)) continue;
      const positions = samples(ring, name2, count, marks);
      if (!positions) warnOnce(ring, name2, "Invalid " + name2 + " curve. Check the path coordinates.");
      marks.forEach((point, i) => {
        const [angle, radius, z] = positions?.[i] || [0, 0, 0];
        const a = angle * Math.PI / 180;
        coordinates(point, name2, Math.sin(a) * radius, -Math.cos(a) * radius, z);
      });
    }
  }
  var modes = /* @__PURE__ */ new Set([...shapes, "fit", "force"]);
  function laneLayout(value) {
    const names = value.split(/\s+/);
    return names.every((name2) => shapes.has(name2)) || names.length === 1 && modes.has(value);
  }
  function releaseCube(ring) {
    ring.style.removeProperty("--o-layout-cube-side");
    for (const mark2 of ring.children) {
      for (const axis of ["x", "z", "level", "edge", "grid-x", "grid-z"]) mark2.style.removeProperty("--o-layout-cube-" + axis);
    }
  }
  function configureLayout(ring, marks, poses, compact) {
    const layout2 = ring.getAttribute("o-layout");
    if (poses) configureScene(ring, poses, marks, compact);
    else releaseScene(ring);
    if (layout2 && !poses && !modes.has(layout2)) {
      const near = meant(layout2, [...modes]);
      warnOnce(ring, "layout", `Unknown o-layout="${layout2}". ` + (near ? `Did you mean ${near}?` : layout2 === "orbit" || layout2 === "flex" ? "That one is for a container of its own, outside a .gravity-spot. This is already a ring." : "Try ring, list, grid, path, spiral or sphere."));
    }
    const transition = ring.getAttribute("o-transition");
    if (transition !== null) {
      const time = /^(?:\d*\.)?\d+(?:ms|s)$/.test(transition) ? transition : "500ms";
      setLayoutProperty(ring, "--o-layout-duration", time);
    } else if (ring.style.getPropertyValue("--o-layout-duration")) ring.style.removeProperty("--o-layout-duration");
    if (!poses && (layout2 === "grid" || layout2 === "list" || layout2 === "cube" || ring.classList.contains("cube"))) {
      marks = marks.filter((mark2) => !mark2.matches(".at-center, .at-value"));
    }
    if (layout2 === "cube" || poses?.includes("cube") || ring.classList.contains("cube")) {
      const count = marks.length || 1;
      let side = Math.ceil(Math.cbrt(count));
      if ((side - 1) ** 3 >= count) side--;
      const center2 = (side - 1) / 2;
      const columns = Math.ceil(Math.sqrt(side));
      const rows = Math.ceil(side / columns);
      setLayoutProperty(ring, "--o-layout-cube-side", side);
      marks.forEach((mark2, i) => {
        const x = i % side - center2;
        const z = Math.floor(i / side) % side - center2;
        const level = Math.floor(i / (side * side));
        const faces = [x, z, center2 - level].filter((v) => Math.abs(v) === center2).length;
        setLayoutProperty(mark2, "--o-layout-cube-x", x);
        setLayoutProperty(mark2, "--o-layout-cube-z", z);
        setLayoutProperty(mark2, "--o-layout-cube-level", level);
        setLayoutProperty(mark2, "--o-layout-cube-grid-x", (x + (level % columns + 0.5) / columns - 0.5) / side);
        setLayoutProperty(mark2, "--o-layout-cube-grid-z", (z + (Math.floor(level / columns) + 0.5) / rows - 0.5) / side);
        setLayoutProperty(mark2, "--o-layout-cube-edge", faces >= 2 ? 1 : 0);
      });
    } else if (ring.style.getPropertyValue("--o-layout-cube-side")) releaseCube(ring);
    if (layout2 === "grid" || layout2 === "list" || poses?.includes("grid")) {
      const n = Math.max(1, marks.length);
      const requested = Number(ring.getAttribute("o-columns"));
      const columns = layout2 === "list" ? 1 : Number.isInteger(requested) && requested > 0 ? Math.min(n, requested) : Math.ceil(Math.sqrt(n));
      const rows = Math.ceil(n / columns);
      const prefix = poses ? "--o-layout-pose-grid-" : "--o-layout-";
      marks.forEach((mark2, i) => {
        const row = Math.floor(i / columns);
        const width = Math.min(columns, n - row * columns);
        setLayoutProperty(mark2, prefix + "x", (2 * (i % columns) + 1 - width) / columns);
        setLayoutProperty(mark2, prefix + "y", (2 * row + 1 - rows) / rows);
      });
    }
  }

  // src/js/orbit-repeat.js
  var COPY = "data-orbit-copy";
  var OWNER = Symbol.for("zumer.orbit.repeat.owner.v1");
  var LIMIT = 1e4;
  var REFERENCES = [
    "for",
    "form",
    "list",
    "headers",
    "popovertarget",
    "commandfor",
    "aria-labelledby",
    "aria-describedby",
    "aria-controls",
    "aria-owns",
    "aria-details",
    "aria-errormessage",
    "aria-flowto",
    "aria-activedescendant",
    "o-bind",
    "o-toggle",
    "o-reset",
    "o-link",
    "o-aim",
    "o-center",
    "o-attract",
    "o-sync"
  ];
  var REFERRING = REFERENCES.map((name2) => `[${name2}]`).join(", ");
  var BOUND = /^(#?)([^:\s]+)(:o-[a-z][a-z0-9-]*)$/;
  var serials = /* @__PURE__ */ new WeakMap();
  function parseCount(element) {
    const value = element.getAttribute("o-repeat")?.trim();
    const count = Number(value);
    return /^\d+$/.test(value) && count >= 1 && count <= LIMIT ? count : 0;
  }
  function countFor(source) {
    const warn = (message) => {
      if (!source.closest(`[${COPY}]`)) warnOnce(source, "o-repeat", message);
      return 1;
    };
    const parentRing = source.parentElement;
    if (!(isScene(parentRing) && sceneChild(source)) && (!source.matches(".vector, .satellite, .side, o-arc") || !parentRing || orbitNumber(parentRing) === void 0)) {
      return warn("Put o-repeat on a .vector, .satellite, .side or <o-arc> directly inside .orbit or .orbit-N.");
    }
    const count = parseCount(source);
    if (!count) {
      return warn(`o-repeat="${source.getAttribute("o-repeat")}" needs an integer from 1 to ${LIMIT}, including the original.`);
    }
    const ancestors = [];
    let parent = source.parentElement;
    while (parent = parent?.closest(`[o-repeat], [${COPY}]`)) {
      const outer = parent[OWNER] || parent;
      ancestors.push(parseCount(outer));
      parent = outer.parentElement;
    }
    let total = 1;
    for (const n of ancestors.reverse()) if (n && total * n <= LIMIT) total *= n;
    return total * count <= LIMIT ? count : warn(`Nested o-repeat counts may multiply to at most ${LIMIT}.`);
  }
  var within = (element) => [element, ...element.querySelectorAll("*")];
  function rename(value, change) {
    return value.replace(/\S+/g, (token) => {
      const bound = token.match(BOUND);
      if (bound) return bound[1] + change(bound[2]) + bound[3];
      return token[0] === "#" ? "#" + change(token.slice(1)) : change(token);
    });
  }
  function ownReferences(template) {
    const ids = new Set(within(template).map((element) => element.id).filter(Boolean));
    if (!ids.size) return null;
    const used = /* @__PURE__ */ new Set();
    const note = (id) => (ids.has(id) && used.add(id), id);
    for (const element of within(template)) {
      if (!element.matches(REFERRING)) continue;
      for (const name2 of REFERENCES) if (element.hasAttribute(name2)) rename(element.getAttribute(name2), note);
    }
    return used.size ? used : null;
  }
  function relink(copy, ids, root) {
    const doc = copy.ownerDocument;
    let serial = serials.get(doc) || 1, suffix;
    do
      suffix = "-" + ++serial;
    while ([...ids].some((id) => root.getElementById?.(id + suffix)));
    serials.set(doc, serial);
    const change = (id) => ids.has(id) ? id + suffix : id;
    for (const element of within(copy)) {
      if (element.id) {
        if (ids.has(element.id)) element.id += suffix;
        else element.removeAttribute("id");
      }
      if (!element.matches(REFERRING)) continue;
      for (const name2 of REFERENCES) {
        const value = element.getAttribute(name2);
        if (value === null) continue;
        const next = rename(value, change);
        if (next !== value) element.setAttribute(name2, next);
      }
    }
  }
  function appendCopies(source, after, count) {
    const template = source.cloneNode(true);
    template.removeAttribute("o-repeat");
    template.setAttribute(COPY, "");
    for (const old of template.querySelectorAll(`[${COPY}]`)) old.remove();
    const ids = ownReferences(template);
    if (!ids) for (const element of within(template)) element.removeAttribute("id");
    const fragment = source.ownerDocument.createDocumentFragment();
    const nested = template.querySelector("[o-repeat]");
    const root = source.getRootNode();
    for (let i = 0; i < count; i++) {
      const copy = i === count - 1 ? template : template.cloneNode(true);
      if (ids) relink(copy, ids, root);
      copy[OWNER] = source;
      if (nested) expandRepeats(copy);
      fragment.append(copy);
    }
    after.after(fragment);
  }
  function expandRepeats(root = globalThis.document, changed) {
    if (!root) return;
    const groups = /* @__PURE__ */ new Map();
    for (const copy of root.querySelectorAll(`[${COPY}]`)) {
      const owner2 = copy[OWNER];
      if (!owner2?.hasAttribute("o-repeat") || owner2.parentNode !== copy.parentNode) {
        changed?.add(copy.parentNode);
        copy.remove();
        continue;
      }
      if (!groups.has(owner2)) groups.set(owner2, []);
      groups.get(owner2).push(copy);
    }
    for (const source of root.querySelectorAll("[o-repeat]")) {
      if (!root.contains(source) || source.hasAttribute(COPY)) continue;
      let needed = countFor(source) - 1;
      let last = source;
      for (const copy of groups.get(source) || []) {
        if (!needed) {
          changed?.add(copy.parentNode);
          copy.remove();
          continue;
        }
        if (last.nextElementSibling !== copy) {
          changed?.add(source.parentNode);
          last.after(copy);
        }
        last = copy;
        needed--;
      }
      if (needed) {
        changed?.add(source.parentNode);
        appendCopies(source, last, needed);
      }
    }
  }

  // src/js/orbit-diagnostics.js
  function visible(element) {
    if (element.checkVisibility) return element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    const style = element.ownerDocument.defaultView.getComputedStyle(element);
    return style.visibility === "visible" && style.opacity !== "0";
  }
  function measure(ring, range, labels) {
    const doc = ring.ownerDocument;
    for (const satellite of ring.querySelectorAll(":scope > .satellite")) {
      const walker = doc.createTreeWalker(
        satellite,
        4
        /* SHOW_TEXT */
      );
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        const parent = text.parentElement;
        if (!text.data.trim() || parent.closest("svg, script, style, [data-orbit-measure]") || !visible(parent)) continue;
        const nested = parent.closest(".bigbang, .gravity-spot");
        if (satellite.contains(nested) || parent.closest(".capsule")?.querySelector(".bigbang, .gravity-spot")) continue;
        range.selectNodeContents(text);
        for (const rect of range.getClientRects()) {
          if (rect.width > 2 && rect.height > 2) labels.push({ rect, text, ring, satellite });
        }
      }
    }
  }
  function lane(ring) {
    return [...ring.classList].find((token) => /^orbit(-\d+)?$/.test(token));
  }
  function describe({ text, ring }) {
    return `"${text.data.trim().replace(/\s+/g, " ").slice(0, 40)}" on .${lane(ring)}`;
  }
  function overlaps(a, b) {
    const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return width > 2 && height > 2 && width * height > 0.1 * Math.min(a.width * a.height, b.width * b.height);
  }
  function discsOverlap(a, b) {
    const dx = a.left + a.width / 2 - b.left - b.width / 2;
    const dy = a.top + a.height / 2 - b.top - b.height / 2;
    const radii = (Math.min(a.width, a.height) + Math.min(b.width, b.height)) / 2;
    return Math.hypot(dx, dy) < radii - 2;
  }
  function crowded(ring) {
    const discs = [];
    for (const satellite of ring.querySelectorAll(":scope > .satellite:not(.at-center, .at-value)")) {
      if (satellite.textContent.trim() || satellite.querySelector(".gravity-spot, .bigbang") || !visible(satellite)) continue;
      const style = ring.ownerDocument.defaultView.getComputedStyle(satellite);
      if (style.backgroundImage === "none" && /^(?:transparent|rgba\(.*, 0\)|.* \/ 0\))$/.test(style.backgroundColor)) continue;
      const rect = satellite.getBoundingClientRect();
      if (rect.width > 2 && rect.height > 2) discs.push({ rect, satellite });
    }
    return discs.length > 1 && firstOverlap(discs, discsOverlap);
  }
  function firstOverlap(items, intersects) {
    let width = 1, height = 1;
    for (const { rect } of items) {
      width = Math.max(width, rect.width);
      height = Math.max(height, rect.height);
    }
    const cells = /* @__PURE__ */ new Map();
    for (const item of items) {
      const { rect } = item;
      for (let x = Math.floor(rect.left / width); x <= Math.floor(rect.right / width); x++) {
        for (let y = Math.floor(rect.top / height); y <= Math.floor(rect.bottom / height); y++) {
          const key = x + "," + y;
          const nearby = cells.get(key) || [];
          for (const other of nearby) {
            if (item.satellite !== other.satellite && intersects(rect, other.rect)) return [other, item];
          }
          if (nearby.length < 64) nearby.push(item);
          cells.set(key, nearby);
        }
      }
    }
  }
  function boxIssues(items, box, report2) {
    const outside = items.find(({ rect }) => rect.left < box.left - 2 || rect.right > box.right + 2 || rect.top < box.top - 2 || rect.bottom > box.bottom + 2);
    if (outside) report2("overflow", [outside]);
    const pair = firstOverlap(items, overlaps);
    if (pair) report2("overlap", pair);
  }
  var spatialShapes = ["sphere", "helix", "cube"];
  function checkDepth(ring) {
    const spot = ring.parentElement;
    const depth = spot.classList.contains("depth");
    const shapes2 = spatialShapes.filter((name2) => ring.classList.contains(name2));
    const layout2 = ring.getAttribute("o-layout");
    if (!depth && (layout2 ? layout2.split(/\s+/).some((name2) => name2 === "cartesian" || spatialShapes.includes(name2)) : shapes2.length)) {
      const shape = layout2 ? `o-layout="${layout2}"` : "." + shapes2[0];
      warnOnce(ring, "shape-depth", `${shape} on .${lane(ring)} needs a .gravity-spot.depth parent. Add .depth to the gravity spot.`);
    }
    if (shapes2.length > 1) {
      warnOnce(ring, "shape-conflict", `.${lane(ring)} has both .${shapes2[0]} and .${shapes2[1]}. Choose one satellite layout per ring.`);
    }
    if (spot.matches(".sphere, .helix, .cube") || depth && ring.querySelector(":scope > .satellite:is(.sphere, .helix, .cube)")) {
      warnOnce(spot, "shape-placement", "Put .sphere, .helix or .cube on a ring such as .orbit-8 inside .gravity-spot.depth.");
    }
    const view = ring.ownerDocument.defaultView;
    const style = view.getComputedStyle(ring);
    const tilts = ["--o-tilt-x", "--o-tilt-y", "--o-tilt-z"];
    for (const key of tilts) {
      const angle = style.getPropertyValue(key).trim();
      if (!angle || /^0(?:deg|rad|grad|turn)?$/.test(angle)) continue;
      if (!view.CSS.supports("transform", `rotateX(${angle})`)) {
        warnOnce(ring, key, `${key} on .${lane(ring)} needs a CSS angle such as 30deg or .25turn.`);
      } else if (!depth) {
        warnOnce(ring, "tilt-depth", `${key} on .${lane(ring)} needs .depth on the parent .gravity-spot.`);
      }
    }
    for (const satellite of ring.querySelectorAll(":scope > .satellite")) {
      const sat = view.getComputedStyle(satellite);
      const z = sat.getPropertyValue("--o-z").trim();
      const ownZ = satellite.style.getPropertyValue("--o-z") || z && z !== "0" && z !== style.getPropertyValue("--o-z").trim();
      if (!depth && (ownZ || satellite.hasAttribute("data-depth"))) {
        warnOnce(ring, "satellite-depth", `A satellite on .${lane(ring)} sets --o-z or data-depth outside .gravity-spot.depth. Add .depth to the gravity spot containing this ring.`);
      } else if (ownZ && z && !view.CSS.supports("transform", `scaleZ(${z})`)) {
        warnOnce(ring, "satellite-z", `Satellite --o-z on .${lane(ring)} uses unitless pixels. Use 40 instead of 40px.`);
      }
      if (tilts.some((key) => satellite.style.getPropertyValue(key))) {
        warnOnce(ring, "tilt-placement", `Move --o-tilt-x, --o-tilt-y or --o-tilt-z from the satellite to .${lane(ring)}.`);
      }
    }
  }
  function checkCollisions(rings, report2) {
    const systems = /* @__PURE__ */ new Map();
    for (const ring of rings) {
      if (!ring.isConnected || !composedClosest(ring, ".dev-orbit")) continue;
      if (ring.hasAttribute("data-orbit-scene")) continue;
      checkDepth(ring);
      if (composedClosest(ring, ".gravity-spot.depth, .bigbang.orbit-camera")) continue;
      const spot = ring.parentElement;
      if (!systems.has(spot)) systems.set(spot, []);
      systems.get(spot).push(ring);
    }
    for (const [spot, lanes2] of systems) {
      const universe = composedClosest(spot, ".bigbang");
      if (!universe) continue;
      for (const collision of lanes2) {
        const discs = crowded(collision);
        if (!discs) continue;
        report2?.("satellite-overlap", discs);
        warnOnce(spot, "satellite-overlap", `Satellites on .${lane(collision)} overlap. Reduce --o-size-ratio, spread the satellites out or move them to a larger ring.`);
        break;
      }
      const labels = [];
      const range = spot.ownerDocument.createRange();
      for (const ring of lanes2) measure(ring, range, labels);
      if (!labels.length) continue;
      boxIssues(labels, universe.getBoundingClientRect(), (kind, entries) => {
        report2?.("label-" + kind, entries);
        if (kind === "overflow") {
          warnOnce(spot, "label-overflow", `Label ${describe(entries[0])} overflows its .bigbang. Try a smaller ring, a shorter label or a smaller --o-force.`);
        } else {
          warnOnce(spot, "label-overlap", `Labels ${describe(entries[0])} and ${describe(entries[1])} overlap. Shorten the labels, move one to another ring or increase the space between satellites.`);
        }
      });
    }
  }

  // src/js/orbit-controls.js
  var REFERENCE2 = /^#?([^:\s]+):(o-[a-z][a-z0-9-]*|--o-[a-z0-9_-]+|value|max)$/;
  var CAMERA2 = /^--o-(?:yaw|pitch|zoom|perspective|pan-[xyz])$/;
  var usage = 'Name an o-* attribute, a --o-* property, or the value or max of an <o-arc> or <o-progress>: o-bind="pads:o-layout", o-bind="gauge:--o-progress", o-bind="meter:value".';
  function resolve(scope, control) {
    const toggle = control.hasAttribute("o-toggle");
    const attribute = toggle ? "o-toggle" : "o-bind";
    const ref = control.getAttribute(attribute).trim();
    const written2 = `${attribute}="${ref}"`;
    const match = ref.match(REFERENCE2);
    if (!match || ["o-bind", "o-toggle", "o-reset"].includes(match[2])) {
      return { error: `${written2} is not "id:name". ${toggle ? 'Name an o-* attribute to switch on and off: o-toggle="fleet:o-paused".' : usage}` };
    }
    const [, id, name2] = match;
    if (toggle && !name2.startsWith("o-")) return { error: `${written2} switches an attribute on and off, and ${name2} is not one of Orbit's. Use o-bind for it.` };
    if (name2.startsWith("--o-layout-")) return { error: `${written2} names a property that Orbit writes itself.` };
    const target = scope.getElementById(id);
    if (!target) return { missing: `${written2} points at #${id}, which is not in this document or shadow root.` };
    if (!name2.startsWith("-") && !name2.startsWith("o-") && !target.matches("o-arc, o-progress")) {
      return { error: `${written2} cannot write ${name2} on <${target.localName}>: only an <o-arc> or an <o-progress> has one. ${usage}` };
    }
    if (CAMERA2.test(name2) && target.hasAttribute("o-camera")) {
      return { error: `${written2} names a property the camera of #${id} writes itself. Bind the attribute: o-bind="${id}:${name2.slice(2)}".` };
    }
    return { target, name: name2 };
  }
  var isProperty = (name2) => name2.startsWith("--");
  var NUMBER2 = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i;
  var WITH_UNIT = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)([a-z%]+)$/i;
  function read(target, name2, inlineOnly) {
    if (!isProperty(name2)) return target.getAttribute(name2);
    const inline = target.style.getPropertyValue(name2).trim();
    if (inline || inlineOnly) return inline || null;
    return target.ownerDocument.defaultView.getComputedStyle(target).getPropertyValue(name2).trim() || null;
  }
  function write(target, name2, value) {
    if (!isProperty(name2)) {
      if (value === null) target.removeAttribute(name2);
      else if (target.getAttribute(name2) !== value) target.setAttribute(name2, value);
    } else if (value === null) target.style.removeProperty(name2);
    else if (target.style.getPropertyValue(name2) !== value) target.style.setProperty(name2, value);
  }
  function withUnit(target, name2, value) {
    if (!isProperty(name2) || !NUMBER2.test(value.trim())) return value;
    return value.trim() + (read(target, name2)?.match(WITH_UNIT)?.[2] || "");
  }
  var controls = "button[o-bind], button[o-toggle], select[o-bind], input[o-bind]";
  var pressed = /* @__PURE__ */ new WeakMap();
  var editing = /* @__PURE__ */ new WeakMap();
  var PICKERS = ["range", "checkbox", "radio", "color", "file", "button", "submit", "reset", "image", "hidden"];
  function typed(control) {
    return control.localName === "input" && !PICKERS.includes(control.type);
  }
  function isEditing(control) {
    if (!editing.has(control)) return false;
    if (control.matches(":focus")) return true;
    editing.delete(control);
    return false;
  }
  function releaseButton(state, button) {
    const saved = pressed.get(button);
    if (!saved || saved.scope !== state.scope) return;
    pressed.delete(button);
    if (button.getAttribute("aria-pressed") !== saved.value) return;
    if (saved.original === null) button.removeAttribute("aria-pressed");
    else button.setAttribute("aria-pressed", saved.original);
  }
  function releaseControls(state) {
    for (const control of state.bindings || []) {
      if (state.disposed || !control.matches(controls) || control.getRootNode() !== state.scope) {
        releaseButton(state, control);
      }
    }
  }
  function progressValue(control, progress) {
    if (control.type !== "range") return progress ?? control.value;
    const min = Number(control.min || 0);
    const span = Number(control.max || 100) - min;
    if (progress != null) return min + progress * span;
    return span > 0 ? (control.valueAsNumber - min) / span : 0;
  }
  function bindControls(state, listen) {
    const send = (event) => {
      const control = event.target.closest?.(controls + ", button[o-reset]");
      if (!control || control.matches(":disabled") || control.type === "file") return;
      if (event.type === "click" !== (control.localName === "button")) return;
      if (control.type === "radio" && !control.checked) return;
      if (control.hasAttribute("o-reset")) {
        const id = control.getAttribute("o-reset").trim().replace(/^#/, "");
        const target2 = state.scope.getElementById(id);
        const camera2 = state.cameras?.get(target2);
        const track = state.time?.tracks.get(target2);
        if (camera2) camera2.handle.reset();
        else if (track?.period) {
          track.rewind = true;
          if (target2.hasAttribute("o-progress")) target2.setAttribute("o-progress", track.origin ?? "0");
          else state.queue();
        } else warnOnce(control, "o-reset", "Point o-reset at a camera or timed lane in this root.");
        return;
      }
      const ref = resolve(state.scope, control);
      if (!ref.target) {
        warnOnce(control, ref.error || ref.missing, ref.error || ref.missing);
        return;
      }
      const { target, name: name2 } = ref;
      if (typed(control)) {
        const last = editing.get(control);
        const blank = control.validity?.badInput || control.type === "number" && !control.value.trim();
        if (event.type === "change") {
          editing.delete(control);
          state.queue();
        } else if (control.matches(":focus")) editing.set(control, blank ? last : control.value);
        if (blank || last === control.value) return;
      }
      if (control.hasAttribute("o-toggle")) {
        const on = target.hasAttribute(name2) && !/^(false|0)$/i.test(target.getAttribute(name2).trim());
        const track = state.time?.tracks.get(target);
        if (track && name2 === "o-paused") track.manual = on && state.time.motion.matches;
        if (on) target.removeAttribute(name2);
        else target.setAttribute(name2, "");
        return;
      }
      if (name2 === "o-progress") {
        target.setAttribute(name2, progressValue(control));
        return;
      }
      if (control.type === "checkbox") {
        write(target, name2, control.checked ? isProperty(name2) ? control.getAttribute("value") ?? "1" : "" : null);
      } else if (read(target, name2, true) !== withUnit(target, name2, control.value)) {
        write(target, name2, withUnit(target, name2, control.value));
      } else if (control.value.trim() && name2.startsWith("o-")) {
        state.cameras?.get(target)?.handle.set({ [name2.slice(2).replace(/-(.)/g, (_, letter) => letter.toUpperCase())]: Number(control.value) });
      }
    };
    for (const event of ["click", "input", "change"]) listen(state.scope, event, send);
    listen(state.scope, "focusout", (event) => {
      if (editing.delete(event.target)) state.queue();
    });
  }
  function syncControls(state, scan, source, ticking = false) {
    if (scan) {
      releaseControls(state);
      state.bindings = state.scope.querySelectorAll(controls);
      state.scrubbers = [...state.bindings].filter((c) => c.getAttribute("o-bind")?.trim().endsWith(":o-progress"));
    }
    for (const control of (ticking ? state.scrubbers : state.bindings) || []) {
      const ref = resolve(state.scope, control);
      if (!ref.target) {
        if (ref.error) warnOnce(control, ref.error, ref.error);
        releaseButton(state, control);
        continue;
      }
      if (control.type === "file" || source && ref.target !== source || isEditing(control)) continue;
      const camera2 = state.cameras?.get(ref.target)?.handle.state;
      const key = ref.name.startsWith("o-") ? ref.name.slice(2) : "";
      const progress = key === "progress" ? state.time?.tracks.get(ref.target)?.progress : null;
      const property = isProperty(ref.name);
      let value = progress != null ? String(progressValue(control, progress)) : camera2 && Object.hasOwn(camera2, key) ? String(camera2[key]) : read(ref.target, ref.name, property && control.type === "checkbox");
      const unit = property && value !== null && NUMBER2.test(control.value.trim() || "0") ? value.match(WITH_UNIT) : null;
      if (unit && control.type !== "checkbox") value = unit[1];
      if (control.localName === "button") {
        const current = control.getAttribute("aria-pressed");
        const next = String(control.hasAttribute("o-toggle") ? value !== null && !/^(false|0)$/i.test(value.trim()) : value === control.value);
        const saved = pressed.get(control);
        if (!saved || saved.scope !== state.scope || saved.value !== next || current !== next) {
          const original = saved?.value === current ? saved.original : current;
          pressed.set(control, { scope: state.scope, original, value: next });
        }
        if (current !== next) control.setAttribute("aria-pressed", next);
      } else if (control.type === "checkbox") control.checked = value !== null && (property || !/^(false|0)$/i.test(value.trim()));
      else if (control.type === "radio") control.checked = value === control.value;
      else if (value !== null && control.value !== value) control.value = value;
    }
  }

  // src/js/orbit-fit.js
  var FIT = '.auto-fit:not([o-layout]), [o-layout="fit"]';
  var ITEM = ".satellite:not(.at-center, .at-value)";
  var RAD = Math.PI / 180;
  var FLOW = { position: "relative", overflow: "auto", corner: "0", events: "auto" };
  function write2(element, key, value) {
    const name2 = "--o-layout-fit-" + key;
    if (value == null) element.style.removeProperty(name2);
    else setLayoutProperty(element, name2, value);
  }
  function place(item, point, origin) {
    write2(item, "angle", point && point.angle + "deg");
    write2(item, "radius", point && point.radius + "px");
    if (origin || !point) {
      write2(item, "cx", origin?.x);
      write2(item, "cy", origin?.y);
    }
  }
  function flow(ring, enabled) {
    for (const [key, value] of Object.entries(FLOW)) write2(ring, key, enabled ? value : null);
  }
  function packRow(items, placed, radius, { from, direction, range, gap, gapY, direct, fit: fit2, center: center2 }) {
    const start = placed.length;
    const step = Math.max(0.5, 1 / (Math.max(radius, 1) * RAD));
    const open = range === 360 || direct && !fit2;
    function trial(limit2, scale, even = false) {
      placed.length = start;
      let arc2 = 0;
      for (let i = start; i < limit2; i++) {
        const { w, h } = items[i];
        if (even) arc2 = (i - start) * scale;
        else if (i > start) arc2 += (items[i - 1].w + w + gap) * scale;
        const end = !even && open && i > start ? range - (w + items[start].w + gap) * scale : range;
        while (arc2 <= end + 1e-6) {
          const angle = from + direction * arc2;
          const x = radius * Math.sin(angle * RAD);
          const y = -radius * Math.cos(angle * RAD);
          const overlaps2 = (p) => Math.abs(p.x - x) < w + p.w + gap && Math.abs(p.y - y) < h + p.h + gapY;
          if (!(center2 && overlaps2(center2)) && !placed.some(overlaps2)) {
            placed.push({ angle, radius, x, y, w, h });
            break;
          }
          if (even) return placed.length;
          arc2 += step;
        }
        if (placed.length <= i) break;
      }
      return placed.length;
    }
    if (direct) {
      const steps = items.length - start - (open ? 0 : 1);
      if (trial(items.length, range / Math.max(1, steps), true) === items.length) return;
    }
    const limit = trial(items.length, 0);
    if (limit <= start + 1) return;
    let length = open ? items[start].w + items[limit - 1].w + gap : 0;
    for (let i = start + 1; i < limit; i++) length += items[i - 1].w + items[i].w + gap;
    let lo = 0, hi = range / length;
    if (trial(limit, hi) === limit) return;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      if (trial(limit, mid) === limit) lo = mid;
      else hi = mid;
    }
    trial(limit, lo);
  }
  function gapSize(ring, value, extent) {
    if (value.includes("(")) {
      const length = value.replace(/([\d.]+(?:e[+-]?\d+)?)%/gi, (_, n) => n * extent / 100 + "px");
      return cssNumber(ring, length, 0, "length");
    }
    const size2 = parseFloat(value) || 0;
    return value.endsWith("%") ? size2 * extent / 100 : size2;
  }
  function marginBox(style, width, height) {
    const left = parseFloat(style.marginLeft) || 0;
    const top = parseFloat(style.marginTop) || 0;
    const extraX = Math.max(0, left) + Math.max(0, parseFloat(style.marginRight) || 0);
    const extraY = Math.max(0, top) + Math.max(0, parseFloat(style.marginBottom) || 0);
    return {
      width: width + extraX,
      height: height + extraY,
      dx: extraX / 2 + Math.min(0, left),
      dy: extraY / 2 + Math.min(0, top)
    };
  }
  function revealFocus(ring) {
    const active = ring.getRootNode().activeElement;
    if (!active || active === ring || !ring.contains(active)) return;
    const bounds = ring.getBoundingClientRect();
    let item = active;
    while (item.parentElement !== ring) item = item.parentElement;
    const rect = (item.offsetWidth <= ring.clientWidth && item.offsetHeight <= ring.clientHeight ? item : active).getBoundingClientRect();
    if (!bounds.width || !bounds.height || !rect.width || !rect.height) return;
    function shift(start, length, scale, border, extent) {
      const near = start * scale - border;
      const far = near + length * scale - extent;
      if (near < 0 && far < 0) return Math.floor(Math.max(near, far));
      if (near > 0 && far > 0) return Math.ceil(Math.min(near, far));
      return 0;
    }
    const left = shift(rect.left - bounds.left, rect.width, ring.offsetWidth / bounds.width, ring.clientLeft, ring.clientWidth);
    const top = shift(rect.top - bounds.top, rect.height, ring.offsetHeight / bounds.height, ring.clientTop, ring.clientHeight);
    if (left || top) ring.scrollBy({ left, top, behavior: "instant" });
  }
  function measured2(element) {
    if (element.offsetWidth == null) {
      const rect = element.getBoundingClientRect();
      return rect.width + " " + rect.height;
    }
    return element.offsetWidth + " " + element.offsetHeight + " " + element.clientWidth + " " + element.clientHeight;
  }
  function layout(ring, entry, view, sizes) {
    const { items: members, box, direct } = entry;
    const input = ring.getAttribute("o-fit-gap")?.trim();
    const explicit = input && Number.isFinite(+input) && +input >= 0;
    write2(ring, "gap", explicit ? +input + "px" : null);
    const style = view.getComputedStyle(ring);
    const left = direct ? parseFloat(style.paddingLeft) : 0;
    const top = direct ? parseFloat(style.paddingTop) : 0;
    const boxWidth = box?.clientWidth ?? view.innerWidth;
    const boxHeight = box?.clientHeight ?? view.innerHeight;
    if (box) sizes.set(box, measured2(box));
    let invalid2 = direct && style.position === "static" ? "static" : "";
    const wasRadial = direct && ring.hasAttribute("data-orbit-flow");
    const scrollLeft = direct && !wasRadial ? ring.scrollLeft : 0;
    const scrollTop = direct && !wasRadial ? ring.scrollTop : 0;
    if (direct && members.size && !wasRadial) {
      ring.setAttribute("data-orbit-flow", "");
      if (ring.clientWidth < boxWidth || ring.clientHeight < boxHeight) invalid2 || (invalid2 = "collapse");
    }
    const width = boxWidth - left - (direct ? parseFloat(style.paddingRight) : 0);
    const height = boxHeight - top - (direct ? parseFloat(style.paddingBottom) : 0);
    const options = {
      direct,
      from: cssNumber(ring, style.getPropertyValue("--o-from"), 0, "angle"),
      direction: cssNumber(ring, style.getPropertyValue("--o-direction"), 1) < 0 ? -1 : 1,
      range: Math.max(0, Math.min(360, cssNumber(ring, style.getPropertyValue("--o-range"), 360, "angle"))),
      fit: cssNumber(ring, style.getPropertyValue("--o-fit-range"), 0) > 0,
      gap: gapSize(ring, style.columnGap, width),
      gapY: gapSize(ring, direct ? style.rowGap : style.columnGap, height)
    };
    const items = [];
    let radius = Math.floor(Math.min(ring.offsetWidth, ring.offsetHeight) / 2);
    let area = 0, rowHeight = 0;
    for (const element of members) {
      const rect = element.offsetWidth == null ? element.getBoundingClientRect() : null;
      const ew = rect ? rect.width : element.offsetWidth, eh = rect ? rect.height : element.offsetHeight;
      sizes.set(element, measured2(element));
      if (!ew || !eh) {
        place(element, null);
        continue;
      }
      const childStyle = direct && view.getComputedStyle(element);
      if (direct && childStyle.position !== "absolute") invalid2 || (invalid2 = "position");
      const { width: w, height: h, dx, dy } = direct ? marginBox(childStyle, ew, eh) : { width: ew, height: eh };
      const item = { element, w: (w + 1) / 2, h: (h + 1) / 2, dx, dy };
      if (direct && element.classList.contains("at-center")) {
        if (options.center) invalid2 || (invalid2 = "centers");
        else if (w > width || h > height) invalid2 || (invalid2 = "center-size");
        if (options.center) place(options.center.element, null);
        options.center = { ...item, x: 0, y: 0, radius: 0, angle: 0 };
        continue;
      }
      items.push(item);
      radius = Math.min(radius, (width - w) / 2 - 1, (height - h) / 2 - 1);
      rowHeight = Math.max(rowHeight, h + 1);
      area += w * h;
    }
    const placed = [];
    if (!invalid2 && area <= width * height && items.length) {
      while (radius >= 0 && placed.length < items.length) {
        const start = placed.length;
        packRow(items, placed, radius, options);
        if (radius === 0) break;
        const inset = placed.length > start ? rowHeight + options.gapY : Math.max(4, rowHeight / 4);
        radius = Math.max(0, radius - inset);
      }
    }
    const overflow = !!invalid2 || placed.length !== items.length;
    entry.reason = invalid2 || (area > width * height ? "area" : overflow ? "spacing" : "");
    entry.space = { width, height, left, top, gap: options.gap, gapY: options.gapY };
    function origin(item) {
      if (direct && !overflow) return { x: left + width / 2 - item.dx + "px", y: top + height / 2 - item.dy + "px" };
    }
    if (direct) {
      ring.toggleAttribute("data-orbit-flow", !overflow && !!(items.length || options.center));
      if (options.center) place(options.center.element, overflow ? null : options.center, origin(options.center));
    } else flow(ring, overflow);
    items.forEach((item, i) => place(item.element, overflow ? null : placed[i], origin(item)));
    if (direct && overflow) {
      if (scrollLeft || scrollTop) ring.scrollTo({ left: scrollLeft, top: scrollTop, behavior: "instant" });
      if (wasRadial || entry.width !== boxWidth || entry.height !== boxHeight) revealFocus(ring);
    }
    entry.width = boxWidth;
    entry.height = boxHeight;
  }
  function watch(fit2, ring, target) {
    if (!target) return;
    if (!fit2.targets.has(target)) {
      fit2.targets.set(target, /* @__PURE__ */ new Set());
      fit2.resize.observe(target, { box: "border-box" });
    }
    fit2.targets.get(target).add(ring);
  }
  function unwatch(fit2, ring, target) {
    const owners = fit2.targets.get(target);
    if (!owners) return;
    owners.delete(ring);
    if (!owners.size) {
      fit2.resize.unobserve(target);
      fit2.targets.delete(target);
    }
  }
  function release2(fit2, ring, next) {
    const old = fit2.members.get(ring);
    if (!old) return;
    if (old.box !== next?.box) unwatch(fit2, ring, old.box);
    for (const item of old.items) {
      if (next?.items.has(item)) continue;
      unwatch(fit2, ring, item);
      const owner2 = layoutOwner(item)?.fit;
      if (owner2 !== fit2 && owner2?.members.get(item.parentElement)?.items.has(item)) continue;
      place(item, null);
    }
    if (!next) {
      fit2.members.delete(ring);
      const owner2 = layoutOwner(ring)?.fit;
      if (owner2 !== fit2 && owner2?.members.has(ring)) return;
      if (old.direct) ring.removeAttribute("data-orbit-flow");
      else flow(ring, false);
      write2(ring, "gap", null);
    }
  }
  function disposeFit(state) {
    if (!state.fit) return;
    state.fit.resize.disconnect();
    for (const ring of state.fit.members.keys()) release2(state.fit, ring);
    state.fit = null;
  }
  function updateFit(state, rings, flows) {
    const active = rings.filter((ring) => ring.matches(FIT)).concat(flows);
    if (!state.fit && !active.length) return;
    state.fit ?? (state.fit = {
      members: /* @__PURE__ */ new Map(),
      targets: /* @__PURE__ */ new Map(),
      sizes: /* @__PURE__ */ new WeakMap(),
      resize: new state.view.ResizeObserver((entries) => {
        const dirty = /* @__PURE__ */ new Set();
        for (const { target } of entries) {
          if (state.fit?.sizes.get(target) === measured2(target)) continue;
          for (const ring of state.fit?.targets.get(target) || []) dirty.add(ring);
        }
        for (const ring of dirty) state.invalidate(ring);
      })
    });
    const fit2 = state.fit;
    for (const [ring, { direct }] of fit2.members) {
      if (direct ? !state.flows.has(ring) : !state.rings.has(ring) || !ring.matches(FIT)) release2(fit2, ring);
    }
    for (const ring of active) {
      const direct = state.flows.has(ring);
      const box = direct ? ring : composedClosest(ring.parentElement, ".bigbang, .satellite");
      const items = new Set([...ring.children].filter((item) => direct ? !item.matches("script, style, template, [data-orbit-measure], [o-link]") : item.matches(ITEM)));
      release2(fit2, ring, { box, items });
      watch(fit2, ring, box);
      for (const item of items) watch(fit2, ring, item);
      fit2.members.set(ring, { ...fit2.members.get(ring), box, items, direct });
    }
    for (const ring of active) layout(ring, fit2.members.get(ring), state.view, fit2.sizes);
    if (!fit2.members.size) disposeFit(state);
  }

  // src/js/orbit-forces.js
  var MAX_STEPS = 144;
  var LIMIT2 = 128;
  var GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  function parameter(element, name2, min = 0) {
    const raw = element.getAttribute(name2);
    const value = Number(raw);
    if (!raw?.trim() || !Number.isFinite(value)) return 1;
    return Math.min(20, Math.max(min, value));
  }
  function contain(node) {
    const limit = Math.max(0, 1 - node.radius);
    const d2 = node.x * node.x + node.y * node.y;
    if (d2 <= limit * limit) return;
    const distance = Math.sqrt(d2);
    node.x *= limit / distance;
    node.y *= limit / distance;
  }
  function body(el, index, count, diameter, previous) {
    const style = el.ownerDocument.defaultView.getComputedStyle(el);
    const radius = Math.max(parseFloat(style.width), parseFloat(style.height)) / diameter || 0;
    const mass = parameter(el, "o-mass", 0.1);
    const pin = el.getAttribute("o-pin");
    const point = pin?.trim().split(/[\s,]+/).map(Number);
    const angle = index * GOLDEN_ANGLE;
    const r = 0.8 * Math.sqrt((index + 0.5) / count);
    const start = pin !== null && point.length === 2 && point.every(Number.isFinite) ? { x: point[0], y: point[1] } : pin === null && previous;
    const node = {
      el,
      radius,
      mass,
      pin,
      inverse: pin === null ? 1 / mass : 0,
      x: start ? start.x : r * Math.sin(angle),
      y: start ? start.y : -r * Math.cos(angle),
      vx: 0,
      vy: 0
    };
    contain(node);
    return node;
  }
  function interact(a, b, repel) {
    const x = a.x - b.x, y = a.y - b.y;
    const d2 = x * x + y * y + 0.01;
    let force = repel / (d2 * Math.sqrt(d2));
    if (a.target === b) force -= 0.016 * Math.sqrt(b.mass);
    if (b.target === a) force -= 0.016 * Math.sqrt(a.mass);
    a.vx += x * force * a.inverse;
    a.vy += y * force * a.inverse;
    b.vx -= x * force * b.inverse;
    b.vy -= y * force * b.inverse;
  }
  function separate(a, b) {
    const inverse = a.inverse + b.inverse;
    const gap = a.radius + b.radius + 8e-3;
    let x = a.x - b.x, y = a.y - b.y;
    const d2 = x * x + y * y;
    if (!inverse || d2 >= gap * gap) return;
    const distance = Math.sqrt(d2);
    if (distance === 0) x = 1;
    const correction = (gap - distance) / ((distance || 1) * inverse);
    a.x += x * correction * a.inverse;
    a.y += y * correction * a.inverse;
    b.x -= x * correction * b.inverse;
    b.y -= y * correction * b.inverse;
  }
  function advance(sim) {
    const { nodes, gravity, repel } = sim;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = 0; j < i; j++) interact(a, nodes[j], repel);
    }
    for (const a of nodes) {
      a.oldX = a.x;
      a.oldY = a.y;
      if (!a.inverse) continue;
      a.vx -= gravity * a.x;
      a.vy -= gravity * a.y;
      const damping = Math.min(0.74, 0.07 / (Math.hypot(a.vx, a.vy) || 1));
      a.x += a.vx * damping;
      a.y += a.vy * damping;
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < nodes.length; i++) {
        for (let j = 0; j < i; j++) separate(nodes[i], nodes[j]);
      }
      for (const node of nodes) contain(node);
    }
    let speed = 0;
    for (const a of nodes) {
      a.vx = a.x - a.oldX;
      a.vy = a.y - a.oldY;
      speed = Math.max(speed, Math.abs(a.vx), Math.abs(a.vy));
    }
    sim.steps++;
    return sim.steps < MAX_STEPS && speed > 15e-5;
  }
  function place2(el, x, y) {
    setLayoutProperty(el, "--o-layout-force-x", x.toFixed(6));
    setLayoutProperty(el, "--o-layout-force-y", y.toFixed(6));
  }
  function release3(sim, view, keep) {
    if (sim.frame) view.cancelAnimationFrame(sim.frame);
    for (const { el } of sim.nodes) {
      if (keep?.has(el) || el.parentElement !== sim.ring && el.parentElement?.getAttribute("o-layout") === "force") continue;
      el.style.removeProperty("--o-layout-force-x");
      el.style.removeProperty("--o-layout-force-y");
    }
  }
  function simulate(state, ring, elements, old) {
    const style = state.view.getComputedStyle(ring);
    const diameter = Math.min(parseFloat(style.width), parseFloat(style.height));
    const previous = new Map(old?.nodes.map((node) => [node.el, node]));
    const nodes = elements.map((el, i) => body(el, i, elements.length, diameter, previous.get(el)));
    const byId = new Map(nodes.filter((n) => n.el.id).map((n) => [n.el.id, n]));
    for (const node of nodes) node.target = byId.get(node.el.getAttribute("o-attract"));
    const gravity = 0.012 * parameter(ring, "o-gravity");
    const repel = 4e-3 * parameter(ring, "o-repel") / nodes.length;
    if (old && old.gravity === gravity && old.repel === repel && nodes.length === old.nodes.length && nodes.every((node, i) => {
      const before2 = old.nodes[i];
      return before2.el === node.el && before2.mass === node.mass && before2.pin === node.pin && before2.radius === node.radius && before2.target?.el === node.target?.el;
    })) {
      if (!old.frame) for (const { el, x, y } of old.nodes) place2(el, x, y);
      return old;
    }
    if (old) release3(old, state.view, new Set(elements));
    const sim = { ring, nodes, gravity, repel, steps: 0, frame: 0 };
    const reduced = state.view.matchMedia("(prefers-reduced-motion: reduce)");
    function run(timestamp) {
      sim.frame = 0;
      if (!ring.isConnected || state.disposed || ring.getAttribute("o-layout") !== "force") return;
      const batch = reduced.matches || state.doc.hidden ? MAX_STEPS : 3;
      let moving;
      for (let i = 0; i < batch; i++) {
        moving = advance(sim);
        if (!moving) break;
      }
      for (const { el, x, y } of nodes) place2(el, x, y);
      if (timestamp !== void 0) state.moved();
      if (moving) sim.frame = state.view.requestAnimationFrame(run);
    }
    run();
    return sim;
  }
  function updateForces(state, rings) {
    const systems = state.forces || (state.forces = /* @__PURE__ */ new Map());
    for (const [ring, sim] of systems) {
      if (state.rings.has(ring) && ring.getAttribute("o-layout") === "force") continue;
      release3(sim, state.view);
      systems.delete(ring);
    }
    for (const ring of rings) {
      if (ring.getAttribute("o-layout") !== "force") continue;
      const elements = [...ring.querySelectorAll(`:scope > .satellite:not(.at-center, .at-value, ${HIDDEN})`)];
      const old = systems.get(ring);
      if (elements.length > LIMIT2) warnOnce(ring, "force-count", `Force layout supports up to ${LIMIT2} satellites. Using radial positions.`);
      if (!elements.length || elements.length > LIMIT2 || !ring.clientWidth || !ring.clientHeight) {
        if (old) release3(old, state.view);
        systems.delete(ring);
        continue;
      }
      systems.set(ring, simulate(state, ring, elements, old));
    }
  }
  function disposeForces(state) {
    for (const sim of state.forces?.values() || []) release3(sim, state.view);
    state.forces?.clear();
  }

  // src/js/orbit-geometry.js
  function polar(x, y) {
    const radius = Math.hypot(x, y);
    const angle = radius === 0 ? 0 : (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
    return { angle, radius, x, y };
  }
  function probeFor(doc, transform) {
    const probe = doc.createElement("span");
    probe.setAttribute("data-orbit-measure", "");
    probe.style.cssText = `all:initial!important;position:absolute!important;left:50%!important;top:50%!important;
    width:0!important;height:0!important;visibility:hidden!important;pointer-events:none!important;
    transform:${transform}!important`;
    return probe;
  }
  var zoomedMatrices = /* @__PURE__ */ new WeakMap();
  function translationScale(mark2, view) {
    const zoom = mark2.currentCSSZoom;
    if (!zoom || zoom === 1) return 1;
    const doc = mark2.ownerDocument;
    if (!zoomedMatrices.has(doc)) {
      const probe = probeFor(doc, "translateX(1px)");
      mark2.append(probe);
      try {
        const matrix = new view.DOMMatrixReadOnly(view.getComputedStyle(probe).transform);
        zoomedMatrices.set(doc, matrix.m41 !== 1);
      } finally {
        probe.remove();
      }
    }
    return zoomedMatrices.get(doc) ? zoom : 1;
  }
  function position(mark2) {
    const view = mark2?.ownerDocument?.defaultView;
    if (!view || !mark2.isConnected || !mark2.matches(".satellite, .vector, [data-orbit-point]")) return null;
    const painted = paintedPosition(mark2, true);
    if (painted) return { ...polar(painted.x, painted.y), z: 0 };
    const transform = view.getComputedStyle(mark2).transform;
    if (!transform || transform === "none") return null;
    let matrix = new view.DOMMatrixReadOnly(transform);
    const scene = mark2.parentElement;
    if (scene?.hasAttribute("data-orbit-scene")) {
      const probe = probeFor(mark2.ownerDocument, "var(--o-view)");
      try {
        scene.append(probe);
        const camera2 = new view.DOMMatrixReadOnly(view.getComputedStyle(probe).transform);
        matrix = camera2.inverse().multiply(matrix);
      } finally {
        probe.remove();
      }
    }
    const { m41: x, m42: y, m43: z } = matrix;
    const scale = translationScale(mark2, view);
    return { ...polar(x / scale, y / scale), z: z / scale };
  }
  function reachOf(space) {
    const radius = space.hasAttribute("data-orbit-scene") ? "var(--o-scene-radius, 40cqmin)" : "calc(var(--o-force, 100cqmin) * var(--o-force-ratio, 1) / 2)";
    const probe = probeFor(space.ownerDocument, `translateX(${radius})`);
    try {
      space.append(probe);
      const { transform } = space.ownerDocument.defaultView.getComputedStyle(probe);
      return new DOMMatrixReadOnly(transform === "none" ? "" : transform).m41;
    } finally {
      probe.remove();
    }
  }
  var AXIS = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  function matrixOf(element) {
    const { translate, rotate, scale, transform } = element.ownerDocument.defaultView.getComputedStyle(element);
    const matrix = new DOMMatrix(transform === "none" ? "" : transform);
    if ((!scale || scale === "none") && (!rotate || rotate === "none") && (!translate || translate === "none")) return matrix;
    const before2 = new DOMMatrix();
    if (translate && translate !== "none") before2.translateSelf(...translate.split(" ").map(parseFloat));
    if (rotate && rotate !== "none") {
      const parts = rotate.split(" ");
      const axis = parts.length === 1 ? AXIS.z : AXIS[parts[0]] || parts.slice(0, 3).map(Number);
      before2.rotateAxisAngleSelf(...axis, parseFloat(parts.at(-1)));
    }
    if (scale && scale !== "none") {
      const [x, y = x, z = 1] = scale.split(" ").map(Number);
      before2.scaleSelf(x, y, z);
    }
    return before2.multiplySelf(matrix);
  }
  function placeIn(mark2, space) {
    const painted = paintedPlace(mark2);
    let point = painted ? painted.point : position(mark2), element = painted ? painted.space : mark2.parentElement;
    if (!point) return point;
    for (; element && element !== space; element = element.parentElement) {
      point = matrixOf(element).transformPoint(point);
    }
    return point;
  }
  function pointer(element, event, options) {
    if (options?.space === "local") return plane(element, options.z)?.pointer(event) ?? null;
    const box = element.getBoundingClientRect();
    return polar(event.clientX - (box.left + box.width / 2), event.clientY - (box.top + box.height / 2));
  }
  function project(element, { x, y, z = 0 }) {
    return plane(element, z)?.project({ x, y }) ?? null;
  }
  function measure2(element, z, half) {
    const doc = element.ownerDocument;
    const style = doc.defaultView.getComputedStyle(element);
    const dx = (parseFloat(style.borderRightWidth) - parseFloat(style.borderLeftWidth)) / 2;
    const dy = (parseFloat(style.borderBottomWidth) - parseFloat(style.borderTopWidth)) / 2;
    const prefix = element.hasAttribute("data-orbit-scene") ? "var(--o-view) " : "";
    const probes = [[-half, -half], [half, -half], [-half, half], [half, half]].map(([x, y]) => probeFor(doc, `${prefix}translate3d(${x + dx}px,${y + dy}px,${z}px)`));
    try {
      element.append(...probes);
      if (probes[0].offsetParent !== element) return null;
      return probes.map((probe) => probe.getBoundingClientRect());
    } finally {
      for (const probe of probes) probe.remove();
    }
  }
  var difference = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  var cross = (a, b) => a.x * b.y - a.y * b.x;
  function plane(element, z = 0) {
    if (!element?.isConnected || !element.ownerDocument?.defaultView || !Number.isFinite(z)) return null;
    const half = Math.max(32, Math.min(element.clientWidth, element.clientHeight) * 0.45);
    const corners = measure2(element, z, half);
    if (!corners) return null;
    return mapping(...corners, half);
  }
  function mapping(origin, east, south, far, half) {
    const right = difference(east, origin);
    const down = difference(south, origin);
    const diagonal = difference(far, origin);
    const area = cross(right, down);
    if (Math.abs(area) <= 0.04 * Math.max(Math.hypot(right.x, right.y), Math.hypot(down.x, down.y))) return null;
    const a = cross(diagonal, down) / area;
    const b = cross(right, diagonal) / area;
    const scale = a + b - 1;
    if (!(a > 0 && b > 0 && scale > 0)) return null;
    return Object.freeze({
      project({ x, y }) {
        const u = 0.5 + x / (2 * half);
        const v = 0.5 + y / (2 * half);
        const w = scale + (1 - b) * u + (1 - a) * v;
        if (!(w > 0 && Number.isFinite(w))) return null;
        return {
          clientX: origin.x + (a * u * right.x + b * v * down.x) / w,
          clientY: origin.y + (a * u * right.y + b * v * down.y) / w
        };
      },
      pointer({ clientX, clientY }) {
        const offset = { x: clientX - origin.x, y: clientY - origin.y };
        const u = cross(offset, down) / (a * area);
        const v = cross(right, offset) / (b * area);
        const w = 1 - (1 - b) * u - (1 - a) * v;
        if (!(w > 0 && Number.isFinite(w))) return null;
        const x = half * (2 * scale * u / w - 1);
        const y = half * (2 * scale * v / w - 1);
        return polar(Math.abs(x) < 1e-9 ? 0 : x, Math.abs(y) < 1e-9 ? 0 : y);
      }
    });
  }
  function angleDelta(from, to) {
    return ((to - from) % 360 + 540) % 360 - 180;
  }
  function lerpAngle(from, to, t) {
    return from + angleDelta(from, to) * t;
  }

  // src/js/orbit-dots.js
  var FEW = 600;
  var WIDE = 12;
  var PHASES = 4;
  var FINE = 4;
  var areDots = (marks) => marks.length > FEW && marks.every((mark2) => !mark2 || mark2.point && mark2.fill && !mark2.border && !mark2.arc && !mark2.text && !mark2.inner && !mark2.dx && !mark2.dy);
  function tint(doc, marks) {
    const known = /* @__PURE__ */ new Map(), fills = [...new Set(marks.map((mark2) => mark2?.fill))].filter(Boolean);
    const canvas = doc.createElement("canvas");
    canvas.width = fills.length;
    canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    fills.forEach((fill, i) => {
      context.fillStyle = fill;
      context.fillRect(i, 0, 1, 1);
    });
    const { data } = context.getImageData(0, 0, fills.length, 1);
    fills.forEach((fill, i) => known.set(fill, i * 4));
    const colors = new Uint32Array(marks.length), alphas = new Float32Array(marks.length);
    marks.forEach((mark2, i) => {
      if (!mark2) return;
      const at = known.get(mark2.fill);
      colors[i] = data[at] | data[at + 1] << 8 | data[at + 2] << 16;
      alphas[i] = data[at + 3] / 255 * mark2.alpha;
    });
    return { colors, alphas };
  }
  function stampFor(radius, width) {
    const reach = Math.ceil(radius), size2 = 2 * reach + 1, all = [];
    const spots = Array.from({ length: PHASES }, (_, i) => reach + (i + 0.5) / PHASES);
    for (const cy of spots) for (const cx of spots) {
      const steps = [], lights = [];
      for (let y = 0; y < size2; y++) for (let x = 0; x < size2; x++) {
        let inside = 0;
        for (let i = 0; i < FINE; i++) for (let j = 0; j < FINE; j++) {
          const u = x + (i + 0.5) / FINE - cx, v = y + (j + 0.5) / FINE - cy;
          inside += Math.max(0, Math.min(1, (radius - Math.hypot(u, v)) * FINE + 0.5));
        }
        const light = Math.round(inside / FINE ** 2 * 255);
        if (!light) continue;
        steps.push(y * width + x);
        lights.push(light);
      }
      all.push({ steps: Int32Array.from(steps), lights: Uint8Array.from(lights) });
    }
    return { radius, reach, size: size2, all };
  }
  function layerFor(surface, w, h) {
    let layer = surface.dots;
    if (layer?.canvas.width === w && layer.canvas.height === h) return layer;
    const canvas = surface.canvas.ownerDocument.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext("2d"), image = context.createImageData(w, h);
    layer = surface.dots = { canvas, context, image, pixels: new Uint32Array(image.data.buffer), stamps: /* @__PURE__ */ new Map(), top: 0, bottom: 0 };
    return layer;
  }
  function drawDots(context, surface, record, { a, b, c, d, e, f, size: size2, scale, w, h, opacity }) {
    const { marks, x, y, order, places } = record;
    const { length } = marks, seen = record.seen ?? (record.seen = new Uint32Array(length)), cx = w / 2, cy = h / 2, s = size2 * scale;
    let count = 0;
    for (let k = 0; k < length; k++) {
      const i = order ? order[k] : k, mark2 = marks[i];
      if (!mark2 || places?.[i] === null) continue;
      const radius = mark2.w / 2 * s, sx = cx + (a * x[i] + c * y[i] + e) * scale, sy = cy + (b * x[i] + d * y[i] + f) * scale;
      if (sx + radius < 0 || sx - radius > w || sy + radius < 0 || sy - radius > h) continue;
      if (radius > WIDE) return false;
      seen[count++] = i;
    }
    if (count <= FEW) return false;
    const { colors, alphas } = record.tints ?? (record.tints = tint(surface.canvas.ownerDocument, marks));
    const layer = layerFor(surface, w, h), { pixels, stamps } = layer;
    pixels.fill(0, layer.top * w, layer.bottom * w);
    let left = w, right = 0, top = h, bottom = 0;
    if (stamps.size > 64) stamps.clear();
    let stamp = null;
    for (let k = 0; k < count; k++) {
      const i = seen[k], radius = marks[i].w / 2 * s;
      if (stamp?.radius !== radius) {
        stamp = stamps.get(radius);
        if (!stamp) stamps.set(radius, stamp = stampFor(radius, w));
      }
      const sx = cx + (a * x[i] + c * y[i] + e) * scale, sy = cy + (b * x[i] + d * y[i] + f) * scale;
      const px3 = Math.floor(sx), py = Math.floor(sy), { reach, size: side } = stamp;
      const { steps, lights } = stamp.all[((sy - py) * PHASES | 0) * PHASES + ((sx - px3) * PHASES | 0)];
      const x0 = px3 - reach, y0 = py - reach, x1 = x0 + side, y1 = y0 + side;
      if (x1 <= 0 || y1 <= 0 || x0 >= w || y0 >= h) continue;
      const whole = x0 >= 0 && y0 >= 0 && x1 <= w && y1 <= h;
      if (x0 < left) left = x0;
      if (x1 > right) right = x1;
      if (y0 < top) top = y0;
      if (y1 > bottom) bottom = y1;
      const color = colors[i], alpha = alphas[i], corner = y0 * w + x0;
      for (let n = 0; n < steps.length; n++) {
        const step = steps[n];
        if (!whole) {
          const v = step / w | 0, u = x0 + step - v * w;
          if (u < 0 || u >= w || y0 + v < 0 || y0 + v >= h) continue;
        }
        const at = corner + step, under = pixels[at], own = lights[n] * alpha;
        if (own > 254.5) pixels[at] = color | 4278190080;
        else if (!under) pixels[at] = color | own + 0.5 << 24;
        else {
          const rest = (under >>> 24) * (1 - own / 255), both = own + rest, part = own / both;
          const red = under & 255, green = under >>> 8 & 255, blue = under >>> 16 & 255;
          pixels[at] = red + ((color & 255) - red) * part + 0.5 | green + ((color >>> 8 & 255) - green) * part + 0.5 << 8 | blue + ((color >>> 16 & 255) - blue) * part + 0.5 << 16 | both + 0.5 << 24;
        }
      }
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

  // src/js/orbit-render.js
  var CAMERA3 = Symbol.for("zumer.orbit.camera.v1");
  var MARKS = Symbol.for("zumer.orbit.marks.v1");
  var RECORD = Symbol.for("zumer.orbit.painted.v1");
  var PAINTED = "data-orbit-painted";
  var CANVAS = "data-orbit-canvas";
  var GROW = "data-orbit-grow";
  var RADIANS = Math.PI / 180;
  var REST = 160;
  var MANY = 250;
  var CURVES = ["spiral", "logarithmic", "superellipse", "fibonacci", "path", "bezier"];
  var WRITTEN_CURVES = ["path", "bezier", "superellipse"];
  var FLAT = [...CURVES, "ring", null];
  var CURVE = ["o-layout", "o-turns", "o-path-ratio", "o-exponent", "o-bezier", "o-path"];
  var POSE = /^(?:--o-(?:from|range|direction|offset|fit-range|track|track-width|zoom-grow)|opacity|clip-path)$/;
  var INHERITED = /^(?:--|color$|font|visibility$)/;
  var LIVE = '[o-layout="force"], [o-layout="fit"], .auto-fit';
  var around;
  var isFlat = (ring) => !ring.hasAttribute("data-orbit-poses") && !ring.matches(LIVE) && !ring.parentElement?.matches(".depth");
  var recordOf = (state, ring) => state.painted.get(ring) || state.lined.get(ring);
  function isPainted(ring) {
    let held = false;
    if (ring.getAttribute("o-render")?.trim() !== "canvas") {
      const outer = ring.parentElement?.closest(".bigbang, [data-orbit-ring][o-render]");
      held = !!outer?.hasAttribute("o-render") && isPainted(outer);
      if (!held) return false;
    }
    if (isFlat(ring)) return true;
    warnOnce(ring, "render-lane", 'o-render="canvas" paints flat rings. A lane with depth, a 3D layout, fit or force ' + (held ? "does not show inside one." : "stays as HTML."));
    return false;
  }
  function onlyMoves(state, record) {
    const { target, attributeName: name2, oldValue } = record;
    if (!state.painted?.has(target)) return false;
    if (CURVE.includes(name2)) {
      const painted2 = state.painted.get(target);
      painted2.styled = false;
      return FLAT.includes(target.getAttribute("o-layout")) && FLAT.includes(painted2.layout);
    }
    if (name2 !== "style") return false;
    const was = declarations(oldValue), is = declarations(target.getAttribute("style"));
    const changed = [.../* @__PURE__ */ new Set([...was.keys(), ...is.keys()])].filter((key) => was.get(key) !== is.get(key) && !key.startsWith("--o-layout-"));
    if (!changed.every((key) => POSE.test(key))) return false;
    const painted = state.painted.get(target);
    if (!changed.every((key) => PLAIN[key]?.(painted, is.get(key) ?? ""))) painted.styled = false;
    return true;
  }
  var PLAIN = {
    opacity: (record, value) => /^[\d.]+$/.test(value) && Number.isFinite(record.opacity = Math.min(1, Number(value))),
    "clip-path": (record, value) => /^circle\([\d.]+px\)$/.test(value) && (record.cut = cutOf(value)) < Infinity
  };
  function cutOf(clip) {
    const found = clip?.match(/^circle\(([\d.e+-]+)px(?: at (?:50% 50%|center(?: center)?))?\)$/i);
    return found ? Number(found[1]) : Infinity;
  }
  function repaints(state, { target, attributeName: name2, oldValue }) {
    if (name2.startsWith("o-") || name2.startsWith("data-orbit-")) return false;
    const near = (ring) => ring.contains(target) || target.contains(ring);
    const rings = [...state.painted.keys()].filter(near), lines = [...state.lined.keys()].filter(near);
    if (name2 !== "style" || !rings.length && !lines.length) return !!rings.length;
    const was = declarations(authored(oldValue)), is = declarations(authored(target.getAttribute("style")));
    const changed = [.../* @__PURE__ */ new Set([...was.keys(), ...is.keys()])].filter((key) => was.get(key) !== is.get(key));
    if (state.lined.has(target) && changed.some((key) => key === "opacity" || key === "clip-path")) {
      const line2 = state.lined.get(target);
      place3(state, target, line2);
      state.looked(line2.surface.box);
    }
    if (String(changed) === "opacity" && fades(state, target)) return false;
    return rings.some((ring) => {
      const { box } = state.painted.get(ring).surface;
      return box === target ? changed.some((key) => INHERITED.test(key)) : box.contains(target) && changed.length > 0;
    });
  }
  function fades(state, target) {
    const boxes = /* @__PURE__ */ new Set();
    for (const record of [...state.painted.values(), ...state.lined.values()]) if (record.above.includes(target)) {
      record.veil = null;
      boxes.add(record.surface.box);
    }
    for (const box of boxes) state.looked(box);
    return boxes.size > 0;
  }
  function declarations(text) {
    const found = /* @__PURE__ */ new Map();
    for (const part of String(text || "").split(";")) {
      const colon = part.indexOf(":");
      if (colon > 0) found.set(part.slice(0, colon).trim(), part.slice(colon + 1).trim());
    }
    return found;
  }
  function revealMarks(ring) {
    for (let node = ring; node; node = node.parentElement?.closest(`[${PAINTED}]`)) {
      if (node.hasAttribute(PAINTED)) node.removeAttribute(PAINTED);
    }
  }
  var px = (value) => parseFloat(value) || 0;
  var transparent = (color) => !color || color === "transparent" || /(?:\/|^(?:rgb|hsl)a\(.*,)\s*0(?:\.0+)?%?\s*\)$/.test(color);
  var lengthOf = (mark2, raw, fallback) => !raw.trim() ? fallback : /^\s*[\d.]+(?:px)?\s*$/.test(raw) ? parseFloat(raw) : cssNumber(mark2, raw, fallback, "length");
  function look(view, mark2) {
    const style = view.getComputedStyle(mark2);
    if (style.display === "none") return null;
    const matrix = new DOMMatrix(style.transform === "none" ? "" : style.transform);
    const sides = ["Top", "Right", "Bottom", "Left"].map((side) => ["none", "hidden"].includes(style[`border${side}Style`]) ? null : { width: px(style[`border${side}Width`]), color: style[`border${side}Color`] }).map((side) => side?.width && !transparent(side.color) ? side : null);
    const [first] = sides, whole = first && sides.every((side) => side && side.width === first.width && side.color === first.color);
    const outer = style.boxSizing === "border-box";
    const w = px(style.width) + (outer ? 0 : px(style.paddingLeft) + px(style.paddingRight) + px(style.borderLeftWidth) + px(style.borderRightWidth));
    const h = px(style.height) + (outer ? 0 : px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth));
    const corner = style.borderTopLeftRadius, radius = px(corner);
    const [rx, ry] = [w, h].map((side) => corner.endsWith("%") ? side * Math.min(50, radius) / 100 : Math.min(radius, w / 2, h / 2));
    const text = mark2.childElementCount ? "" : mark2.textContent.trim();
    const missing = [...mark2.children].some((child) => !child.matches(".gravity-spot")) ? "the elements inside it" : style.boxShadow !== "none" ? "its box-shadow" : style.backgroundImage !== "none" ? "its background-image" : "";
    if (missing) {
      warnOnce(mark2.parentElement, "render-content", `o-render="canvas" paints the background color, the border and the text of a mark, not ${missing}. Keep marks like this on a ring of their own, without o-render.`);
    }
    const clip = style.backgroundClip, inner = clip === "padding-box" || clip === "content-box" ? ["Top", "Right", "Bottom", "Left"].map((side) => px(style[`border${side}Width`]) + (clip === "content-box" ? px(style[`padding${side}`]) : 0)) : null;
    return {
      x: matrix.m41,
      y: matrix.m42,
      matrix,
      w,
      h,
      inner: inner?.some(Boolean) ? inner : null,
      border: whole ? first.width : 0,
      sides: !whole && sides.some(Boolean) ? sides : null,
      rx,
      ry,
      fill: transparent(style.backgroundColor) ? "" : style.backgroundColor,
      line: whole ? first.color : "",
      alpha: style.visibility === "hidden" ? 0 : Number(style.opacity),
      text,
      ink: style.color,
      font: text && `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
      trail: lengthOf(mark2, style.getPropertyValue("--o-trail"), 0),
      trailWidth: lengthOf(mark2, style.getPropertyValue("--o-trail-width"), 1),
      // A vector turns with its place on the ring. A curve places satellites only.
      turns: mark2.matches(".vector, .spin-lock"),
      curved: mark2.matches(".satellite:not(.at-center, .at-value)")
    };
  }
  function measure3(state, ring, record) {
    const { view } = state;
    const style = size(state, ring, record);
    const shown = ring.getClientRects().length > 0;
    const data = shown && ring[MARKS];
    if (data) {
      const ink = style.color, font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      record.marks = data.map((item) => {
        const size2 = item.size ?? 4, color = item.color ?? ink;
        return {
          arm: (item.radius ?? 1) * record.radius,
          w: size2,
          h: size2,
          rx: size2 / 2,
          ry: size2 / 2,
          border: 0,
          line: "",
          fill: color,
          ink: color,
          arc: item.arc,
          stroke: item.stroke ?? 1,
          alpha: item.opacity ?? 1,
          dx: item.x ?? 0,
          dy: item.y ?? 0,
          text: String(item.text ?? ""),
          font: item.font ?? font
        };
      });
      record.index = /* @__PURE__ */ new Map();
      record.count = data.length;
      record.slots = slotsOf(data.map((item) => item.weight ?? 1), data.length);
    } else {
      const children = shown ? [...ring.children] : [];
      const elements = children.filter((child) => child.matches(`.satellite:not(${HIDDEN}), .vector:not(${HIDDEN})`));
      if (children.length !== elements.length) {
        const other = children.find((child) => !elements.includes(child) && !child.matches(`${HIDDEN}, [data-orbit-measure], [o-link]`));
        if (other) warnOnce(ring, "render-kind", `o-render="canvas" paints satellites and vectors. <${other.localName}> is not painted: put it on a ring of its own, without o-render.`);
      }
      slot(record, elements);
      record.marks = elements.map((mark2) => look(view, mark2));
    }
    place3(state, ring, record);
    if (!data) fit(record, [...record.index.keys()]);
    const { context } = record.surface, plain = /* @__PURE__ */ new Map([["", ""]]);
    for (const mark2 of record.marks) {
      if (!mark2) continue;
      mark2.point = !mark2.own && !mark2.turns && !mark2.sides && mark2.w === mark2.h && mark2.rx >= mark2.w / 2 - 0.01 && !mark2.inner?.some((side) => side !== mark2.inner[0]);
      if (!plain.has(mark2.fill)) {
        context.fillStyle = mark2.fill;
        plain.set(mark2.fill, context.fillStyle);
      }
      mark2.fill = plain.get(mark2.fill);
    }
    record.dots = areDots(record.marks);
    record.seen = record.tints = null;
    record.order = data ? record.marks.map((_, i) => i).sort((i, j) => {
      const a = record.marks[i].fill, b = record.marks[j].fill;
      return a < b ? -1 : a > b ? 1 : i - j;
    }) : null;
  }
  function size(state, ring, record) {
    const style = state.view.getComputedStyle(ring);
    record.where = null;
    record.clock = state.time?.tracks.get(ring);
    record.layout = ring.getAttribute("o-layout");
    record.ex = Number(style.getPropertyValue("--o-ellipse-x")) || 1;
    record.ey = Number(style.getPropertyValue("--o-ellipse-y")) || 1;
    record.radius = px(style.getPropertyValue("width")) / 2 * record.ex;
    return style;
  }
  function slot(record, elements) {
    const kinds = ["satellite", "vector"].map((kind) => elements.filter((mark2) => mark2.classList.contains(kind)));
    record.index = new Map(elements.map((mark2, i) => [mark2, i]));
    record.count = Math.max(1, ...kinds.map((kind) => kind.length));
    const slots2 = /* @__PURE__ */ new Map();
    for (const kind of kinds) {
      slotsOf(
        kind.map((mark2) => Math.max(0, Number(mark2.getAttribute("o-weight"))) || 1),
        record.count,
        kind.some((mark2) => mark2.hasAttribute("o-weight"))
      ).forEach((slot2, i) => slots2.set(kind[i], slot2));
    }
    record.slots = elements.map((mark2) => slots2.get(mark2));
  }
  function linesOf(state, ring) {
    const { view } = state, style = view.getComputedStyle(ring), track = style.getPropertyValue("--o-track").trim();
    const timed = ring.matches("[o-period], [o-sync]");
    const marks = timed ? [...ring.children].filter((child) => child.matches(`.satellite:not(${HIDDEN}), .vector:not(${HIDDEN})`)) : [];
    const trails2 = marks.some((mark2) => px(view.getComputedStyle(mark2).getPropertyValue("--o-trail")));
    if (!trails2 && (!track || track === "none" || transparent(track)) || !ring.getClientRects().length) return false;
    if (isFlat(ring) && FLAT.includes(ring.getAttribute("o-layout"))) return true;
    warnOnce(ring, "line-lane", "--o-track and --o-trail draw a flat ring or its curve. A lane with depth, a 3D layout, a grid, a list, fit or force has no line.");
    return false;
  }
  function trace(state, ring, record) {
    const { view } = state;
    size(state, ring, record);
    const elements = [...ring.children].filter((child) => child.matches(`.satellite:not(${HIDDEN}), .vector:not(${HIDDEN})`));
    slot(record, elements);
    record.marks = elements.map((mark2) => {
      const style = view.getComputedStyle(mark2), vector = mark2.matches(".vector");
      const inset = style.getPropertyValue("--o-alignment").trim() || style.getPropertyValue("--o-aligment");
      return {
        w: 0,
        h: 0,
        dx: 0,
        dy: 0,
        arm: record.radius - lengthOf(mark2, inset, vector ? 1 : 0),
        ink: style.color,
        alpha: style.visibility === "hidden" ? 0 : Number(style.opacity),
        curved: mark2.matches(".satellite:not(.at-center, .at-value)"),
        trail: lengthOf(mark2, style.getPropertyValue("--o-trail"), 0),
        trailWidth: lengthOf(mark2, style.getPropertyValue("--o-trail-width"), 1)
      };
    });
    place3(state, ring, record);
    if (record.lane || ring.getAnimations?.({ subtree: true }).length) return;
    elements.forEach((element, i) => {
      const { transform } = view.getComputedStyle(element), { m41: x, m42: y } = new DOMMatrix(transform === "none" ? "" : transform);
      if (element.matches('.at-center, .at-value, [o-aim], [class*="angle-"]') && Math.hypot(x - record.x[i], y - record.y[i]) > 1) record.marks[i].fixed = [x, y];
    });
    move(record);
  }
  function slotsOf(weights, count, weighted = true) {
    const { length } = weights;
    if (!length) return [];
    if (!weighted) return weights.map((_, i) => [i, i]);
    let largest = 0;
    for (const weight of weights) largest = Math.max(largest, weight);
    const at = new Float64Array(length + 1);
    for (let i = 0; i < length; i++) at[i + 1] = at[i] + weights[i] / largest;
    const total = at[length], open = at[length - 1], steps = Math.max(1, count - 1);
    return Array.from({ length }, (_, i) => [at[i] / total * count, open ? at[i] / open * steps : 0]);
  }
  var room = (list, length) => list?.length === length ? list.fill(0) : new Float64Array(length);
  function place3(state, ring, record) {
    record.styled = true;
    const style = state.view.getComputedStyle(ring);
    const read2 = (name2, fallback, type) => cssNumber(ring, style.getPropertyValue(name2), fallback, type);
    const { length } = record.marks;
    const fitRange = read2("--o-fit-range", 0);
    const from = read2("--o-from", 0, "angle"), range = read2("--o-range", 360, "angle");
    const direction = read2("--o-direction", 1), offset = read2("--o-offset", 270, "angle");
    const step = range / Math.max(1, record.count - fitRange);
    record.opacity = Number(style.opacity);
    record.cut = cutOf(style.clipPath);
    record.grow = read2("--o-zoom-grow", 1);
    const track = style.getPropertyValue("--o-track").trim();
    record.track = track === "none" || transparent(track) ? "" : track;
    record.trackWidth = lengthOf(ring, style.getPropertyValue("--o-track-width"), 1);
    record.color = style.color;
    const path = CURVES.includes(record.layout) ? state.paths?.get(ring) : null, curve2 = path?.points;
    const turned = (from + (90 + offset) * direction) * RADIANS, side = Math.sign(direction) || 1;
    record.twist = [Math.cos(turned), Math.sin(turned), -Math.sin(turned) * side, Math.cos(turned) * side];
    record.lane = path?.lane;
    record.starts = path?.positions;
    record.carried = NaN;
    const where = curve2 ? null : [from, range, direction, offset, fitRange].join();
    if (where && where === record.where) return;
    record.where = where;
    const angles = record.angles = room(record.angles, length), factors = record.factors = room(record.factors, length);
    let onCurve = 0;
    for (let i = 0; i < length; i++) {
      const point = curve2 && record.marks[i]?.curved ? curve2[onCurve++] : null;
      const slot2 = record.slots[i], closed = slot2[0], open = slot2[1];
      angles[i] = (from + ((point ? point[0] : step * (closed + (open - closed) * fitRange)) + offset) * direction) * RADIANS;
      factors[i] = point ? point[1] : 1;
    }
    record.end = curve2 || fitRange >= 1 ? null : { angle: (from + (range + offset) * direction) * RADIANS, closed: Math.abs(range) >= 360 };
    move(record);
  }
  function carry(record) {
    const { ring, lane: lane2, clock, marks, starts: starts2, twist, ex, ey, x, y } = record;
    if (!lane2 || record.carried === clock.angle) return;
    const once = leaves(ring), places = record.places = [];
    let onCurve = 0;
    marks.forEach((mark2, i) => {
      if (!mark2?.curved) return;
      const t = places[i] = along(starts2[onCurve++], clock.angle / 360, once);
      if (t === null) return;
      const [u, v] = lane2.at(t * lane2.length);
      x[i] = mark2.arm / ex * (twist[0] * u + twist[2] * v);
      y[i] = mark2.arm / ey * (twist[1] * u + twist[3] * v);
    });
    record.carried = clock.angle;
  }
  function move(record) {
    const { marks, angles, factors, ex, ey } = record;
    const x = record.x = room(record.x, marks.length), y = record.y = room(record.y, marks.length);
    for (let i = 0; i < marks.length; i++) {
      const mark2 = marks[i];
      if (!mark2) continue;
      if (mark2.fixed) {
        x[i] = mark2.fixed[0];
        y[i] = mark2.fixed[1];
      } else if (mark2.arm !== void 0) {
        x[i] = mark2.arm * factors[i] / ex * Math.cos(angles[i]);
        y[i] = mark2.arm * factors[i] / ey * Math.sin(angles[i]);
      }
    }
  }
  function fit(record, elements) {
    const { marks, angles, factors, ex, ey } = record;
    const apart = [];
    marks.forEach((mark2, i) => {
      if (!mark2) return;
      const { a, b, c, d } = mark2.matrix;
      mark2.dx = mark2.dy = 0;
      mark2.own = Math.abs(a - 1) + Math.abs(b) + Math.abs(c) + Math.abs(d - 1) > 1e-6 ? [a, b, c, d] : null;
      mark2.at = angles[i];
      if (!settle(mark2, mark2.x, mark2.y, angles[i], factors[i], ex, ey)) apart.push(i);
    });
    if (apart.length) {
      const styles3 = apart.map((i) => elements[i].style.transform);
      for (const i of apart) elements[i].style.setProperty("transform", "var(--o-transform)", "important");
      const places = apart.map((i) => {
        const { transform } = elements[i].ownerDocument.defaultView.getComputedStyle(elements[i]);
        return new DOMMatrix(transform === "none" ? "" : transform);
      });
      apart.forEach((i, k) => {
        const mark2 = marks[i], { m41: x, m42: y } = places[k];
        elements[i].style.removeProperty("transform");
        if (styles3[k]) elements[i].style.transform = styles3[k];
        mark2.dx = mark2.x - x;
        mark2.dy = mark2.y - y;
        if (!settle(mark2, x, y, angles[i], factors[i], ex, ey)) mark2.fixed = [x, y];
      });
    }
    const known = marks.find((mark2) => mark2?.curved && Number.isFinite(mark2.arm));
    for (const mark2 of marks) if (mark2 && Number.isNaN(mark2.arm)) mark2.arm = known ? known.arm : record.radius;
    move(record);
  }
  function settle(mark2, x, y, angle, factor, ex, ey) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const arm = x * ex * cos + y * ey * sin, aside = y * ey * cos - x * ex * sin;
    if (Math.abs(aside) > 0.02 + 1e-4 * Math.abs(arm)) return false;
    mark2.arm = Math.abs(factor) > 1e-6 ? arm / factor : NaN;
    return true;
  }
  function paintedPosition(mark2, moved) {
    const record = mark2.parentElement?.[RECORD], i = record?.index.get(mark2);
    if (i === void 0) return null;
    carry(record);
    const { dx = 0, dy = 0 } = moved && record.marks[i] || {};
    return { x: record.x[i] + dx, y: record.y[i] + dy };
  }
  function paintedPlace(mark2) {
    const point = paintedPosition(mark2);
    if (!point) return null;
    const record = mark2.parentElement[RECORD], frame2 = frameOf(record);
    return frame2 && { space: record.surface.space, point: { x: frame2.a * point.x + frame2.c * point.y + frame2.e, y: frame2.b * point.x + frame2.d * point.y + frame2.f, z: 0 } };
  }
  var compose = (m, n) => ({
    a: m.a * n.a + m.c * n.b,
    b: m.b * n.a + m.d * n.b,
    c: m.a * n.c + m.c * n.d,
    d: m.b * n.c + m.d * n.d,
    e: m.a * n.e + m.c * n.f + m.e,
    f: m.b * n.e + m.d * n.f + m.f
  });
  function frameOf(record) {
    const { ring, above, host, lane: lane2, clock } = record;
    let matrix = record.base || chain(above, record.surface.space);
    record.veil ?? (record.veil = veilOf(record));
    let opacity = record.opacity * record.veil;
    const outer = host?.parentElement[RECORD], i = outer?.index.get(host);
    if (i !== void 0) {
      const frame2 = frameOf(outer), mark2 = outer.marks[i];
      if (!frame2 || !mark2 || outer.places?.[i] === null) return null;
      const [a2, b2, c2, d2] = mark2.own || [1, 0, 0, 1];
      matrix = compose(compose(frame2, { a: a2, b: b2, c: c2, d: d2, e: outer.x[i] + mark2.dx, f: outer.y[i] + mark2.dy }), matrix);
      opacity *= frame2.opacity * mark2.alpha;
    }
    carry(record);
    if (!lane2 && clock?.angle && !ring.hasAttribute("o-progress")) {
      const angle = clock.angle * RADIANS, cos = Math.cos(angle), sin = Math.sin(angle);
      matrix = compose(matrix, { a: cos, b: sin, c: -sin, d: cos, e: 0, f: 0 });
    }
    const { a, b, c, d, e, f } = matrix;
    return { a, b, c, d, e, f, opacity };
  }
  function surfaceFor(state, ring) {
    const box = ring.parentElement.classList.contains("bigbang") ? ring.parentElement : ring.parentElement.closest(".bigbang");
    if (!box) {
      warnOnce(ring, "render-universe", 'A ring needs a .bigbang around it for its canvas: o-render="canvas", --o-track and --o-trail paint nothing here.');
      return null;
    }
    let surface = state.surfaces.get(box);
    if (!surface) {
      const canvas = state.doc.createElement("canvas"), context = canvas.getContext("2d");
      if (!context) return null;
      canvas.setAttribute(CANVAS, "");
      canvas.setAttribute("data-orbit-measure", "");
      canvas.setAttribute("aria-hidden", "true");
      state.surfaces.set(box, surface = { box, canvas, context, rings: /* @__PURE__ */ new Set() });
      state.resize.observe(box);
    }
    if (surface.canvas.parentNode !== box) box.prepend(surface.canvas);
    return surface;
  }
  function release4(state, ring) {
    const record = recordOf(state, ring);
    if (state.painted.delete(ring)) {
      delete ring[RECORD];
      revealMarks(ring);
      if (state.rings.has(ring)) state.resize.observe(ring);
    } else state.lined.delete(ring);
    const { surface } = record;
    surface.rings.delete(ring);
    state.unpainted.add(surface);
    if (surface.rings.size) return;
    state.resize.unobserve(surface.box);
    state.view.clearTimeout(surface.resting);
    surface.canvas.remove();
    state.surfaces.delete(surface.box);
  }
  function disposeRender(state) {
    if (!state.painted) return;
    for (const ring of [...state.painted.keys(), ...state.lined.keys()]) release4(state, ring);
    state.painted = state.lined = state.surfaces = state.unpainted = null;
  }
  var sizeOf = (box) => box.clientWidth + " " + box.clientHeight;
  function resized(state, box) {
    const surface = state.surfaces?.get(box);
    if (!surface || surface.size === sizeOf(box)) return false;
    for (const ring of surface.rings) state.dirty.add(ring);
    return true;
  }
  function updateRender(state, rings, posed) {
    const now = rings.filter(isPainted), html = rings.filter((ring) => !now.includes(ring));
    for (const ring of rings) {
      const grow = !now.includes(ring) && state.view.getComputedStyle(ring).getPropertyValue("--o-zoom-grow").trim();
      if (ring.hasAttribute(GROW) !== !!grow) ring.toggleAttribute(GROW);
    }
    const lines = html.filter((ring) => linesOf(state, ring));
    if (!state.painted && !now.length && !lines.length) return;
    state.painted ?? (state.painted = /* @__PURE__ */ new Map());
    state.lined ?? (state.lined = /* @__PURE__ */ new Map());
    state.surfaces ?? (state.surfaces = /* @__PURE__ */ new Map());
    state.unpainted ?? (state.unpainted = /* @__PURE__ */ new Set());
    for (const ring of [...state.painted.keys()]) if (!state.rings.has(ring) || !isPainted(ring)) release4(state, ring);
    for (const ring of [...state.lined.keys()]) if (!state.rings.has(ring) || now.includes(ring) || html.includes(ring) && !lines.includes(ring)) release4(state, ring);
    const fresh = now.filter((ring) => surfaceFor(state, ring));
    for (const ring of fresh) {
      const surface = surfaceFor(state, ring);
      const record = state.painted.get(ring) || { ring, view: state.view };
      if (record.surface && record.surface !== surface) record.surface.rings.delete(ring);
      record.surface = surface;
      measure3(state, ring, record);
      state.painted.set(ring, record);
      ring[RECORD] = record;
      surface.rings.add(ring);
      state.unpainted.add(surface);
    }
    const drawn = lines.filter((ring) => surfaceFor(state, ring));
    for (const ring of drawn) {
      const surface = surfaceFor(state, ring), record = state.lined.get(ring) || { ring, view: state.view, line: true };
      if (record.surface && record.surface !== surface) record.surface.rings.delete(ring);
      record.surface = surface;
      trace(state, ring, record);
      state.lined.set(ring, record);
      surface.rings.add(ring);
      state.unpainted.add(surface);
    }
    for (const ring of [...fresh, ...drawn]) hold(state, ring);
    for (const surface of new Set([...fresh, ...drawn].map((ring) => recordOf(state, ring).surface))) frame(state, surface);
    for (const ring of fresh) {
      state.resize.unobserve(ring);
      state.fresh.delete(ring);
    }
    if (fresh.length) for (const ring of state.painted.keys()) setAttributeIfChanged(ring, PAINTED, "");
    for (const ring of posed) {
      const record = state.painted.get(ring);
      if (!record || fresh.includes(ring)) continue;
      if (record.layout !== ring.getAttribute("o-layout") || !record.styled) {
        record.layout = ring.getAttribute("o-layout");
        place3(state, ring, record);
      }
      state.unpainted.add(record.surface);
    }
  }
  function hold(state, ring) {
    const record = recordOf(state, ring), { box } = record.surface;
    const space = record.surface.space = spaceOf(box);
    record.above = [];
    record.host = null;
    for (let node = ring.parentElement; node && node !== box; node = node.parentElement) {
      if (state.painted.get(node.parentElement)?.index.has(node)) {
        record.host = node;
        break;
      }
      record.above.push(node);
    }
    record.moves = record.above.some((node) => node.matches("[o-period], [o-sync]"));
    record.base = record.moves ? null : chain(record.above, space);
    record.veil = veilOf(record);
  }
  var veilOf = ({ above, view }) => above.reduce((veil, node) => veil * Number(view.getComputedStyle(node).opacity), 1);
  var spaceOf = (box) => box.querySelector(":scope > .depth, :scope > .gravity-spot") || box;
  function frame(state, surface) {
    const { box } = surface;
    surface.size = sizeOf(box);
    surface.reach = reachOf(surface.space);
    const { clientWidth: width, clientHeight: height } = box;
    let pad = 0;
    if (state.view.getComputedStyle(box).overflowX === "visible") {
      for (const ring of surface.rings) {
        const record = recordOf(state, ring), { marks, x, y } = record, frame2 = frameOf(record);
        if (!frame2) continue;
        const { a, b, c, d, e, f } = frame2, size2 = Math.hypot(a, b) / 2;
        marks.forEach((mark2, i) => {
          if (mark2) pad = Math.max(pad, Math.abs(a * x[i] + c * y[i] + e) + mark2.w * size2 - width / 2, Math.abs(b * x[i] + d * y[i] + f) + mark2.h * size2 - height / 2);
        });
      }
    }
    pad = Math.ceil(Math.min(pad, Math.max(width, height) / 2));
    surface.width = width + 2 * pad;
    surface.height = height + 2 * pad;
    surface.canvas.style.width = surface.width + "px";
    surface.canvas.style.height = surface.height + "px";
    surface.rings = new Set([...state.rings].filter((ring) => surface.rings.has(ring)));
  }
  function chain(above, space) {
    let matrix = new DOMMatrix();
    for (const element of above) if (element !== space && !element.contains(space)) matrix = matrixOf(element).multiply(matrix);
    return matrix;
  }
  function touch(state, box) {
    const surface = state.surfaces?.get(box);
    if (surface) state.unpainted.add(surface);
    return !!surface;
  }
  function touchTimed(state) {
    if (!state.painted) return;
    for (const { surface, moves, clock, turned } of [...state.painted.values(), ...state.lined.values()]) {
      if (moves || clock?.angle !== turned) state.unpainted.add(surface);
    }
  }
  function paintRender(state) {
    if (!state.unpainted?.size) return;
    for (const surface of state.unpainted) {
      try {
        if (surface.canvas.isConnected) paint(state, surface);
      } catch (error) {
        surface.canvas.width = 0;
        report(state, error);
      }
    }
    state.unpainted.clear();
  }
  function scaleOf(state, surface) {
    const { view } = state, now = view.performance.now(), whole = Math.min(3, view.devicePixelRatio || 1);
    const moving = now - surface.painted < REST;
    surface.painted = now;
    surface.light = whole > 2 && moving && (surface.light || surface.orders > MANY);
    if (surface.light && !surface.resting) {
      const rest = () => {
        surface.resting = 0;
        if (!surface.light || state.surfaces?.get(surface.box) !== surface) return;
        const left = REST - (view.performance.now() - surface.painted);
        if (left > 0) {
          surface.resting = view.setTimeout(rest, left + 1);
          return;
        }
        state.unpainted.add(surface);
        paintRender(state);
      };
      surface.resting = view.setTimeout(rest, REST);
    }
    return surface.light ? 2 : whole;
  }
  function paint(state, surface) {
    const { canvas, context, width, height, reach } = surface;
    const scale = scaleOf(state, surface);
    const w = Math.round(width * scale), h = Math.round(height * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    } else {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, w, h);
    }
    const { zoom = 1, panX = 0, panY = 0, yaw = 0, pitch = 0 } = surface.box[CAMERA3]?.state || {};
    if (yaw || pitch) warnOnce(surface.box, "render-flat", 'o-render="canvas" paints a flat view: it does not turn with o-yaw and o-pitch yet.');
    const seen = [];
    let trails2 = 0;
    for (const ring of surface.rings) {
      const record = recordOf(state, ring);
      if (!record) continue;
      record.turned = record.clock?.angle;
      const frame2 = frameOf(record);
      if (!(frame2?.opacity > 0)) continue;
      seen.push([record, frame2]);
      if (record.clock) record.marks.forEach((mark2, i) => {
        if (mark2?.trail && record.places?.[i] !== null) trails2++;
      });
    }
    const shades = Math.min(32, 300 / trails2);
    surface.orders = 0;
    for (const [record, frame2] of seen) {
      const a = frame2.a * zoom, b = frame2.b * zoom, c = frame2.c * zoom, d = frame2.d * zoom;
      surface.orders += drawRing(context, record, {
        a,
        b,
        c,
        d,
        e: (frame2.e - panX * reach) * zoom,
        f: (frame2.f - panY * reach) * zoom,
        size: Math.hypot(frame2.a, frame2.b) * zoom ** record.grow,
        turn: Math.atan2(b, a),
        scale,
        w,
        h,
        opacity: frame2.opacity,
        shades
      }, surface);
    }
  }
  function drawRing(context, record, view, surface) {
    const { marks, x, y, angles, order } = record;
    const { a, b, c, d, e, f, size: size2, scale, w, h, opacity } = view;
    const cx = w / 2, cy = h / 2;
    const cut = Number.isFinite(record.cut);
    if (cut) {
      context.save();
      context.setTransform(a * scale, b * scale, c * scale, d * scale, cx + e * scale, cy + f * scale);
      context.beginPath();
      context.arc(0, 0, record.cut, 0, 2 * Math.PI);
      context.clip();
    }
    let orders = 0;
    if (record.track) drawTrack(context, record, view);
    if (record.clock) orders += drawTrails(context, record, view);
    if (record.line) {
      if (cut) context.restore();
      return orders;
    }
    if (record.dots && drawDots(context, surface, record, view)) {
      if (cut) context.restore();
      return MANY + 1;
    }
    let alpha = -1, fill = null, still = false;
    for (let k = 0; k < marks.length; k++) {
      const i = order ? order[k] : k, mark2 = marks[i];
      if (!mark2 || !mark2.alpha || record.places?.[i] === null) continue;
      const s = size2 * scale;
      const u = x[i], v = y[i];
      let sx = cx + (a * u + c * v + e) * scale, sy = cy + (b * u + d * v + f) * scale;
      if (mark2.dx || mark2.dy) {
        const cos = Math.cos(view.turn), sin = Math.sin(view.turn);
        sx += (mark2.dx * cos - mark2.dy * sin) * s;
        sy += (mark2.dx * sin + mark2.dy * cos) * s;
      }
      const half = Math.max(mark2.w, mark2.h) / 2 * s;
      const far = mark2.text ? half + 200 * s : half * (mark2.own ? Math.max(1, Math.hypot(mark2.own[0], mark2.own[1]), Math.hypot(mark2.own[2], mark2.own[3])) : 1);
      if (sx + far < 0 || sx - far > w || sy + far < 0 || sy - far > h) continue;
      orders++;
      if (mark2.alpha * opacity !== alpha) context.globalAlpha = alpha = mark2.alpha * opacity;
      if (mark2.point) {
        if (!still) context.setTransform(1, 0, 0, 1, 0, 0);
        still = !mark2.text;
        if (mark2.arc) {
          context.strokeStyle = mark2.fill;
          context.lineWidth = mark2.stroke * scale;
          context.beginPath();
          context.arc(sx, sy, half, (mark2.arc[0] - 90) * RADIANS, (mark2.arc[1] - 90) * RADIANS);
          context.stroke();
        } else {
          if (mark2.fill) {
            if (fill !== mark2.fill) context.fillStyle = fill = mark2.fill;
            const radius = mark2.inner ? half - mark2.inner[0] * s : half;
            if (radius < 2.2) {
              const side = radius * 1.7725;
              context.fillRect(sx - side / 2, sy - side / 2, side, side);
            } else {
              context.beginPath();
              context.arc(sx, sy, radius, 0, 2 * Math.PI);
              context.fill();
            }
          }
          if (mark2.border && mark2.line) {
            context.strokeStyle = mark2.line;
            context.lineWidth = mark2.border * s;
            context.beginPath();
            context.arc(sx, sy, half - mark2.border * s / 2, 0, 2 * Math.PI);
            context.stroke();
          }
        }
      } else {
        still = false;
        const spin = view.turn + (mark2.turns ? angles[i] - mark2.at : 0);
        const cos = Math.cos(spin) * s, sin = Math.sin(spin) * s;
        const [oa, ob, oc, od] = mark2.own || [1, 0, 0, 1];
        context.setTransform(cos * oa - sin * ob, sin * oa + cos * ob, cos * oc - sin * od, sin * oc + cos * od, sx, sy);
        if (mark2.fill) {
          context.fillStyle = fill = mark2.fill;
          outline(context, mark2, mark2.inner || NONE);
          context.fill();
        }
        if (mark2.border && mark2.line) {
          context.strokeStyle = mark2.line;
          context.lineWidth = mark2.border;
          outline(context, mark2, Array(4).fill(mark2.border / 2));
          context.stroke();
        }
        if (mark2.sides) drawSides(context, mark2);
      }
      if (mark2.text) {
        if (mark2.point) context.setTransform(s, 0, 0, s, sx, sy);
        context.fillStyle = fill = mark2.ink;
        write3(context, mark2);
      }
    }
    context.globalAlpha = 1;
    if (cut) context.restore();
    return orders;
  }
  function drawSides(context, { w, h, rx, ry, sides }) {
    const circle2 = rx >= w / 2 - 0.01 && ry >= h / 2 - 0.01;
    sides.forEach((side, i) => {
      if (!side) return;
      const inset = side.width / 2, x = w / 2 - inset, y = h / 2 - inset;
      context.strokeStyle = side.color;
      context.lineWidth = side.width;
      context.beginPath();
      if (circle2) context.ellipse(0, 0, x, y, 0, (i * 90 - 135) * RADIANS, (i * 90 - 45) * RADIANS);
      else {
        const [x0, y0, x1, y1] = [[-w / 2, -y, w / 2, -y], [x, -h / 2, x, h / 2], [-w / 2, y, w / 2, y], [-x, -h / 2, -x, h / 2]][i];
        context.moveTo(x0, y0);
        context.lineTo(x1, y1);
      }
      context.stroke();
    });
  }
  var NONE = [0, 0, 0, 0];
  function outline(context, { w, h, rx, ry }, [top, right, bottom, left]) {
    const corner = (x, y) => ({ x: Math.max(0, rx - x), y: Math.max(0, ry - y) });
    context.beginPath();
    context.roundRect(
      left - w / 2,
      top - h / 2,
      Math.max(0, w - left - right),
      Math.max(0, h - top - bottom),
      [corner(left, top), corner(right, top), corner(right, bottom), corner(left, bottom)]
    );
  }
  function write3(context, mark2) {
    if (context.font !== mark2.font) context.font = mark2.font;
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    if (mark2.rise === void 0) {
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText(mark2.text);
      mark2.rise = (Math.round(up) - Math.round(down)) / 2;
    }
    context.fillText(mark2.text, 0, mark2.rise);
  }
  function lanePen(context, { ex, ey, twist: [m, n, o, p] }, { a, b, c, d, e, f, scale, w, h }, arm) {
    const u = arm / ex * scale, v = arm / ey * scale;
    return penFor(context, {
      a: a * u * m + c * v * n,
      b: b * u * m + d * v * n,
      c: a * u * o + c * v * p,
      d: b * u * o + d * v * p,
      e: w / 2 + e * scale,
      f: h / 2 + f * scale
    });
  }
  function drawTrails(context, record, view) {
    const { ring, marks, x, y, clock, places } = record;
    const { a, b, size: size2, scale, w, h, opacity, shades } = view;
    const reach = Math.max(1, Math.sqrt(record.ex / record.ey), Math.sqrt(record.ey / record.ex));
    if (!record.lane && ring.hasAttribute("o-progress")) return 0;
    let strokes = 0;
    context.setTransform(1, 0, 0, 1, 0, 0);
    marks.forEach((mark2, i) => {
      if (!mark2?.trail || !mark2.alpha || places?.[i] === null) return;
      const turns = record.lane && mark2.curved ? null : { ex: 1, ey: 1, twist: [1, 0, 0, 1] };
      const lane2 = turns ? around ?? (around = circle()) : record.lane, { length } = lane2;
      const arm = turns ? Math.hypot(x[i], y[i]) : mark2.arm;
      const head = turns ? Math.atan2(y[i], x[i]) + Math.PI / 2 : places[i] * length;
      const unit = Math.hypot(a, b) * arm / (turns ? 1 : Math.sqrt(record.ex * record.ey));
      const full = mark2.trail * size2 / unit;
      const past = Math.min(1, Math.abs(!turns && leaves(ring) ? clock.angle : clock.travel) / 360) * length;
      const back = clock.way > 0;
      if (!(Math.min(full, past) * unit * scale > 0.5)) return;
      const pen = lanePen(context, turns || record, view, arm);
      context.strokeStyle = mark2.ink;
      context.lineWidth = mark2.trailWidth * size2 * scale;
      for (let done = 0; done < Math.min(full, past); ) {
        let from = (head + (back ? -done : done)) % length;
        if (from < 0 || back && !from) from += length;
        const stretch = Math.max(1e-9, Math.min(lane2.straight(from, back), past - done));
        const parts = Math.max(1, Math.floor(stretch / full * shades));
        const [mx, my] = pen.at(lane2.at(back ? from - stretch / 2 : from + stretch / 2)), near = stretch * unit * scale * reach / 2 + context.lineWidth;
        const seen = mx + near > 0 && mx - near < w && my + near > 0 && my - near < h;
        for (let k = seen ? parts - 1 : -1, under = 0; k >= 0; k--) {
          const far = stretch * (k + 1) / parts, light = opacity * mark2.alpha * Math.max(0, 1 - (done + stretch * k / parts) / full) ** 2;
          if (light < 8e-3) continue;
          context.globalAlpha = 1 - (1 - light) / (1 - under);
          under = light;
          pen.begin();
          lane2.trace(pen, back ? from - far : from, back ? from : from + far);
          context.stroke();
          strokes++;
        }
        done += stretch;
      }
    });
    return strokes;
  }
  function drawTrack(context, record, view) {
    const { a, b, c, d, e, f, scale, w, h, opacity } = view, { marks, angles, factors, ex, ey, end } = record;
    const lane2 = record.lane || WRITTEN_CURVES.includes(record.layout) && laneOf(record.ring);
    if (lane2) {
      const pen = lanePen(context, record, view, marks.find((mark2) => mark2?.curved)?.arm ?? record.radius);
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalAlpha = opacity;
      context.strokeStyle = record.track;
      context.lineWidth = record.trackWidth * scale;
      context.lineJoin = "round";
      pen.begin();
      lane2.trace(pen, 0, lane2.length);
      context.stroke();
      context.globalAlpha = 1;
      return;
    }
    const points = [];
    marks.forEach((mark2, i) => {
      if (mark2?.arm !== void 0 && !mark2.fixed) points.push([angles[i], mark2.arm * factors[i]]);
    });
    if (!points.length) return;
    if (end) points.push([end.angle, end.closed ? points[0][1] : points.at(-1)[1]]);
    const zoom = Math.hypot(a, b) || 1e-9;
    const inverse = 1 / (a * d - b * c), ox = (c * f - d * e) * inverse, oy = (b * e - a * f) * inverse;
    const middle = Math.hypot(ox * ex, oy * ey), around2 = Math.hypot(w, h) / 2 / scale / zoom * Math.max(ex, ey) * 1.05;
    const near = middle - around2, far = middle + around2;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = opacity;
    context.strokeStyle = record.color;
    context.strokeStyle = record.track;
    context.lineWidth = record.trackWidth * scale;
    context.lineJoin = "round";
    context.beginPath();
    let drawing = false;
    const to = (angle, arm) => {
      const u = arm / ex * Math.cos(angle), v = arm / ey * Math.sin(angle);
      const sx = w / 2 + (a * u + c * v + e) * scale, sy = h / 2 + (b * u + d * v + f) * scale;
      if (drawing) context.lineTo(sx, sy);
      else context.moveTo(sx, sy);
      drawing = true;
    };
    for (let i = 1; i < points.length; i++) {
      const [a0, r0] = points[i - 1], [a1, r1] = points[i];
      let t = 0, last = 1;
      if (r1 !== r0) {
        const enter = (near - r0) / (r1 - r0), leave = (far - r0) / (r1 - r0);
        t = Math.max(0, Math.min(enter, leave));
        last = Math.min(1, Math.max(enter, leave));
      } else if (r0 < near || r0 > far) last = -1;
      if (t >= last) {
        drawing = false;
        continue;
      }
      if (t > 0) drawing = false;
      const sweep = Math.abs(a1 - a0), opening = sweep ? Math.abs(r1 - r0) / sweep : 0;
      if (sweep > 2 * Math.PI && opening * 2 * Math.PI * zoom * scale < 1) {
        drawing = false;
        continue;
      }
      for (; ; ) {
        to(a0 + (a1 - a0) * t, r0 + (r1 - r0) * t);
        if (t >= last) break;
        const bend = Math.hypot(r0 + (r1 - r0) * t, 2 * opening) * zoom * scale;
        t = sweep ? Math.min(last, t + Math.min(0.35, Math.sqrt(1.6 / Math.max(bend, 1e-9))) / sweep) : last;
      }
      if (last < 1) drawing = false;
    }
    context.stroke();
    context.globalAlpha = 1;
  }

  // src/js/orbit-time.js
  var TIMED = "[o-period], [o-sync]";
  var ANGLE = "--o-layout-time";
  var PROGRESS = "--o-layout-progress";
  function clearClock(ring) {
    ring.style.removeProperty(ANGLE);
    ring.style.removeProperty(PROGRESS);
    ring.style.removeProperty("--o-layout-duration-time");
  }
  var units = { ms: 1e-3, s: 1, m: 60, h: 3600 };
  function invalid(ring, name2, expected, fallback) {
    warnOnce(ring, name2, `${name2}="${ring.getAttribute(name2)}" needs ${expected}.`);
    return fallback;
  }
  function numeric(ring, name2, fallback) {
    if (!ring.hasAttribute(name2)) return fallback;
    const raw = ring.getAttribute(name2).trim();
    const parts = name2 === "o-ratio" ? raw.split("/") : [raw];
    const value = Number(parts[0]) / Number(parts[1] ?? 1);
    if (parts.length <= 2 && parts[0].trim() && Number.isFinite(value)) return value;
    return invalid(ring, name2, "a finite number", fallback);
  }
  function period(ring) {
    const raw = ring.getAttribute("o-period").trim();
    const match = raw.match(/^(\d+\.?\d*|\.\d+)\s*(ms|s|m|h)?$/);
    const seconds = match && Number(match[1]) * units[match[2] || "s"];
    if (seconds > 0 && Number.isFinite(seconds) && Number.isFinite(360 / seconds)) return seconds;
    return invalid(ring, "o-period", "a positive duration such as 60s", 0);
  }
  function configure(track) {
    const { ring } = track;
    const phase = ring.getAttribute("o-phase");
    track.phase = phase === null ? 0 : cssNumber(ring, phase, NaN, "angle");
    if (!Number.isFinite(track.phase)) track.phase = invalid(ring, "o-phase", "an angle such as 30deg", 0);
    const direction = ring.getAttribute("o-direction")?.trim().toLowerCase() ?? "cw";
    track.sign = direction === "ccw" ? -1 : direction === "cw" ? 1 : invalid(ring, "o-direction", "cw or ccw", 1);
    track.paused = ring.hasAttribute("o-paused") && !/^(false|0)$/i.test(ring.getAttribute("o-paused").trim());
    track.sync = ring.getAttribute("o-sync")?.trim().replace(/^#/, "");
    track.ratio = numeric(ring, "o-ratio", 1);
    track.period = track.sync === void 0 ? period(ring) : 0;
    const cue = ring.getAttribute("o-progress");
    if (track.period && (track.seek || cue !== track.cue)) {
      if (track.seek || cue !== null || track.cue != null) {
        const p = Math.min(1, Math.max(0, numeric(ring, "o-progress", 0)));
        track.travel = p * 360 - track.phase;
        track.endpoint = p === 1;
        track.painted = void 0;
      }
      track.cue = cue;
    }
    track.seek = false;
    const speed = numeric(ring, "o-speed", 1);
    if (track.speed !== speed) track.velocity = speed;
    track.speed = speed;
    if (track.rewind) {
      if (cue === null) {
        track.travel = 0;
        track.endpoint = false;
        track.painted = void 0;
      }
      track.velocity = speed;
      track.rewind = false;
    }
    track.acceleration = numeric(ring, "o-acceleration", 0);
    const before2 = track.travels;
    track.travels = travels(ring);
    track.onCanvas = track.travels && isPainted(ring);
    if (before2 || track.travels) track.painted = void 0;
  }
  function resolve2(scope, time) {
    const order = [];
    const visiting = /* @__PURE__ */ new Set();
    const visited = /* @__PURE__ */ new Set();
    function visit(track) {
      if (visited.has(track)) return track.valid;
      if (visiting.has(track)) {
        warnOnce(track.ring, "sync-loop", "Circular o-sync references cannot drive a ring.");
        return false;
      }
      visiting.add(track);
      track.valid = !!track.period;
      if (track.sync !== void 0) {
        const target = time.tracks.get(scope.getElementById(track.sync));
        if (!target) invalid(track.ring, "o-sync", "the id of a timed ring in the same root");
        track.valid = !!target && visit(target);
        if (track.driver !== target) track.fresh = true;
        track.driver = target;
      } else track.driver = null;
      track.way = track.sign * (track.ratio < 0 ? -1 : 1) * (track.driver?.way ?? (track.speed < 0 ? -1 : 1));
      visiting.delete(track);
      visited.add(track);
      const duration2 = track.driver ? track.driver.duration : track.period;
      if (track.duration !== duration2 || track.unwritten) {
        track.duration = duration2;
        track.unwritten = false;
        track.ring.style.setProperty("--o-layout-duration-time", (duration2 || 0) + "s");
        track.painted = void 0;
      }
      order.push(track);
      return track.valid;
    }
    for (const track of time.tracks.values()) visit(track);
    time.order = order;
    time.moving = order.some((t) => t.period && !t.paused && (t.velocity || t.acceleration));
  }
  function advance2(state, paint2 = true) {
    const time = state.time;
    const now = state.view.performance.now();
    const dt = time.running ? (now - time.last) / 1e3 : 0;
    time.last = now;
    let changed = false;
    for (const t of time.order) {
      if (!t.valid) t.travel = 0;
      else if (t.driver) {
        if (!t.paused || t.fresh) t.travel = t.driver.angle * t.ratio * t.sign;
      } else if (!t.paused && dt && (!time.motion.matches || t.manual)) {
        t.travel += t.sign * 360 / t.period * dt * (t.velocity + 0.5 * t.acceleration * dt);
        t.velocity += t.acceleration * dt;
      }
      t.fresh = false;
      t.angle = t.phase + t.travel;
      if (!Number.isFinite(t.angle)) t.angle = 0;
      if (!paint2 || t.angle === t.painted || !t.ring.isConnected) continue;
      t.painted = t.angle;
      if (t.angle !== 360) t.endpoint = false;
      t.progress = t.endpoint ? 1 : (t.angle % 360 + 360) % 360 / 360;
      if (!t.onCanvas) {
        t.ring.style.setProperty(ANGLE, t.angle + "deg");
        t.ring.style.setProperty(PROGRESS, String(t.progress));
        if (t.travels) travel(state, t.ring, t.angle / 360);
      }
      if (state.scrubbers?.length) syncControls(state, false, t.ring, true);
      if (t.ring.hasAttribute("o-progress")) {
        const progress = t.progress, duration2 = t.duration || 0;
        queueMicrotask(() => {
          if (!t.ring.isConnected || state.time?.tracks.get(t.ring) !== t) return;
          t.ring.dispatchEvent(new state.view.CustomEvent("o-tick", { detail: { progress, duration: duration2, seconds: progress * duration2 } }));
        });
      }
      changed = true;
    }
    return changed;
  }
  function schedule(state) {
    const time = state.time;
    time.running = time.moving && !state.doc.hidden && (!time.motion.matches || time.order.some((t) => t.manual && !t.paused && t.period && (t.velocity || t.acceleration)));
    if (time.running && !time.frame) time.frame = state.view.requestAnimationFrame(time.tick);
    if (!time.running && time.frame) {
      state.view.cancelAnimationFrame(time.frame);
      time.frame = 0;
    }
  }
  function createTime(state) {
    const motion = state.view.matchMedia("(prefers-reduced-motion: reduce)");
    const time = { tracks: /* @__PURE__ */ new Map(), order: [], motion, frame: 0 };
    time.tick = () => {
      time.frame = 0;
      const changed = advance2(state);
      schedule(state);
      if (changed) state.moved();
    };
    const resume = (event) => {
      if (event.type === "change") for (const track of time.order) track.manual = false;
      const changed = advance2(state);
      schedule(state);
      if (changed) state.moved();
    };
    state.doc.addEventListener("visibilitychange", resume);
    motion.addEventListener("change", resume);
    time.detach = () => {
      state.doc.removeEventListener("visibilitychange", resume);
      motion.removeEventListener("change", resume);
    };
    return time;
  }
  function repaintTime(state, ring) {
    const track = state.time?.tracks.get(ring);
    if (!track) return;
    track.painted = void 0;
    track.unwritten = true;
  }
  function disposeTime(state) {
    const time = state.time;
    if (!time) return;
    if (time.frame) state.view.cancelAnimationFrame(time.frame);
    time.detach();
    for (const ring of time.tracks.keys()) clearClock(ring);
    state.time = null;
  }
  function updateTime(state, rings) {
    if (!state.time && !rings.some((ring) => ring.matches(TIMED))) return;
    const time = state.time || (state.time = createTime(state));
    advance2(state, false);
    for (const ring of time.tracks.keys()) {
      if (state.rings.has(ring) && ring.matches(TIMED)) continue;
      time.tracks.delete(ring);
      clearClock(ring);
    }
    for (const track of time.tracks.values()) if (track.seek || track.rewind) configure(track);
    for (const ring of rings) {
      if (!ring.matches(TIMED)) continue;
      const track = time.tracks.get(ring) || { ring, travel: 0, fresh: true, origin: ring.getAttribute("o-progress") };
      configure(track);
      time.tracks.set(ring, track);
    }
    if (!time.tracks.size) return disposeTime(state);
    resolve2(state.scope, time);
    const moved = advance2(state);
    schedule(state);
    return moved;
  }

  // src/js/orbit-camera.js
  var CAMERA4 = Symbol.for("zumer.orbit.camera.v1");
  var defaults = { yaw: 0, pitch: 0, zoom: 1, perspective: 900 };
  var pan = ["panX", "panY", "panZ"];
  var KEYS = [...Object.keys(defaults), ...pan];
  var limits = { pitch: [-89, 89], perspective: [1, 1e5] };
  var REACH = 10;
  var dashed = (key) => key.replace(/[A-Z]/, (letter) => "-" + letter.toLowerCase());
  var propertyOf = (key) => "--o-" + dashed(key);
  var controls2 = [
    "a[href]",
    "button",
    "input",
    "select",
    "textarea",
    "label",
    "summary",
    "[tabindex]",
    "[interactive]",
    "[contenteditable]:not([contenteditable=false])",
    "[draggable=true]",
    "[role=button]",
    "[role=slider]"
  ].join(",");
  function onControl(event, box) {
    for (const node of event.composedPath()) {
      if (node === box) break;
      if (node.matches?.(controls2)) return true;
    }
    return false;
  }
  var AXES = ["yaw", "pitch", "zoom"];
  var ALL = { yaw: true, pitch: true, zoom: true };
  var NONE2 = {};
  function hands(box, value) {
    if (value === false) return NONE2;
    if (typeof value !== "string") return ALL;
    const tokens = value.toLowerCase().split(/\s+/).filter(Boolean);
    const unknown = tokens.find((token) => token !== "none" && !AXES.includes(token));
    if (unknown !== void 0) {
      warnOnce(box, "o-camera:" + unknown, `"${unknown}" is not a camera option, so it is skipped. Name what the visitor can change by hand: o-camera="yaw", "pitch", "zoom", several of them, or "none".`);
    }
    if (tokens.includes("none")) return NONE2;
    const named = AXES.filter((axis) => tokens.includes(axis));
    return named.length ? Object.fromEntries(named.map((axis) => [axis, true])) : ALL;
  }
  function instructions(hand) {
    const keys = hand.yaw && hand.pitch ? "the arrow keys" : hand.yaw ? "the left and right arrow keys" : "the up and down arrow keys";
    const parts = [];
    if (hand.yaw || hand.pitch) parts.push(keys + " to rotate");
    if (hand.zoom) parts.push("plus and minus to zoom");
    return `Use ${parts.join(", ")}, and Home to reset.`;
  }
  function bindControls2(box, state, set, reset, can, start) {
    const view = box.ownerDocument.defaultView;
    const controller = new view.AbortController();
    const { signal } = controller;
    const added = /* @__PURE__ */ new Map();
    const zoomBy = (by) => set({ zoom: Math.min(
      Math.max(start.zoom * REACH, state.zoom),
      Math.max(Math.min(start.zoom / REACH, state.zoom), state.zoom * by)
    ) });
    const touch2 = box.style.getPropertyValue("touch-action");
    const priority = box.style.getPropertyPriority("touch-action");
    let gesture = null, gestureFor = null;
    const provide = (check) => {
      const hand = can();
      const turns = !!(hand.yaw || hand.pitch), any = turns || !!hand.zoom;
      let lacking = false;
      const keep = (name2, value2) => {
        const mine2 = added.has(name2) && box.getAttribute(name2) === added.get(name2);
        if (value2 === void 0 ? !mine2 : box.hasAttribute(name2) && !(mine2 && added.get(name2) !== value2)) return;
        lacking = true;
        if (check) return;
        if (value2 === void 0) {
          box.removeAttribute(name2);
          added.delete(name2);
        } else {
          box.setAttribute(name2, value2);
          added.set(name2, value2);
        }
      };
      keep("data-orbit-interactive", turns ? "" : void 0);
      keep("tabindex", any ? "0" : void 0);
      keep("role", any ? "group" : void 0);
      keep("aria-label", any && !box.hasAttribute("aria-labelledby") ? "3D view" : void 0);
      keep("aria-description", any && !box.hasAttribute("aria-describedby") ? instructions(hand) : void 0);
      const want = hand.yaw && hand.pitch ? "pinch-zoom" : hand.yaw ? "pan-y pinch-zoom" : hand.pitch ? "pan-x pinch-zoom" : null;
      const value = box.style.getPropertyValue("touch-action"), important = box.style.getPropertyPriority("touch-action");
      const authored2 = value === touch2 && important === priority;
      const mine = gesture !== null && value === gesture && !important;
      if (want === null) {
        if (mine && !authored2) {
          lacking = true;
          if (!check) {
            box.style.setProperty("touch-action", touch2, priority);
            gesture = gestureFor = null;
          }
        }
      } else if (mine ? gestureFor !== want : authored2 && (value !== want || !!important)) {
        lacking = true;
        if (!check) {
          box.style.setProperty("touch-action", want);
          gesture = box.style.getPropertyValue("touch-action");
          gestureFor = want;
        }
      }
      return lacking;
    };
    provide();
    let endDrag;
    box.addEventListener("pointerdown", (event) => {
      const hand = can();
      if (!(hand.yaw || hand.pitch) || endDrag || event.defaultPrevented || event.button !== 0 || onControl(event, box)) return;
      box.focus({ preventScroll: true });
      const { pointerId, clientX, clientY } = event;
      const { yaw, pitch } = state;
      const { width, height } = box.getBoundingClientRect();
      const step = 180 / (Math.min(width, height) || 360);
      const drag = new view.AbortController();
      const watch4 = { signal: drag.signal, capture: true };
      let moving = false;
      endDrag = () => {
        drag.abort();
        endDrag = null;
        if (box.hasPointerCapture(pointerId)) box.releasePointerCapture(pointerId);
      };
      const finish = (e) => {
        if (e.pointerId === pointerId) endDrag();
      };
      view.addEventListener("pointermove", (e) => {
        if (e.pointerId !== pointerId) return;
        const dx = hand.yaw ? e.clientX - clientX : 0, dy = hand.pitch ? e.clientY - clientY : 0;
        if (!moving) {
          if (Math.hypot(dx, dy) < 3) return;
          moving = true;
          try {
            box.setPointerCapture(pointerId);
          } catch {
          }
        }
        set({ yaw: yaw + dx * step, pitch: pitch - dy * step });
      }, watch4);
      view.addEventListener("pointerup", finish, watch4);
      view.addEventListener("pointercancel", finish, watch4);
      view.addEventListener("blur", endDrag, { signal: drag.signal });
      box.addEventListener("lostpointercapture", (e) => {
        if (e.target === box) finish(e);
      }, watch4);
      box.addEventListener("selectstart", (e) => e.preventDefault(), watch4);
    }, { signal });
    const turn = { ArrowLeft: ["yaw", -5], ArrowRight: ["yaw", 5], ArrowDown: ["pitch", -5], ArrowUp: ["pitch", 5] };
    box.addEventListener("keydown", (event) => {
      if (event.composedPath()[0] !== box || event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
      const hand = can(), { key } = event;
      if (turn[key]) {
        const [axis, by] = turn[key];
        if (!hand[axis]) return;
        set({ [axis]: state[axis] + by });
      } else if (key === "+" || key === "=" || key === "-") {
        if (!hand.zoom) return;
        zoomBy(key === "-" ? 1 / 1.1 : 1.1);
      } else if (key === "Home" && (hand.yaw || hand.pitch || hand.zoom)) reset();
      else return;
      event.preventDefault();
    }, { signal });
    box.addEventListener("wheel", (event) => {
      if (!event.ctrlKey || !event.deltaY || event.defaultPrevented || !can().zoom || !box.matches(":focus") || onControl(event, box)) return;
      event.preventDefault();
      zoomBy(event.deltaY < 0 ? 1.1 : 1 / 1.1);
    }, { signal, passive: false });
    const release5 = () => {
      endDrag?.();
      controller.abort();
      for (const [name2, value] of added) {
        if (box.getAttribute(name2) === value) box.removeAttribute(name2);
      }
      if (gesture !== null && box.style.getPropertyValue("touch-action") === gesture && !box.style.getPropertyPriority("touch-action")) {
        box.style.setProperty("touch-action", touch2, priority);
      }
    };
    return { provide, release: release5 };
  }
  function camera(bigbang, options = {}) {
    return createCamera(bigbang, options).handle;
  }
  function createCamera(bigbang, options, own = {}) {
    const view = bigbang?.ownerDocument?.defaultView;
    const box = view && bigbang.style ? bigbang : null;
    box?.[CAMERA4]?.destroy();
    const addClass = box && !box.classList.contains("orbit-camera");
    if (addClass) box.classList.add("orbit-camera");
    const computed = box && view.getComputedStyle(box);
    const previous = [];
    const state = {};
    const cssValue = (key) => state[key] + (key === "yaw" || key === "pitch" ? "deg" : "");
    let destroyed = false, telling = false;
    const tell = () => {
      telling = false;
      if (destroyed) return;
      box.dispatchEvent(new view.CustomEvent("o-camera", { bubbles: true, composed: true, detail: { ...state } }));
    };
    function set(partial) {
      if (destroyed) return;
      let changed = false;
      for (const key of KEYS) {
        let value = partial[key];
        if (!Number.isFinite(value) || key === "zoom" && value <= 0) continue;
        if (limits[key]) value = Math.min(limits[key][1], Math.max(limits[key][0], value));
        if ((state[key] ?? (pan.includes(key) ? 0 : void 0)) === value) continue;
        state[key] = value;
        box?.style.setProperty(propertyOf(key), cssValue(key));
        changed = true;
      }
      if (!changed || !initialized) return;
      options.onChange?.({ ...state });
      if (box) layoutOwner(box)?.looked(box);
      if (!box || telling) return;
      telling = true;
      if (own.later) own.later(tell);
      else tell();
    }
    const start = {};
    for (const key of KEYS) {
      const property = propertyOf(key), fallback = defaults[key] ?? 0;
      if (box) previous.push([key, box.style.getPropertyValue(property), box.style.getPropertyPriority(property)]);
      const type = key === "yaw" || key === "pitch" ? "angle" : "number";
      start[key] = Number.isFinite(options[key]) ? options[key] : cssNumber(box, computed?.getPropertyValue(property), fallback, type);
    }
    let initialized = false;
    set(start);
    initialized = true;
    const reset = () => set(start);
    const can = own.hands || (() => hands(box, options.interactive));
    const controls3 = box && options.interactive !== false ? bindControls2(box, state, set, reset, can, start) : null;
    function restore(check) {
      if (destroyed || !box) return false;
      let lost = false;
      if (addClass && !box.classList.contains("orbit-camera")) {
        lost = true;
        if (!check) box.classList.add("orbit-camera");
      }
      for (const [key, value, priority] of previous) {
        const property = propertyOf(key);
        if (!(key in state) || value === cssValue(key) || box.style.getPropertyValue(property) !== value || box.style.getPropertyPriority(property) !== priority) continue;
        lost = true;
        if (!check) box.style.setProperty(property, cssValue(key));
      }
      return controls3?.provide(check) || lost;
    }
    const handle = {
      get state() {
        return { ...state };
      },
      set,
      reset,
      destroy() {
        if (destroyed) return;
        destroyed = true;
        controls3?.release();
        if (!box) return;
        for (const [key, value, priority] of previous) {
          const property = propertyOf(key);
          if (box.style.getPropertyValue(property) === cssValue(key) && !box.style.getPropertyPriority(property)) {
            box.style.setProperty(property, value, priority);
          }
        }
        if (addClass) box.classList.remove("orbit-camera");
        delete box[CAMERA4];
      }
    };
    if (box) box[CAMERA4] = handle;
    return { handle, start, restore };
  }
  function attributeValue(box, key) {
    const name2 = "o-" + dashed(key);
    const raw = box.getAttribute(name2)?.trim();
    if (!raw) return void 0;
    const angle = key === "yaw" || key === "pitch";
    const value = angle ? cssNumber(box, raw, NaN, "angle") : Number(key === "perspective" ? raw.replace(/px$/i, "") : raw);
    if (Number.isFinite(value) && !(key === "zoom" && value <= 0)) return value;
    warnOnce(box, `${name2}:${raw}`, `${name2}="${raw}" is not ${angle ? `an angle, so the camera keeps its ${key}. Use degrees or a CSS angle: ${name2}="20", "20deg" or ".05turn".` : `a ${key === "zoom" && Number.isFinite(value) ? "positive " : ""}number, so the camera keeps its ${key}.`}`);
    return void 0;
  }
  function updateCameras(state, scan) {
    if (scan) {
      const boxes = state.scope.querySelectorAll(":is(.bigbang, [data-orbit-scene])[o-camera]");
      if (!boxes.length) return disposeCameras(state);
      const cameras = state.cameras ?? (state.cameras = /* @__PURE__ */ new Map());
      for (const [box, instance] of cameras) {
        if (box.matches(":is(.bigbang, [data-orbit-scene])[o-camera]") && box.getRootNode() === state.scope) continue;
        instance.handle.destroy();
        cameras.delete(box);
      }
      for (const box of boxes) {
        if (cameras.has(box)) continue;
        const { handle, start, restore } = createCamera(box, {
          onChange: () => syncControls(state, false, box)
        }, {
          hands: () => hands(box, box.getAttribute("o-camera")),
          // Inside a batch nothing watches the page: the event waits for its end.
          later: (fire) => {
            if (state.after) state.after.push(fire);
            else fire();
          }
        });
        cameras.set(box, { handle, start, restore, css: { ...start } });
      }
    }
    for (const [box, { handle, start, restore, css }] of state.cameras) {
      restore();
      const next = {};
      for (const key of KEYS) {
        const value = attributeValue(box, key) ?? css[key];
        if (value !== start[key]) next[key] = start[key] = value;
      }
      handle.set(next);
    }
    followCameras(state, true);
  }
  function lookedAt(state, box) {
    const id = box.getAttribute("o-look")?.trim().replace(/^#/, "");
    if (!id) return null;
    const mark2 = state.scope.getElementById(id)?.closest(".satellite, .vector, [data-orbit-point]");
    if (mark2 && mark2 !== box && box.contains(mark2)) return mark2;
    warnOnce(box, "o-look:" + id, `o-look="${id}" is not the ID of a mark inside this universe, so the camera looks at the point its o-pan-x and o-pan-y give.`);
    return null;
  }
  function followCameras(state, laidOut) {
    if (!state.cameras?.size) return;
    let travelling = false;
    for (const [box, camera2] of state.cameras) {
      const mark2 = lookedAt(state, box);
      if (!mark2 && !camera2.mark && !camera2.travel) continue;
      const { handle, start } = camera2;
      const scene = box.hasAttribute("data-orbit-scene");
      const moving = scene && mark2?.getAnimations?.() || [];
      if (moving.length) {
        camera2.wait ?? (camera2.wait = Promise.allSettled(moving.map((animation) => animation.finished)).then(() => {
          camera2.wait = null;
          if (state.cameras?.get(box) === camera2) followCameras(state);
        }));
        continue;
      }
      const now = state.view.performance.now();
      if (mark2 !== camera2.mark) {
        const { panX = 0, panY = 0, panZ = 0 } = handle.state;
        const time = camera2.mark === void 0 || scene || state.view.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : duration(box);
        camera2.travel = time ? { from: [panX, panY, panZ], begin: now, time } : null;
        camera2.mark = mark2;
      }
      const space = scene ? box : box.querySelector(":scope > .depth, :scope > .gravity-spot");
      if (laidOut || !camera2.reach) camera2.reach = space && reachOf(space);
      const place4 = mark2 && space && placeIn(mark2, space);
      let to = place4 && camera2.reach ? [place4.x, place4.y, place4.z].map((px3) => px3 / camera2.reach) : pan.map((key) => start[key]);
      if (camera2.travel) {
        const { from, begin, time } = camera2.travel;
        const t = Math.min(1, (now - begin) / time), eased = t * t * (3 - 2 * t);
        to = to.map((value, i) => from[i] + (value - from[i]) * eased);
        if (t < 1) travelling = true;
        else camera2.travel = null;
      }
      handle.set(Object.fromEntries(pan.map((key, i) => [key, to[i]])));
    }
    if (travelling && !state.travelFrame) state.travelFrame = state.view.requestAnimationFrame(() => {
      state.travelFrame = 0;
      followCameras(state);
      state.moved?.();
    });
  }
  function duration(box) {
    const raw = box.getAttribute("o-transition")?.trim();
    if (raw == null) return 0;
    const match = raw.match(/^(\d+\.?\d*|\.\d+)(ms|s)?$/);
    return match ? Number(match[1]) * (match[2] === "s" ? 1e3 : 1) : 500;
  }
  function cameraLost(state, box) {
    return !!state.cameras?.get(box)?.restore(true);
  }
  function disposeCameras(state) {
    for (const { handle } of state.cameras?.values() || []) handle.destroy();
    if (state.travelFrame) state.view.cancelAnimationFrame(state.travelFrame);
    state.travelFrame = 0;
    state.cameras = null;
  }

  // src/js/orbit-links.js
  var LINKS = ".gravity-spot[o-center], .satellite[o-aim], .vector[o-aim], [o-link]";
  var properties2 = {
    center: ["center-x", "center-y"],
    aim: ["aim"],
    link: ["link-x", "link-y", "link-width", "link-angle"]
  };
  function clear3({ node, kind }) {
    for (const name2 of properties2[kind]) node.style.removeProperty("--o-layout-" + name2);
    if (kind === "aim") node.removeAttribute("data-orbit-aimed");
  }
  function write4(node, name2, value) {
    const key = "--o-layout-" + name2;
    if (node.style.getPropertyValue(key) !== value) node.style.setProperty(key, value);
  }
  var px2 = (value) => Math.round(value * 1e3) / 1e3 + "px";
  var degrees = (x, y) => Math.atan2(y, x) * 180 / Math.PI + "deg";
  function plan(scope, nodes) {
    const entries = /* @__PURE__ */ new Map();
    for (const node of nodes) {
      const kind = node.hasAttribute("o-link") ? "link" : node.hasAttribute("o-aim") ? "aim" : "center";
      const ids = node.getAttribute("o-" + kind).trim().split(/\s+/);
      const targets = ids.map((id) => scope.getElementById(id.replace(/^#/, "")));
      const valid = targets.length === (kind === "link" ? 2 : 1) && targets.every(Boolean);
      const startAt = valid && kind === "aim" && node.hasAttribute("o-anchor") ? arcAnchor(node, targets[0]) : targets[0];
      entries.set(node, { node, kind, targets, startAt, valid });
    }
    const layers = [];
    function visit(entry) {
      if (entry.depth !== void 0) return entry.depth;
      if (entry.visiting) {
        warnOnce(entry.node, "link-cycle", "Circular Orbit relationship. Remove one o-center, o-aim or o-link reference.");
        return -1;
      }
      entry.visiting = true;
      let depth = 0;
      for (const endpoint of [entry.node.parentElement, ...entry.targets]) {
        const dependency = entries.get(endpoint?.closest(LINKS));
        if (!dependency) continue;
        const parent = visit(dependency);
        if (parent < 0) entry.valid = false;
        depth = Math.max(depth, parent + 1);
      }
      entry.depth = entry.valid ? depth : -1;
      if (entry.valid) (layers[depth] ?? (layers[depth] = [])).push(entry);
      else clear3(entry);
      return entry.depth;
    }
    for (const entry of entries.values()) visit(entry);
    return { entries, layers };
  }
  function center(element) {
    if (!element?.getClientRects().length) return null;
    const rect = element.getBoundingClientRect();
    return { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
  }
  function arcAnchor(node, target) {
    if (node.getAttribute("o-anchor") !== "mid" || target.localName !== "o-arc") {
      warnOnce(node, "anchor", 'Use o-anchor="mid" with o-aim pointing to an <o-arc> ID.');
      return null;
    }
    if (!target._midpoint) return null;
    let marker = target.shadowRoot.getElementById("orbitMid");
    if (!marker) {
      marker = target.ownerDocument.createElement("span");
      marker.id = "orbitMid";
      marker.style.cssText = "position:absolute;width:0;height:0;pointer-events:none";
      target.shadowRoot.append(marker);
    }
    marker.style.left = target._midpoint.x + "%";
    marker.style.top = target._midpoint.y + "%";
    return marker;
  }
  function measure4({ node, kind, targets, startAt }, mappings) {
    if (!node.isConnected || !node.getClientRects().length) return null;
    const container = kind === "link" ? node.offsetParent : node.parentElement;
    if (!container) return null;
    if (!mappings.has(container)) mappings.set(container, plane(container));
    const mapping2 = mappings.get(container);
    const local = (point) => point && mapping2?.pointer(point);
    const start = center(startAt);
    if (kind === "aim") {
      const point = local(start);
      if (!point?.radius) return null;
      const style = node.ownerDocument.defaultView.getComputedStyle(node);
      return [degrees(
        point.x * Number(style.getPropertyValue("--o-ellipse-x") || 1),
        point.y * Number(style.getPropertyValue("--o-ellipse-y") || 1)
      )];
    }
    if (kind === "center") {
      const here = local(center(node)), there = local(start);
      if (!here || !there) return null;
      return ["x", "y"].map((axis) => {
        const old = parseFloat(node.style.getPropertyValue("--o-layout-center-" + axis)) || 0;
        const delta = there[axis] - here[axis];
        return px2(old + (Math.abs(delta) < 1e-3 ? 0 : delta));
      });
    }
    const end = center(targets[1]);
    if (!start || !end) return null;
    let x, y, dx, dy;
    if (!mapping2 && container === node.ownerDocument.body) {
      const view = node.ownerDocument.defaultView;
      x = px2(start.clientX + view.scrollX);
      y = px2(start.clientY + view.scrollY);
      dx = end.clientX - start.clientX;
      dy = end.clientY - start.clientY;
    } else {
      const a = local(start), b = local(end);
      if (!a || !b) return null;
      const style = node.ownerDocument.defaultView.getComputedStyle(container);
      const shift = (l, r) => (parseFloat(r) - parseFloat(l)) / 2;
      x = "calc(50% + " + px2(a.x + shift(style.borderLeftWidth, style.borderRightWidth)) + ")";
      y = "calc(50% + " + px2(a.y + shift(style.borderTopWidth, style.borderBottomWidth)) + ")";
      dx = b.x - a.x;
      dy = b.y - a.y;
    }
    return [x, y, px2(Math.hypot(dx, dy)), degrees(dx, dy)];
  }
  function draw(links) {
    for (const layer of links.layers) {
      const mappings = /* @__PURE__ */ new Map();
      const results = layer.map((entry) => measure4(entry, mappings));
      layer.forEach((entry, index) => {
        const values = results[index];
        if (!values) return clear3(entry);
        const { node, kind } = entry;
        properties2[kind].forEach((name2, i) => write4(node, name2, values[i]));
        if (kind === "aim") node.toggleAttribute("data-orbit-aimed", true);
      });
    }
  }
  function watch2(state) {
    const { view, scope } = state;
    const controller = new view.AbortController();
    const links = { controller, frame: 0, watched: /* @__PURE__ */ new Set(), times: /* @__PURE__ */ new WeakMap(), animations: 0 };
    const moving = () => {
      let moved = false, count = 0;
      for (const element of links.watched) {
        for (const animation of element.getAnimations?.() || []) {
          count++;
          const time = animation.currentTime;
          if (links.times.get(animation) === time) continue;
          links.times.set(animation, time);
          moved = true;
        }
      }
      if (count !== links.animations) moved = true;
      links.animations = count;
      return moved;
    };
    const queue = () => {
      if (!links.frame) links.frame = view.requestAnimationFrame(() => {
        links.frame = 0;
        draw(links);
        if (moving()) queue();
      });
    };
    const motion = () => {
      if (moving()) queue();
    };
    links.resize = new view.ResizeObserver(queue);
    links.styles = new view.MutationObserver((records) => {
      const authored2 = (text) => (text || "").replace(/--o-layout-[\w-]+:[^;]+;?\s*/g, "").trim();
      if (records.some(({ target, attributeName, oldValue }) => attributeName !== "style" || authored2(oldValue) !== authored2(target.getAttribute("style")))) queue();
    });
    links.motion = motion;
    const options = { capture: true, signal: controller.signal };
    view.addEventListener("scroll", queue, options);
    if (scope.host) scope.addEventListener("scroll", queue, options);
    for (const type of ["animationstart", "transitionrun"]) {
      scope.addEventListener(type, (event) => {
        if (links.watched.has(event.target)) motion();
      }, options);
    }
    links.poll = view.setInterval(() => {
      if (!state.doc.hidden && !links.frame) motion();
    }, 200);
    state.onTime = () => draw(links);
    return links;
  }
  function disposeLinks(state) {
    const links = state.links;
    if (!links) return;
    links.controller.abort();
    state.view.clearInterval(links.poll);
    links.styles.disconnect();
    links.resize.disconnect();
    state.view.cancelAnimationFrame(links.frame);
    for (const entry of links.entries.values()) clear3(entry);
    state.links = state.onTime = null;
  }
  function updateLinks(state) {
    const nodes = state.scope.querySelectorAll(LINKS);
    if (!nodes.length) return disposeLinks(state);
    const links = state.links ?? (state.links = watch2(state));
    const { entries, layers } = plan(state.scope, nodes);
    for (const entry of links.entries?.values() || []) {
      if (entries.get(entry.node)?.kind !== entry.kind) clear3(entry);
    }
    links.entries = entries;
    links.layers = layers;
    const watched = /* @__PURE__ */ new Set();
    for (const { node, targets } of entries.values()) {
      for (let element of [node, ...targets]) {
        while (element && !watched.has(element)) {
          watched.add(element);
          element = element.parentElement || element.getRootNode().host;
        }
      }
    }
    if (watched.size !== links.watched.size || [...watched].some((element) => !links.watched.has(element))) {
      links.styles.disconnect();
      links.resize.disconnect();
      links.watched = watched;
      for (const element of watched) {
        links.styles.observe(element, {
          attributes: true,
          attributeOldValue: true,
          attributeFilter: ["style", "hidden", "class"]
        });
        if (!element.hasAttribute("o-link")) links.resize.observe(element);
      }
    }
    draw(links);
    links.motion();
  }

  // src/js/orbit-layout.js
  var DEV = Symbol.for("zumer.orbit.dev.v1");
  var STATE = Symbol.for("zumer.orbit.layout.state.v1");
  var REGISTRY = Symbol.for("zumer.orbit.layout.registry.v1");
  var PROBE = Symbol.for("zumer.orbit.layout.probe.v1");
  var VISUALS = "o-arc, o-progress";
  var OBSERVE = { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true };
  var IDLE = {
    subtree: true,
    childList: true,
    attributes: true,
    attributeOldValue: true,
    attributeFilter: ["class", "o-layout", "o-repeat", "o-bind", "o-toggle", "o-link", "o-center", "o-aim", "o-camera"]
  };
  var STRUCTURE = ".gravity-spot, .orbit, [data-orbit-ring], o-arc, o-progress, [o-repeat], [data-orbit-copy], [o-bind], [o-toggle], [o-link], [o-center], [o-aim], [o-camera], [o-layout]";
  var KINDS = ".satellite, .vector, .side, o-arc, o-progress";
  var NATIVE = ["orbit", "flex", "grid"];
  function describe2(element) {
    const classes = [...element.classList].slice(0, 3).map((name2) => "." + name2).join("");
    return `<${element.localName}${classes ? " " + classes : ""}>`;
  }
  function checkScale(element) {
    for (const token of element.classList) {
      const scale = token.match(/^(range|from|angle)-(\d+)$/);
      if (scale && Number(scale[2]) > 360) {
        warnOnce(element, "class:" + token, `.${token} on ${describe2(element)} ${scale[1] === "angle" ? "does not place it" : "does nothing"}: ${scale[1]}-N goes from 0 to 360.`);
      }
    }
  }
  function diagnoseFlow(flow2) {
    if (!composedClosest(flow2, ".dev-orbit") && !flow2.ownerDocument[DEV]) return;
    checkScale(flow2);
    for (const item of flow2.children) {
      const token = [...item.classList].find((name2) => /^angle-\d+$/.test(name2));
      if (token) {
        warnOnce(item, "flow-angle", `.${token} on ${describe2(item)} does not place it: an o-layout="orbit" container places its items in the order they are written. For an angle of its own, put it on a ring: <div class="orbit-8"><div class="satellite angle-90">\u2026</div></div>.`);
      }
    }
  }
  function diagnose(ring) {
    if (ring.hasAttribute("data-orbit-scene")) return false;
    const spot = ring.parentElement;
    const universe = spot.classList.contains("bigbang") ? spot : composedClosest(spot.parentElement || spot.getRootNode().host, ".bigbang, .satellite");
    if (!universe) {
      warnOnce(spot, "universe", 'A .gravity-spot is not inside a .bigbang, so it measures the viewport. Wrap it: <div class="bigbang"><div class="gravity-spot">\u2026</div></div>.');
    } else if (universe.getClientRects().length && (!universe.clientWidth || !universe.clientHeight)) {
      warnOnce(universe, "empty", `${describe2(universe)} has no size (${universe.clientWidth}\xD7${universe.clientHeight}px), so its system is invisible. Give it a width, or place it in a parent with a width.`);
    }
    const visual = ring.querySelector(":scope > o-arc, :scope > o-progress");
    if (visual) {
      const style = ring.ownerDocument.defaultView.getComputedStyle(ring);
      const x = style.getPropertyValue("--o-ellipse-x").trim(), y = style.getPropertyValue("--o-ellipse-y").trim();
      if (x && Number(x) !== 1 || y && Number(y) !== 1) {
        warnOnce(ring, "ellipse-visual", `${describe2(visual)} is on ${describe2(ring)}, which is stretched into an ellipse (--o-ellipse-x: ${x || 1}, --o-ellipse-y: ${y || 1}). Arcs and progress are drawn on circles only, so it is hidden. Put it on a round ring.`);
      }
    }
    const marked = !!composedClosest(ring, ".dev-orbit");
    if (!marked && !ring.ownerDocument[DEV]) return false;
    for (const child of spot.children) {
      if (orbitNumber(child) !== void 0 || child.matches(".gravity-spot, [o-link], [data-orbit-measure]")) continue;
      warnOnce(child, "spot-child", `${describe2(child)} is in a .gravity-spot but not on a ring, so nothing places it. Put it on one: <div class="orbit-6">\u2026</div>, or on .orbit-0 with .satellite.at-center for the center.`);
    }
    checkScale(spot);
    checkScale(ring);
    for (const child of ring.children) {
      if (child.hasAttribute("data-orbit-measure") || child.hasAttribute("o-link")) continue;
      checkScale(child);
      if (orbitNumber(child) !== void 0) {
        warnOnce(child, "nested-ring", `${describe2(child)} is inside another ring. Rings must be direct children of .gravity-spot; to nest a system, put a .gravity-spot directly inside a .satellite.`);
      } else if (!child.matches(KINDS)) {
        warnOnce(child, "ring-child", `${describe2(child)} is not placed by its ring. A ring holds only .satellite, .vector, .side, <o-arc> and <o-progress>; wrap content as <div class="satellite">\u2026</div>.`);
      } else if (child.classList.contains("satellite")) {
        const turned = child.classList.contains("spin-lock");
        for (const inner of child.children) {
          if (orbitNumber(inner) !== void 0) {
            warnOnce(inner, "satellite-ring", `${describe2(inner)} is a ring directly in a .satellite, with no .gravity-spot to size it. To nest a system, wrap its rings: <div class="gravity-spot">\u2026</div>.`);
          } else if (turned && !inner.matches(".capsule, .gravity-spot, .bigbang, [data-orbit-measure], [o-link], [o-bind]")) {
            warnOnce(inner, "satellite-child", `${describe2(inner)} sits directly in a .satellite.spin-lock, where only a .capsule turns to face the center. Wrap it in a .capsule.`);
          }
        }
      }
    }
    return marked;
  }
  function setAttributeIfChanged(element, name2, value) {
    const text = String(value);
    if (element.getAttribute(name2) !== text) element.setAttribute(name2, text);
  }
  function setLayoutProperty(element, name2, value) {
    const text = String(value);
    if (element.style.getPropertyValue(name2) !== text) element.style.setProperty(name2, text);
  }
  var NUMBER3 = "(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?(?:deg|g?rad|turn)?(?![\\w%.])";
  var MATH = "(?:calc|min|max|clamp|round|mod|rem|abs|sign|sin|cos|tan|asin|acos|atan2?|pow|sqrt|hypot|log|exp)\\(";
  var CONSTANT = "(?:pi|e|infinity|nan|nearest|up|down|to-zero)(?![\\w(-])";
  var PURE = new RegExp(`^(?:\\s|[-+*/(),]|${NUMBER3}|${MATH}|${CONSTANT})+$`, "i");
  var RESOLVED = /* @__PURE__ */ new Map();
  function cssNumber(element, value, fallback = 0, type = "number") {
    const raw = String(value || "").trim();
    if (!raw) return fallback;
    if (type === "number" && /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(raw)) return Number(raw);
    const angle = raw.match(/^([+-]?(?:\d+\.?\d*|\.\d+))(deg|rad|grad|turn)?$/);
    if (type === "angle" && angle) {
      return Number(angle[1]) * ({ deg: 1, rad: 180 / Math.PI, grad: 0.9, turn: 360 }[angle[2]] || 1);
    }
    const key = type + " " + raw;
    const known = RESOLVED.get(key);
    if (known !== void 0) return known ?? fallback;
    const resolved = measure5(element, raw, type);
    if (type !== "length" && PURE.test(raw)) {
      if (RESOLVED.size >= 2e3) RESOLVED.clear();
      RESOLVED.set(key, resolved);
    }
    return resolved ?? fallback;
  }
  function measure5(element, raw, type) {
    const doc = element.ownerDocument;
    if (!doc?.documentElement) return null;
    let probe = doc[PROBE];
    if (!probe) {
      probe = doc.createElement("span");
      probe.setAttribute("data-orbit-measure", "");
      probe.setAttribute("aria-hidden", "true");
      probe.style.cssText = "all:initial!important;position:fixed!important;visibility:hidden!important;pointer-events:none!important;width:0!important;height:0!important;overflow:hidden!important;";
      Object.defineProperty(doc, PROBE, { value: probe, configurable: true });
    }
    if (!probe.isConnected) doc.documentElement.appendChild(probe);
    const property = type === "angle" ? "rotate" : type === "length" ? "width" : "scale";
    probe.style.removeProperty(property);
    probe.style.setProperty(property, raw, "important");
    if (!probe.style.getPropertyValue(property)) return null;
    const computed = doc.defaultView.getComputedStyle(probe).getPropertyValue(property);
    const resolved = parseFloat(computed);
    return Number.isFinite(resolved) ? resolved : null;
  }
  var SLOT = ["--o-layout-index", "--o-index", "--o-count", "--o-fraction"];
  function releaseSlot(item) {
    if (!item.style?.length) return;
    for (const name2 of SLOT) item.style.removeProperty(name2);
  }
  function group(element) {
    if (element.hasAttribute("hidden") && element.matches(HIDDEN)) return null;
    if (element.localName === "o-arc") return element.hasAttribute("start") ? "placed" : "arc";
    if (element.localName === "o-progress") return "progress";
    for (const name2 of ["satellite", "vector", "side"]) if (element.classList.contains(name2)) return name2;
    return null;
  }
  function gapWeight(element) {
    const raw = element.getAttribute("o-weight");
    if (raw === null) return 1;
    const weight = Number(raw);
    if (Number.isFinite(weight) && weight > 0) return weight;
    warnOnce(element, "weight", `${describe2(element)} needs a positive o-weight. Using 1.`);
    return 1;
  }
  function weightedSlots(items, steps, fitSteps) {
    const weights = items.map(gapWeight);
    const slots2 = [0];
    let largest = 0;
    for (const weight of weights) largest = Math.max(largest, weight);
    for (const weight of weights) slots2.push(slots2.at(-1) + weight / largest);
    const total = slots2.pop();
    const open = slots2.at(-1);
    return slots2.map((distance) => {
      const closedSlot = distance / total * steps;
      const fitSlot = open ? distance / open * fitSteps : 0;
      return `calc(${closedSlot} + ${fitSlot - closedSlot} * var(--o-fit-range, 0))`;
    });
  }
  function layoutRing(ring) {
    const poses = sceneModes(ring);
    const compact = !!poses && !ring.hasAttribute("data-orbit-ring");
    const groups = { arc: [], satellite: [], vector: [], side: [], placed: [], progress: [] };
    for (const child of ring.children) {
      const kind = compact ? sceneChild(child) ? "satellite" : null : group(child);
      if (kind) groups[kind].push(child);
      else releaseSlot(child);
    }
    if (poses && !compact) {
      groups.satellite = groups.satellite.filter((mark2) => !mark2.matches(".at-center, .at-value"));
    }
    configureLayout(ring, groups.satellite, poses, compact);
    const count = Math.max(groups.arc.length, groups.satellite.length, groups.vector.length, 1);
    const sides = groups.side.length;
    const points = groups.satellite.length || groups.vector.length;
    const divisor = sides ? String(sides) : points ? `max(1, ${count} - var(--o-fit-range, 0))` : String(count);
    setLayoutProperty(ring, "--o-layout-angle", `calc(var(--o-range, 360deg) / ${divisor})`);
    for (const [kind, items] of Object.entries(groups)) {
      const weighted = (kind === "satellite" || kind === "vector") && items.some((item) => item.hasAttribute("o-weight"));
      const slots2 = weighted && weightedSlots(items, sides || count, sides || Math.max(1, count - 1));
      items.forEach((item, i) => {
        const slot2 = kind === "side" ? i - 1 : kind === "progress" || kind === "placed" ? 0 : i;
        setLayoutProperty(item, "--o-layout-index", weighted ? slots2[i] : slot2);
        setLayoutProperty(item, "--o-index", i);
        setLayoutProperty(item, "--o-count", items.length);
        setLayoutProperty(item, "--o-fraction", items.length > 1 ? i / (items.length - 1) : 0);
      });
    }
  }
  function boxSize(element) {
    return element.offsetWidth === void 0 ? "" : element.offsetWidth + " " + element.offsetHeight;
  }
  function watch3(state, element) {
    state.resize.observe(element);
    state.fresh.add(element);
  }
  function isScope(root) {
    return root?.nodeType === 9 || root?.nodeType === 11 && !!root.host;
  }
  function scopeFor(element) {
    if (isScope(element)) return element;
    const root = element?.getRootNode?.();
    return isScope(root) ? root : null;
  }
  function composedContains(ancestor, node) {
    for (let current = node; current; current = current.getRootNode?.().host) {
      if (ancestor === current || ancestor.contains?.(current)) return true;
    }
    return false;
  }
  function registryFor(doc) {
    if (!doc[REGISTRY]) Object.defineProperty(doc, REGISTRY, {
      value: { states: /* @__PURE__ */ new Set() },
      configurable: true
    });
    return doc[REGISTRY];
  }
  function cancel(state) {
    if (state.frame < 0) state.view.clearTimeout(-state.frame);
    else if (state.frame) state.view.cancelAnimationFrame(state.frame);
    state.frame = 0;
  }
  function settle2(state) {
    for (const resolve3 of state.waiters.splice(0)) resolve3();
  }
  function layoutOwner(element) {
    return element.getRootNode()[STATE];
  }
  function releaseRing(state, ring) {
    const owner2 = layoutOwner(ring);
    if (owner2 !== state && owner2?.rings.has(ring)) return;
    releaseScene(ring);
    ring.style.removeProperty("--o-layout-duration");
    ring.removeAttribute("data-orbit-ring");
    ring.removeAttribute("data-orbit-grow");
    if (ring.style.getPropertyValue("--o-layout-cube-side")) releaseCube(ring);
    for (const name2 of ["--o-layout-number", "--o-layout-angle"]) ring.style.removeProperty(name2);
    for (const child of ring.children) releaseSlot(child);
  }
  function dispose(state) {
    if (state.disposed) return;
    state.disposed = true;
    cancel(state);
    settle2(state);
    state.observer.disconnect();
    state.resize.disconnect();
    state.inspector?.destroy();
    for (const remove of state.listeners) remove();
    releaseControls(state);
    disposePaths(state);
    disposeFit(state);
    disposeForces(state);
    disposeTime(state);
    disposeCameras(state);
    disposeLinks(state);
    disposeRender(state);
    for (const ring of state.rings) releaseRing(state, ring);
    state.rings.clear();
    state.flows.clear();
    state.visuals.clear();
    state.dirty.clear();
    state.registry.states.delete(state);
    if (state.scope[STATE] === state) delete state.scope[STATE];
  }
  function pruneDisconnected(registry) {
    for (const state of registry.states) {
      if (state.scope.host && !state.scope.host.isConnected) dispose(state);
    }
  }
  function invalidateDescendants(state, target = state.scope) {
    if (state.registry.states.size < 2) return;
    for (const other of state.registry.states) {
      if (other !== state && other.scope.host && composedContains(target, other.scope.host)) {
        other.all = true;
        other.queue();
      }
    }
  }
  function hasLayoutStructure(node) {
    if (node.nodeType !== 1 || node.hasAttribute("data-orbit-measure")) return false;
    if (orbitNumber(node) !== void 0 || node.matches(STRUCTURE)) return true;
    return !!node.querySelector(STRUCTURE);
  }
  var NOTABLE = STRUCTURE + ', [class*="orbit-"], style, link';
  function notable(nodes, found) {
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node.nodeType === 1 && (node.matches(NOTABLE) || node.querySelector(NOTABLE))) found.push(node);
    }
    return found;
  }
  function measuring({ addedNodes, removedNodes }) {
    for (let i = 0; i < addedNodes.length; i++) if (!addedNodes[i].hasAttribute?.("data-orbit-measure")) return false;
    for (let i = 0; i < removedNodes.length; i++) if (!removedNodes[i].hasAttribute?.("data-orbit-measure")) return false;
    return true;
  }
  function namesTarget({ addedNodes, removedNodes }) {
    for (const nodes of [addedNodes, removedNodes]) {
      for (let i = 0; i < nodes.length; i++) if (nodes[i].id || nodes[i].querySelector?.("[id]")) return true;
    }
    return false;
  }
  function hasStylesheet(node) {
    return node.nodeType === 1 && (node.matches('style, link[rel~="stylesheet" i]') || !!node.querySelector('style, link[rel~="stylesheet" i]'));
  }
  function stylesheetChanged(record, target, nodes) {
    if (target.localName === "style") return true;
    if (nodes) return nodes.some(hasStylesheet);
    return target.localName === "link" && (record.attributeName === "rel" || target.matches('[rel~="stylesheet" i]'));
  }
  var STRUCTURAL = /(?:^|\s)(?:gravity-spot|orbit(?:-\d+)?)(?!\S)/;
  var structure = (classes) => classes.split(/\s+/).filter((token) => STRUCTURAL.test(token)).sort().join(" ");
  var CAMERA5 = ["o-yaw", "o-pitch", "o-zoom", "o-perspective", "o-pan-x", "o-pan-y", "o-pan-z", "o-look"];
  var PAINTED2 = "fill|stroke|color|back-fill|back-stroke|ripple-color|ripple-duration";
  var READ_INLINE = new RegExp(`^(?:--o-(?!layout-|(?:yaw|pitch|zoom|perspective|pan-[xyz]|${PAINTED2})$)|font|letter-spacing|word-spacing|direction$|writing-mode$)`);
  var MAY_READ = /--o-(?!layout-)|font|letter-spacing|word-spacing|direction|writing-mode/;
  var OWN2 = /--o-(?:layout-[\w-]+|yaw|pitch|zoom|perspective|pan-[xyz])\s*:[^;]*;?\s*/g;
  function readDeclarations(text) {
    const declarations2 = /* @__PURE__ */ new Map();
    for (const part of String(text || "").split(";")) {
      const colon = part.indexOf(":");
      if (colon < 0) continue;
      const name2 = part.slice(0, colon).trim();
      if (READ_INLINE.test(name2)) declarations2.set(name2, part.slice(colon + 1).trim());
    }
    return declarations2;
  }
  function inlineStyleChanged(before2, after) {
    if (before2 === after) return false;
    if (!MAY_READ.test(before2) && !MAY_READ.test(after)) return false;
    const was = readDeclarations(before2), is = readDeclarations(after);
    if (was.size !== is.size) return true;
    for (const [name2, value] of was) if (is.get(name2) !== value) return true;
    return false;
  }
  var authored = (text) => String(text || "").replace(OWN2, "").trim();
  var MARKED = /^data-orbit-(?:ring|flow|scene|poses|point|path|aimed)$/;
  var WRITTEN = "--o-layout-";
  function written(text) {
    let count = 0;
    for (let at = text.indexOf(WRITTEN); at >= 0; at = text.indexOf(WRITTEN, at + WRITTEN.length)) count++;
    return count;
  }
  function lostMark(record, target) {
    const name2 = record.attributeName;
    if (name2 !== "style") return record.oldValue !== null && MARKED.test(name2) && !target.hasAttribute(name2);
    const before2 = record.oldValue;
    if (!before2 || !before2.includes(WRITTEN)) return false;
    return written(target.getAttribute("style") || "") < written(before2);
  }
  function attributeMatters(record, target, state) {
    const name2 = record.attributeName;
    if (name2 === "class" || name2 === "id" || name2 === "dir" || name2.startsWith("o-") || name2 === "data-depth") return true;
    if (name2 === "style") {
      const after = target.getAttribute("style");
      if (record.oldValue === after) return false;
      if (state.flows.size && (state.flows.has(target) || state.flows.has(target.parentElement)) && authored(record.oldValue) !== authored(after)) return true;
      return inlineStyleChanged(record.oldValue, after);
    }
    if (name2 === "hidden") return target.parentElement?.matches('[o-layout="orbit"], [data-orbit-scene], [data-orbit-ring]');
    if (target.localName === "style" || target.localName === "link") return true;
    return !!target.matches?.(VISUALS);
  }
  var DISCOVERED = ["o-repeat", "o-bind", "o-toggle", "o-link", "o-camera", "o-center", "o-aim"];
  function needsDiscovery(record, state) {
    const name2 = record.attributeName, element = record.target;
    if (name2 === "o-layout") {
      return !element.parentElement?.classList.contains("gravity-spot") || !state.rings.has(element);
    }
    if (DISCOVERED.includes(name2)) return true;
    if (name2 !== "class") return false;
    if (element.hasAttribute("o-repeat") || element.hasAttribute("o-camera") || element.hasAttribute("o-aim")) return true;
    const before2 = record.oldValue || "", after = element.getAttribute("class") || "";
    if (!STRUCTURAL.test(before2) && !STRUCTURAL.test(after)) return false;
    return structure(before2) !== structure(after);
  }
  function mark(state, target, includeDescendants = true) {
    const { scope, doc } = state;
    if (includeDescendants && (target === scope || target === doc.documentElement || target === doc.head)) {
      state.all = true;
      return;
    }
    for (let node = target; node && node !== scope; node = node.parentNode) {
      if (state.rings.has(node) || state.flows.has(node) || state.visuals.has(node)) state.dirty.add(node);
    }
    if (!includeDescendants || !state.above.has(target)) return;
    for (const known of [state.rings, state.flows, state.visuals]) {
      for (const item of known) if (item !== target && target.contains(item)) state.dirty.add(item);
    }
  }
  function digest(state, records, request) {
    if (records.some((record) => record.type === "childList")) pruneDisconnected(state.registry);
    if (state.disposed) return;
    const styled = /* @__PURE__ */ new Set();
    let wake = false;
    for (const record of records) {
      const name2 = record.attributeName;
      if (name2 === "style") {
        if (styled.has(record.target)) continue;
        styled.add(record.target);
      }
      const target = record.target.nodeType === 3 ? record.target.parentElement : record.target;
      if (!target || target.hasAttribute?.("data-orbit-measure")) continue;
      const children = record.type === "childList";
      if (children && measuring(record)) continue;
      if (name2 === "value" && target.matches("button[o-bind], input[o-bind]")) wake = true;
      if (name2 && state.cameras?.has(target) && cameraLost(state, target)) wake = true;
      if (name2 && lostMark(record, target)) {
        if (name2 !== "style" || state.rings.has(target)) state.scan = true;
        wake = true;
        mark(state, target);
        repaintTime(state, target);
      }
      if (name2 && state.painted && onlyMoves(state, record)) {
        state.posed.add(target);
        wake = true;
        continue;
      }
      if (name2 && !attributeMatters(record, target, state) && !(state.painted && repaints(state, record))) continue;
      if (name2 === "id" || name2?.startsWith("o-")) wake = true;
      if (children && !wake && (state.links || state.bindings?.length) && namesTarget(record)) wake = true;
      if (name2 === "o-progress") {
        const track = state.time?.tracks.get(target);
        if (track) {
          track.seek = true;
          continue;
        }
      }
      if (CAMERA5.includes(name2) && state.cameras?.has(target)) continue;
      const found = children ? notable(record.removedNodes, notable(record.addedNodes, [])) : null;
      if (stylesheetChanged(record, target, found)) {
        state.all = true;
        invalidateDescendants(state);
      } else if (name2) invalidateDescendants(state, target);
      if (name2) {
        if (needsDiscovery(record, state)) state.scan = true;
        mark(state, target);
        continue;
      }
      mark(state, target, false);
      if (!children) continue;
      if (state.rings.has(target)) {
        const removed = record.removedNodes;
        for (let i = 0; i < removed.length; i++) {
          if (removed[i].nodeType === 1 && !removed[i].parentElement?.hasAttribute("data-orbit-ring")) releaseSlot(removed[i]);
        }
      }
      if (record.nextSibling?.hasAttribute?.("data-orbit-copy")) state.scan = true;
      for (const node of found) {
        if (!hasLayoutStructure(node)) continue;
        state.scan = true;
        if (node.isConnected) mark(state, node);
      }
    }
    if (wake || state.all || state.dirty.size || state.scan) request?.();
  }
  function createState(scope) {
    const doc = scope.nodeType === 9 ? scope : scope.ownerDocument;
    const view = doc.defaultView;
    const registry = registryFor(doc);
    registerProperties(view);
    const state = {
      scope,
      doc,
      view,
      registry,
      rings: /* @__PURE__ */ new Set(),
      flows: /* @__PURE__ */ new Set(),
      visuals: /* @__PURE__ */ new Set(),
      dirty: /* @__PURE__ */ new Set(),
      scan: true,
      all: true,
      frame: 0,
      disposed: false,
      listeners: [],
      waiters: [],
      fresh: /* @__PURE__ */ new Set(),
      sizes: /* @__PURE__ */ new WeakMap(),
      above: /* @__PURE__ */ new Set(),
      posed: /* @__PURE__ */ new Set()
    };
    const listen = (target, event, listener, options) => {
      target?.addEventListener(event, listener, options);
      state.listeners.push(() => target?.removeEventListener(event, listener, options));
    };
    bindControls(state, listen);
    const queue = () => {
      if (state.disposed || state.frame) return;
      const run = () => {
        state.frame = 0;
        state.flush();
      };
      state.frame = doc.visibilityState === "hidden" ? -view.setTimeout(run, 0) : view.requestAnimationFrame(run);
    };
    state.queue = queue;
    state.moved = () => {
      followCameras(state);
      touchTimed(state);
      paintRender(state);
      state.onTime?.();
    };
    let painting = false;
    state.looked = (box) => {
      if (!touch(state, box) || painting) return;
      painting = true;
      view.queueMicrotask(() => {
        painting = false;
        paintRender(state);
      });
    };
    state.flush = () => flush(state);
    state.invalidate = (target = scope, includeDescendants = true) => {
      mark(state, target, includeDescendants);
      if (state.all || state.dirty.size || state.scan) queue();
    };
    state.observer = new view.MutationObserver((records) => digest(state, records, queue));
    state.observer.observe(scope, OBSERVE);
    state.resize = new view.ResizeObserver((entries) => {
      for (const { target } of entries) {
        if (state.surfaces?.has(target)) {
          resized(state, target);
          continue;
        }
        const drawn = state.sizes.get(target);
        if (drawn && state.sizes.delete(target) && drawn === boxSize(target)) continue;
        state.dirty.add(target);
      }
      if (state.all || state.dirty.size || state.scan) queue();
    });
    const invalidateAll = () => {
      state.all = true;
      invalidateDescendants(state);
      queue();
    };
    listen(doc, "visibilitychange", () => {
      if (doc.visibilityState === "hidden" && state.frame > 0) {
        cancel(state);
        queue();
      }
    });
    if (scope === doc) {
      listen(view, "resize", invalidateAll);
      listen(doc.fonts, "loadingdone", invalidateAll);
    }
    listen(scope, "load", (event) => {
      if (event.target.localName === "link") invalidateAll();
    }, true);
    listen(view.matchMedia?.("(prefers-color-scheme: dark)"), "change", () => {
      if (state.painted) invalidateAll();
    });
    Object.defineProperty(scope, STATE, { value: state, configurable: true });
    registry.states.add(state);
    queue();
    return state;
  }
  function ensureState(scope) {
    const doc = scope.nodeType === 9 ? scope : scope.ownerDocument;
    if (!doc?.defaultView || !doc.documentElement || scope.host && !scope.host.isConnected) return null;
    if (scope[STATE] && scope[STATE].doc !== doc) dispose(scope[STATE]);
    if (scope.host) {
      const parent = scopeFor(scope.host);
      if (parent) ensureState(parent);
    }
    return scope[STATE] || createState(scope);
  }
  function discover(state) {
    const repeated = /* @__PURE__ */ new Set();
    expandRepeats(state.scope, repeated);
    const nextRings = /* @__PURE__ */ new Set();
    const automaticCounts = /* @__PURE__ */ new Map();
    for (const ring of state.scope.querySelectorAll(".gravity-spot > *")) {
      const number2 = orbitNumber(ring);
      if (number2 === void 0) continue;
      let automatic = automaticCounts.get(ring.parentElement) || 0;
      if (ring.classList.contains("orbit")) automaticCounts.set(ring.parentElement, ++automatic);
      const resolved = String((number2 === null ? automatic : number2) || 1e-5);
      if (!state.rings.has(ring)) {
        watch3(state, ring);
        state.dirty.add(ring);
      } else if (ring.style.getPropertyValue("--o-layout-number") !== resolved) state.dirty.add(ring);
      setAttributeIfChanged(ring, "data-orbit-ring", "");
      setLayoutProperty(ring, "--o-layout-number", resolved);
      nextRings.add(ring);
    }
    for (const box of state.scope.querySelectorAll("[o-layout]:not(.gravity-spot > *)")) {
      if (!isScene(box)) {
        const layout2 = box.getAttribute("o-layout").trim();
        if (!NATIVE.includes(layout2)) {
          warnOnce(box, "layout:" + layout2, `o-layout="${layout2}" does nothing on ${describe2(box)}. ` + (laneLayout(layout2) ? `It lays out a lane: <div class="gravity-spot"><div class="orbit" o-layout="${layout2}">\u2026</div></div>. ` : "") + "A container on its own takes orbit, flex, grid, sphere, cube, helix, torus or cartesian.");
        }
        continue;
      }
      nextRings.add(box);
      if (state.rings.has(box)) continue;
      watch3(state, box);
      state.dirty.add(box);
    }
    for (const old of state.rings) if (!nextRings.has(old)) {
      state.resize.unobserve(old);
      releaseRing(state, old);
    }
    state.rings = nextRings;
    const nextFlows = new Set(state.scope.querySelectorAll('[o-layout="orbit"]:not(.gravity-spot > *)'));
    for (const container of nextFlows) if (!state.flows.has(container)) state.dirty.add(container);
    state.flows = nextFlows;
    const nextVisuals = new Set(state.scope.querySelectorAll(VISUALS));
    for (const old of state.visuals) if (!nextVisuals.has(old)) state.resize.unobserve(old);
    for (const visual of nextVisuals) if (!state.visuals.has(visual)) {
      watch3(state, visual);
      state.dirty.add(visual);
    }
    state.visuals = nextVisuals;
    const above = /* @__PURE__ */ new Set();
    for (const known of [state.rings, state.flows, state.visuals]) {
      for (const item of known) {
        for (let node = item.parentNode; node && node !== state.scope && !above.has(node); node = node.parentNode) above.add(node);
      }
    }
    state.above = above;
    for (const parent of repeated) mark(state, parent);
    state.scan = false;
  }
  function report(state, error) {
    if (typeof state.view.reportError === "function") state.view.reportError(error);
    else state.view.setTimeout(() => {
      throw error;
    });
  }
  function idle(state) {
    return !state.rings.size && !state.flows.size && !state.visuals.size && !state.bindings?.length && !state.cameras?.size && !state.links && !state.inspector;
  }
  function flush(state) {
    if (state.disposed) return;
    if (state.scope.host && !state.scope.host.isConnected) {
      dispose(state);
      return;
    }
    const pending = state.observer.takeRecords();
    state.observer.disconnect();
    if (pending.length) digest(state, pending);
    if (state.disposed) return;
    const drawn = [];
    const after = state.after = [];
    const attempt = (work) => {
      try {
        return work();
      } catch (error) {
        report(state, error);
      }
    };
    try {
      const scan = state.scan;
      const known = scan && state.rings;
      if (scan) discover(state);
      const dirty = state.all ? /* @__PURE__ */ new Set([...state.rings, ...state.flows, ...state.visuals]) : state.dirty;
      const visuals = /* @__PURE__ */ new Set();
      const rings = [];
      const flows = [];
      for (const target of dirty) {
        if (!target.isConnected) continue;
        if (state.rings.has(target)) {
          revealMarks(target);
          attempt(() => layoutRing(target));
          rings.push(target);
          for (const visual of target.querySelectorAll(VISUALS)) visuals.add(visual);
        } else if (state.flows.has(target)) flows.push(target);
        else if (state.visuals.has(target)) visuals.add(target);
      }
      const posed = [...state.posed].filter((ring) => state.painted?.has(ring) && !dirty.has(ring));
      attempt(() => updatePaths(state, posed.length ? [...rings, ...posed] : rings));
      attempt(() => updateFit(state, rings, flows));
      attempt(() => updateForces(state, rings));
      if (attempt(() => updateTime(state, rings))) touchTimed(state);
      if (scan || state.cameras?.size) attempt(() => updateCameras(state, scan));
      attempt(() => syncControls(state, scan));
      let debug = false;
      for (const ring of rings) if (attempt(() => diagnose(ring))) debug = true;
      for (const flow2 of flows) attempt(() => diagnoseFlow(flow2));
      for (const element of state.fresh) state.sizes.set(element, boxSize(element));
      const arcStacks = /* @__PURE__ */ new Map();
      for (const visual of state.visuals) if (visuals.has(visual) && visual.update) {
        attempt(() => {
          if (visual.localName === "o-arc") visual.update(arcStacks);
          else visual.update();
          drawn.push(visual);
        });
      }
      if (state.painted || rings.length) attempt(() => {
        updateRender(state, rings, posed);
        followCameras(state);
      });
      if (scan || state.links) attempt(() => updateLinks(state));
      attempt(() => state.doc[DEV]?.(state, { samples, cssNumber, composedClosest, boxIssues, checkCollisions }));
      if (debug && !state.inspector) attempt(() => checkCollisions(state.rings));
      if (scan) attempt(() => {
        hint(state, [...state.rings].filter((ring) => !known.has(ring)));
        hintOutside(state);
      });
    } catch (error) {
      report(state, error);
    } finally {
      state.dirty = /* @__PURE__ */ new Set();
      state.posed.clear();
      state.all = false;
      state.fresh.clear();
      state.after = null;
      if (!state.disposed) state.observer.observe(state.scope, idle(state) ? IDLE : OBSERVE);
    }
    for (const visual of drawn) visual.dispatchEvent(new state.view.Event("o-rendered", { bubbles: true, composed: true }));
    for (const fire of after) fire();
    paintRender(state);
    if (!state.frame) settle2(state);
  }
  function requestLayout(element = globalThis.document) {
    const scope = scopeFor(element);
    if (!scope) return;
    const state = ensureState(scope);
    if (!state) return;
    if (element?.matches?.(VISUALS) && !state.visuals.has(element)) state.scan = true;
    state.invalidate(element || scope);
  }
  function refreshLayout(root = globalThis.document) {
    const scope = scopeFor(root);
    if (!scope) return;
    const state = ensureState(scope);
    if (!state) return;
    pruneDisconnected(state.registry);
    for (const current of state.registry.states) {
      if (current !== state && (!current.scope.host || !composedContains(root, current.scope.host))) continue;
      current.scan = true;
      if (current === state) mark(current, root);
      else current.all = true;
      cancel(current);
      current.flush();
    }
  }
  function layoutReady(root = globalThis.document) {
    const scope = scopeFor(root);
    const state = scope && ensureState(scope);
    if (!state) return Promise.resolve();
    pruneDisconnected(state.registry);
    const pending = [...state.registry.states].filter((current) => current === state || current.scope.host && composedContains(root, current.scope.host));
    return Promise.all(pending.map((current) => new Promise((resolve3) => {
      current.waiters.push(resolve3);
      current.queue();
    }))).then(() => {
    });
  }

  // src/js/orbit-base.js
  var QUARTER = 2 / 3.75;
  var SHAPES = ["none", "rounded", "circle", "circle-a", "circle-b", "bullet", "arrow", "slash", "backslash", "zigzag"];
  var OrbitBase = class extends (globalThis.HTMLElement || class {
  }) {
    constructor() {
      super();
    }
    /**
     * Build the shadow tree from nodes and a constructed stylesheet. An HTML
     * string with a <style> element is shorter, but a page with Trusted Types
     * or a strict Content-Security-Policy blocks it.
     */
    buildShadow(styles3, content3) {
      this._styles = styles3;
      const root = this.attachShadow({ mode: "open" });
      adoptStyles(root, styles3);
      root.append(content3);
    }
    connectedCallback() {
      if (this._styles) adoptStyles(this.shadowRoot, this._styles);
      for (const name2 of ["value", "max"]) {
        if (Object.prototype.hasOwnProperty.call(this, name2)) {
          const pending = this[name2];
          delete this[name2];
          this[name2] = pending;
        }
      }
      requestLayout(this);
    }
    /** value and max mirror their attributes, so property bindings redraw too. */
    get value() {
      const raw = this.getAttribute("value");
      return raw === null || raw.trim() === "" ? null : Number(raw);
    }
    set value(next) {
      if (next === null || next === void 0 || next === "") this.removeAttribute("value");
      else this.setAttribute("value", String(next));
    }
    get max() {
      const raw = this.getAttribute("max");
      return raw === null ? 100 : Number(raw);
    }
    set max(next) {
      if (next === null || next === void 0 || next === "") this.removeAttribute("max");
      else this.setAttribute("max", String(next));
    }
    disconnectedCallback() {
      if (this._textFrame) this.ownerDocument.defaultView.cancelAnimationFrame(this._textFrame);
      this._textFrame = 0;
    }
    /**
     * The ring this element is drawn on: its parent, while that is one. What an
     * element writes for its place on a ring has no meaning anywhere else.
     */
    get lane() {
      const parent = this.parentElement;
      return parent && (parent.hasAttribute("data-orbit-ring") || orbitNumber(parent) !== void 0) ? parent : null;
    }
    readNumber(style, name2, fallback = 0) {
      return cssNumber(this, style.getPropertyValue(name2), fallback);
    }
    readAngle(style, name2, fallback = 0) {
      return cssNumber(this, style.getPropertyValue(name2), fallback, "angle");
    }
    /** The value attribute as a number. Invalid values draw nothing, and say why. */
    readValue() {
      const raw = this.getAttribute("value");
      if (raw === null || raw.trim() === "") return 0;
      const value = Number(raw);
      if (!Number.isFinite(value)) {
        warnOnce(this, "value:" + raw, `<${this.localName} value="${raw}"> is not a number, so nothing is drawn.`);
        return 0;
      }
      return value;
    }
    /**
     * The max attribute, else --o-max from the ring or system (default 100).
     * It must be a positive number.
     */
    readMax(style) {
      const raw = this.getAttribute("max");
      if (raw === null) {
        const css = style?.getPropertyValue("--o-max").trim();
        if (!css) return 100;
        const max2 = cssNumber(this, css, NaN);
        if (!(max2 > 0)) {
          warnOnce(this, "o-max:" + css, `--o-max: ${css} on <${this.localName}> must be a positive number, so nothing is drawn.`);
          return 0;
        }
        return max2;
      }
      const max = Number(raw);
      if (!(max > 0)) {
        warnOnce(this, "max:" + raw, `<${this.localName} max="${raw}"> must be a positive number, so nothing is drawn.`);
        return 0;
      }
      return max;
    }
    getCommonAttributes(element) {
      const style = element.ownerDocument.defaultView.getComputedStyle(element);
      const measuredRadius = parseFloat(style.getPropertyValue("r"));
      const orbitRadius = Math.max(0, Number.isFinite(measuredRadius) ? measuredRadius : (element.parentElement?.clientWidth || 0) / 2);
      const orbitNumber2 = Math.max(1e-5, this.readNumber(style, "--o-orbit-number", 1));
      const lanes2 = orbitNumber2 + Math.max(0, this.readNumber(style, "--o-initial-orbit", 0));
      const size2 = Math.max(0, this.readNumber(style, "--o-size-ratio", 1));
      const strokeWidth = Math.max(0, this.readNumber(style, "--o-stroke-width", 1));
      const shape = element.getAttribute("shape") || "none";
      if (!SHAPES.includes(shape)) warnOnce(element, "shape:" + shape, `<${element.localName} shape="${shape}"> is not a shape, so its ends are straight. Choose ${SHAPES.slice(1).join(", ")}.`);
      const arcHeight = Math.max(0, orbitRadius / lanes2 * size2 - strokeWidth + 0.3);
      const arcHeightPercentage = orbitRadius > 0 ? Math.min(49.999, arcHeight * 25 / orbitRadius) : 0;
      let innerOuter = 0;
      if (element.classList.contains("outer-orbit")) {
        innerOuter = arcHeightPercentage;
      } else if (element.classList.contains("quarter-outer-orbit")) {
        innerOuter = arcHeightPercentage * QUARTER;
      } else if (element.classList.contains("inner-orbit")) {
        innerOuter = arcHeightPercentage * -1;
      } else if (element.classList.contains("quarter-inner-orbit")) {
        innerOuter = arcHeightPercentage * -QUARTER;
      }
      const realRadius = 50 + innerOuter;
      return {
        orbitRadius,
        arcHeight,
        realRadius,
        arcAngle: 0,
        // set by each component
        shape,
        arcHeightPercentage,
        orbitNumber: orbitNumber2,
        lanes: lanes2,
        size: size2,
        strokeWidth,
        style
      };
    }
    getProgressAngle(maxAngle, value, maxValue = 100) {
      if (!Number.isFinite(value) || !Number.isFinite(maxValue) || maxValue <= 0) return 0;
      return Math.min(1, Math.max(0, value / maxValue)) * Math.max(0, Math.min(360, maxAngle));
    }
    arcPoint(radius, angle, radiusAdjustment = 0, angleOffsetDegrees = 0) {
      const adjustedRadius = radius + radiusAdjustment;
      const adjustedAngle = angle + angleOffsetDegrees * Math.PI / 180;
      return {
        x: 50 + adjustedRadius * Math.cos(adjustedAngle),
        y: 50 + adjustedRadius * Math.sin(adjustedAngle)
      };
    }
    /**
     * `lanes` is the ring's number plus the empty core: it keeps a gap the same
     * size in px on every ring of a system.
     */
    calculateCommonArcParameters(arcAngle, radius, arcHeightPercentage, lanes2, shape, strokeWidth, arcHeight, gap = 0) {
      const offset = Math.PI / 2;
      const fangle = Math.max(0, Math.min(360, arcAngle)) * Math.PI / 180;
      const bigRadius = radius + arcHeightPercentage;
      const smallRadius = Math.max(1e-3, radius - arcHeightPercentage);
      const bigGap = Math.min(fangle * 0.49, (gap + strokeWidth * 1.25) / lanes2 / bigRadius);
      const smallGap = Math.min(fangle * 0.49, (gap + strokeWidth * 1.25) / lanes2 / smallRadius);
      const upperAngleStart = bigGap - offset;
      const upperAngleEnd = fangle - bigGap - offset;
      const innerAngleStart = smallGap - offset;
      const innerAngleEnd = fangle - smallGap - offset;
      const upperArcStart = this.arcPoint(bigRadius, upperAngleStart);
      const upperArcEnd = this.arcPoint(bigRadius, upperAngleEnd);
      const innerArcStart = this.arcPoint(smallRadius, innerAngleStart);
      const innerArcEnd = this.arcPoint(smallRadius, innerAngleEnd);
      return {
        upperArcStart,
        upperArcEnd,
        innerArcStart,
        innerArcEnd,
        bigRadius,
        smallRadius,
        radius,
        upperAngleStart,
        upperAngleEnd,
        innerAngleStart,
        innerAngleEnd
      };
    }
    generatePathData(shape, params) {
      switch (shape) {
        case "rounded":
          return this.generateRoundedPath(params);
        case "circle":
        case "circle-a":
        case "bullet":
          return this.generateCirclePath(params, shape);
        case "circle-b":
          return this.generateCircleBPath(params);
        case "arrow":
          return this.generateArrowPath(params);
        case "backslash":
        case "slash":
          return this.generateSlashPath(params, shape);
        case "zigzag":
          return this.generateZigzagPath(params);
        default:
          return this.generateDefaultPath(params);
      }
    }
    /** "x,y" of a point at radius and angle (radians), in viewBox units. */
    pt(radius, angle) {
      const point = this.arcPoint(radius, angle);
      return `${point.x},${point.y}`;
    }
    /**
     * SVG arc commands from the current point (at `from`) to `to`, along one
     * circle. Every arc in Orbit goes through here. Splitting into pieces of at
     * most 90° means no large-arc flag to get wrong and no arc whose endpoints
     * coincide, so a full 360° circle is just another arc.
     */
    arcTo(radius, from, to) {
      const steps = Math.max(1, Math.ceil(Math.abs(to - from) / (Math.PI / 2) - 1e-9));
      const sweep = to >= from ? 1 : 0;
      let d = "";
      for (let i = 1; i <= steps; i++) {
        d += ` A ${radius},${radius} 0 0 ${sweep} ${this.pt(radius, from + (to - from) * i / steps)}`;
      }
      return d;
    }
    /** An open arc along one radius: strokes, curved text and touch areas. */
    linePath(radius, from, to) {
      return `M ${this.pt(radius, from)}${this.arcTo(radius, from, to)}`;
    }
    /**
     * Shape endings are sized from the band itself (h = half its thickness, in
     * viewBox units), so they look the same on every ring and at every size.
     * Angles are in radians, as in calculateCommonArcParameters().
     */
    ending(params, factor) {
      const { bigRadius, smallRadius } = params;
      const h = (bigRadius - smallRadius) / 2;
      const middle = (bigRadius + smallRadius) / 2;
      const span = Math.min(params.upperAngleEnd - params.upperAngleStart, params.innerAngleEnd - params.innerAngleStart);
      const length = Math.max(0, Math.min(h * factor, span * smallRadius * 0.49));
      return { h, middle, length, angle: length / middle };
    }
    generateDefaultPath(params) {
      const { bigRadius: R, smallRadius: r, upperAngleStart: uS, upperAngleEnd: uE, innerAngleStart: iS, innerAngleEnd: iE } = params;
      return `M ${this.pt(R, uS)}${this.arcTo(R, uS, uE)} L ${this.pt(r, iE)}${this.arcTo(r, iE, iS)} Z`;
    }
    generateRoundedPath(params) {
      const { bigRadius: R, smallRadius: r, upperAngleStart: uS, upperAngleEnd: uE, innerAngleStart: iS, innerAngleEnd: iE } = params;
      const { length: c } = this.ending(params, 0.5);
      const corner = (radius, angle) => ` A ${c},${c} 0 0 1 ${this.pt(radius, angle)}`;
      let d = `M ${this.pt(R, uS + c / R)}${this.arcTo(R, uS + c / R, uE - c / R)}`;
      d += `${corner(R - c, uE)} L ${this.pt(r + c, iE)}${corner(r, iE - c / r)}`;
      d += this.arcTo(r, iE - c / r, iS + c / r);
      d += `${corner(r + c, iS)} L ${this.pt(R - c, uS)}${corner(R, uS + c / R)} Z`;
      return d;
    }
    generateCirclePath(params, shape) {
      const { bigRadius: R, smallRadius: r, upperAngleStart: uS, upperAngleEnd: uE, innerAngleStart: iS, innerAngleEnd: iE } = params;
      const startSweep = shape === "bullet" ? 0 : 1;
      let d = `M ${this.pt(R, uS)}${this.arcTo(R, uS, uE)} A 1,1 0 0 1 ${this.pt(r, iE)}`;
      d += `${this.arcTo(r, iE, iS)} A 1,1 0 0 ${startSweep} ${this.pt(R, uS)} Z`;
      return d;
    }
    generateCircleBPath(params) {
      const { bigRadius: R, smallRadius: r } = params;
      const { h, angle } = this.ending(params, 1);
      const a0 = params.upperAngleStart + angle;
      const a1 = params.upperAngleEnd - angle;
      let d = `M ${this.pt(R, a0)}${this.arcTo(R, a0, a1)} A ${h},${h} 0 0 1 ${this.pt(r, a1)}`;
      d += `${this.arcTo(r, a1, a0)} A ${h},${h} 0 0 1 ${this.pt(R, a0)} Z`;
      return d;
    }
    generateArrowPath(params) {
      const { bigRadius: R, smallRadius: r } = params;
      const { middle, angle } = this.ending(params, 1.6);
      const a0 = params.upperAngleStart;
      const a1 = params.upperAngleEnd;
      let d = `M ${this.pt(R, a0)}${this.arcTo(R, a0, a1 - angle)}`;
      d += ` L ${this.pt(middle, a1)} L ${this.pt(r, a1 - angle)}`;
      d += `${this.arcTo(r, a1 - angle, a0)} L ${this.pt(middle, a0 + angle)} Z`;
      return d;
    }
    generateSlashPath(params, shape) {
      const { bigRadius: R, smallRadius: r } = params;
      const { angle } = this.ending(params, 1);
      const a0 = params.upperAngleStart;
      const a1 = params.upperAngleEnd;
      const [outer0, outer1, inner0, inner1] = shape === "backslash" ? [a0, a1 - angle, a0 + angle, a1] : [a0 + angle, a1, a0, a1 - angle];
      return `M ${this.pt(R, outer0)}${this.arcTo(R, outer0, outer1)} L ${this.pt(r, inner1)}${this.arcTo(r, inner1, inner0)} Z`;
    }
    generateZigzagPath(params) {
      const { bigRadius: R, smallRadius: r } = params;
      const { middle, angle } = this.ending(params, 1.6);
      const a0 = params.upperAngleStart;
      const a1 = params.upperAngleEnd;
      let d = `M ${this.pt(R, a0 + angle)}${this.arcTo(R, a0 + angle, a1)}`;
      d += ` L ${this.pt(middle, a1 - angle)} L ${this.pt(r, a1)}`;
      d += `${this.arcTo(r, a1, a0 + angle)} L ${this.pt(middle, a0)} Z`;
      return d;
    }
    /**
     * The touch area of an interactive arc or progress: an invisible stroke
     * along the middle of the band, from `from` to `to` degrees (0 = start of
     * the element). It is as wide as the band plus `hit-width` px on each side,
     * and catches the pointer whatever the fill, so transparent bands work.
     */
    updateHitArea(hit, attrs, from, to) {
      const extra = this.hitMargin();
      this.fitCanvas(attrs, extra);
      if (!this.hasAttribute("interactive") || !(to > from) || !(attrs.orbitRadius > 0)) {
        hit.removeAttribute("d");
        return;
      }
      const radians2 = (degrees2) => (degrees2 - 90) * Math.PI / 180;
      setAttributeIfChanged(hit, "d", this.linePath(attrs.realRadius, radians2(from), radians2(Math.min(to, from + 360))));
      setLayoutProperty(hit, "stroke-width", `${attrs.arcHeight + attrs.strokeWidth + 2 * extra}px`);
    }
    /** hit-width: the px an interactive element catches the pointer past each side of its band. */
    hitMargin() {
      return this.hasAttribute("interactive") ? Math.max(0, Number(this.getAttribute("hit-width")) || 0) : 0;
    }
    /**
     * Grow the SVG canvas past the ring's box so it covers the whole band, its
     * stroke and touch area, and as far as a ripple reaches (attrs.reach).
     * Some engines (WebKit) neither paint reliably nor hit-test SVG content that
     * overflows its box.
     */
    fitCanvas(attrs, extra) {
      const svg = this.shadowRoot.querySelector("svg");
      const scale = attrs.orbitRadius / 50;
      if (!svg || !(scale > 0)) return;
      const outer = ((attrs.realRadius + attrs.arcHeightPercentage) * scale + attrs.strokeWidth) * (attrs.reach || 1) + extra;
      const pad = Math.max(0, Math.ceil(outer - attrs.orbitRadius));
      const units2 = pad / scale;
      setAttributeIfChanged(svg, "viewBox", `${-units2} ${-units2} ${100 + 2 * units2} ${100 + 2 * units2}`);
      const [x, y] = attrs.margin || [0, 0];
      setLayoutProperty(svg, "inset", x || y ? `${y - pad}px ${x - pad}px` : `${-pad}px`);
    }
  };

  // src/js/orbit-progress.js
  var styles = `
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
    const path = (name2, attributes2) => svgElement(doc, "path", { class: name2, "vector-effect": "non-scaling-stroke", ...attributes2 });
    const precise = { "shape-rendering": "geometricPrecision" };
    return svgElement(doc, "svg", { viewBox: "0 0 100 100" }, [path("hit"), path("progress-bg", precise), path("progress-bar", precise)]);
  }
  var NAMES = ["aria-label", "aria-labelledby", "title"];
  var OrbitProgress = class extends OrbitBase {
    static get observedAttributes() {
      return NAMES;
    }
    constructor() {
      super();
      this.buildShadow(styles, content(this.ownerDocument));
      this._label = this.shadowRoot.appendChild(this.ownerDocument.createElement("slot"));
      this._label.hidden = true;
      try {
        this._internals = this.attachInternals();
      } catch (error) {
      }
    }
    attributeChangedCallback() {
      this.announce();
    }
    connectedCallback() {
      super.connectedCallback();
      this.stand();
    }
    /**
     * On a ring the element is the band of that ring. Anywhere else it stands
     * on its own: a gauge in its box, with its content as the label.
     */
    stand() {
      const alone = !this.lane;
      this.shadowRoot.querySelector("svg").classList.toggle("alone", alone);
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
      if (!internals || !("role" in internals)) return;
      const role = NAMES.some((name2) => this.hasAttribute(name2)) ? "progressbar" : null;
      if (internals.role !== role) internals.role = role;
    }
    update() {
      const attrs = this.getAttributes();
      this.describe(attrs);
      const isStroke = this.getAttribute("variant") === "stroke";
      this.stand();
      const dBg = isStroke ? this.calculateStrokeArc(attrs, true) : this.calculateArcParameters(attrs, true);
      const dBar = isStroke ? this.calculateStrokeArc(attrs, false) : this.calculateArcParameters(attrs, false);
      setAttributeIfChanged(this.shadowRoot.querySelector(".progress-bg"), "d", dBg);
      setAttributeIfChanged(this.shadowRoot.querySelector(".progress-bar"), "d", dBar);
      this.updateHitArea(this.shadowRoot.querySelector(".hit"), attrs, 0, attrs.range);
      const ring = this.lane;
      if (this._valueRing && this._valueRing !== ring) this._valueRing.style.removeProperty("--o-value-angle");
      this._valueRing = ring;
      if (ring) setLayoutProperty(ring, "--o-value-angle", `${this.getProgressAngle(attrs, false)}deg`);
    }
    disconnectedCallback() {
      super.disconnectedCallback();
      this._valueRing?.style.removeProperty("--o-value-angle");
      this._valueRing = null;
    }
    /**
     * The value as assistive technology reads it: from 0 to the max, wherever it
     * comes from. It is there for the default role and for one the author sets.
     */
    describe({ progress, maxValue }) {
      const internals = this._internals;
      if (!internals || !("ariaValueNow" in internals)) return;
      const max = maxValue > 0 ? maxValue : 100;
      const now = Math.min(max, Math.max(0, Number.isFinite(progress) ? progress : 0));
      const told = `${now}/${max}`;
      if (this._told === told) return;
      this._told = told;
      internals.ariaValueMin = "0";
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
      if (!(arcAngle > 0) || !(attrs.orbitRadius > 0)) return "";
      const start = -Math.PI / 2;
      return this.linePath(realRadius, start, start + arcAngle * Math.PI / 180);
    }
    /**
     * Outside a ring the element is the gauge: the band lies inside its own
     * box, a quarter of the radius thick at --o-size-ratio: 1, with its outline
     * inside too. The thin line of variant="stroke" runs along the edge.
     */
    ownGeometry({ size: size2, strokeWidth }) {
      const width = this.clientWidth, height = this.clientHeight;
      const orbitRadius = Math.max(0, Math.min(width, height) / 2);
      const lanes2 = 4;
      const arcHeight = Math.max(0, orbitRadius / lanes2 * size2 - strokeWidth + 0.3);
      const units2 = orbitRadius > 0 ? 25 / orbitRadius : 0;
      const arcHeightPercentage = Math.min(49.999, arcHeight * units2);
      const inset = this.getAttribute("variant") === "stroke" ? 0 : arcHeightPercentage;
      return {
        orbitRadius,
        lanes: lanes2,
        arcHeight,
        arcHeightPercentage,
        realRadius: 50 - inset - strokeWidth * units2,
        margin: [width / 2 - orbitRadius, height / 2 - orbitRadius]
      };
    }
    getAttributes() {
      const common = super.getCommonAttributes(this);
      if (!this.lane) Object.assign(common, this.ownGeometry(common));
      const range = Math.max(0, Math.min(360, this.readAngle(common.style, "--o-range", 360)));
      const rawValue = common.style.getPropertyValue("--o-progress").trim();
      const progress = rawValue ? this.readNumber(common.style, "--o-progress", 0) : this.readValue();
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
      const { shape, realRadius, arcHeightPercentage, lanes: lanes2, strokeWidth, arcHeight } = attrs;
      const arcAngle = this.getProgressAngle(attrs, full);
      if (!(arcAngle > 0) || !(attrs.orbitRadius > 0)) return "";
      const params = super.calculateCommonArcParameters(
        arcAngle,
        realRadius,
        arcHeightPercentage,
        lanes2,
        shape,
        strokeWidth,
        arcHeight
      );
      return super.generatePathData(shape, params);
    }
  };

  // src/js/orbit-arc.js
  var styles2 = `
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
  function content2(doc) {
    const path = (id, attributes2) => svgElement(doc, "path", { id, ...attributes2 });
    const precise = { "shape-rendering": "geometricPrecision" };
    const steady = { "vector-effect": "non-scaling-stroke" };
    return svgElement(doc, "svg", { viewBox: "0 0 100 100" }, [
      path("orbitHit", steady),
      path("orbitWave", precise),
      path("orbitShape", { ...precise, ...steady }),
      path("orbitPath", { ...precise, ...steady }),
      svgElement(doc, "text", {}, [svgElement(doc, "textPath", { href: "#orbitPath", "alignment-baseline": "middle" })]),
      svgElement(doc, "text", { id: "measure", visibility: "hidden", "aria-hidden": "true" })
    ]);
  }
  var OrbitArc = class extends OrbitBase {
    constructor() {
      super();
      this.buildShadow(styles2, content2(this.ownerDocument));
    }
    update(arcStacks) {
      if (!this.lane) {
        warnOnce(this, "no-ring", '<o-arc> is drawn on a ring and its parent is not one, so nothing shows. Put it in a ring: <div class="gravity-spot"><div class="orbit-6"><o-arc>\u2026</o-arc></div></div>.');
      }
      const attrs = this.getAttributes(arcStacks);
      this._midpoint = this.id && attrs.arcAngle > 0 && attrs.orbitRadius > 0 ? this.arcPoint(attrs.realRadius, (attrs.arcAngle / 2 - 90) * Math.PI / 180) : null;
      const { fitRange, stacked } = attrs;
      if (stacked && this.lane) {
        const anchor = attrs.auto && this.hasAttribute("text-anchor") ? { middle: -0.5, end: -1 }[attrs.textAnchor] || 0 : 0;
        const start = attrs.ccw ? -(attrs.stackOffset + (1 + anchor) * attrs.arcAngle) : attrs.stackOffset + anchor * attrs.arcAngle;
        setLayoutProperty(this, "--o-arc-start", `${start}deg`);
        if (anchor) setLayoutProperty(this, "--o-arc-anchor", `${anchor * attrs.arcAngle}deg`);
        else this.style.removeProperty("--o-arc-anchor");
        setLayoutProperty(this, "--o_stack", attrs.stackOffset + attrs.arcAngle);
      } else {
        this.style.removeProperty("--o-arc-start");
        this.style.removeProperty("--o-arc-anchor");
        this.style.removeProperty("--o_stack");
      }
      if (attrs.flipAuto) attrs.flip = this.readsUpsideDown(attrs);
      const orbitPath = this.shadowRoot.querySelector("#orbitPath");
      const orbitShape = this.shadowRoot.querySelector("#orbitShape");
      const textPath = this.shadowRoot.querySelector("textPath");
      const { dShape } = this.calculateArcParameters(attrs);
      setAttributeIfChanged(orbitShape, "d", dShape);
      setAttributeIfChanged(this.shadowRoot.querySelector("#orbitWave"), "d", dShape);
      setAttributeIfChanged(orbitPath, "d", this.calculateTextArcParameters(attrs).dPath);
      this.updateHitArea(this.shadowRoot.querySelector("#orbitHit"), attrs, 0, attrs.arcAngle);
      const textAnchor = attrs.textAnchor;
      const startOffset = { start: "0%", middle: "50%", end: "100%" }[textAnchor];
      if (startOffset) {
        setAttributeIfChanged(textPath, "startOffset", startOffset);
        const anchor = attrs.rtl ? { start: "end", end: "start" }[textAnchor] || textAnchor : textAnchor;
        setAttributeIfChanged(textPath, "text-anchor", anchor);
      }
      if (fitRange) {
        setAttributeIfChanged(textPath.parentElement, "textLength", orbitPath.getTotalLength());
      } else {
        textPath.parentElement.removeAttribute("textLength");
      }
      setLayoutProperty(textPath.parentElement, "font-size", attrs.svgFontSize);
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
      const raw = (this.textContent || "").trim();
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
              `[orbit] <o-arc> text "${raw.length > 34 ? raw.slice(0, 34) + "\u2026" : raw}" overflows its arc (${Math.round(textLen)} > ${Math.round(pathLen)} units) and will clip. Shorten the text, widen --o-range, add range="auto" to fit the arc to the text, or fit-range to squeeze it.`
            );
          }
        } catch (e) {
        }
      });
    }
    getAttributes(arcStacks) {
      const common = super.getCommonAttributes(this);
      const { style } = common;
      const range = Math.max(0, Math.min(360, this.readAngle(style, "--o-range", 360)));
      const flipAuto = this.getAttribute("flip") === "auto" || this.classList.contains("flip-auto");
      const flip = !flipAuto && (this.hasAttribute("flip") || this.classList.contains("flip"));
      const fitRange = this.hasAttribute("fit-range") || this.classList.contains("fit-range");
      const length = common.orbitRadius * 24 / common.orbitNumber || 100;
      const textAnchor = this.getAttribute("text-anchor") || "middle";
      const fontSize = style.fontSize || "16px";
      const gap = Math.max(0, this.readNumber(style, "--o-gap", 1));
      const ccw = this.readNumber(style, "--o-direction", 1) < 0;
      const rtl = style.direction === "rtl";
      const svgFontSize = `calc(${fontSize} * (100 / (${length}) * (12 / var(--o-orbit-number)))`;
      const auto = this.getAttribute("range") === "auto";
      const valued = this.hasAttribute("value");
      const placed = this.hasAttribute("start");
      const stacked = auto || valued || placed;
      const max = this.readMax(style);
      const slot2 = !auto && !valued ? this.readAngle(style, "--o-angle", 0) : null;
      const reach = this.classList.contains("ripple") ? Math.max(1, this.readNumber(style, "--o-ripple-scale", 1.14)) : 1;
      let arcAngle;
      if (auto) this.fitCanvas({ ...common, reach }, this.hitMargin());
      if (auto) arcAngle = this.measureTextAngle(svgFontSize, common.realRadius, gap);
      else if (valued) arcAngle = super.getProgressAngle(range, this.readValue(), max);
      else arcAngle = Math.max(0, Math.min(360, slot2));
      this._autoAngle = auto ? arcAngle : 0;
      let stackOffset = 0;
      if (placed) {
        stackOffset = max > 0 ? this.readStart() / max * range : 0;
        if (!auto && range < 360) {
          const end = Math.min(range, stackOffset + arcAngle);
          stackOffset = Math.max(0, stackOffset);
          arcAngle = Math.max(0, end - stackOffset);
        }
      } else if (stacked || arcStacks) {
        const stack = arcStacks?.get(this.parentNode);
        let offset = stack?.end ?? 0;
        for (let prev = this.previousElementSibling; prev && prev !== stack?.last; prev = prev.previousElementSibling) {
          if (prev.localName !== "o-arc" || prev.hasAttribute("start") || prev.matches(HIDDEN)) continue;
          const previousStyle = this.ownerDocument.defaultView.getComputedStyle(prev);
          if (prev.getAttribute("range") === "auto") offset += prev._autoAngle || 0;
          else if (prev.hasAttribute("value")) {
            const prevMax = this.readMax.call(prev, previousStyle);
            const prevRange = cssNumber(prev, previousStyle.getPropertyValue("--o-range"), range, "angle");
            offset += super.getProgressAngle(prevRange, Number(prev.getAttribute("value")), prevMax);
          } else offset += cssNumber(prev, previousStyle.getPropertyValue("--o-angle"), 0, "angle");
        }
        if (stacked) stackOffset = offset;
        arcStacks?.set(this.parentNode, { last: this, end: offset + (this.matches(HIDDEN) ? 0 : slot2 ?? arcAngle) });
      }
      return { ...common, gap, max, arcAngle, stackOffset, flip, flipAuto, fitRange, length, fontSize, svgFontSize, textAnchor, auto, placed, stacked, reach, ccw, rtl };
    }
    /** The start attribute: where a placed arc begins, on the ring's scale. */
    readStart() {
      const raw = this.getAttribute("start");
      const start = Number(raw);
      if (Number.isFinite(start)) return start;
      warnOnce(this, "start:" + raw, `<o-arc start="${raw}"> is not a number, so the arc starts at 0.`);
      return 0;
    }
    /** range="auto": the angle that fits this arc's text, with half an em of room at each end. */
    measureTextAngle(svgFontSize, radius, gap) {
      const text = (this.textContent || "").trim();
      if (!text || !(radius > 0)) return 0;
      const measure6 = this.shadowRoot.querySelector("#measure");
      measure6.style.fontSize = svgFontSize;
      measure6.textContent = text;
      let length = 0;
      try {
        length = measure6.getComputedTextLength() + parseFloat(this.ownerDocument.defaultView.getComputedStyle(measure6).fontSize);
      } catch (e) {
      }
      if (!(length > 0)) return 0;
      return Math.min(360, length / radius * 180 / Math.PI + gap);
    }
    calculateArcParameters(attrs) {
      const { arcAngle, realRadius, arcHeightPercentage, lanes: lanes2, shape, strokeWidth, arcHeight, gap } = attrs;
      if (!(arcAngle > 0) || !(attrs.orbitRadius > 0)) return { dShape: "" };
      const params = super.calculateCommonArcParameters(
        arcAngle,
        realRadius,
        arcHeightPercentage,
        lanes2,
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
      const start = !turn || turn === "none" ? 0 : cssNumber(this, turn, 0, "angle");
      const middle = ((start + attrs.arcAngle / 2) % 360 + 360) % 360;
      return middle > 90 && middle < 270;
    }
    calculateTextArcParameters(attrs) {
      const { arcAngle, realRadius, gap, flip } = attrs;
      if (!(arcAngle > 0)) return { dPath: "" };
      const adjustedGap = Math.min(gap * 0.5, arcAngle * 0.49);
      const start = (adjustedGap - 90) * Math.PI / 180;
      const end = (arcAngle - adjustedGap - 90) * Math.PI / 180;
      return { dPath: flip ? this.linePath(realRadius, end, start) : this.linePath(realRadius, start, end) };
    }
    resolveAngle(cssExpression) {
      return cssNumber(this, cssExpression, 0, "angle");
    }
    /** @deprecated Use resolveAngle(). */
    calcularExpresionCSS(cssExpression) {
      return this.resolveAngle(cssExpression);
    }
  };

  // src/js/orbit-resize.js
  var resizing = /* @__PURE__ */ new WeakMap();
  var FIXED = /^[+-]?(?:\d+\.?\d*|\.\d+)px$/;
  var Orbit = {
    pointer,
    plane,
    project,
    position,
    camera,
    angleDelta,
    lerpAngle,
    repeat: (root) => expandRepeats(root),
    refresh: refreshLayout,
    /** A promise that resolves when pending layouts are drawn. */
    ready: layoutReady,
    /**
     * Scale systems that use a fixed px --o-force with their container's width
     * (500px wide = ratio 1). Systems on the default --o-force already follow
     * their .bigbang, so they are left alone.
     */
    resize(parentElementSelector) {
      const parent = typeof parentElementSelector === "string" ? globalThis.document?.querySelector(parentElementSelector) : parentElementSelector;
      if (!parent?.ownerDocument) {
        console.error("Orbit.resize: element not found:", parentElementSelector);
        return () => {
        };
      }
      resizing.get(parent)?.();
      const view = parent.ownerDocument.defaultView;
      const applyRatio = (width) => {
        if (!(width > 0)) return;
        let fixed = 0, scaled = false;
        for (const element of parent.querySelectorAll(".gravity-spot")) {
          if (!FIXED.test(view.getComputedStyle(element).getPropertyValue("--o-force").trim())) continue;
          fixed++;
          const ratio = String(width / 500);
          if (element.style.getPropertyValue("--o-force-ratio") === ratio) continue;
          element.style.setProperty("--o-force-ratio", ratio);
          scaled = true;
        }
        if (!fixed) {
          warnOnce(parent, "resize", "Orbit.resize() has nothing to do here: every .bigbang already scales with its container. It only scales systems that set a fixed px --o-force.");
        }
        if (scaled) refreshLayout(parent);
      };
      const observer = new view.ResizeObserver((entries) => {
        for (const entry of entries) applyRatio(entry.contentRect.width);
      });
      observer.observe(parent);
      applyRatio(parent.clientWidth || parent.getBoundingClientRect().width);
      const stop = () => {
        observer.disconnect();
        if (resizing.get(parent) === stop) resizing.delete(parent);
      };
      resizing.set(parent, stop);
      return stop;
    }
  };

  // src/orbit.js
  function registerOrbit() {
    if (typeof customElements === "undefined" || typeof document === "undefined") return;
    registerProperties(window);
    if (!customElements.get("o-progress")) customElements.define("o-progress", OrbitProgress);
    if (!customElements.get("o-arc")) customElements.define("o-arc", OrbitArc);
    requestLayout(document);
    window.Orbit = Orbit;
  }
  registerOrbit();
})();
