# Should CSS distribute in-flow boxes around a circle?

**Independent discussion draft.** This document has no CSS Working Group or W3C status. The proposed CSS syntax in the fallback sketch is hypothetical. [Try the working comparison](comparison.html) or read the [draft question for the CSSWG](csswg-issue.md).

## The problem

A clock has twelve hour labels. A compass may switch between four and eight directions. A gauge places minimum and maximum labels at opposite ends of an open arc. Their authors want to describe the arrangement once and keep ordinary HTML content, text sizing and native controls.

Consider a four-button ring. Hiding one button with `display: none` should distribute the remaining three at 120° intervals. An absolutely positioned pointer should never take a slot. Making a label larger should reduce the available radius. Which existing CSS primitive can express these rules together?

## A reproducible difference

Open [comparison.html](comparison.html) from a checkout. It uses the local Orbit build and requires no server. Toggle **Hide button B**. The controls stay in the same DOM order. The CSS side uses a fixed button size and the following expression.

```css
--angle: calc(1turn * (sibling-index() - 1) / sibling-count());
```

The other side uses the library attribute `o-layout="orbit"` on a container of ordinary buttons. With sufficient room the measured bearings, clockwise from the top, were the same in Chromium, Firefox and WebKit at 320 and 1024 CSS pixels.

| State | CSS sibling formula | Orbit prototype |
| --- | --- | --- |
| A, B, C, D | 0°, 90°, 180°, 270° | 0°, 90°, 180°, 270° |
| B has `display: none` | 0°, 180°, 270° | 0°, 120°, 240° |
| B restored | 0°, 90°, 180°, 270° | 0°, 90°, 180°, 270° |

Run `BROWSERS=chromium,firefox,webkit node test/radial-comparison.mjs` with the repository’s Playwright dependencies and browsers installed. The test measures element centers. It skips the sibling formula when the browser lacks the required functions.

This is expected behavior for tree counting. Preserving a slot is useful for clock faces. Redistributing space is useful for a menu whose available actions change. Authors can handle a known set of combinations with selectors or change the DOM. The question is how to express the second behavior for an arbitrary number of participating boxes.

The prototype uses a script, measures direct HTML children by their border boxes and positions them with CSS. It allows a pixel of clearance, can adjust angles, pack additional rings or fall back to a wrapping row. Its sizing, zero-size filtering and handling of out-of-flow children differ from the narrower box-tree experiment below. It illustrates the use case. The box-tree experiment remains unimplemented.

## What CSS already offers

- [CSS Display](https://www.w3.org/TR/css-display-3/#inner-model) defines inner display types. [Flexbox](https://www.w3.org/TR/css-flexbox-1/) lays out items along lines and [Grid](https://www.w3.org/TR/css-grid-2/) uses rows and columns. A potential peer would define how a container sizes and places participating child boxes.
- [Round Display](https://drafts.csswg.org/css-round-display/#changes) records the move of polar positioning into Motion Path. See the [2016 resolution](https://lists.w3.org/Archives/Public/www-style/2016May/0233.html) and [CSSWG issue 214](https://github.com/w3c/csswg-drafts/issues/214).
- [Motion Path](https://www.w3.org/TR/motion-1/#ray-function) can position a single box on a ray or along a circle, even without animation. An offset transform does not distribute a group of in-flow boxes.
- [Tree counting](https://drafts.csswg.org/css-values-5/#funcdef-sibling-count) supplies an element’s index and sibling count for the angle calculation. Both functions include siblings with `display: none` and out-of-flow siblings. [Trigonometric functions](https://www.w3.org/TR/css-values-4/#trig-funcs) convert the angle and radius into offsets. [CSSWG issue 4559](https://github.com/w3c/csswg-drafts/issues/4559#issuecomment-1642880894) explicitly discusses circular placement.
- [CSS Shapes](https://www.w3.org/TR/css-shapes-1/) wraps text around floats. [Anchor Positioning](https://www.w3.org/TR/css-anchor-position-1/) can attach an absolutely positioned box to another box. The [CSS Layout API draft](https://www.w3.org/TR/css-layout-api-1/) explores custom layout through JavaScript.

The question for implementers is whether shared sizing and box participation justify an inner display type or fit a smaller extension to an existing model.

## A bounded experiment

Start with one circle or open arc in a container with definite content width and height. Keep items upright. Leave multi-ring packing, curved text, weighted sectors, 3D, animation and interaction behavior outside the experiment.

1. Collect direct in-flow child boxes in box-tree order. Skip out-of-flow boxes and `display: none`. Preserve the slot for `visibility: hidden`. Start with nonnegative margins and independently sized items.
2. Let `W` and `H` be the physical content dimensions. Let `w` and `h` be the largest margin-box width and height across the items. Set the center to `(W/2, H/2)`.
3. Try a conservative automatic radius `r = max(0, min(W - w, H - h) / 2)`. It keeps individually fitting boxes within the container, but adjacent boxes can still overlap. Reserve no extra space for transforms.
4. Use [CSS bearing angles](https://www.w3.org/TR/motion-1/#valdef-ray-angle). Zero points up and positive turns clockwise. Let `a` be the starting angle and `s` a signed sweep with `0 < abs(s) <= 1turn`. Defaults are zero and one turn.
5. With `n` items and zero-based index `i`, use `θ = a + s × i / n` for a full circle. For an open arc with at least two items use `θ = a + s × i / (n - 1)`. This includes both ends only on an open arc. One item sits at `a`. An empty container places nothing.
6. Place each margin-box center at `(W/2 + r × sin(θ), H/2 - r × cos(θ))`. These are layout positions. Subsequent transforms remain available to the author.

## Accessible fallback

Use the same controls in a wrapping row by default. The following sketch assumes four short labels and a tested minimum width. Only the radial declarations are invented.

```html
<div class="panel">
  <div class="bearings" role="group" aria-label="Choose direction">
    <button type="button">North</button>
    <button type="button">East</button>
    <button type="button">South</button>
    <button type="button">West</button>
  </div>
</div>
```

```css
.panel { container-type: inline-size; }
.bearings { display: flex; flex-wrap: wrap; gap: .5rem; }
@supports (display: radial) {
  @container (width >= 22rem) {
    .bearings {
      display: radial;
      width: 20rem;
      height: 20rem;
      gap: 0;
      radial-start: 0deg;
      radial-sweep: 1turn;
    }
  }
}
```

Keep meaningful source order, accessible names, visible focus and native keyboard behavior. Provide text equivalents for readings. Check [focus order](https://www.w3.org/TR/WCAG22/#focus-order), [target size](https://www.w3.org/TR/WCAG22/#target-size-minimum) and [reflow](https://www.w3.org/TR/WCAG22/#reflow) with translated text and zoom. Prefer the wrapping row whenever targets would overlap. A width query alone cannot detect collisions.

## Questions before specification work

- Would a general path layout solve these use cases with fewer new concepts? What evidence would justify a separate formatting context?
- How should intrinsic contributions, percentages, auto margins and fragmentation behave when sizes depend on placement?
- Should the default preserve physical bearings in RTL and vertical writing modes? Should there be an explicit logical alternative?
- How should anonymous boxes, pseudo-elements, `display: contents`, baselines and absolutely positioned static positions work?
- Should insufficient room produce overflow, a smaller radius, wrapping or an explicit fallback? How should a minimum gap be measured?

## Candidate tests

- In a 200 × 160 CSS pixel box with four 20 × 20 items, expect radius 70 and centers (100, 10), (170, 80), (100, 150), (30, 80).
- Verify zero and one item, 12 clock marks without a duplicate seam, three marks on a 180° arc, and a reversed sweep.
- Hide, insert and resize a child. Check that an out-of-flow pointer never changes the count. Compare geometry before and after fonts load.
- Check independent transforms, hit testing, keyboard order and unclipped focus outlines. Test the fallback with long labels, enlarged text and a narrow viewport.

## How to pursue the question

Follow [W3C participation guidance](https://www.w3.org/Style/CSS/current-work#contribute) and the [CSSWG contributor guidelines](https://github.com/w3c/csswg-drafts/blob/main/CONTRIBUTING.md). Search [existing issues](https://github.com/w3c/csswg-drafts/issues), then extend a relevant discussion or raise one focused issue with live comparisons and failure cases. The [issue template](https://github.com/w3c/csswg-drafts/blob/main/.github/ISSUE_TEMPLATE) says to omit the spec prefix when no existing module clearly fits.

Seek feedback and group consensus before drafting specification changes. Substantive spec contributions require participation in the relevant working group or a non-member patent licensing commitment. Develop [web-platform tests](https://github.com/web-platform-tests/wpt) as behavior stabilizes. Any standards-track work would follow the [W3C Process](https://www.w3.org/policies/process/#rec-track).
