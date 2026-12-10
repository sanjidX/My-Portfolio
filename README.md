# Portfolio — Md. Sanjid Jaman Himel

Plain HTML, CSS and JavaScript. No build step.

- Open `index.html` to view it locally.
- All text lives in `js/content.js`. Edit only that file to add projects, skills or jobs.
- Company logos live in `assets/logos/`. To add one, put the image there and add an entry to `orgs` in `js/content.js`, keyed by the exact company name used in projects and roles.
- Your portrait is `assets/profile-480/800/1024` (.jpg and .webp). To change it, replace those six files with new ones of the same names; set `photo: null` in `js/content.js` to hide it.
- Add your GitHub link in `js/content.js` under `contact.github`.
- Colours, fonts, spacing and corner radii are variables at the top of `css/style.css`: the dark theme first, the light theme below it. Change them there and every page follows.
- Link previews: once the site is live, change `assets/og-image.jpg` in the `og:image` meta tag of each page to the full web address of that image.

## Data strands (home hero)

The glowing strands behind the hero are streams of data. They enter as one bundle at the left, fan out behind the ID card and gather where the visitor points. A light packet that passes through that bright knot gets labeled and turns mint, and a click on empty space sends a pulse along every strand. The code is `js/strands.js`; the settings are in `js/content.js`, under `hero`:

```js
strands: { enabled: true, desktop: { strands: 46, points: 60 }, phone: { strands: 26, points: 40 } }
```

- **Turn them off:** set `enabled: false`. The hero then has grid cells that light up under the cursor instead.
- **Change how many:** edit `strands`. `desktop` applies from 1000 px wide, `phone` below that.
- **Smoothness:** `points` is the number of points along each strand. More costs more speed.

With reduced motion, data saver or no WebGL they are drawn once and stay still. On a slow device they halve their own number.

## Data flow (home page)

The section "Four kinds of data. One standard of quality." sits right under the hero: data types on the left, annotation and QA in the middle, projects on the right. It has no list of its own, so it follows `js/content.js`.

- **Routes:** each project's `data` field lists the kinds of data it works on, any of `"video"`, `"audio"`, `"text"` and `"image"`, for example `data: ["audio"]`. A new project with that field joins the diagram and gets its wires by itself. A project without it is left out.
- **Data types:** the entries in `focus.items` whose `icon` is `video`, `audio`, `text` or `image`. Add or remove one there and the left column follows. Its name is the entry's `title`; its colour is the matching `--fl-` variable at the top of `css/style.css`.
- **Check pips on the hub:** one per step in `process.steps`.
- **Words:** the `flow` block.

The counts ("sent" and "items checked") are only what has moved on screen during this visit. The only real figure on a card is the project's first `metrics` entry. With reduced motion nothing moves; pointing at a data type still lights its routes, and a click keeps them lit.

## Project steps (home page)

"Explore my work" shows your projects as numbered steps, with a window beside them that changes as you scroll. It has no list of its own: every project in `work.categories` becomes one step, in the order written. Add, remove or reorder projects in `js/content.js` and the steps, the window and the numbers follow.

- **Step text:** the company logo, `period`, `title`, `summary`, then `role` · `engagement` and the first `metrics` entry.
- **Window:** the drawing is the project's `visual`, the colour of the box is its first `data` entry, and the large figure is its first `metrics` entry.
- **The three close-ups:** the box visits three parts of the drawing. A project's `closeups` (optional) names them.
- **Words:** `work.intro` above the steps; `work.steps` for "Open case study", the counter and "Illustrative visual".

## Data playground (home page)

"Good AI starts with good data.", just before Contact: a heap of data points that visitors can push, pick up (which labels one) and throw. The code is `js/play.js`; everything you would change is in `js/content.js`, in the `play` block.

- **Labels:** `labels` lists the names given to each kind of point, for example `audio: ["speech", "noise", "speaker"]`.
- **How many:** `settings.desktop` and `settings.phone`, between 16 and 36. The mix of video, audio, text and image follows your projects' `data` fields, with at least four of each.
- **Turn it off:** set `settings.enabled: false` and the section disappears.
- **Words:** `heading` (its last word is set in italic), `help`, `button`, `count`, `done` and `describe` (read out by screen readers).

With reduced motion the heap appears already settled. Without WebGL it is drawn flat.
