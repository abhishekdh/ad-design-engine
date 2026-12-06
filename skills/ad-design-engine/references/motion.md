# Motion

**Read at:** phase 1 (budget), phase 3 (building).

---

## Motion must be motivated

Every animation states a reason before it is written. Valid reasons, and there are only four:

1. **Feedback** - something acknowledges an action the person took.
2. **State transition** - showing what changed, so the change is not a jump cut.
3. **Hierarchy** - directing attention to the one thing that matters most, once.
4. **Storytelling** - MARKETING mode only, and only where the narrative is the product.

Invalid reasons: it looked flat, the page felt static, everything else animates, it was easy.

**The most recognizable motion tell is uniform fade-and-slide-up on every section as it enters the
viewport, about 30px over 300-600ms, triggered once.** It is not wrong; it is what happens when
motion is applied instead of designed. One orchestrated moment lands harder than fifteen identical
reveals.

---

## What may be animated

```
transform   ✓   compositor-only, no layout, no paint
opacity     ✓   compositor-only
filter      ~    paints; acceptable on small elements, expensive full-bleed
```

Everything else triggers layout or paint on every frame. `width`, `height`, `top`, `left`, `margin`,
`padding`, `box-shadow` spread - all of these are the reason an animation stutters.

To animate size, use `transform: scale()`, or animate `grid-template-rows` / `height` **only** with
the keywords below, which are cheap because the browser resolves them once.

```css
/* animating to and from intrinsic size, which used to be impossible */
:root { interpolate-size: allow-keywords; }
.panel { height: 0; transition: height 250ms ease-out; }
.panel[open] { height: auto; }
```

`field-sizing: content` handles the textarea-grows-with-content case with no animation code at all:

```css
textarea { field-sizing: content; }
```

---

## Duration and easing

| Interaction | Duration |
| --- | --- |
| Press feedback | 100-160ms |
| Hover, focus, small state change | 120-180ms |
| Inline form feedback (error, hint) | about 200ms |
| Toggle, checkbox, small reveal | 180-250ms |
| Panel, drawer, dropdown | 250-350ms |
| Page or view transition | 350-500ms |
| Deliberate storytelling beat | 600-1200ms |

Anything above 500ms in a product interface feels broken, because the person is waiting on the
animation rather than reading the result. Feedback must start within 200ms of the action or it reads
as lag, whatever its total duration. Interface motion in general stays under 300ms unless it is a
deliberate beat.

Scale duration with distance travelled. A move of about 50px takes roughly 0.8x the base duration, a
300px move about 1.5x. One fixed duration for every distance makes short moves sluggish and long
moves frantic.

```css
:root {
  --ease-out:    cubic-bezier(0.23, 1, 0.32, 1);    /* strong decelerate - entering, revealing, press */
  --ease-reveal: cubic-bezier(0.16, 1, 0.30, 1);    /* softer - longer marketing reveals */
  --ease-inout:  cubic-bezier(0.77, 0, 0.175, 1);   /* moving between two on-screen positions */
  --ease-in:     cubic-bezier(0.55, 0, 1, 0.45);    /* accelerate - leaving, MARKETING only */
}
```

| Motion | Easing |
| --- | --- |
| Entering, revealing, press | `--ease-out` |
| Moving between two on-screen positions | `--ease-inout` |
| Color and background changes on hover | plain `ease` |
| Anything mapped to scroll or progress | `linear`. Easing a scrubbed value makes the page feel like it lags the hand |
| Leaving, PRODUCT mode | `--ease-out` at 65-75% of the entrance duration |
| Leaving, MARKETING mode | `--ease-in` is acceptable at the same 65-75% |

Symmetric easing on an entrance is why an animation feels sluggish even at a short duration. Ease-in
on an entrance is worse: the element hesitates exactly when the eye is looking for it.

**No bounce or spring in PRODUCT mode.** Overshoot on a settings toggle implies physical mass that a
checkbox does not have, and it delays the confirmation the person is waiting for.

---

## Press, hover, focus

```css
.btn { transition: background-color 150ms ease, transform 140ms var(--ease-out); }
.btn:active { transform: scale(0.97); }
@media (hover: hover) and (pointer: fine) {
  .btn:hover { background: var(--button-bg-hover); }
}
```

- Press scales between **0.95 and 0.98**. Below 0.95 the control reads as collapsing; above 0.98 the
  press is invisible. A 1px downward translate is an acceptable alternative on flat paper-like
  surfaces.
- Hover is only for devices that hover. Without `(hover: hover) and (pointer: fine)`, a touch screen
  keeps the hover state stuck on after the tap.
- If hover moves anything, keep it small: scale up to 1.02, or translate up to 2px. Color alone is
  usually enough.
- Focus appears in under 100ms and never waits for an animation. A focus ring may fade, it may not
  travel, and it stays fully visible under reduced motion.
- **Name the properties.** `transition: all` animates whatever changes next, including layout
  properties nobody intended to animate.
- Shadows do not animate. Fade the opacity of a pseudo-element that carries the shadow instead.

---

## Form feedback

Errors are feedback, so they get motion that says *here*, not motion that says *look at me*.

```css
.err {
  display: none; opacity: 0; transform: translateY(-6px);
  transition: opacity 200ms var(--ease-out), transform 200ms var(--ease-out),
              display 200ms allow-discrete;
}
label:has(:user-invalid) .err { display: block; opacity: 1; transform: none; }
@starting-style { label:has(:user-invalid) .err { opacity: 0; transform: translateY(-6px); } }

@media (prefers-reduced-motion: no-preference) {
  input:user-invalid { animation: shake 400ms cubic-bezier(0.36, 0.07, 0.19, 0.97) 1; }
}
@keyframes shake {
  20% { transform: translateX(-6px); } 40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); } 80% { transform: translateX(4px); }
}
```

- Order: message fades in and drops 6-8px, the field's border turns over about 150ms, then at most one
  shake.
- The shake **decays** (6px, then 4px) and runs once. A shake that repeats or keeps its amplitude
  reads as an alarm. A 10px or larger shake belongs to a whole dialog, never to one input.
- Errors never overshoot. Success may: a confirmation can settle from 0.9 with 5-10% overshoot in
  about 200ms, in MARKETING mode only.
- Reserve the space an error message will occupy, or reveal it with `grid-template-rows: 0fr` to
  `1fr`. Animating `height` on a form row is `M3`.
- Under reduced motion the shake and the drop go; the opacity fade stays.

---

## Choreography

When several things move, each one has a role before it gets a duration.

| Role | Gets |
| --- | --- |
| Lead | the largest move, the full duration |
| Support | a smaller move, starts on or just after the lead |
| Decoration | opacity only, no travel |
| Everything else | stays still |

- **One entrance per container.** Animate the parent or stagger its children, never both.
- At most about a third of a group is in motion at once. With 3 or more elements, the rest wait or
  stay still.
- **Stagger shrinks.** Delays like 0, 50, 90, 120ms read as one gesture; even steps of 80ms read as a
  machine counting. Product UI uses steps of 30-80ms, marketing reveals 100-150ms. The whole group
  finishes inside 500ms.
- Hand-offs overlap. The second move starts just before the first ends, so two animations read as one
  motion instead of a queue.
- Leave 100-200ms of stillness after a sequence resolves before anything else moves.
- Nothing that is delayed may block a click. An element that is still invisible must not sit on top
  of one that is ready.

### A line that draws, then the nodes it reaches

Diagrams, timelines, routes, and progress paths share one rule: **the connector draws first, and
whatever sits at its end appears only after the line has reached it.** A node that lights up before
its line arrives breaks the cause and effect the diagram exists to show.

```css
.route::before { transform-origin: top; animation: lay linear both;
                 animation-timeline: view(); animation-range: entry 30% cover 70%; }
.route li::before { animation: node linear both;
                    animation-timeline: view(); animation-range: entry 75% entry 100%; }
@keyframes lay  { from { transform: scaleY(0); } to { transform: none; } }
@keyframes node { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: none; } }
```

Draw the line with `scaleX` or `scaleY` on a plain box. Animating `stroke-dashoffset` on an SVG path
paints on every frame; reserve it for curved paths that a box cannot draw.

### Scrubbed or triggered: pick one

- **Scrubbed** motion follows the scroll position. It is linear, it reverses when the person scrolls
  back, and it should be short, because native CSS scroll timelines have no smoothing.
- **Triggered** motion fires once when something enters view and never replays on the way back up.
- Never give one element both. A reveal that scrubs and also snaps on a threshold fights itself.
- Pinning a section while its contents animate is the most expensive scroll pattern there is. It
  needs a reason stronger than looking impressive.

---

## Entrances

- **Never from `scale(0)`.** Nothing in the world grows from nothing. Start at 0.9 to 0.97 with
  opacity 0.
- Start offsets: 8-12px in product UI, 15-30px for a marketing reveal. More than that and the
  element is travelling, not arriving.
- Fewer than about 20 animated elements per viewport. Past that the page is busy, not alive.
- `will-change` only on an element that is about to animate, and only after seeing a real problem
  such as a 1px shift at the end of a transform. Applied everywhere it costs memory and fixes nothing.
- `clip-path` reveals are acceptable, but not yet reliably compositor-only on every engine. Check one
  on a mid-range phone before making it the bold moment.

---

## Reduced motion is mandatory

Above `MOTION_INTENSITY` 3, every animation branches. This is not an enhancement; it is a browser
setting a real person enabled, often for a vestibular condition where large motion causes nausea.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Use `0.01ms`, not `0`. A zero duration can skip `animationend` and `transitionend`, and any script
waiting on those events then hangs.

That global reset is the floor, not the goal. Better: keep the *state change* and drop the
*travel*. Sort every animation into one of three tiers:

| Tier | Under reduced motion |
| --- | --- |
| Remove | parallax, large translates, zoom on large elements, marquees, scroll-jacking, pinned scenes, shakes |
| Soften | small moves become an opacity crossfade of 200ms or less |
| Keep | opacity fades, color changes, focus rings, loading spinners |

Collapse choreography as well: drop the delays, keep the fades, show the whole group at once. A
scroll-drawn line renders fully drawn.

```css
.reveal { opacity: 0; transform: translateY(1.5rem);
          transition: opacity 400ms var(--ease-out), transform 400ms var(--ease-out); }
@media (prefers-reduced-motion: reduce) {
  .reveal { transform: none; transition: opacity 150ms linear; }
}
```

The safest structure for anything elaborate is opt-in: write it inside
`@media (prefers-reduced-motion: no-preference)` so the default is still.

Motion that plays automatically for longer than 5 seconds needs a pause control (WCAG 2.2.2). And no
information may exist only in motion: the end state has to say everything the animation said.

Also honor `prefers-reduced-transparency` - any blur-and-translucency surface needs an opaque
fallback, or the effect becomes unreadable for the people who turned it off.

---

## Scroll-driven animation

Scroll effects are declarative now. They run off the main thread, which is why they are smooth.

```css
@keyframes reveal {
  from { opacity: 0; transform: translateY(2rem); }
  to   { opacity: 1; transform: none; }
}

.card {
  animation: reveal linear both;
  animation-timeline: view();        /* progresses as the element crosses the viewport */
  animation-range: entry 0% entry 60%;
}

.progress-bar {
  animation: grow linear both;
  animation-timeline: scroll();      /* progresses with scroll position of the nearest scroller */
}
```

`view()` is element-relative; `scroll()` is scroller-relative. `animation-range` controls which part
of the crossing maps to the animation.

**Never drive scroll animation from JavaScript state.**

```js
// WRONG - a state update per scroll event, so the tree re-renders at scroll frequency
window.addEventListener("scroll", () => setY(window.scrollY));
```

If a scroll effect genuinely needs JS, it writes to a motion value or a CSS custom property, never to
component state. And it needs cleanup on unmount, or it leaks across navigations.

The same rule applies to continuous pointer values: mouse position, drag offset, and physics never
live in component state.

---

## View transitions

```css
@view-transition { navigation: auto; }              /* cross-document, same origin */

.hero-image { view-transition-name: hero; }         /* must be UNIQUE per page */
```

```js
document.startViewTransition(() => updateTheDOM());  // same-document
```

**Pitfall that will bite:** `view-transition-name` must be unique in the document at transition time.
Applying one name to every item in a list silently kills the transition. Generate per-item names.

Wrap it in a capability check and skip the transition under reduced motion.

---

## Entry animation for elements that did not exist

```css
@starting-style {
  .popover:popover-open { opacity: 0; transform: scale(0.96); }
}
.popover:popover-open { opacity: 1; transform: scale(1);
                         transition: opacity 200ms var(--ease-out), transform 200ms var(--ease-out); }
```

`@starting-style` provides the "before" state for an element entering the DOM or leaving
`display: none`. Without it, entry transitions on newly-displayed elements do nothing, and the usual
workaround is a `requestAnimationFrame` double-tick that is no longer needed.

Also allow the element to transition out:

```css
.popover { transition: opacity 200ms, transform 200ms, overlay 200ms allow-discrete,
                       display 200ms allow-discrete; }
```

---

## Stagger without JavaScript

```css
.list > * {
  animation: reveal 400ms var(--ease-out) both;
  animation-delay: calc(sqrt(sibling-index() - 1) * 50ms);
}
```

A square root makes each step shorter than the last (0, 50, 71, 87ms), which reads as one gesture.
Linear steps read as a counter. Keep the total stagger under about 400ms. Beyond that the last item
feels late, and the person has already moved on.

---

## Perpetual motion

Anything that loops forever costs attention permanently and delivers information once.

- **At most one continuously-moving element per page**, MARKETING only.
- Never in PRODUCT mode. A dashboard that never stops moving cannot be read.
- A looping animation next to text makes the text harder to read. That is not a preference; peripheral
  motion pulls the eye involuntarily.

---

## Budget by dial

| `MOTION_INTENSITY` | What exists |
| --- | --- |
| 1-2 | State changes only. No transitions beyond instant focus and hover color. |
| 3 | Hover and focus transitions, 120-180ms. No entrance animation. |
| 4-6 | Add entrance transitions on interactive surfaces, one orchestrated page-level moment, panel and dropdown transitions. |
| 7-8 | Scroll-driven reveals, view transitions, one continuous element. |
| 9-10 | Pinned scroll sequences, layered parallax, pointer-reactive physics. MARKETING only, and only where the motion *is* the product. |

Reduced-motion branching becomes mandatory at 4.

At phase 4, read this table backwards: find the row that describes what the build actually does, and
that is the realized `MOTION_INTENSITY`. One count-up on load is row 4-6 only if the rest of that row
is also present; on its own it is row 3. Two or more below the declared value is signature `A7`.

---

## Choosing the technology

Use the simplest tool that does the job, in this order, and record the choice and the reason in
`DESIGN.md`:

| Need | Use | Why not something heavier |
| --- | --- | --- |
| State feedback, hover, press, entrances | CSS transitions, `@starting-style` | No script, interruptible by default |
| Scroll-linked progress or reveals | `animation-timeline: view()` / `scroll()` behind `@supports` | Runs off the main thread; fallback is the static end state |
| Page or element morphs between states | View Transitions API, same-document first | Native snapshotting; degrades to an instant change |
| Sequenced or interruptible motion driven by script | Web Animations API (`element.animate`) | Same engine as CSS, scriptable, no dependency |
| Springs, gestures, drag, layout and shared-element transitions in React | Motion (`motion/react`) | Worth its size when layout animation or exit animation is the point |
| Long pinned scroll scenes, complex timelines, SVG morphing, split text | GSAP with ScrollTrigger | Free to use but not open source; check its license terms before shipping it in a product that competes with Webflow tools |
| 3D scenes | three.js, or React Three Fiber in React | Only when the 3D object is the subject; never as background decoration |
| Rendered video, not UI | Remotion | Source-available with a company license above a small team size; it makes video files, not interface motion |

If the project profile already lists a motion library, use it rather than adding a second one.
Adding a library to animate fades and slides that CSS covers is a finding, not a choice.

## Motion specification

Every moving element in STUDIO work, and every sequence of more than one step in any mode, gets a
row in `DESIGN.md` `## Motion`:

| Field | Example |
| --- | --- |
| Element and intent | `.fiber` line: shows the path the service takes into the building |
| Trigger | load, after fonts; or scroll into `.route` step 2; or press |
| Sequence | line draws, then nodes appear in path order |
| Duration and easing | 1200ms `--ease-out`; nodes 200ms each |
| Stagger | nodes start when the line reaches them, not on a fixed step |
| Interruption | a second press reverses from the current value; scroll back undraws |
| State changes | idle, drawing, drawn; error state never animates |
| Performance budget | transform, opacity, stroke-dashoffset only; no layout properties; 60 fps at 4x CPU slowdown |
| Reduced motion | drawn statically in the end state |
| Touch and keyboard | the same result without hover; focus never waits for an animation |
| Fallback | without scroll timelines, the end state is shown |

## Verifying motion

A static screenshot cannot show motion quality. Evidence is one of:

- frames: `slop-score <page> --motion --shots <dir>` pauses every time-based animation at 0, 33, 66
  and 100 percent and saves the first screen at each point;
- the animation inventory in the `slop-score` report: every running animation with its duration,
  easing, iterations, whether it is scroll-driven, and any layout property it animates;
- the reduced-motion pass in the same report, which lists animations still looping under
  `prefers-reduced-motion: reduce`;
- a browser trace for frame rate when the spec sets a budget.

Judge sequence and timing from the frames and the inventory. If none of them exists, the motion
criterion in `excellence.md` is reported as not evidenced, not scored.

## Motion claimed is motion shown

If the plan says an element is magnetic, or a panel slides, or a number counts up, the built output
must actually do it. A described interaction that was not implemented is the most expensive kind of
gap, because it is discovered by the person using it rather than by a review.

---

## Locks

Record in `DESIGN.md`: the duration set, the easing set, the role of each moving element, and an
explicit list of what is allowed to move. The list is a budget, so a later session adding a section cannot quietly double the motion.
