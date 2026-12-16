# Distributing in-flow boxes around a circle or arc

**Independent discussion draft.** This is a question for CSS implementers and authors. It has no CSS Working Group or W3C status. The examples use existing CSS and JavaScript.

Can a container distribute the boxes that participate in layout at equal angular intervals, with one radius that responds to their sizes? Could an existing layout or path primitive express this?

[Proposed CSSWG issue](csswg-issue.md) · [Standalone experiment](experiment.html) · [Compare with Orbit 3](comparison.html) · [Measurement code](../../test/radial-comparison.mjs)

## Two design constraints

A contextual toolbar offers four actions. When an action is omitted from the layout, the other three should redistribute without editing the DOM. A clock has a different requirement. Removing the ink for one numeral should leave its hour in place. A localized label may also need more room than its neighbors. The group should stay on **one circle**, with the labels upright.

An open arc introduces a second boundary condition. The first and last ticks on a gauge can occupy both ends. On a full turn those positions coincide.

## Experiment 1 · Which items participate?

Save [experiment.html](experiment.html) and open it in a browser. It works offline. Both panels center ordinary buttons in one Grid cell and use translations to illustrate the desired geometry. The first uses [CSS tree-counting functions](https://drafts.csswg.org/css-values-5/#tree-counting). The second uses a small JavaScript model. The model measures the zero-margin buttons in this fixture. Translation leaves their widths and heights unchanged.

```css
.stage {
  display: grid;
  place-items: center;
  container-type: inline-size;
  width: 284px;
  aspect-ratio: 1;
}
.stage > button {
  grid-area: 1 / 1;
  box-sizing: border-box;
  width: 44px;
  height: 44px;
  margin: 0;
  --r: calc(50cqi - 22px);
  --a: calc(1turn * (sibling-index() - 1) / sibling-count());
  translate: calc(var(--r) * sin(var(--a))) calc(-1 * var(--r) * cos(var(--a)));
}
```

Angles below are measured clockwise from the top in the order of the listed buttons. Run each case from the four-button state, with the pointer off unless specified.

| Change | Visible buttons | CSS sibling formula | Group simulation |
| --- | --- | --- | --- |
| None | A B C D | 0°, 90°, 180°, 270° | 0°, 90°, 180°, 270° |
| B has `display: none` | A C D | 0°, 180°, 270° | 0°, 120°, 240° |
| B has `visibility: hidden` | A C D | 0°, 180°, 270° | 0°, 180°, 270° |
| Remove B from the DOM | A C D | 0°, 120°, 240° | 0°, 120°, 240° |
| Append an absolutely positioned pointer | A B C D | 0°, 72°, 144°, 216° | 0°, 90°, 180°, 270° |

The CSS result follows the definition. The element tree retains B under `display: none`. The box tree has no box for B in that case. Under `visibility: hidden`, B generates a box and keeps its slot. Removing B from the DOM is a positive control where both methods agree. The pointer is a fifth element outside normal flow.

Now widen D from 44px to 100px. In the 284px square the fixed CSS allowance gives a radius of 120px. D extends 28px past the left edge at 270°. Measuring the widest box lowers the group's radius to 92px. An author who knows the maximum size in advance can put that size in a CSS custom property.

## Experiment 2 · Does Motion Path already solve this?

[Motion Path](https://www.w3.org/TR/motion-1/#valdef-ray-contain) explicitly discusses clock faces. A shared `offset-path: circle(...)` with authored distances works when the radius and fractions are known. A centered `ray()` with `contain` can also account for each target's own size.

The [test fixture](../../test/radial-comparison.mjs) places four buttons in one 200 × 160px Grid cell. It assigns the cardinal angles explicitly to isolate sizing from counting.

```css
button {
  offset-path: ray(var(--a) closest-side contain at center);
  offset-anchor: center;
  offset-distance: 100%;
  offset-rotate: 0deg;
}
```

The closest side is 80px from the center. Each ray is shortened by half the larger dimension of **its own** border box, down to a minimum length of zero. The comparison uses zero margins. All distances are in CSS pixels.

| Target sizes | CSS rays, N / E / S / W | Shared radius experiment, N / E / S / W |
| --- | --- | --- |
| Four 20 × 20px targets | 70 / 70 / 70 / 70 | 70 / 70 / 70 / 70 |
| Only E grows to 100 × 20px | 70 / 30 / 70 / 70 | 50 / 50 / 50 / 50 |
| E returns to 20 × 20px | 70 / 70 / 70 / 70 | 70 / 70 / 70 / 70 |

The second column reports rendered CSS distances. The third applies the following illustrative rule. The 20px targets isolate the math and are deliberately smaller than the buttons in the interactive example.

## A bounded layout experiment

Assume a single unfragmented container with definite content width `W` and height `H` in CSS pixels. Start with direct children that each generate one principal box or none, independently resolved sizes and fixed nonnegative margins. Ignore whitespace between buttons. Exclude floats, generated content, anonymous items, `display: contents`, auto margins, gaps and ordering overrides from this first experiment.

1. Collect the in-flow child boxes in box-tree order after style resolution. Boxes with `position: absolute` or `position: fixed` take no slot. Keep boxes with `visibility: hidden`. If the count `n` is zero, stop.
2. Work in physical coordinates from the content box's top left. The x axis points right and y points down. Let `w` and `h` be the largest pre-transform margin-box width and height, possibly from different items.
3. Try a shared radius `r = max(0, min(W - w, H - h) / 2)`. This is a conservative bound for boxes that individually fit. The widest box may be at the top, where its width does not limit the available horizontal distance.
4. Let `a` be the start angle and `s` the signed sweep, with `0 < |s| ≤ 1turn`. Default to `a = 0deg` and `s = 1turn`. Use [bearing angles](https://www.w3.org/TR/motion-1/#ray-function) with zero up and positive clockwise. One box sits at `a`.
5. For `n ≥ 2` and zero-based index `i`, use `θ = a + s × i / n` when `|s| = 1turn`. For an open arc use `θ = a + s × i / (n - 1)`. This includes both endpoints of an open arc and avoids duplicating the seam on a full turn.
6. Place each upright margin-box center at `(W/2 + r × sin(θ), H/2 - r × cos(θ))`. A native layout could provide these positions before author transforms. The demo uses translations to simulate placement.

For the four small targets above, the centers are (100, 10), (170, 80), (100, 150) and (30, 80). With the wider east target they become (100, 30), (150, 80), (100, 130) and (50, 80). Three small targets starting at 90° with a −180° sweep occupy east, north and west.

**Counterexample.** Four 44 × 44px squares inside a 100 × 100px box yield `r = 28px`. The north and east centers differ by 28px in each axis, so the squares overlap by 16px in both axes. Reducing the radius brings their centers closer. This rule alone cannot guarantee usable spacing. A box larger than its container can overflow even at zero radius.

## Existing approaches and scope

- Authors can change the DOM, enumerate a few states with `:has()` or supply counts and sizes from script. [Issue 9572](https://github.com/w3c/csswg-drafts/issues/9572) considers filtering sibling functions with selectors. An explicit class can encode known exclusions. Matching a selector alone does not tell an author which boxes participate or how large they are.
- [Issue 4559](https://github.com/w3c/csswg-drafts/issues/4559#issuecomment-1642880894) discusses circular placement and [the risk of cycles](https://github.com/w3c/csswg-drafts/issues/4559#issuecomment-1644117477). This experiment keeps counting inside container layout after box generation. It leaves selectors and the computed values of sibling functions unchanged.
- [Earlier polar positioning work](https://github.com/w3c/csswg-drafts/issues/214) moved into Motion Path. [Ray containment discussion](https://github.com/w3c/fxtf-drafts/issues/363#issuecomment-1451074493) covers the individual sizing case. A general way to distribute boxes along a shared path might cover circles and arcs too.
- [CSS Display](https://www.w3.org/TR/css-display-3/#inner-model), [Flexbox](https://www.w3.org/TR/css-flexbox-1/#flex-items) and [Grid](https://www.w3.org/TR/css-grid-2/#grid-items) provide precedents for container layout and item generation. The [CSS Layout API](https://www.w3.org/TR/css-layout-api-1/) explores author-defined layout in script.

The question is whether these use cases justify a group layout primitive. Multiple rings, curved text, weighted sectors, 3D, animations and navigation are outside this discussion.

## Fallback and accessibility

Use native controls in meaningful source order. A wrapping row is a practical default. The following syntax is **hypothetical**. Existing browsers use the Flexbox fallback.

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

A width query cannot detect collisions. Verify the actual labels, target sizes, hit testing and focus outlines after translation, font loading and text enlargement. Keep the same DOM when changing layout. Check [focus order](https://www.w3.org/TR/WCAG22/#focus-order), [target size](https://www.w3.org/TR/WCAG22/#target-size-minimum) and [reflow](https://www.w3.org/TR/WCAG22/#reflow). A spatial arrangement alone does not define arrow-key navigation.

## Reproduction and limits

- Open `experiment.html` directly. It contains all CSS and JavaScript. The CSS panel reports missing support if the browser lacks the required functions.
- Open `comparison.html` from a checkout to compare the Grid formula with `o-layout="orbit"` in Orbit 3.0.0. It reads the checked-in CSS and JS from `docs/orbit/`. Hiding B gives 0°, 120° and 240° in Orbit. Orbit measures nonzero direct elements, reserves a pixel of clearance, and may adjust spacing, pack multiple rings or fall back to a wrapping row. Its handling of positioned elements differs from this experiment.
- From the repository root, run the following commands with Node.js 22 or later. The tests measure actual button centers, including the hidden box where present. They also exercise the model's empty, single, reversed, full-turn, arc and collision cases. Unsupported CSS features are reported as skipped.

```sh
npm ci
npx playwright install chromium firefox webkit
BROWSERS=chromium,firefox,webkit node test/radial-comparison.mjs
```

Measured with Playwright 1.63.0 in Chromium 153.0.8010.12, Firefox 155.0 and WebKit 26.6 at viewport widths of 320 and 1024 CSS pixels. The ray fixture uses the same 200 × 160px box independently of the viewport. All three engines supported both CSS baselines. These are prototype tests, separate from [web-platform tests](https://github.com/web-platform-tests/wpt).

## Questions for review

1. Can existing CSS express both constraints for a changing set of independently sized controls? Would path-based distribution be more useful than a dedicated inner display type?
2. How should minimum gaps, collisions, oversized items and fallback interact? What can authors detect reliably?
3. What happens with intrinsic sizing, percentages, fragmentation, baselines, anonymous boxes and absolutely positioned static positions?
4. Should a default preserve physical bearings for compasses in RTL and vertical writing modes? How could authors opt into logical ordering?

## Discussion route

The [proposed issue](csswg-issue.md) is ready for author review. Use its first heading as the title and the remaining Markdown as the body. The links pin both files to the same tested revision. The [CSSWG issue template](https://github.com/w3c/csswg-drafts/blob/main/.github/ISSUE_TEMPLATE) allows an unprefixed title for a feature with no clear home.

Before posting, check for [new related discussions](https://github.com/w3c/csswg-drafts/issues?q=is%3Aissue+radial+layout) and follow the [contributor guidelines](https://github.com/w3c/csswg-drafts/blob/main/CONTRIBUTING.md). The first step is discussing the use case. Substantive specification contributions require participation in the relevant working group or a non-member patent licensing commitment.
