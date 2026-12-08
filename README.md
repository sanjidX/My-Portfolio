# Portfolio — Md. Sanjid Jaman Himel

Plain HTML, CSS and JavaScript. No build step.

- Open `index.html` to view it locally.
- All text lives in `js/content.js`. Edit only that file to add projects, skills or jobs.
- Company logos live in `assets/logos/`. To add one, put the image there and add an entry to `orgs` in `js/content.js`, keyed by the exact company name used in projects and roles.
- Your portrait is `assets/profile-480/800/1024` (.jpg and .webp). To change it, replace those six files with new ones of the same names; set `photo: null` in `js/content.js` to hide it.
- Add your GitHub link in `js/content.js` under `contact.github`.
- Colours, fonts, spacing and corner radii are variables at the top of `css/style.css`: the dark theme first, the light theme below it. Change them there and every page follows.
- Link previews: once the site is live, change `assets/og-image.jpg` in the `og:image` meta tag of each page to the full web address of that image.

## AI data factory (home page)

The section "AI is only as good as its data" shows a 3D machine that turns raw files into an AI, once with good data and once with bad. It reads everything from `js/content.js`, so it follows your projects:

- **Cards on the belt**: every project in `work` that has a `factory` entry (up to 12). The belt spacing adapts to the number of cards.
- **Check lights at station 2**: one per step in `process.steps`.
- **Plate engraving**: `hero.facts` (a value of `"projects"` becomes the number of projects).
- **All words**, also those painted inside the 3D scene: the `factory` block.

To put a project on the belt, add a `factory` line to it in `js/content.js`:

```js
factory: { art: "road", good: "harsh braking", bad: "cornering", right: "Harsh braking", wrong: "Cornering" },
```

- `art`: the raw file drawn on the card: `road` (road view), `overlap` (two voices), `chat` (chat bubble), `wave` (clear voice), `noise` (background noise) or `face` (photo tile).
- `good` / `bad`: the label the file gets with good and with bad data.
- `right` / `wrong`: the answer the AI gives after learning from each.

How the flow reads: files move one step at a time through six stops (collect, label, check, learn, test, answer), and each station visibly works on the file in front of it. One file is followed at a time. It is outlined, a chip under it shows its name and label, and the step tracker under the scene says what is happening to it ("Labeling…") with a bar for how long that step takes. Pins over the stations show which ones are busy. With good data, one file per round gets a wrong first label, is caught at the check and sent back to be fixed. With bad data nothing is checked and the mistake reaches the answer. The words for this are `factory.doing`, `factory.following`, `factory.legend` and `factory.scene`.

Remove the `factory` line to take a project off the belt. The 3D scene is `js/factory.js`, which uses the three.js copy inside `js/lanyard.js`. With reduced motion, data saver or no WebGL, a still drawing with the same switch and results panel is shown instead.

The section sits right under the hero. Its Good/Bad data switch also recolours the top of the page: mint with good data, coral with bad. The ID card band takes `profile.lanyard.band.colors` with good data and `band.badColors` with bad data; the other colours are `--dq` / `--dq2` at the top of `css/style.css`.
