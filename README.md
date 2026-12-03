# Portfolio — Md. Sanjid Jaman Himel

Plain HTML, CSS and JavaScript. No build step.

- Open `index.html` to view it locally.
- All text lives in `js/content.js`. Edit only that file to add projects, skills or jobs.
- Company logos live in `assets/logos/`. To add one, put the image there and add an entry to `orgs` in `js/content.js`, keyed by the exact company name used in projects and roles.
- Your portrait is `assets/profile-480/800/1024` (.jpg and .webp). To change it, replace those six files with new ones of the same names; set `photo: null` in `js/content.js` to hide it.
- Add your GitHub link in `js/content.js` under `contact.github`.
- Colours, fonts, spacing and corner radii are variables at the top of `css/style.css`: the dark theme first, the light theme below it. Change them there and every page follows.
- Link previews: once the site is live, change `assets/og-image.jpg` in the `og:image` meta tag of each page to the full web address of that image.
