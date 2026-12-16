# How should CSS distribute participating child boxes around a circle or arc?

*Independent issue draft. Before sharing externally, search [CSSWG issues](https://github.com/w3c/csswg-drafts/issues) for an existing discussion. Replace both relative links below with absolute GitHub permalinks to `comparison.html` and `README.md` at the same exact tested commit SHA. The comparison needs the local Orbit build, so include checkout instructions or a live demo of that revision. Remove this note before posting.*

A seven-day picker makes the boundary between Sunday and Monday visible. A context menu may have a different number of actions depending on the selection. Can authors ask a container to distribute its participating child boxes at equal angular intervals, while keeping their text upright and preserving source order?

### Reduced case

Take four buttons in a square. Place A at the top, then B, C and D clockwise. The comparison uses `sin()` and `cos()` to position each button at the following angle.

```css
--angle: calc(1turn * (sibling-index() - 1) / sibling-count());
```

Now give B `display: none`. The element still counts, so A and C are 180° apart. For a menu we want the three visible buttons at 0°, 120° and 240°. A translated label can also change the largest usable radius without changing the item count.

The [reduced comparison](comparison.html) demonstrates both behaviors. Open the file from a checkout of the linked revision. The first group uses CSS sibling functions, and a JavaScript library measures and redistributes the second group. The [explainer](README.md) includes measurements, proposed bounds and test cases. The CSS result follows the tree-counting rules. Can a container instead distribute only the boxes that participate in layout?

### Relationship to existing work

- [Motion Path](https://www.w3.org/TR/motion-1/) can place individual items on a ray or circle. [Issue 214](https://github.com/w3c/csswg-drafts/issues/214) covers earlier polar positioning work.
- [Tree counting](https://drafts.csswg.org/css-values-5/#funcdef-sibling-count) counts siblings in the element tree. Circular placement also came up in [issue 4559](https://github.com/w3c/csswg-drafts/issues/4559#issuecomment-1642880894).
- Flexbox and Grid already solve box participation and sizing for linear and rectangular arrangements.

### Question for the group

Would an existing layout model or path-based primitive be a suitable home for this behavior? As a first experiment, consider one definite-size container, one circle or open arc, and independently sized children. On a full turn the start and end coincide. On an open arc both endpoints can be occupied. Intrinsic sizing and overflow need further work.

Feedback on existing solutions, additional use cases and implementation constraints would help narrow the problem before discussing syntax.
