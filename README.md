# Portfolio — Md. Sanjid Jaman Himel

Plain HTML, CSS and JavaScript. No build step.

- Open `index.html` to view it locally.
- All text lives in `js/content.js`. Edit only that file to add projects, skills or jobs.
- Company logos live in `assets/logos/`. To add one, put the image there and add an entry to `orgs` in `js/content.js`, keyed by the exact company name used in projects and roles.
- School crests live there too (`bup.png`, `cpsc.png`). A degree in `education.degrees` shows its crest when it has a `logo` (on its home card and in the education page's timeline), and its `short` letters when it has none.
- Your portrait is `assets/profile-480/800/1024` (.jpg and .webp). To change it, replace those six files with new ones of the same names; set `photo: null` in `js/content.js` to hide it.
- Add your GitHub link in `js/content.js` under `contact.github`.
- Colours, fonts, spacing and corner radii are variables at the top of `css/style.css` (the font files themselves are in `assets/fonts/`): the dark theme first, the light theme below it. Change them there and every page follows.
- **Light and dark:** the sun/moon button in the bar switches the theme and remembers the choice; until a visitor chooses, the site follows the device's setting. A short script at the top of each page sets the theme before anything is drawn, so there is no flash. My story is always dark (its 3D scene is a dark room). The button's words are in the `theme` block.
- Link previews: once the site is live, change `assets/og-image.jpg` in the `og:image` meta tag of each page to the full web address of that image.

## The background

Behind everything turns a quiet galaxy with technology in it (`js/backdrop.js`, plain WebGL): a nebula in the page's own colours, a tilted spiral of small stars, dotted orbits with a light running round each, streams of light that flow along the arms into the middle, and now and then a star that gets a label frame. Scrolling flies slowly through it and the mouse shifts it a little. The colours come from `--bg` and `--st1` to `--st3` in `css/style.css`; `backdrop.pages` in `js/content.js` says where it shows, and `enabled: false` turns it off. It is drawn at the screen's own refresh rate; a machine that cannot keep up gets fewer pixels, then fewer stars, then a still picture. With reduced motion it stands still; without WebGL a soft gradient takes its place.

## Data strands (every page)

The glowing strands behind each page are streams of data. On the inner pages they enter as one bundle at the left and fan out behind the page title (or the robot, on My story). On the home page they are one trail: they come out from behind the ID card, open out, weave down the whole page behind the sections and gather again into the email button in Contact. They gather where the visitor points; a light packet that passes through that bright knot gets labeled and turns mint, and a click on empty space sends a pulse along every strand. The code is `js/strands.js`; the settings are in `js/content.js`, in the `strands` block:

```js
strands: {
  enabled: true,
  pages: ["home", "work", "education", "experience", "skills", "certs", "story"],
  desktop: { strands: 46, points: 60 },
  phone: { strands: 26, points: 40 },
  fade: { floor: 0.16, home: 2.5, pages: 1.5, workStart: 0.55 },
  trail: { enabled: true, floor: 0.2 }
}
```

**The home trail (`trail`).** It is laid out over the whole page and only the stretch on screen is drawn, so it scrolls with the page. Its strength follows where the visitor is: full at the top and when Contact is in the middle of the screen, faint (`trail.floor`) while a section fills the screen, a little brighter where one section gives way to the next; it eases between these in about a third of a second. The light packets run the whole way, from the card down to the email button. While the trail's end is on screen the contact card lets it show through faintly and the email button lights up. `trail.enabled: false` gives the home page the fan instead.

**How they fade (the fan).** At the top of a page they are at full strength. As the visitor scrolls they grow vaguer (fewer, fainter, wider, calmer) until they reach `fade.floor` and then stay there as a background to the end of the page. Scrolling back up brings them back. The fade is measured in screen heights: `fade.home` on the home page, `fade.pages` on every other page. The work page starts already softened, at `fade.workStart`. On the My story page they fade out completely by the end of the first scene and stop, because the 3D story takes over.

- **Turn them off everywhere:** set `enabled: false`.
- **Turn them off on one page:** remove that page from `pages`. The names are `home`, `work`, `education`, `experience`, `skills`, `certs` (Certifications) and `story`.
- **Softer or stronger background:** `fade.floor` (0 makes them disappear, 1 means no fade). **Slower or faster fade:** `fade.home` and `fade.pages`.
- **Change how many:** `strands`. `desktop` applies from 1000 px wide, `phone` below that. **Smoothness:** `points` is the number of points along each strand; more costs more speed.

**In the light theme they are ink:** the same strands, drawn as coloured ink on the page instead of light, and fainter behind text. Their colours are `--st1` to `--st3` in `css/style.css`, set once per theme.

They start still: after the page has loaded, one still frame is drawn, and they begin to move on the visitor's first input (see "What starts when" below).

Only one 3D scene runs at full rate: when the ID card or the story is on screen and the strands are at the floor, the strands stand still and the other scene gets the frames. With reduced motion or data saver they are drawn still and redrawn only when the fade changes; without WebGL the same shapes are drawn flat. On a slow device they halve their own number.

## Kinds of data

Each project's `data` field lists the kinds of data it works on, any of `"video"`, `"audio"`, `"text"` and `"image"`, for example `data: ["audio"]`. The first entry gives the project its colour (the matching `--fl-` variable at the top of `css/style.css`) on its card and in the quality stack. Their names come from `focus.items`.

## Home page order

The home page is one long column on one grid (the bar, the hero and every section share the same left edge): the hero, the logos of who I have worked with, **Selected projects** (a carousel of 3D modules), **Results in numbers** (four tiles whose numbers roll), **How I keep quality high** (the stack that comes apart), **Technical stack** (skill tabs), **Experience**, **Education** and **Certifications** (short previews, each with a link to its full page), then **Contact** and the footer. The section ids are in `index.html`; everything is built from `js/content.js`.

- **Hero (`hero` block):** `badge` (the line with the green dot), the name, what I do (`about.lead`, large) and how (`about.paragraphs`), the buttons (`ctas`) and the social icons, then a line from the first degree (its `short` letters) and the location, and the `chips`, a row of links to sections (one with `tab` also opens that skills tab). Under it, **At a glance** counts projects, roles, certifications and languages from the content by itself, and **Open to** lists `openTo.items`.
- **Bar:** See my work (the case studies), Work Experience, Education, Skills, **More** (Certifications and My story), the theme button and Contact me. The order is `nav`.
- **Footer (`footer` block):** the brand, roles and a Get in touch button, an **Explore** column of home sections (`footer.explore`) and a **Pages** column made from `nav`, then the socials and Back to top.

## Results in numbers (home page)

Every entry of `impact.items` is a tile: a 3D chart (`figures` in `js/scenes.js`) over the number. Each chart is drawn to the scale of `value`, so changing the number changes the chart. All the results are in view at once.

| `shape` | Chart | Scale |
| --- | --- | --- |
| `steps` | stepped bars climbing to a line at 100% | one step for every 10% |
| `ring` | a gauge that closes at 100%, a hundred beads around it | 0 to 100% |
| `spiral` | a stair that winds up from 0; the tags are the thousands | one step for every 100 (60 steps at most) |
| `dots` | a round field with a sweeping arm; each ring on it holds that many thousand | one dot for every 10 (600 dots at most) |

- When the tiles come on screen every number rolls into place, all of them within about a second and a half. After that they roll again in turn, one every `impact.every` seconds; pointing at a tile rolls it at once and sends a wave along its chart (`results` in `js/cards.js`). Nothing rolls with reduced motion.
- **`piece`** says what one piece of the chart stands for. **`fact`** is one more figure from the same project, `["what", "how much"]`; leave it out if there is none. Only use figures that are true of the project: there is no trend line or bell curve here because there are no weekly numbers behind the results.

## The skill cubes and the robot

The code is `js/robot.js`; the objects are `skills`, `block` and `bot` in `js/scenes.js`.

- Pointing at a cube lights its skill in the list, and the other way round. A cube can be pulled off the wall and dragged anywhere on the page (on a phone: press for a moment, then drag). When it is let go, the robot comes from the lower left corner and puts it back.
- When the contact button is on screen, the robot comes and knocks on it. It leaves when the button does.
- New skills in `skills.groups` get their cube by themselves. The line under the cubes is `skills.home.hint`.
- With reduced motion a cube goes straight back and the robot only stands beside the button. Without WebGL neither is shown and the lists work as before.

## How tight is a tight box? (the Dashcam case study)

A car in a 3D box. The visitor loosens or tightens the box and sees the score, in 3D and in a flat picture. The code is `js/boxlab.js`, the object is `boxlab` in `js/scenes.js`, and every word is in the `boxlab` block of `js/content.js`.

- **One value moves everything:** the space on every side, as a share of the car's size. The box is then `1 + 2m` times the exact one, so the overlap is the smaller box over the bigger one: to the power of 3 in 3D, of 2 in a flat picture. 10% of space on every side leaves 58% in 3D and 69% flat. No score is typed in anywhere.
- **The pass mark** (`pass`, 70%) is what the KITTI benchmark asks of cars in 3D. The car's size (`size`) is an assumption, used only for the centimetres. Both are named in the note under the lab.
- **Chapters** (`chapters`): where the three buttons go. "Show me" plays through them. The curve can be dragged, and the arrow keys work on it.
- **In a case study:** `lab: true` on a project shows it there. Without 3D a flat drawing takes the object's place and everything else works the same.

## Controls under the case study scenes

On `work.html` each project's 3D scene can be played, stepped and scrubbed, and its three numbered close-ups can be opened (`js/boxlab.js`, `strip`).

- **Words:** the step names are `work.scenes.steps`, the button names are `viewer`, and the close-ups come from the project's `closeups`.
- **Times and places:** in `js/scenes.js` each scene lists `len` (its loop in seconds), `steps` (when each step starts and the moment that shows it), `pins` (where the numbers point) and `look` (the moment for each close-up). A scene's `tick(t)` must work everything out from `t` alone, or scrubbing shows the wrong picture.
- **Drawing:** the switch shows a scene as an ink drawing: flat shading, one line per edge, no shadows. The choice is remembered and applies to the box lab too. The project cards on the home page always keep the studio look. Colours are in `INKS` in `js/scenes.js`.

These two follow two skills: SIMULAB (one question, one value, a model behind every number) and Inkworks (the ink look, numbered labels, step and scrub).

## The project visuals in 3D

Every project is shown as a small 3D studio scene, built in code in `js/scenes.js` (no model or image files). The scene follows the project's `visual` in `js/content.js`:

| `visual` | Scene |
| --- | --- |
| `video` | A road: a car brakes inside its 3D box, filmed by a dashcam, with the event on a timeline. It passes speed limit signs (`limits` in `work.scenes`) and its speed after each (`speeds`) is tagged within or over the limit |
| `noise` | Headphones around the recording as bars: speech, noise, speech |
| `transcript` | A tape recorder with a meter per speaker, printing the transcript |
| `context` | The same Bengali word in two speech bubbles, under a magnifier |
| `voice` | A studio microphone, four faders (the criteria) and the guideline adherence dial |
| `dataset` | Picture tiles forming a composite, faces masked, next to the finished stack |

- **Where:** playable on the home page cards (see the carousel below) and at the top of each project on `work.html` (drag to look around); as still pictures on the work page wall and in the quick look, which also show three close-ups per scene.
- **Words on the objects:** `work.scenes` in `js/content.js`. The numbers there ("100%", "1,000+ a week") repeat facts from the projects, so change both.
- **Light and dark:** the scenes change with the theme (`THEMES` at the top of `js/scenes.js`). Each scene is lit in its own colour (`TINT`, next to it); the card's `--c` in `css/style.css` (`.pj[data-v=…]`) is the matching colour for words. A card frames its scene in the part its words leave open (`free` in `aim`).
- **Without 3D:** the flat drawings in `js/main.js` stay underneath and show when WebGL is missing, with data saver on, or if anything fails. A new `visual` without a scene also keeps its flat drawing. With reduced motion the scenes stand still.
- **Speed:** all scenes share one WebGL canvas and the three.js inside `js/lanyard.js`. They load only when a project comes near the screen, draw only while visible, and lower their quality on slow devices.

### The objects beside the other sections

Six more 3D objects stand beside the sections after the projects. They are also built in `js/scenes.js`, and they have no background, so the page and the strands show around them. Everything written on them comes from the sections themselves (`setData` in `js/main.js`): add a role, skill, degree or certificate and the object follows.

| Object | Where | Made from |
| --- | --- | --- |
| `figures`: a chart for each result, to the scale of its number | Results in numbers | `impact.items` |
| `layers`: plates of glass over one labeled item | How I keep quality high | `process.steps` |
| `skills`: a wall of cubes that stick together, turns over with the tabs and can be taken apart | Tools, platforms and skills; the skills page | `skills.groups` and `skills.icons` |
| `career`: a staircase with one bar per year, the current one on top. Pointing at a bar lists that year's roles; clicking opens their details | Roles; the experience page | `experience.items` (a role stands on the year it started, or on its own `year`); words in `experience.chart` |
| `degrees`: books, a cap and the school crests | Degrees; the education page | `education.degrees` |
| `certs`: the chosen certificate on a stand | Certifications; the certifications page (one at a time) | `certs.items` |

The camera steps back by itself until the whole object fits its place (`fit`). Without 3D these places are left out and each section keeps its plain, full-width layout; the quality section then shows its drawn layers. With reduced motion the objects stand still. The numerals and years are set in Mona Sans (`assets/fonts/OFL-MonaSans.txt`), which loads together with the objects.

## Selected projects: the carousel (home page)

Every project in `work.categories` becomes a card, in the order written. Each card is a whole 3D module: the scene, controls to play with it, and all of the project's details in tabs (Brief, How I worked, Focus for `edges` and `insight`, Results), with a link to the case study. Add, remove or reorder projects and the cards follow.

- **Playing:** the buttons under the scene choose what it shows, and one slider changes one thing in it. The parts themselves work too: press an event on the timeline, drag a fader, the magnifier or the scan bar, run the pointer over the bars or tiles. Dragging anywhere else turns the scene.
- **Close-ups:** the numbered labels, and the marked steps under "How I worked", fly the camera to the part they name (`closeups`).
- **Words:** `work.play`, one entry per `visual`: `all` and each mode's `say` are the line under the scene, `dial` is the slider. The figures beside the slider are worked out in `READ` in `js/cards.js`. The box's overlap is real geometry (its box is measured from the car); the voiceover dial shows the visitor's own score, never the project's.
- **A new scene** becomes playable with a `player` in `js/scenes.js`, a `hit` list (which parts can be held) and an entry in `work.play`. Without them the card still shows its scene and details.
- **Moving between cards:** the glass control that floats at their right side (an arrow at each end, one mark per project; on phones the arrows and a count, and it travels along with the card), the arrow keys, a swipe on the words, a sideways trackpad swipe, or a press on the card at the edge. It does not move by itself. Only the card in front is drawn and can be used.
- **Without 3D** the cards show the flat drawings and the same details, with no controls.

## Technical stack and skill logos (home page and skills page)

The skill groups in `skills.groups` show as tabs with their counts (the home page opens `skills.home.tab` first; arrow keys move between tabs). Each skill is a tile with a mark, set in `skills.icons` by the skill's name:

- a logo slug, such as `"python"`: the file `assets/icons/python.svg` on a white tile, like the company logos. The logos come from Devicon (MIT) and Simple Icons (CC0); the Microsoft mark is drawn in the file.
- `"lt:En"`: a lettermark tile, for skills with no logo (the languages).
- `"ic:tag"`: a line icon from the `IC` set in `js/main.js`, for skills that are not tools.

A skill with no entry gets its group's `icon`. A name may leave out its level or the note in brackets (`"Bengali"` covers `"Bengali: Native"`).

**Suites (`skills.suites`):** Microsoft Office Suite and Google Workspace lead the Tools tab, each with its apps as small icons under its name (Word, Excel, PowerPoint, Outlook; Docs, Sheets, Slides, Drive). Each app is `[file in assets/icons/, name]`. The Office app icons come from VS Code Icons (MIT), Docs, Sheets and Slides from Simple Icons (CC0, in their brand colours) and Drive from SVG Logos (CC0).

## Certifications (home page and certifications page)

Every certificate is an entry in `certs.items`: `title`, `issuer`, `issued`, `length` (as the certificate gives it), `about`, `skills` (or other tasks, with `skillsLabel`) and `url`, the credential's own page (the LinkedIn Learning certificates link to `linkedin.com/learning/certificates/<certificate ID>`; "View credential" is hidden while it is empty). The certifications page shows them all, in order. The home page shows the first `certs.home.count` (4) and a **Show all certifications** button that opens the rest in place. Choosing a certificate, on either page, shows its details and its own card, one at a time; choosing another replaces it. The card is drawn from the entry's words and marks (`S.certs` in `js/scenes.js`, `certCardH` in `js/main.js` without 3D). The story page's archive takes the same first four.

The marks beside each certificate are set per issuer in `certs.issuers`, the same way as skill logos; a file with its own extension (`"disasterready.png"`) is used as it is. UNICEF and BCG are from Wikimedia Commons, Forage's gem from its own logo and DisasterReady's mark from its site icon.
## Scroll motion (home page)

Home sections move with the scroll. The code is `js/motion.js`, loaded on the home page only, after `js/main.js`. `main.js` builds every section from `js/content.js`; `motion.js` only moves what is there, so none of the sections has a list of its own. Every state is worked out from the scroll position, so scrolling back up gives back each earlier state exactly. A section is set up the first time it comes near the screen, and nothing runs off screen. With reduced motion every section is shown finished and still.

- **How I keep quality high (`process.steps`, `process.layers`):** the section holds the screen for three screen heights (2.2 below 900 px) while one labeled item comes apart into its layers, one per step. The data layer, at the bottom, is the drawing of the first project in `work.categories`; the five steps lie over it as see-through layers, step I on top, so the stack comes apart from the top down and the steps read in order: I at the top left, II at the top right, then left and right in turn down to V. `layers` holds the hint, the data label, the three report rows, the screen-reader description and the note. Below 900 px a caption card shows the current step; with reduced motion the layers are shown apart with the list of steps beside them.
- **The numerals and arrows** under the quality stack scroll to the place where that step has just opened (`process.layers.step`, `prev`, `next` are their names for screen readers).
- **Contact:** the heading arrives at 1.4 times its size and settles as the card comes up.

## Feel

The motion and materials follow Apple's fluid-interface rules (the `apple-design` skill). Buttons, chips, tabs and cards answer on the press (they scale down at once). The carousel moves on a spring that keeps the finger's speed. The tab pill slides on a critically damped spring curve (`--spring` in `css/style.css`). The bar is a translucent material with a soft fade under it instead of a hard line, and on phones the menu is a sheet that grows from the menu button over a dimmed page (tap the dimmed page to close it). The theme switch is a cross-fade. With reduced motion only cross-fades remain; with reduced transparency every glass surface is solid; with more contrast the lines and secondary text are stronger. The rules are in section 10 of `css/style.css`.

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
- **Archive:** the three close-ups of each project (`closeups`), one card for each of the first four certifications in `certs` (`certs.home.count`), and the three big figures from `hero.facts` (the value `"projects"` counts the projects).
- **Frame labels:** the titles in `process.steps`. **Tags on the data:** `story.labels`.
- **Words:** the `story` block (headings, the chapter names on the rail in `chapters`, "Skip the story", the screen-reader description `describe`, the note under the last scene).

Reduced motion shows one still frame for each scene and cross-fades them as you scroll. Without WebGL, with data saver or if the 3D fails for any reason, the page shows a drawn (SVG) still robot in three poses instead; the words, the chapter rail and every link work the same either way. On a slow device the 3D lowers its own quality (first the glow, then the shadows, then the sharpness).

## Security headers

`vercel.json` tells browsers to run only this site's own scripts and not to show the site inside other sites. Two things to know:

- The two short inline scripts in the HTML files are allowed by fingerprint. If you edit one, the browser console prints a new `sha256-...` value: replace the old one in `vercel.json`.
- Analytics, a form service or an embedded video will be blocked until its address is added to `Content-Security-Policy` there.

**A job across several years:** in `js/content.js`, add `years: ["2025", "2026"]` to a role and it stands on each of those bars in the chart of years.

## A real robot model (later)

The robot is built in code, in one function: `makeRobot()` in `js/story.js`. Nothing else in the file knows how it looks, so a real model can replace that one function. It must return the same object:

- `group`: a `THREE.Group` standing on the floor at the origin, about 1.2 units tall, facing +z.
- `update(s, t)`: called every frame with the pose in plain numbers: position `s.x`, `s.z`, turn `s.yaw`; `s.sit` (1 sitting, 0 standing), `s.walk` (0 to 1) and `s.phase` (the walk cycle in radians); `s.lean`, `s.wave`, `s.headYaw`, `s.headPitch`, `s.headRoll`; the eye colour `s.eye` with `s.eyeK`, `s.eyeA`; the antenna tip colour `s.tip`, `s.tipK`; the chest icon and check opacity `s.icon`, `s.check`; one brightness per process step `s.pips[]`. `t` is the time in seconds.
- `setIcon(map, colour)` and `setCheck(map)`: change the picture on the chest screen; `iconMat` is that picture's material.
- `parts` (the meshes that should cast shadows), `head` (the head's group) and `npips` (how many step lights the chest has).

A model in the glTF format would go in as a script, `assets/robot-model.js`, that holds it as text (like `assets/lanyard-photo.js` holds the portrait), and its animation clips would be driven by `s.walk`, `s.sit` and `s.wave`. The three.js copy in `js/lanyard.js` has no glTF loader, so that loader has to be added with it.
