/*
* orbit
* v.3.3.0
* Author Juan Martin Muda - Zumerlab
* License MIT
*/
/*! Roboto subset for SVG guides
Copyright 2011 The Roboto Project Authors (https://github.com/googlefonts/roboto-classic)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
https://openfontlicense.org


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
*/
(() => {
  var __toBinary = /* @__PURE__ */ (() => {
    var table = new Uint8Array(128);
    for (var i = 0; i < 64; i++) table[i < 26 ? i + 65 : i < 52 ? i + 71 : i < 62 ? i - 4 : i * 4 - 205] = i;
    return (base64) => {
      var n = base64.length, bytes = new Uint8Array((n - (base64[n - 1] == "=") - (base64[n - 2] == "=")) * 3 / 4 | 0);
      for (var i2 = 0, j = 0; i2 < n; ) {
        var c0 = table[base64.charCodeAt(i2++)], c1 = table[base64.charCodeAt(i2++)];
        var c2 = table[base64.charCodeAt(i2++)], c3 = table[base64.charCodeAt(i2++)];
        bytes[j++] = c0 << 2 | c1 >> 4;
        bytes[j++] = c1 << 4 | c2 >> 2;
        bytes[j++] = c2 << 6 | c3;
      }
      return bytes;
    };
  })();

  // src/fonts/roboto-guides.woff2
  var roboto_guides_default = __toBinary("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");

  // src/js/orbit-guides.js
  var faces = /* @__PURE__ */ new WeakMap();
  var family = "Orbit Guides Roboto";
  var font = '"' + family + '", Roboto, sans-serif';
  function useFont(doc) {
    let entry = faces.get(doc);
    if (!entry) {
      const face = new doc.defaultView.FontFace(family, roboto_guides_default, { weight: "550" });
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
  var ns = "http://www.w3.org/2000/svg";
  var ink = { lane: "#2bbcaf", box: "#829afd", active: "#ffbd59", issue: "#ff665d" };
  var dark = "#101720";
  var clamp = (n, max) => Math.max(4, Math.min(n, max - 4));
  var fmt = (n) => String(+n.toFixed(1));
  function createLayer(doc) {
    const releaseFont = useFont(doc);
    const metrics = doc.createElement("canvas").getContext("2d");
    metrics.font = "550 12px " + font;
    const host = doc.createElement("div");
    host.setAttribute("data-orbit-inspector", "");
    host.setAttribute("data-orbit-measure", "");
    host.setAttribute("aria-hidden", "true");
    host.inert = true;
    host.style.cssText = "all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important;contain:strict!important";
    const root = host.attachShadow({ mode: "open" });
    const svg = doc.createElementNS(ns, "svg");
    svg.style.cssText = "display:block;width:100%;height:100%;overflow:hidden;pointer-events:none;direction:ltr";
    svg.setAttribute("fill", "none");
    svg.setAttribute("font-family", font);
    svg.setAttribute("font-size", "12");
    svg.setAttribute("font-weight", "550");
    svg.style.fontVariantNumeric = "tabular-nums";
    root.append(svg);
    doc.documentElement.append(host);
    const fragment = doc.createDocumentFragment();
    const badges = doc.createDocumentFragment();
    const labels = doc.createDocumentFragment();
    function add(tag, attrs, parent = fragment) {
      const node = doc.createElementNS(ns, tag);
      for (const [key2, value] of Object.entries(attrs)) node.setAttribute(key2, value);
      parent.append(node);
      return node;
    }
    let mask;
    function protect(rect) {
      if (!mask) {
        mask = add("mask", { id: "controls", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: "100%", height: "100%" });
        add("rect", { width: "100%", height: "100%", fill: "white" }, mask);
      }
      add("rect", { x: rect.left, y: rect.top, width: rect.width, height: rect.height, fill: "black" }, mask);
    }
    function path(d, color, type, dashed = false) {
      if (d) add("path", {
        d,
        stroke: color,
        "stroke-width": type === "marks" ? 2.5 : 1.25,
        "stroke-linecap": "round",
        "stroke-dasharray": dashed ? "4 3" : "none",
        "data-guide": type,
        mask: type === "marks" ? "none" : "url(#controls)"
      });
    }
    function box(rect, color, type, pad = 1) {
      add("rect", {
        x: rect.left - pad,
        y: rect.top - pad,
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
        rx: 4,
        stroke: color,
        "stroke-width": color === ink.box ? 1 : 2,
        "data-guide": type
      });
    }
    function text(x, y, content, fill, parent, anchor = "start") {
      add("text", { x, y, fill, "text-anchor": anchor }, parent).textContent = content;
    }
    function label(x, y, lines, color, type) {
      const width = Math.ceil(Math.max(...lines.map((line2) => metrics.measureText(line2).width))) + 18;
      const height = lines.length * 16 + 8;
      const left = clamp(x - width / 2, doc.documentElement.clientWidth - width);
      const top = clamp(y, doc.documentElement.clientHeight - height);
      const group = add("g", { "data-guide": type, transform: "translate(" + left + " " + top + ")" }, labels);
      add("rect", { width, height, rx: 5, fill: dark, "fill-opacity": 0.97, stroke: color }, group);
      lines.forEach((line2, i) => text(8, 16 + i * 16, line2, i ? "#edf3fb" : color, group));
    }
    function index(rect, number) {
      const width = 8 + 7 * String(number).length;
      const tiny = rect.width < 26 || rect.height < 26;
      const x = clamp(rect.right + (tiny ? 8 : -2), doc.documentElement.clientWidth - width / 2);
      const y = Math.max(9, rect.top + (tiny ? -8 : 1));
      add("rect", { x: x - width / 2, y: y - 8, width, height: 16, rx: 4, fill: dark, stroke: ink.box }, badges);
      text(x, y + 4, number, "#f1f4ff", badges, "middle");
    }
    function center({ x, y }) {
      path("M" + (x - 6) + " " + y + "h12 M" + x + " " + (y - 6) + "v12", ink.lane, "center");
    }
    function paint() {
      if (!mask) for (const path2 of fragment.querySelectorAll("path")) path2.removeAttribute("mask");
      svg.replaceChildren(fragment, badges, labels);
      mask = null;
    }
    function destroy() {
      host.remove();
      releaseFont();
    }
    return { path, box, center, label, index, protect, paint, destroy };
  }

  // src/js/orbit-inspector.js
  var reasons = {
    static: "Container is position: static",
    collapse: "Container shrinks without items",
    position: "Item stays in normal flow",
    centers: "Multiple center items",
    "center-size": "Center item exceeds the box",
    area: "Items exceed available area",
    spacing: "No room at this gap and sweep"
  };
  var curves = /* @__PURE__ */ new Set(["spiral", "logarithmic", "superellipse", "path", "bezier"]);
  var rad = Math.PI / 180;
  var xy = (p) => fmt(p.x) + " " + fmt(p.y);
  var client = (p) => p && { x: p.clientX, y: p.clientY };
  var middle = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  var visible = (r) => r.width > 0 && r.height > 0;
  var point = (angle, rx, ry = rx) => ({ x: rx * Math.sin(angle * rad), y: -ry * Math.cos(angle * rad) });
  var px = (el, key2) => parseFloat(el.style.getPropertyValue("--o-layout-fit-" + key2));
  var cache = /* @__PURE__ */ new WeakMap();
  function trace(samples, ring, record) {
    var _a2, _b2;
    if (((_a2 = cache.get(ring)) == null ? void 0 : _a2.key) !== record.key) {
      const layout = ring.getAttribute("o-layout");
      const count = Math.min(4096, Math.max(192, 48 * (+ring.getAttribute("o-turns") || 2)));
      const points = samples(ring, layout, Math.round(count)) || [];
      if (points.length && (layout === "superellipse" || /z$/i.test((_b2 = ring.getAttribute("o-path")) == null ? void 0 : _b2.trim()))) points.push(points[0]);
      cache.set(ring, { key: record.key, points });
    }
    return cache.get(ring).points;
  }
  function line(points, project) {
    let d = "", start = true;
    for (const local of points) {
      const p = project(local);
      if (!p) {
        start = true;
        continue;
      }
      d += (start ? "M" : "L") + xy(p);
      start = false;
    }
    return d;
  }
  function flowPlane(ring, rect, space) {
    const sx = rect.width / (ring.offsetWidth || 1), sy = rect.height / (ring.offsetHeight || 1);
    const x = rect.left + (ring.clientLeft + space.left + space.width / 2 - ring.scrollLeft) * sx;
    const y = rect.top + (ring.clientTop + space.top + space.height / 2 - ring.scrollTop) * sy;
    return (p) => ({ x: x + p.x * sx, y: y + p.y * sy });
  }
  function spacing(space) {
    const gap = fmt(space.gap) + (space.gap === space.gapY ? "" : " \xD7 " + fmt(space.gapY));
    return fmt(space.width) + " \xD7 " + fmt(space.height) + " px  \xB7  gap " + gap;
  }
  function clearance(item, items) {
    let distance = Infinity;
    const a = item.rect;
    for (const other of items) {
      if (other === item || other.ring !== item.ring) continue;
      if (!item.direct && !other.mark.matches(".satellite")) continue;
      const b = other.rect;
      const dx = Math.max(0, a.left - b.right, b.left - a.right);
      const dy = Math.max(0, a.top - b.bottom, b.top - a.bottom);
      distance = Math.min(distance, Math.hypot(dx, dy));
    }
    return distance;
  }
  function readout(layer, item, orbit, items) {
    var _a2;
    const { ring, mark, rect, origin, fit, direct, index, count, layout } = item;
    const local = direct ? null : orbit.position(mark);
    const radius = direct ? px(mark, "radius") : local == null ? void 0 : local.radius;
    const angle = direct ? px(mark, "angle") : local == null ? void 0 : local.angle;
    const projected = local && (local.z ? orbit.project(ring, local) : (_a2 = item.plane) == null ? void 0 : _a2.project(local));
    const target = client(projected) || middle(rect);
    const lines = [layout + "   #" + index + "   \xB7   " + count + (count === 1 ? " item" : " items")];
    if (origin && Number.isFinite(radius)) {
      layer.path("M" + xy(origin) + "L" + xy(target), ink.active, "radius");
      lines.push(fmt((angle % 360 + 360) % 360) + "\xB0   r " + fmt(radius) + " px");
    }
    if (fit) lines.push(spacing(fit.space));
    if (!item.spatial && (direct || mark.matches(".satellite"))) {
      const distance = clearance(item, items);
      if (Number.isFinite(distance)) lines.push("Nearest box  " + fmt(distance) + " px");
    }
    if (local && item.spatial) {
      lines.push("xyz  " + [local.x, local.y, local.z].map(fmt).join("  "));
      lines.push(projected ? "screen  " + fmt(target.x) + "  " + fmt(target.y) : "Projection unavailable");
    }
    const area = item.area;
    const height = lines.length * 16 + 20;
    const below = area.bottom + height < ring.ownerDocument.documentElement.clientHeight;
    const above = area.top > height;
    const y = below ? area.bottom + 8 : above ? area.top - height : rect.top > height ? rect.top - height : rect.bottom + 12;
    layer.box(rect, ink.active, "selected", 3);
    layer.label(target.x, y, lines, ink.active, "readout");
  }
  function drawRing(ctx, ring, direct) {
    var _a2, _b2;
    const { state, layer, orbit, helpers, items } = ctx;
    const rect = ring.getBoundingClientRect();
    const fit = (_a2 = state.fit) == null ? void 0 : _a2.members.get(ring);
    if (!visible(rect) || rect.right < 0 || rect.bottom < 0 || rect.left > state.view.innerWidth || rect.top > state.view.innerHeight) return;
    const spatial = !direct && !!helpers.composedClosest(ring, ".depth, .orbit-camera, [data-orbit-scene]");
    const layout = ring.getAttribute("o-layout") || (fit ? "fit" : ring.matches(".helix") ? "helix" : ring.matches(".sphere") ? "sphere" : ring.matches(".cube") ? "cube" : "ring");
    if (fit == null ? void 0 : fit.reason) {
      layer.box(rect, ink.issue, "fallback");
      layer.label(middle(rect).x, rect.bottom + 5, ["Flexbox fallback", reasons[fit.reason], spacing(fit.space)], ink.issue, "reason");
      return;
    }
    const plane = !direct && orbit.plane(ring);
    const project = direct ? flowPlane(ring, rect, fit.space) : (p) => client(plane == null ? void 0 : plane.project(p));
    const origin = project({ x: 0, y: 0 });
    const css = state.view.getComputedStyle(ring);
    const property = (key2, fallback, type = "angle") => helpers.cssNumber(ring, css.getPropertyValue("--o-" + key2), fallback, type);
    const from = property("from", 0), direction = property("direction", 1, "number");
    const range = fit ? Math.min(360, Math.max(0, property("range", 360))) : property("range", 360);
    const rx = parseFloat(css.width) / 2, ry = parseFloat(css.height) / 2;
    if (origin) layer.center(origin);
    function lane(x, y) {
      if (!(x > 0 && y > 0)) return;
      const points = Array.from({ length: 97 }, (_, i) => point(from + direction * range * i / 96, x, y));
      layer.path(line(points, project), ink.lane, "lane", true);
    }
    if (direct) layer.box(rect, ink.box, "container", 0);
    if (ring.hasAttribute("data-orbit-path") && curves.has(layout)) {
      const start = from + property("offset", 270) * direction + 90;
      const points = trace(helpers.samples, ring, state.paths.get(ring));
      layer.path(
        line(points.map(([angle, k]) => point(start + direction * angle, rx * k, ry * k)), project),
        ink.lane,
        "curve",
        true
      );
    } else if (!fit && !ring.hasAttribute("data-orbit-poses") && !["grid", "list", "force", "sphere", "cube", "helix", "torus", "fibonacci"].includes(layout)) {
      lane(rx, ry);
    }
    const radii = /* @__PURE__ */ new Set();
    const marks = direct ? [...fit.items] : [...ring.querySelectorAll(":scope > .satellite, :scope > .vector, :scope > .side, :scope > [data-orbit-point]")];
    const centers = [], controls = [];
    const small = marks.length <= 16;
    let dots = "";
    for (const [i, mark] of marks.entries()) {
      const box = mark.getBoundingClientRect();
      if (!visible(box) || state.view.getComputedStyle(mark).visibility !== "visible") continue;
      if (direct) controls.push({ rect: box, satellite: mark });
      const index = direct ? i : Number(mark.style.getPropertyValue("--o-index"));
      const count = direct ? marks.length : Number(mark.style.getPropertyValue("--o-count"));
      const radius = px(mark, "radius");
      if (fit && radius > 0) radii.add(radius);
      const p = middle(box);
      centers.push(p);
      items.push({ mark, ring, rect: box, area: rect, index, count, origin, plane, layout, spatial, fit, direct });
      if (small) {
        if (!mark.matches(".vector, .side")) {
          layer.box(box, ink.box, "bounds");
          if (!mark.querySelector('.gravity-spot, [o-layout="orbit"]')) layer.protect(box);
        }
        if (!mark.matches(".at-center")) layer.index(box, index);
      } else dots += "M" + xy(p) + "h.1";
    }
    if (direct && !helpers.composedClosest(ring, ".depth, .orbit-camera")) {
      helpers.boxIssues(controls, rect, (kind, entries) => ctx.report("item-" + kind, entries));
    }
    for (const radius of radii) lane(radius, radius);
    if (dots) layer.path(dots, ink.box, "marks");
    if (layout === "helix" && spatial) layer.path(line(centers, (p) => p), ink.lane, "helix", true);
    if (layout === "force") {
      for (const node of ((_b2 = state.forces.get(ring)) == null ? void 0 : _b2.nodes) || []) {
        if (node.target) layer.path("M" + xy(middle(node.el.getBoundingClientRect())) + "L" + xy(middle(node.target.el.getBoundingClientRect())), ink.lane, "spring", true);
      }
    }
  }
  function nearest(items, pointer) {
    let best = 13, found;
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      if (item.mark.contains(pointer.target)) return item;
      const p = middle(item.rect);
      const distance = Math.hypot(pointer.clientX - p.x, pointer.clientY - p.y);
      if (distance < best) {
        best = distance;
        found = item;
      }
    }
    return found;
  }
  function createInspector(state, helpers) {
    const { scope, doc, view } = state;
    const layer = createLayer(doc);
    const orbit = view.Orbit;
    const events = new view.AbortController();
    const listen = (el, type, fn) => el.addEventListener(type, fn, { capture: true, passive: true, signal: events.signal });
    let rings, flows, items = [], pointer, focused, frame = 0;
    const watched = /* @__PURE__ */ new Set();
    const animations = /* @__PURE__ */ new Set();
    const styles = new view.MutationObserver(schedule);
    function schedule() {
      if (!frame && !events.signal.aborted) frame = view.requestAnimationFrame(draw);
    }
    function draw() {
      var _a2, _b2;
      view.cancelAnimationFrame(frame);
      frame = 0;
      items = [];
      const issues = [];
      const report = (type, entries) => issues.push({ type, entries });
      const ctx = { state, layer, helpers, orbit, items, report };
      for (const ring of rings) if (ring.isConnected) drawRing(ctx, ring, false);
      for (const flow of flows) if (flow.isConnected) drawRing(ctx, flow, true);
      helpers.checkCollisions(rings, report);
      for (const { type, entries } of issues) {
        for (const { rect: rect2 } of entries) layer.box(rect2, ink.issue, type, 2);
        const rect = entries[0].rect;
        if (rect.bottom < 0 || rect.top > view.innerHeight || rect.right < 0 || rect.left > view.innerWidth) continue;
        const top = type.endsWith("overflow") && rect.top > 32 ? rect.top - 30 : rect.bottom + 6;
        layer.label(middle(rect).x, top, [type.replace("-", " ")], ink.issue, "diagnostic");
      }
      const selected = pointer ? nearest(items, pointer) : items.findLast((item) => item.mark.contains(focused));
      if (selected) readout(layer, selected, orbit, items);
      layer.paint();
      for (const anim of animations) if (anim.playState !== "running" || !((_b2 = (_a2 = anim.effect) == null ? void 0 : _a2.target) == null ? void 0 : _b2.isConnected)) animations.delete(anim);
      if (animations.size) schedule();
    }
    const move = (event) => {
      const next = { clientX: event.clientX, clientY: event.clientY, target: event.composedPath()[0] };
      const previous = pointer && nearest(items, pointer);
      pointer = next;
      if (previous !== nearest(items, next) || focused) schedule();
      focused = null;
    };
    listen(scope, "pointermove", move);
    listen(scope, "pointerdown", move);
    listen(scope, "pointerout", (e) => {
      if (!e.relatedTarget) {
        pointer = null;
        schedule();
      }
    });
    listen(scope, "focusin", (e) => {
      focused = e.composedPath()[0];
      pointer = null;
      schedule();
    });
    listen(scope, "focusout", () => {
      focused = null;
      schedule();
    });
    listen(view, "scroll", schedule);
    if (scope !== doc) listen(scope, "scroll", schedule);
    for (const type of ["animationstart", "transitionrun"]) listen(scope, type, (e) => {
      if (!watched.has(e.target) && !helpers.composedClosest(e.target, ".dev-orbit")) return;
      for (const anim of e.target.getAnimations()) animations.add(anim);
      schedule();
    });
    return {
      update(nextRings, nextFlows) {
        rings = nextRings;
        flows = nextFlows;
        styles.disconnect();
        watched.clear();
        for (const root of [...rings, ...flows]) {
          for (let el = root; el && !watched.has(el); el = el.parentElement || el.getRootNode().host) {
            watched.add(el);
            styles.observe(el, { attributes: true, attributeFilter: ["style", "class"] });
          }
          if (root.matches('[o-layout="force"]')) styles.observe(root, {
            attributes: true,
            attributeFilter: ["style", "class"],
            subtree: true
          });
        }
        if (!pointer) focused = scope.activeElement;
        draw();
      },
      destroy() {
        events.abort();
        styles.disconnect();
        view.cancelAnimationFrame(frame);
        layer.destroy();
        state.inspector = null;
      }
    };
  }

  // src/orbit-dev.js
  var key = Symbol.for("zumer.orbit.dev.v1");
  var _a, _b;
  if (typeof document !== "undefined" && !document[key]) {
    document[key] = (state, helpers) => {
      var _a2, _b2;
      const active = (element) => helpers.composedClosest(element, ".dev-orbit");
      const rings = [...state.rings].filter(active);
      const flows = [...state.flows].filter(active);
      if (!rings.length && !flows.length) {
        (_a2 = state.inspector) == null ? void 0 : _a2.destroy();
        return;
      }
      (_b2 = state.inspector) != null ? _b2 : state.inspector = createInspector(state, helpers);
      state.inspector.update(rings, flows);
    };
    (_b = (_a = globalThis.Orbit) == null ? void 0 : _a.ready) == null ? void 0 : _b.call(_a);
  }
})();
