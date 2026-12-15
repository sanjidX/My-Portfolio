# Portfolio — Md. Sanjid Jaman Himel

Plain HTML, CSS and JavaScript. No build step.

- Open `index.html` to view it locally.
- All text lives in `js/content.js`. Edit only that file to add projects, skills or jobs.
- Company logos live in `assets/logos/`. To add one, put the image there and add an entry to `orgs` in `js/content.js`, keyed by the exact company name used in projects and roles.
- Your portrait is `assets/profile-480/800/1024` (.jpg and .webp). To change it, replace those six files with new ones of the same names; set `photo: null` in `js/content.js` to hide it.
- Add your GitHub link in `js/content.js` under `contact.github`.
- Colours, fonts, spacing and corner radii are variables at the top of `css/style.css` (the font files themselves are in `assets/fonts/`): the dark theme first, the light theme below it. Change them there and every page follows.
- Link previews: once the site is live, change `assets/og-image.jpg` in the `og:image` meta tag of each page to the full web address of that image.

## Data strands (every page)

The glowing strands behind the top of each page are streams of data. They enter as one bundle at the left, fan out behind the ID card (home), the page title (other pages) or the robot (My story) and gather where the visitor points. A light packet that passes through that bright knot gets labeled and turns mint, and a click on empty space sends a pulse along every strand. The code is `js/strands.js`; the settings are in `js/content.js`, in the `strands` block:

```js
strands: {
  enabled: true,
  pages: ["home", "work", "education", "experience", "skills", "certs", "story"],
  desktop: { strands: 46, points: 60 },
  phone: { strands: 26, points: 40 },
  fade: { floor: 0.16, home: 2.5, pages: 1.5, workStart: 0.55 }
}
```

**How they fade.** At the top of a page they are at full strength. As the visitor scrolls they grow vaguer (fewer, fainter, wider, calmer) until they reach `fade.floor` and then stay there as a background to the end of the page. Scrolling back up brings them back. The fade is measured in screen heights: `fade.home` on the home page, `fade.pages` on every other page. The work page starts already softened, at `fade.workStart`. On the My story page they fade out completely by the end of the first scene and stop, because the 3D story takes over.

- **Turn them off everywhere:** set `enabled: false`.
- **Turn them off on one page:** remove that page from `pages`. The names are `home`, `work`, `education`, `experience`, `skills`, `certs` (Certifications) and `story`.
- **Softer or stronger background:** `fade.floor` (0 makes them disappear, 1 means no fade). **Slower or faster fade:** `fade.home` and `fade.pages`.
- **Change how many:** `strands`. `desktop` applies from 1000 px wide, `phone` below that. **Smoothness:** `points` is the number of points along each strand; more costs more speed.

They start still: after the page has loaded, one still frame is drawn, and they begin to move on the visitor's first input (see "What starts when" below).

Only one 3D scene runs at full rate: when the ID card or the story is on screen and the strands are at the floor, the strands stand still and the other scene gets the frames. With reduced motion or data saver they are drawn still and redrawn only when the fade changes; without WebGL the same shapes are drawn flat. On a slow device they halve their own number.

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

## Scroll motion (home page)

Home sections move with the scroll. The code is `js/motion.js`, loaded on the home page only, after `js/main.js`. `main.js` builds every section from `js/content.js`; `motion.js` only moves what is there, so none of the sections has a list of its own. Every state is worked out from the scroll position, so scrolling back up gives back each earlier state exactly. A section is set up the first time it comes near the screen, and nothing runs off screen. With reduced motion every section is shown finished and still.

- **Results (`impact.items`):** one column per figure, standing on rising steps that land on one baseline as the row reaches the middle of the screen; each figure counts up once as it lands. With more than five figures, or below 760 px wide, they stand flat (in rows; two columns on phones). A figure's bar shows only if it has a `pct`.
- **About (`about.lead`):** the lead lights up word by word as it is read.
- **How I keep quality high (`process.steps`, `process.layers`):** the section holds the screen for three screen heights (2.2 below 900 px) while one labeled item comes apart into its layers, one per step. The data layer is the drawing of the first project in `work.categories`, with its three close-up boxes. `layers` holds the hint, the data label, the three report rows, the screen-reader description and the note. Below 900 px a caption card shows the current step; with reduced motion the layers are shown apart with the list of steps beside them.
- **More about me (`explore.items`, `explore.open`):** four panels that trade width when one is pointed at or focused; on touch screens and phones they are all open, one under another.
- **Contact:** the heading arrives at 1.4 times its size and settles as the card comes up.

## What I annotate: the close-ups ring (home page, section 05)

Close-ups from the project drawings on a 3D ring that keeps turning, under the title "What I annotate". The frames stand apart from each other; the far row stands above the near one, and as a frame passes behind it shows its back, with the kind of data. The ring turns by itself (one turn in 48 seconds) and a little with the scroll; it can be dragged sideways (it keeps turning a little after you let go) and paused with its button; it holds still while the pointer is over a frame, and a frame turns to the front when it gets keyboard focus. Each frame opens its project's details. The words are in the `ring` block of `js/content.js`.

- **The kinds of data:** video, audio, text and images take turns around the ring. A project's kind is its first `data` entry; its name and icon come from the matching entry in `focus.items`, its colour from the matching `--fl-` variable. A new project joins the ring with its close-ups.
- **How many frames:** `count`, up to 12, but never fewer than one per kind of data nor more than three per project (each has three close-ups).
- **Words:** `eyebrow`, `heading` (the title above the ring), `lead`, `hint`, `open` (shown on a frame when it is pointed at, and its link name), `pause` and `play` (the button), `describe` (for screen readers) and `note`.
- With reduced motion the ring does not turn by itself or with the scroll, and the button is hidden; dragging and focus still turn it.

## What starts when (speed)

The first screen is drawn by the browser alone; the moving parts start later, so they never hold it up.

- **Fonts** are in `assets/fonts/` (SIL Open Font License, `assets/fonts/OFL.txt`); nothing is fetched from other sites. The two fonts on the first screen (Instrument Serif and Geist) are fetched ahead by a short script at the top of each page; it skips this when a page is opened from a file, where browsers refuse font preloads. The fonts still load then.
- **Scripts** all load with `defer`. On the home page `js/main.js` builds the first screen first and the sections below it in three short steps right after the hero has been painted; `js/motion.js` starts once they are there.
- **The ID card (home):** the hero first shows a still picture of the card, `assets/id-card-poster.webp` (`assets/id-card-poster-sp.webp` below 760 px wide), fetched first thing (the head of `index.html` preloads the one for the screen size). After the page has loaded, `js/lanyard.js` and `assets/lanyard-photo.js` are fetched ahead but not run. On the visitor's first input (a wheel turn, a mouse move, a press, a touch or a key, or a scroll past 50 px), and once the card is on screen, the 3D card starts at rest exactly where the picture is and the picture is removed in the same step. With reduced motion, data saver or no WebGL the framed portrait is shown instead.
- **The strands** draw one still frame after the page has loaded and start to move on the same first input.
- **New posters:** if the card's look changes (`hero.lanyard`), capture new pictures of the card at rest in the hero slot, at twice the slot size (460 × 762 at a 1440 × 900 window; 350 × 460 at 390 × 844), on a transparent background, and set `--R` on `.ly-poster` in `css/style.css` to the slot height divided by min(slot height, slot width ÷ 0.6914).

## My story (story.html)

A scroll-driven 3D story of a soft robot that knows nothing until it learns from labeled data: it sits among unlabeled data, walks through a glowing labeling frame, lights up, passes your projects one by one, looks back at an archive and waves. It is reached from the menu item "My story". The code is `js/story.js` (drawing) and `storyPage()` in `js/main.js` (the words and the scroll); it uses the three.js copy inside `js/lanyard.js`, so there is only one.

It has no list of its own. Everything in the scene follows `js/content.js`:

- **Stations:** one for every project in `work.categories` that has a `data` field, in the order written. The colour is the project's first `data` entry; the panel is the project's `visual`. Add, remove or reorder a project and the station, its words, its archive card and the figures follow.
- **Archive:** the three close-ups of each project (`closeups`), one card for every certification in `certs`, and the three big figures from `hero.facts` (the value `"projects"` counts the projects).
- **Frame labels:** the titles in `process.steps`. **Tags on the data:** `story.labels`.
- **Words:** the `story` block (headings, the chapter names on the rail in `chapters`, "Skip the story", the screen-reader description `describe`, the note under the last scene).

Reduced motion shows one still frame for each scene and cross-fades them as you scroll. Without WebGL, with data saver or if the 3D fails for any reason, the page shows a drawn (SVG) still robot in three poses instead; the words, the chapter rail and every link work the same either way. On a slow device the 3D lowers its own quality (first the glow, then the shadows, then the sharpness).

## A real robot model (later)

The robot is built in code, in one function: `makeRobot()` in `js/story.js`. Nothing else in the file knows how it looks, so a real model can replace that one function. It must return the same object:

- `group`: a `THREE.Group` standing on the floor at the origin, about 1.2 units tall, facing +z.
- `update(s, t)`: called every frame with the pose in plain numbers: position `s.x`, `s.z`, turn `s.yaw`; `s.sit` (1 sitting, 0 standing), `s.walk` (0 to 1) and `s.phase` (the walk cycle in radians); `s.lean`, `s.wave`, `s.headYaw`, `s.headPitch`, `s.headRoll`; the eye colour `s.eye` with `s.eyeK`, `s.eyeA`; the antenna tip colour `s.tip`, `s.tipK`; the chest icon and check opacity `s.icon`, `s.check`; one brightness per process step `s.pips[]`. `t` is the time in seconds.
- `setIcon(map, colour)` and `setCheck(map)`: change the picture on the chest screen; `iconMat` is that picture's material.
- `parts` (the meshes that should cast shadows), `head` (the head's group) and `npips` (how many step lights the chest has).

A model in the glTF format would go in as a script, `assets/robot-model.js`, that holds it as text (like `assets/lanyard-photo.js` holds the portrait), and its animation clips would be driven by `s.walk`, `s.sit` and `s.wave`. The three.js copy in `js/lanyard.js` has no glTF loader, so that loader has to be added with it.
