# How should CSS distribute in-flow boxes around a circle or arc?

Could a container distribute its in-flow children at equal angular intervals on a shared circle, with the radius responding to their sizes? Is there an existing way to express this, or would it fit a more general form of path layout?

Consider a contextual toolbar. When one of four actions stops generating a box, the other three should redistribute. A longer translation of one label should leave all three on the same circle. The buttons should stay upright and keep their source order. A gauge needs a related arrangement on an open arc, with ticks at both endpoints.

## Reduced case

This example uses a single Grid cell and [tree-counting functions](https://drafts.csswg.org/css-values-5/#tree-counting). Toggle B, then try removing its element instead.

```html
<!doctype html>
<style>
  .ring { display: grid; place-items: center; width: 240px; height: 240px; }
  button {
    grid-area: 1 / 1;
    --a: calc(1turn * (sibling-index() - 1) / sibling-count());
    translate: calc(90px * sin(var(--a))) calc(-90px * cos(var(--a)));
  }
  #hide:checked ~ .ring > .b { display: none; }
</style>
<input id="hide" type="checkbox"><label for="hide">Hide B</label>
<div class="ring">
  <button>A</button><button class="b">B</button><button>C</button><button>D</button>
</div>
```

With B at `display: none`, A, C and D land at 0°, 180° and 270°. Removing B from the DOM gives the desired 0°, 120° and 240°. A `visibility: hidden` box should keep its slot. An absolutely positioned pointer should take none.

The current element count is correct. [Selector filtering](https://github.com/w3c/csswg-drafts/issues/9572) could handle exclusions known to the author. Could participation instead be resolved during layout, after box generation, avoiding [a dependency on layout during style resolution](https://github.com/w3c/csswg-drafts/issues/4559#issuecomment-1644117477)?

## Why a shared radius?

[Motion Path's `ray()` with `contain`](https://www.w3.org/TR/motion-1/#valdef-ray-contain) already addresses clock faces. In a 200 × 160px container, four 20px squares on centered cardinal rays reach 70px at `offset-distance: 100%` with `closest-side contain`. Widening just the east box to 100px gives distances of 70, 30, 70 and 70px. A common radius of 50px would keep all four aligned and inside the container. Authors can specify a common circle when they know that radius in advance.

[Standalone comparison](https://github.com/zumerlab/orbit/blob/828274eec8b38e11cb0922914f80bffcbebb8a30/proposals/radial-layout/experiment.html) (save the raw HTML and open locally) · [Measurements and limitations](https://github.com/zumerlab/orbit/blob/828274eec8b38e11cb0922914f80bffcbebb8a30/proposals/radial-layout/README.md). The comparison uses CSS and a small JavaScript simulation. The CSS results reproduced in Chromium, Firefox and WebKit.

For a first discussion, assume a definite-size container, independently sized boxes and one circle or arc. What existing primitives could handle both participation and shared sizing? How should authors handle cases where the boxes would overlap?
