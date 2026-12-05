# Visual essays

A visual essay presents one essay as a short sequence of full-screen scenes. Every scene, transition and sound is generated in the browser with WebGL 2 and Web Audio. There are no image, video or audio files apart from each essay's link-preview still.

## Where things live

| Path | Contents |
| --- | --- |
| `static/visual-essays/engine.js` | The shared engine: scene types, sound, navigation, the bottom bar. |
| `static/visual-essays/engine.css` | Shared styles and the site's fonts. |
| `static/blog/<slug>/visual-essay/index.html` | One essay's slides and scene list. |
| `static/blog/<slug>/visual-essay/scenes.js` | That essay's own scene types and sound beds. |
| `static/blog/<slug>/visual-essay/preview.jpg` | A 1200 × 630 still for link previews. |

The reference page is `static/blog/the-bitter-lesson-comes-for-the-factory/visual-essay/index.html`. Copy its `<head>` and structure. Hugo copies `static/` unchanged, so these files are the source and there is no build step.

Pages load `engine.css`, `engine.js` and `scenes.js` with a `?v=` stamp, a hash of each file. Browsers keep scripts for hours but pages for only minutes, so without the stamp a new page can run with an older cached engine and stall on its loader. After changing any of these files, run `node scripts/visual-essays.mjs` to update the stamps. `make check` fails while a stamp is out of date.

Link each visual essay from its post with one callout after `<!--more-->`:

```markdown
{{< callout >}}
[Watch this as a visual essay](/blog/<slug>/visual-essay/)
{{< /callout >}}
```

Leave the link without a full stop. The theme's link hook adds a space before punctuation that follows a link.

## A page

```html
<link rel="stylesheet" href="/visual-essays/engine.css?v=…">
…
<div id="ui">
  <section class="slide" data-scene="cover"> … </section>
  …
</div>
<script src="/visual-essays/engine.js?v=…"></script>
<script src="scenes.js?v=…"></script>
<script>
VisualEssay.start({
  back: '../',
  scenes: [
    { id: 'cover', type: 'motif', name: 'Cover', beats: 2 },
    …
  ],
});
</script>
```

Each scene needs a `<section class="slide" data-scene="<id>">` with the same `id`. The engine adds the canvas, the bottom bar (with the link back to the essay), the loader and the sound. `name` is announced to screen readers. A scene has `beats` steps: the visitor advances beat by beat, then to the next scene.

## Slide markup

- `.copy` holds the words, in the quiet left third on wide screens and at the bottom on phones. Use `.copy.top` on every 2D scene, diagram scenes included, so the drawing has room below the words on phones. Add `.scrim` to the `section` of a 3D scene so its words stay legible.
- `.eyebrow` is the scene's folio, such as `03 / Three crafts`. It draws the short Copper rule.
- `.claim` is the one-sentence proposition (IBM Plex Mono). `.lead` is a mono sentence. `.body` is explanatory DM Sans. `.q` and `.cite` are a pull quote in Source Serif and its source.
- `.steps` is a ruled list: `<li><b>1</b>Text</li>`. Mark the one Copper item `class="cu"`.
- `data-b="n"` reveals an element from beat `n`. `data-until="n"` hides it again at beat `n`. Inside `.stack`, children share one position, so text can replace text.
- `.tag` is a label pinned to the drawing. On 2D scenes, `data-q="x,y"` places it in plot units (0 to 1, origin bottom-left). On 3D scenes, `data-wref` names an anchor (see each type). Anchor it with `a-r`, `a-l`, `a-t`, `a-b`, `a-tl`, `a-bl`, `a-br` or `a-tr`. `.tick` draws a short leader for `a-r` and `a-l`. `.cu` is Copper and `.ink` is ivory. Use `<span class="lg">Long label</span><span class="sh">Short</span>` where a label is too long for a phone. Add `.ptop` to 3D labels that should sit above their point on screens 600 px wide or less. On beacons scenes, anchor labels with `a-t` or `a-b`; a label beside the first beacon runs into the copy. On phones, a 3D label hides while it would overlap the copy, so keep each beat's copy short where labels matter.
- Curves scenes: axis labels are `<span class="tag bare a-ax-y" data-q="0,0.42">Capability</span>` and `<span class="tag bare a-ax-x" data-q="1,0">Compute</span>`. Labels under the x-axis use `class="tag ink a-b cond c1"` (then `c2`, `c3`, `c4`) at `data-q="<x>,0"`. Phones stack them.
- The cover uses `.cover-block` (see the reference) with `data-q="0.37,0.66" data-qw="0.6"`.
- The last scene should offer `<a class="read" data-b="…" href="../">Read the essay →</a>`.

## Each essay's own scenes

Every essay should show its own story: its objects, metaphors and examples. Apart from the cover's `motif` and the essay's `diagram`, each essay defines its scene types in its `scenes.js`, and no two essays share an artefact. The built-in landscape types below were made for "The Bitter Lesson Comes for the Factory" and belong to that essay.

```js
(() => {
'use strict';
VisualEssay.define('memo-desk', (scene, lib) => ({
  kind: '3d',            // or '2d'
  src: lib.COMMON + lib.LAND_A + `…fragment shader…`,
  cam: (t, b, m) => ({ ro: [0, 1, -4], ta: [0, lib.portrait() ? -.6 : .4, 0], f: 1.8 }),
  wref: key => key === 'lamp' ? [0, 1.2, 0] : null,
  grain: .05, vig: .4,
  bed: (kit, S) => { const out = kit.amp(0); kit.drone(out, [55], [1], { level: .04 }); return { out, update(t, b, bi) {}, beat(b, prev) {} }; },
}));
})();
```

| Field | Meaning |
| --- | --- |
| `kind` | `'2d'` or `'3d'`. |
| `src` | The fragment shader. Start with `lib.COMMON` (uniforms, palette, noise, tonemap). Raymarched landscapes can add `lib.LAND_A`, `lib.AIR({…})` and `lib.LAND_B` as the built-in types do. 2D drawings can add `lib.DIAG` for plot-space strokes. |
| `cam(t, b, m)` | 3D: the camera `{ ro, ta, f }` for scene time `t`, eased beat `b` and pointer parallax `m`. On portrait screens (`lib.portrait()`), frame the subject in the upper half, clear of the copy. |
| `rect(W, H)` | 2D: the plot rectangle in CSS pixels, needed for `data-q` labels. `lib.rect` holds the built-in ones. |
| `wref(key)` | 3D: the world position for a `data-wref` label. |
| `uni(t, b, m, W, H)` | Up to four numbers for the shader's `uniform vec4 uK`. |
| `adaptive` | Render a heavy 2D scene at the adaptive render scale. |
| `grain`, `vig` | Post-process grain and vignette. |
| `bed(kit, S)`, `trim` | The scene's sound bed and its level. `kit` holds the engine's synthesis toolkit (noise sources, filters, `tone`, `knock`, `thump`, `wind`, `sea`, `water`, `fire` and so on). The bed returns `{ out, update(t, b, beatIndex), beat(b, prev) }`. |

In the shader, `bt(n)` eases from 0 to 1 as the beat goes from `n − 1` to `n`, and `lib.stepsGLSL([…])` builds a value that changes per beat.

## Built-in scene types

| Type | Kind | Options | Label anchors |
| --- | --- | --- | --- |
| `motif` | 2D | none. The graph motif: Copper grid, Integrated cadence curve, operating point. Spec: covers, section openers, closings only. | `data-q` |
| `diagram` | 2D | `focus` (beat when the Copper parts appear, default 1). Draws the essay's own Ash diagram, fetched from the essay page, over drifting smoke. Put `<div class="diagram-stage"></div>` in the slide. | none |
| `curves` | 2D | `b` (the Copper curve, a GLSL expression in `x` from 0 to 1, returning 0 to 1), `a` (optional muted curve), `hatch` (default true when `a` is set), `stops` (how far along x the Copper curve has grown at each beat, one per beat), `markers` (x positions of square marks on the Copper curve, up to 4), `ring` (x of a circled point, shown when the curve reaches it) | `data-q` |
| `islands` | 2D | `nodes` ([x, y, radius, height] in plot units, up to 6; height 0.5 to 1.1), `route` (node order) or `edges` ([[i, j], …]), `routeBeat` (beat when routes draw; 0 draws them on arrival), `submerge` ({ beat, nodes: [indices], reroute: [[i, j], …] }; the water rises just above the listed islands) | `data-q` |
| `spires` | 3D | `light` (beat when Copper light reaches the high faces; omit for none), `seed` (0 to 9, varies the rock) | none |
| `cloudsea` | 3D | `levels` (cloud height per beat: about 1 is below every terrace, 2.25 covers the first, 4.45 the second, 5.75 the third), `lamps` (per beat, [first, second, third] intensities 0 to 1), `props` (true for the cairn, scaffold and factory; false for small cairns) | `lamp0`, `lamp1`, `lamp2` |
| `strata` | 3D | `bands` (number of strata, default 30), `seam` (band with the Copper seam, default the top one), `push` (beat when the camera moves in on the top bands; -1 for none), `knocks` (default true: a slow knock per beat before the push) | `band:<i>` (0 is the lowest) |
| `beacons` | 3D | none. Three summits; beats 1, 2 and 3 light the beacons in turn, and beat 4 holds all three. Use 5 beats for the full sequence. | `b0`, `b1`, `b2` |
| `lighthouse` | 3D | none. The closing scene: a lighthouse on a headland, with its beam. | `lamp` |

On phones, the cover's title block sits under the motif, a 2D drawing starts below its scene's copy, and a label that would cover another label moves below or above its point. A label that would still cover the copy gives way to it.

Every type has its own sound bed, and scene changes play the burn transition. Sound starts on the visitor's first interaction, and muting is remembered.

## Writing a visual essay

- Read the essay first. Each scene carries one idea from it, in its order. Five to eight scenes and 15 to 25 beats suit most essays.
- Use the essay's own words: quote it, or condense it faithfully. Add no facts, figures, dates or claims the essay doesn't make. Quotations from other people keep their exact wording and a `.cite`.
- Follow Ash: sentence case, regular-weight mono headings, short mono labels in capitals, and one Copper focus per scene. The motif belongs on the cover and, optionally, the closing. Curves and islands are illustrative, so they carry no numbers.
- Write plainly, in the essay's voice. No em dashes as asides, no "not X but Y", no filler.
- Cover: eyebrow `laing.nz · <date>` in the form `18 November 2026`, the essay's title as `.title`, its description or first sentence as `.lead`, and `Christopher Laing` as `.byline`.

## Checking

Build with `make build`, serve with `node scripts/serve.mjs`, and open `http://127.0.0.1:4173/blog/<slug>/visual-essay/`. Add `?stats` to show the frame rate, render scale and motion mode. `window.__deck.seek(id, beat, seconds)` renders a given moment, so a headless browser can capture every beat. Check every beat at desktop and phone sizes, then run `make check`.

`window.__deck.bench(id, beat)` returns the milliseconds per frame for one scene at the phone starting render scale. Keep 3D scenes within the cost of the factory essay's heaviest scenes, and 2D scenes well below it, so they hold their frame rate on phones.
