/* ALL site content lives here.
   To add a project: add it to a field's "items" (pick a visual: video, transcript, noise, voice, moderation, context, dataset).
   Project pages use: brief, steps ("How I worked"), edges (optional list), insight (optional highlighted note), metrics, tags.
   Company logos: add the image to assets/logos/ and an entry to "orgs" below, keyed by the exact org name used in projects and roles. */
window.PORTFOLIO = {
  profile: {
    name: "Md. Sanjid Jaman Himel",
    short: "Sanjid",
    title: "Data Annotation Analyst | Annotation QA | Computer Vision Training Data",
    roles: ["Data Annotation Analyst", "AI Trainer", "Quality Assurance Specialist", "Professional Bengali Linguist (EN↔BN)"],
    tagline: "Accurate, consistent data work across video, audio, text and images, delivered to guideline and on deadline.",
    location: "Dhaka, Bangladesh",
    /* Portrait: to change it, replace assets/profile-480, -800 and -1024 (.jpg and .webp) with new files of the same names. Set photo to null to hide it everywhere.
       It appears once on the site: on the 3D ID card in the hero, or in a framed card when the 3D card cannot run. About and Contact have no portrait. */
    photo: { base: "assets/profile", sizes: [480, 800, 1024], alt: "Black-and-white portrait of Md. Sanjid Jaman Himel in a dark suit and tie", position: "50% 16%" },
    /* Hero: a 3D ID card on a lanyard (js/lanyard.js), drawn from the text below once the fonts load. Visitors can drag it or flip it.
       With reduced motion, data saver, no WebGL or any error, the framed portrait takes its place. Set enabled to false to always show the framed portrait.
       The card photo is assets/lanyard-photo.js (assets/profile-800.jpg as a data URL); replace it when the portrait changes.
       If you change size or strapLength, also change the dashed placeholder (.ly-ph) in css/style.css to match. */
    lanyard: {
      enabled: true,
      alt: "3D ID card on a lanyard. Front: black-and-white portrait of Md. Sanjid Jaman Himel in a dark suit and tie, with the name Md. Sanjid Jaman Himel and the title Data Annotation Analyst. Back: Sanjid., sanjidjamanhimel@gmail.com and linkedin.com/in/sanjidjamanhimel.",
      hint: "Drag me or click to flip",
      flipLabel: "Flip card",
      front: { name: "Md. Sanjid Jaman Himel", title: "Data Annotation Analyst" },
      back: { wordmark: "Sanjid.", rows: [{ k: "Email", v: "sanjidjamanhimel@gmail.com" }, { k: "LinkedIn", v: "linkedin.com/in/sanjidjamanhimel" }] },
      band: { text: "Sanjid.", colors: ["#6fe3a9", "#53d0c4"] },
      settings: { orientation: "portrait", cardColor: "#0b0d1c", finish: "glossy", metal: "silver", cornerRadius: 0.3, size: 0.7, strapLength: 0.25, strapWidth: 0.65, gravity: 1, damping: 0.6, elasticity: 0.4, breeze: 0.25 }
    }
  },
  orgs: {
    "Rooya Bangladesh": { logo: "assets/logos/rooya.png", alt: "Rooya logo", wide: true },
    "Sigma AI": { logo: "assets/logos/sigma-ai.png", alt: "Sigma AI logo" },
    "Innodata": { logo: "assets/logos/innodata.png", alt: "Innodata logo", wide: true },
    "Babel Audio": { logo: "assets/logos/babel-audio.png", alt: "Babel Audio logo" },
    "DataKothon Research Lab": { logo: "assets/logos/datakothon.png", alt: "DataKothon Research Lab logo", short: "DataKothon" },
    "Excelerate": { logo: "assets/logos/excelerate.png", alt: "Excelerate logo", wide: true },
    "Aman Graphics & Designs Limited": { logo: "assets/logos/unifill-group.png", alt: "Unifill Group logo (Aman Graphics & Designs Limited)", wide: true, short: "Aman Graphics & Designs" },
    "United Youth Network (UYN)": { mono: "UYN" }
  },
  /* The menu. "dynamic: projects" lists every project under that item; "more" makes a small menu of its own. cta is the button at the end. */
  nav: [
    { label: "See my work", href: "work.html", dynamic: "projects" },
    { label: "Work Experience", href: "experience.html" },
    { label: "Education", href: "education.html" },
    { label: "Skills", href: "skills.html" },
    { label: "More", more: [
      { label: "Certifications", href: "certifications.html", text: "Microsoft, LinkedIn Learning and DisasterReady" },
      { label: "My story", href: "story.html", text: "A short 3D story of how labeled data teaches AI" }
    ] },
    { label: "Contact me", href: "index.html#contact", cta: true }
  ],
  /* the buttons in the hero: one primary, the others plain */
  ctas: [
    { label: "See my work", href: "#projects", primary: true },
    { label: "Work Experience", href: "experience.html" },
    { label: "Contact me", href: "#contact" }
  ],
  /* the theme button in the menu (light or dark; the site follows the device until a visitor chooses) */
  theme: { toDark: "Switch to dark theme", toLight: "Switch to light theme" },
  /* Home hero: name and location are in profile above; the ID card is profile.lanyard. The bio is about.lead and about.paragraphs.
     badge: the pill over the name. chips: a row of links into the page
     (tab opens that tab of the skills section). glance: the figures under the hero, counted from the content by key
     (projects, roles, certs, languages). openTo: the kinds of work, beside the figures.
     hello is the label over the framed portrait (when it stands in for the card), nameTag the tag on the frame that appears when
     the mouse is over the name. The data strands behind it are set in strands below.
     facts are shown on the story page as its three big figures ("projects" is replaced by the number of projects in work). */
  hero: {
    badge: "Open to remote annotation & AI data work",
    chips: [
      { label: "Sociology graduate", href: "#education" },
      { label: "Data annotation", href: "#projects" },
      { label: "Quality assurance", href: "#process" },
      { label: "Bengali–English linguist", href: "#skills", tab: "languages" }
    ],
    glance: {
      heading: "At a glance",
      items: [
        { key: "projects", label: "Annotation projects", href: "#projects" },
        { key: "roles", label: "Roles", href: "#experience" },
        { key: "certs", label: "Certifications", href: "#credentials" },
        { key: "languages", label: "Languages", href: "#skills", tab: "languages" }
      ]
    },
    openTo: {
      heading: "Open to",
      items: ["Data annotation roles", "Annotation QA roles", "AI trainer work", "Bengali–English linguist work"]
    },
    socials: { linkedin: "LinkedIn", github: "GitHub", email: "Email" },
    hello: "Hi, I'm Sanjid",
    nameTag: "Name",
    facts: [
      { value: "projects", label: "annotation projects" },
      { value: "4", label: "data types: video, audio, text, images" },
      { value: "2", label: "main languages: Bengali and English" }
    ]
  },
  /* The data strands (js/strands.js): glowing data streams behind the top of every page, clear at the top and softer and fainter
     further down. enabled: false turns them off everywhere; remove a page's name from pages to turn them off there (home, work,
     education, experience, skills, certs, story). desktop (1000 px wide and up) and phone: how many strands and how smooth (points).
     fade: floor is the faintest they get (they never vanish); home and pages are how many screen heights it takes to get there;
     workStart is where they start on the work page, so its project wall stays the focus. On the story page they fade out by the end
     of the first scene.
     trail (home only): instead of fanning out at the top, the strands start behind the ID card, run down the whole page behind the
     sections and gather into the email button in Contact. floor is how faint they get while a section fills the screen (between
     sections they come up a little); at the top and at Contact they are at full strength. enabled: false gives home the top fan. */
  /* the ground of every page: a lit surface of soft folds (js/backdrop.js). pages: where it shows (the story page has its own 3D room) */
  backdrop: { enabled: true, pages: ["home", "work", "education", "experience", "skills", "certs"] },
  strands: {
    enabled: true,
    pages: ["home", "work", "education", "experience", "skills", "certs", "story"],
    desktop: { strands: 46, points: 60 },
    phone: { strands: 26, points: 40 },
    fade: { floor: 0.16, home: 2.5, pages: 1.5, workStart: 0.55 },
    trail: { enabled: true, floor: 0.2 }
  },
  /* "Worked with" logos (names as in orgs). Each logo leads to the work done there, worked out automatically: one project opens its
     case study, several open a small menu ("projects", "menu"), no project but a role in experience opens that role ("experience"). */
  clients: { heading: "Worked with", projects: "{n} projects", menu: "Projects with {org}", experience: "Work experience", items: ["Rooya Bangladesh", "Babel Audio", "Sigma AI", "Innodata", "DataKothon Research Lab", "Excelerate", "Aman Graphics & Designs Limited"] },
  /* "How tight is a tight box?" (in the Dashcam case study; js/boxlab.js). A car in a 3D box; the
     visitor sets how much space the box leaves on every side. The scores are worked out in js/boxlab.js from that one value, never written
     here. pass: the overlap that counts as right (0.7 is what the KITTI benchmark asks of cars in 3D: cvlibs.net/datasets/kitti,
     eval_object.php). size: the car's length, width with mirrors and height in metres (an assumption, used only for the centimetres).
     chapters: at is the space on every side (0.25 = 25% of the car's size; below 0 the box cuts into the car). In the texts {three} and
     {flat} are the two scores, {rest} the share that is wrong, {pass} the pass mark. */
  boxlab: {
    inside: { heading: "Try it: how tight is a tight box?", intro: "A demonstration of why box edges matter, not part of the client work." },
    pass: 0.7,
    size: [4.5, 2.1, 1.5],
    start: 0.1,
    chapters: [
      { at: -0.12, label: "Too tight", text: "The box cuts into the car. Bumpers, mirrors and wheels are left out." },
      { at: 0.01, label: "Just right", text: "Every edge touches the car. Mirrors and wheels are in, spare air is out." },
      { at: 0.25, label: "Too loose", text: "Nothing is cut off, but the box is mostly air." }
    ],
    three: "overlap in 3D", flat: "in a flat picture", passes: "Passes", fails: "Fails", mark: "{pass} to pass",
    verdict: {
      exact: "Edge to edge. Nothing cut off and nothing spare.",
      loose: "{rest} of the box is empty space.",
      gap: "{rest} of the box is empty space. In a flat picture the same box would still pass, at {flat}.",
      tight: "{rest} of the exact box is cut off.",
      tightGap: "{rest} of the exact box is cut off. In a flat picture the same box would still pass, at {flat}."
    },
    margin: "Space on every side", outside: "{l} cm front and back, {w} cm left and right, {h} cm top and bottom", cutBy: "Cut in by {l} cm front and back, {w} cm left and right, {h} cm top and bottom", none: "None",
    slider: "Space around the car", value: "{m} on every side: {three} overlap in 3D, {flat} in a flat picture",
    chart: { title: "Overlap with the exact box", three: "3D box", flat: "Flat box", cut: "cuts into the car", loose: "leaves space", m: "Space" },
    pins: ["Your box", "Exact box", ["Cut off", "Empty space"], "Mirror counts"],
    play: "Show me", stop: "Stop",
    describe: "A car on a stand inside a 3D box. A dashed line shows the exact box.",
    note: "Pass mark: the 70% overlap the KITTI benchmark asks of cars in 3D. The car's size (4.5 × 2.1 × 1.5 m with mirrors) is an assumption, and the overlap is worked out from the box, not measured by a model."
  },
  /* the controls under a 3D scene (js/boxlab.js): the box lab and the case studies. drawing: the switch between the studio look and an
     ink drawing; the choice is remembered */
  viewer: { drawing: "Drawing", play: "Play", pause: "Pause", prev: "Previous step", next: "Next step", scrub: "Moment in the scene", at: "{step}, {n} of {total}", whole: "Whole scene", closeup: "Close-up {n}: {name}", steps: "Steps" },
  /* the results (home, after the projects): a tile for each, a chart over the number. The chart is drawn to the scale of value. shape:
     steps (ten steps of 10%), ring (a gauge that closes at 100%), spiral (one step for every hundred) or dots (one dot for every ten).
     piece explains the chart. fact: one more figure from the same project, [what, how much]. every: seconds from one number rolling to
     the next */
  impact: {
    heading: "Results in numbers",
    intro: "Each chart is drawn to scale, from zero up to the result.",
    every: 1.4, /* seconds from one number rolling to the next */
    items: [
      { value: "100%", label: "accuracy on Bengali audio transcription", shape: "steps", piece: "Each step is 10%", fact: ["Formatting compliance", "98–100%"] },
      { value: "100%", label: "guideline adherence across 100+ SoT evaluations", shape: "ring", piece: "Each bead is one evaluation", fact: ["Criteria per recording", "4"] },
      { value: "4,000+", label: "Bengali audio segments transcribed", shape: "spiral", piece: "Each step is 100 segments", fact: ["Extra evaluation tasks", "180"] },
      { value: "3,700+", label: "content items reviewed for toxicity and risk", shape: "dots", piece: "Each dot is 10 items", fact: ["Guideline accuracy", "Near-complete"] }
    ]
  },
  /* the bio in the home hero */
  about: {
    lead: "Bengali–English data annotation and QA specialist for AI training data.",
    paragraphs: [
      "I label, transcribe and review video, audio and text to the guidelines, and self-check every submission before it goes out."
    ]
  },
  work: {
    heading: "Selected projects",
    intro: "Six projects you can play with. Turn each scene, press its parts and move its slider. The full details are on the same card.",
    introFlat: "Six projects, each with its brief, how I worked and the results.", /* where 3D cannot run */
    note: "The scenes and their controls are illustrations; client data is never shown.",
    /* data (per project): the kinds of data it works on, any of "video", "audio", "text" and "image" (more than one is fine).
       The first one gives the project its colour on its card and in the quality stack.
       The home page shows every project as a card in a carousel, in the order written. Each card is a 3D module: the scene, what a
       visitor can do with it (play, below) and all of the project's details in tabs. Its words are in carousel.
       lab: true (optional) shows the box lab (boxlab, below in this file) in the case study.
       closeups (optional) names three close-ups of the visual, used by the work page, the quality stack and the story, each
       with a line taken from the project's "steps.N" (step N, counted from 0), "edges.N" (item N of edges) or "edges" (the whole list).
       label (optional) is the project's caption on the work page cards. */
    carousel: {
      open: "Open the case study",
      current: "Current",
      slide: "{n} of {total}",
      prev: "Previous project",
      next: "Next project",
      choose: "Choose a project",
      label: "Projects",
      tabs: { brief: "Brief", steps: "How I worked", focus: "Focus", results: "Results" },
      facts: { role: "Role", engagement: "Engagement" },
      tools: "Skills and tools"
    },
    /* What a visitor can do with the scene on a project card (js/cards.js), by "visual". modes are the things to choose, in the order the
       scene knows them (player in js/scenes.js); say is the line that shows then, all the line while the scene runs by itself. dial is
       the one slider: read is what stands beside it ({p}, {v} and {n} are worked out in js/cards.js, never written here). A visual that
       is not listed keeps its scene without controls. */
    play: {
      loop: "Play all", whole: "Whole scene", choose: "Show in the scene", hint: "Drag to turn",
      video: {
        all: "The car drives, brakes and moves on. The event lands on the timeline with its label.",
        modes: [
          { label: "Harsh braking", say: "The brake lights come on and the event is tagged where it happens on the timeline." },
          { label: "Acceleration", say: "The car pulls away. A different event, so a different tag." },
          { label: "Cornering", say: "The car swings across its lane and the box turns with it." },
          { label: "Speed limit", say: "The sign says 40 km/h. The car's speed is held against it: over the limit or within it." }
        ],
        dial: { label: "Fit of the box", min: -0.1, max: 0.25, step: 0.01, read: "{v}% too loose: {p}% overlap", under: "{v}% too tight: {p}% overlap", zero: "Edge to edge: 100% overlap" }
      },
      noise: {
        all: "Speech, noise, speech. Run the pointer over the bars.",
        modes: [
          { label: "Speech only", say: "Speech comes in bursts, with gaps between the words." },
          { label: "Noise only", say: "Noise stays low and level. That is how the two are told apart." }
        ],
        dial: { label: "Background noise", min: 0, max: 1, step: 0.01 }
      },
      transcript: {
        all: "The tape runs, each speaker has a meter, and the transcript prints.",
        modes: [
          { label: "Speaker 1", say: "The first voice, with its speaker label and timestamp." },
          { label: "Speaker 2", say: "The second voice gets its own label." },
          { label: "Overlap", say: "Both meters move at once, so the line is tagged as overlapping speech." },
          { label: "Noise", say: "Nobody speaks here. The line carries a noise tag instead of words." },
          { label: "DTMF", say: "A keypad tone. It is tagged, not transcribed." }
        ],
        dial: { label: "Tape speed", min: 0.25, max: 3, step: 0.25, read: "{v}×" }
      },
      context: {
        all: "The same word, read twice. Drag the magnifier from one message to the other.",
        modes: [
          { label: "Everyday talk", say: "In everyday talk the word only names an animal: neutral." },
          { label: "Said in anger", say: "Aimed at a person in anger, the same word is an insult." }
        ],
        dial: { label: "Magnifier", min: 0, max: 1, step: 0.01 }
      },
      voice: {
        all: "Four criteria, four faders. Take hold of one and score the recording yourself.",
        modes: [
          { label: "Pronunciation", say: "Set your score for pronunciation. The dial shows the mean of all four." },
          { label: "Clarity", say: "Set your score for clarity. The dial shows the mean of all four." },
          { label: "Tone", say: "Set your score for tone. The dial shows the mean of all four." },
          { label: "Audio quality", say: "Set your score for audio quality. The dial shows the mean of all four." }
        ],
        dial: { label: "Score", min: 0, max: 1, step: 0.01, read: "{p}%" }
      },
      dataset: {
        all: "Pictures drop into a composite, faces are masked, and the sheet joins the stack.",
        modes: [
          { label: "Compose", say: "Single pictures fall into place and make one composite sample." },
          { label: "Mask faces", say: "Drag the scan bar over the tray. Every face it passes is masked." },
          { label: "Finished stack", say: "Composed and masked, the sheet goes onto the finished stack." }
        ],
        dial: { label: "Scan bar", min: 0, max: 1, step: 0.01, read: "{n} of {total} faces masked" }
      }
    },
    /* The project visuals in 3D (js/scenes.js): one scene per kind of "visual". describe is what a screen reader says for each
       (a kind that is not listed keeps its flat drawing); the rest are the words on the objects. word is the Bengali word shown in
       both speech bubbles. criteria, score and weekly repeat facts from the projects below, so change them there too. */
    scenes: {
      hint: "Drag to look around",
      describe: {
        video: "3D illustration: a car brakes on a road inside a labeled box, filmed by a dashcam, with the event marked on a timeline. It passes a 40 km/h speed limit sign and its speed is checked against it",
        noise: "3D illustration: headphones around a recording drawn as bars, with speech and noise tagged",
        transcript: "3D illustration: a tape recorder with a meter for each speaker prints a transcript with speaker labels and timestamps",
        context: "3D illustration: the same Bengali word in two speech bubbles, neutral in everyday talk and an insult when said in anger",
        voice: "3D illustration: a studio microphone next to four faders, one for each criterion, and a guideline adherence dial",
        dataset: "3D illustration: picture tiles assembled into a composite, with faces masked, next to a stack of finished samples"
      },
      brake: "harsh braking", accel: "acceleration", corner: "cornering", driver: "driver cam",
      /* the speed limit sign and the label it leads to (the sign's number is an example) */
      limit: "40", unit: "km/h", within: "within limit", over: "over limit", speeding: "speeding",
      speech: "speech", noise: "noise",
      s1: "speaker 1", s2: "speaker 2", overlap: "overlap", noiseTag: "[noise]", dtmf: "DTMF tone",
      everyday: "Everyday talk", anger: "Said in anger", word: "গরু", neutral: "neutral", insult: "insult",
      criteria: ["Pronunciation", "Clarity", "Tone", "Audio quality"], score: "100%", scoreOf: "guideline\nadherence", yours: "your score",
      weekly: "1,000+ a week",
      /* the steps of each scene on the case study's time line, in order (when each one starts is in js/scenes.js, steps) */
      steps: {
        video: ["Driving", "Harsh braking", "Moving on"],
        noise: ["Speech", "Noise", "Speech again"],
        transcript: ["Speaker 1", "Speaker 2"],
        context: ["Everyday talk", "Said in anger", "Compare again"],
        voice: ["Pronunciation", "Clarity", "Tone", "Audio quality", "Result"],
        dataset: ["Compose", "Mask faces", "Add to the stack"]
      }
    },
    /* words used by the quick look on the work page */
    showcase: {
      results: "Results",
      role: "Role",
      closeup: "Close-up",
      live: "Project {n} of {total}: {title}"
    },
    /* Work page wall (top of work.html and of field links such as work.html#annotation; project links open their case study directly):
       data points line up into the project cards as you scroll, and a card opens a quick look. The cards, the tags on the points
       (the closeups names) and the quick look come from the projects below. A field with fewer than four projects shows no wall.
       home is the button under the project showcase on the home page. {title} is replaced by the project title. */
    wall: {
      hint: "Scroll to line up the data. Click a card for a quick look.",
      skip: "Skip to the projects",
      all: "All projects",
      card: "Quick look: {title}",
      open: "View details",
      close: "Close",
      prev: "Previous project",
      next: "Next project",
      home: "See all my work"
    },
    categories: [
      {
        id: "annotation", label: "Data Annotation", tagline: "Video, audio and text data, annotated and quality-checked against the guidelines.",
        items: [
          { visual: "video", id: "dashcam", title: "Dashcam Video Event Tagging", org: "Rooya Bangladesh", period: "Sep 2026 – Present", type: "Video annotation",
            label: "Dashcam video", word: "VIDEO",
            closeups: [{ name: "road view", from: "steps.1" }, { name: "driver cam", from: "steps.3" }, { name: "event timeline", from: "steps.2" }],
            role: "Data Annotation Analyst", engagement: "Full-time", badge: "Current · Full-time",
            summary: "My current full-time role: annotating dashcam footage of moving vehicles within an AI Operations team.",
            brief: "Dashcams record moving vehicles from the road and from inside the cabin, and an AI system captures driving events from that footage. As part of Rooya's AI Operations team, I review the footage and make sure every captured event is labeled correctly and linked to the right driver.",
            steps: [
              "Review each clip from both the road-view and the driver-facing camera.",
              "Compare what is visible on the road and in the cabin with the AI-captured output.",
              "Tag safety-critical driving events such as harsh braking, acceleration and cornering.",
              "Assign the correct driver to each captured event, so every record stays accurate and attributable.",
              "Read the speed limit sign (km/h) as the car moves and label whether the driver keeps to the limit or breaks it.",
              "Apply the same annotation rules consistently across every clip."
            ],
            edges: { title: "What I check on every event", list: ["Does the captured event match the footage?", "Is the event type labeled correctly?", "Is it linked to the right driver?", "Is the driver within the speed limit on the sign?"] },
            lab: true,
            metrics: [{ v: "Current", l: "full-time role" }, { v: "2", l: "camera views per clip" }],
            data: ["video"],
            tags: ["Video annotation", "Driver behavior analysis", "Event tagging", "AI output review"] },
          { visual: "noise", id: "noise-tagging", title: "Speech & Noise Tagging", org: "Babel Audio", period: "Jul 2026 – Present", type: "Audio annotation",
            label: "Noise tagging", word: "SOUND",
            closeups: [{ name: "speech", from: "steps.0" }, { name: "noise", from: "steps.1" }, { name: "transcript lines", from: "steps.2" }],
            role: "Audio Annotator", engagement: "Part-time · Remote",
            summary: "Ongoing part-time audio annotation for AI training data: speech tagging, noise tagging and transcription.",
            brief: "Clean training data starts with knowing exactly what is in each recording. For Babel Audio I annotate audio for AI training data, separating speech from noise and transcribing what is said, using structured labeling conventions.",
            steps: [
              "Tag the parts of each recording that contain speech.",
              "Tag background noise separately from speech.",
              "Transcribe the speech.",
              "Apply the project's structured labeling conventions consistently across all audio."
            ],
            metrics: [{ v: "Ongoing", l: "since Jul 2026" }],
            data: ["audio"],
            tags: ["Speech tagging", "Noise tagging", "Transcription"] },
          { visual: "transcript", id: "transcription", title: "Bengali Speech & Audio Transcription", org: "Sigma AI", period: "Feb 2026 – Jun 2026", type: "Audio annotation",
            label: "Bengali transcription", word: "SPEECH",
            closeups: [{ name: "speaker labels", from: "steps.1" }, { name: "overlapping speech", from: "edges.1" }, { name: "noise tag", from: "edges.2" }],
            role: "AI Data Annotator (Speech & Audio)", engagement: "Contract · Remote",
            summary: "Contract transcription of high-volume Bengali audio for AI training data.",
            brief: "Speech models learn from transcripts, so every word, speaker label and timestamp has to be right. On Sigma AI's Bengali language project I turned high-volume audio into accurate, well-formatted, submission-ready text.",
            steps: [
              "Transcribed each Bengali audio segment, strictly following the project guidelines.",
              "Labeled speakers using the project's speaker-label conventions and added timestamps.",
              "Applied punctuation and tagging standards, including DTMF tones.",
              "Met daily productivity and quality benchmarks on large-scale audio.",
              "Delivered submission-ready transcripts within deadlines."
            ],
            edges: { title: "Edge cases I handled", list: ["Difficult utterances", "Overlapping speech", "Background noise", "Non-verbal cues"] },
            insight: { title: "Extra assignment", text: "Took on a supplementary audio dimension evaluation: rating audio against a structured evaluation framework across a 180-task batch, with a 40-tasks-per-hour throughput target." },
            metrics: [{ v: "4,000+", l: "segments" }, { v: "100%", l: "accuracy" }, { v: "98–100%", l: "formatting compliance" }, { v: "180", l: "evaluation tasks" }],
            data: ["audio"],
            tags: ["Transcription", "Bengali", "Speaker labeling", "Timestamps", "Edge cases"] },
          { visual: "context", id: "toxicity", title: "Toxicity & Hate Speech Evaluation", org: "Innodata", period: "Dec 2025 – Jan 2026", type: "Content moderation",
            label: "Toxicity review", word: "CONTEXT",
            closeups: [{ name: "everyday talk", from: "steps.0" }, { name: "said in anger", from: "steps.1" }, { name: "final labels", from: "steps.2" }],
            role: "Content Specialist", engagement: "Part-time · Remote",
            summary: "Reviewed high-volume Bengali text for toxicity and risk, reading every item in its cultural context.",
            brief: "Harmful content is rarely just a list of bad words. On this Bengali-language project I evaluated high-volume text for hate speech, harassment and sensitive content, following Source of Truth (SoT) guidelines and judging each item in its full conversational and cultural context.",
            insight: { title: "Why cultural context matters", text: "In Bangladesh, a word that looks harmless on its own, such as an animal name, can be used in an angry exchange to insult the person it is aimed at. I broke down that context for every item: who the words were aimed at, the tone of the conversation and what the word really meant there. That is how I separated a neutral mention from targeted abuse." },
            steps: [
              "Read each item within the whole conversation, not word by word.",
              "Applied Bangladeshi cultural context to separate neutral wording from targeted insults.",
              "Classified items across risk categories, including hate speech, PII and medical misinformation, using SoT guidelines.",
              "Self-reviewed and self-QA'd every decision before submitting feedback.",
              "Tracked average handling time, task volume and completion rates in spreadsheets."
            ],
            metrics: [{ v: "3,700+", l: "items reviewed" }, { v: "Near-complete", l: "accuracy on SoT guidelines" }],
            data: ["text"],
            tags: ["Toxicity review", "Hate speech", "Cultural context", "PII identification", "Self-QA"] },
          { visual: "voice", id: "voiceover", title: "Bengali Voiceover Evaluation", org: "Innodata", period: "Jan 2026", type: "Audio quality evaluation",
            label: "Voiceover evaluation", word: "VOICE",
            closeups: [{ name: "criteria list", from: "edges" }, { name: "one criterion", from: "edges.0" }, { name: "guideline adherence", from: "steps.3" }],
            role: "Voiceover Evaluator", engagement: "Part-time · Remote",
            summary: "Evaluated Bengali voiceovers against reference materials on the Data Compute platform.",
            brief: "Voice data is only as good as its delivery. I evaluated Bengali voiceover recordings against reference materials on the Data Compute platform, scoring each one against standardized quality benchmarks.",
            steps: [
              "Completed training-led evaluation tasks before moving on to full-scale assignments.",
              "Compared each recording with its reference material.",
              "Scored every recording on the four criteria below.",
              "Applied Source of Truth (SoT) guidelines and standardized quality benchmarks.",
              "Followed structured feedback and review protocols across multiple review cycles."
            ],
            edges: { title: "What I assessed", list: ["Pronunciation", "Clarity", "Tone", "Overall audio quality"] },
            metrics: [{ v: "100+", l: "recordings" }, { v: "100%", l: "guideline adherence" }],
            data: ["audio"],
            tags: ["Audio QA", "SoT guidelines", "Data Compute", "Reference-based evaluation"] },
          { visual: "dataset", id: "image-datasets", title: "Image Dataset Preparation", org: "DataKothon Research Lab", period: "May 2024 – Aug 2025", type: "Computer vision data",
            label: "Image datasets", word: "IMAGES",
            closeups: [{ name: "composite tiles", from: "steps.0" }, { name: "masked areas", from: "steps.2" }, { name: "weekly output", from: "steps.1" }],
            role: "Research Intern", engagement: "Internship · Remote",
            summary: "Python tooling to prepare and protect image datasets for research.",
            brief: "Research teams need large, well-structured image datasets, and those datasets have to protect people's privacy. As a Research Intern I built Python scripts that produced composite image samples at scale and applied data-masking protocols to reduce re-identification risk.",
            steps: [
              "Engineered automated image-composition scripts in Python with Pillow and OpenCV.",
              "Assembled 1,000+ composite image dataset samples every week.",
              "Applied data-masking protocols across three datasets with Pandas and NumPy.",
              "Kept the work in line with data privacy KPIs.",
              "Authored 4 methodology blueprints with peer-validated theoretical frameworks."
            ],
            metrics: [{ v: "1,000+", l: "samples / week" }, { v: "30%", l: "faster prep" }, { v: "40%", l: "lower re-ID risk" }, { v: "3", l: "datasets masked" }],
            data: ["image"],
            tags: ["Python", "OpenCV", "Pillow", "Pandas", "Data privacy"] }
        ]
      }
      /* Data Analysis and ML & AI fields are hidden until projects exist. To bring one back, add after the object above:
         , { id: "analysis", label: "Data Analysis", tagline: "...", items: [ ...projects ] } */
    ]
  },
  focus: {
    /* the kinds of data I work with (named by their icon in each project's data field) */
    items: [
      { icon: "video", title: "Video", text: "Dashcam footage: safety-critical event tagging and driver behavior analysis." },
      { icon: "audio", title: "Audio", text: "Bengali transcription, speaker labels, noise and nonverbal tagging, voiceover quality checks." },
      { icon: "text", title: "Text", text: "Toxicity, hate speech, PII and sensitive-content review with cultural context." },
      { icon: "image", title: "Images", text: "Dataset preparation and masking with Python (OpenCV, Pillow)." },
      { icon: "qa", title: "Quality", text: "Guideline adherence, edge-case handling, self-QA, validation and productivity tracking." }
    ]
  },
  process: {
    heading: "How I keep quality high",
    steps: [
      { title: "Study the guidelines", text: "Read the Source of Truth (SoT) rules before the first task." },
      { title: "Annotate consistently", text: "Apply the same rules to every clip, segment and item." },
      { title: "Work the edge cases", text: "Handle difficult utterances, overlapping speech, noise and sensitive content with care." },
      { title: "Self-QA", text: "Review my own work before it is submitted." },
      { title: "Track and report", text: "Monitor volume, handling time and quality, and give accurate feedback." }
    ],
    /* "How I keep quality high" on the home page: one labeled item taken apart into its layers as you scroll. Each step above is one
       layer with a numbered callout. The data layer is the drawing of the first project in work, with its three close-up areas. */
    layers: {
      hint: "Scroll to take it apart",
      data: "The data",
      report: ["Volume", "Handling time", "Quality"],
      step: "Step {n}: {title}", prev: "Previous step", next: "Next step",
      describe: "Illustration: one labeled item taken apart into its layers: the guidelines, the data, the annotation boxes, an edge-case flag, self-QA ticks and a report card.",
      note: "Illustrative visual"
    }
  },
  /* home: the Education section (degree cards and a summary of the rest). logo: the school's crest (a PNG with a transparent
     background, in assets/logos/), standing on the degree's card and in the timeline on the education page; a degree with no logo
     shows a tile with its short letters instead. The first degree's short also goes into the line under the name in the hero. */
  education: {
    heading: "Education",
    tagline: "My degree and schooling, plus the academic research that shaped how I work with data.",
    home: { heading: "Degrees and schooling", more: "Full details", projects: "Academic projects", activities: "Activities" },
    degrees: [
      { name: "BSS in Sociology", short: "BUP", logo: "assets/logos/bup.png", org: "Bangladesh University of Professionals (BUP), Mirpur, Dhaka", period: "2025", note: "Thesis on AI integration in education." },
      { name: "Higher Secondary Certificate (Science)", short: "CPSC", logo: "assets/logos/cpsc.png", org: "Cantonment Public School & College, Mymensingh", period: "2020", grade: "GPA 5.00 / 5.00" },
      /* detailsOnly: true keeps a degree off the home page's Education cards (here: no crest yet) but still lists it on the
         education page's timeline. Delete the flag to show it on the home page too. */
      { name: "Secondary School Certificate (Science)", short: "IASC", detailsOnly: true, org: "Islami Academy School & College, Trishal, Mymensingh", period: "2018", grade: "GPA 5.00 / 5.00" }
    ],
    projectsHeading: "Academic projects",
    projects: [
      { title: "Field Study on Fishermen’s Livelihood & Migration Dynamics", org: "BUP · Cox’s Bazar", period: "2025",
        summary: "Designed a 25-item survey and interview guides, then surveyed 35 households and held 32 interviews.",
        highlights: ["Reached an 85% survey response rate.", "Produced 6 dashboards and a 15-page policy report."],
        tags: ["SPSS", "NVivo", "Survey design", "Field research"] },
      { title: "Male Engagement in Maternal Health in Rural Bangladesh", org: "BARD · Comilla", period: "2024",
        summary: "Led a 5-member team collecting 20+ hours of qualitative data through focus group discussions and interviews.",
        highlights: ["Analyzed 40+ transcripts in NVivo and uncovered three core barriers.", "Authored a policy brief and six dashboards, rated 4.7/5 by BARD."],
        tags: ["NVivo", "Qualitative research", "Team leadership"] }
    ],
    activitiesHeading: "Activities",
    activities: [{ title: "BUP Cultural Forum", role: "Executive Member" }]
  },
  /* home: the Experience section shows the first "count" roles below, with a link to the full page.
     The 3D chart has one bar per year; a role stands on the year it started, or on its own "year" where one is given. chart: the
     words of the list that opens over a bar ({year} is filled in) */
  experience: {
    heading: "Work Experience",
    tagline: "My full-time role and earlier work in data validation, research and operations, newest first.",
    home: { heading: "Data, quality and operations roles", count: 3, more: "Full history" },
    chart: { label: "Experience in {year}", more: "See full details" },
    note: "My annotation contract work with Babel Audio, Sigma AI and Innodata is shown as projects in",
    noteLink: { label: "See my work", href: "work.html" },
    filters: [{ id: "all", label: "All roles" }, { id: "ai", label: "AI & Annotation" }, { id: "data", label: "Data & QA" }, { id: "ops", label: "Operations" }],
    items: [
      { group: "ai", current: true, role: "Data Annotation Analyst", org: "Rooya Bangladesh", place: "Full-time · Bangladesh", period: "Sep 2026 – Present",
        points: ["Annotate dashcam footage of moving vehicles, tagging safety-critical events (harsh braking, acceleration, cornering) within an AI Operations team.", "Review road-view and driver-facing footage and analyze how each AI-captured event relates to what is visible.", "Check the vehicle's speed against the speed limit sign (km/h) and label whether the driver is violating it.", "Assign the correct driver to captured events to keep records accurate and attributable."],
        tags: ["Video annotation", "Driver behavior analysis", "Event tagging"] },
      { group: "data", role: "Junior Executive", org: "Aman Graphics & Designs Limited", place: "Dhaka, Bangladesh", period: "Sep 2025 – Aug 2026", years: ["2025", "2026"], /* shown on both bars of the chart of years */
        points: ["Performed daily QA and data validation on export-related records for accuracy, legitimacy and compliance in cash incentive claims (Commercial, RMG section).", "Resolved audit observations through targeted data verification, improving submission approval rates.", "Cross-verified multi-source datasets (bank records, internal documents, submissions) across 20+ weekly assignments under strict SOP compliance.", "Worked with 3–5 internal stakeholders to resolve data inconsistencies and reduce rework."],
        tags: ["Data validation", "Compliance", "Auditing", "SOP"] },
      { group: "data", role: "Research Intern", org: "DataKothon Research Lab", place: "Remote", period: "May 2024 – Aug 2025", year: "2025",
        points: ["Wrote Python scripts (Pillow, OpenCV) that assemble 1,000+ composite image dataset samples weekly, speeding visual data preparation by 30%.", "Applied data-masking protocols across three datasets, reducing re-identification risk by 40%.", "Performed exploratory data analysis and visualization in Python and authored 4 methodology blueprints."],
        tags: ["Python", "OpenCV", "Data privacy", "EDA"] },
      { group: "data", role: "Data Analyst Associate (Early Intern)", org: "Excelerate", place: "Remote", period: "Mar 2025 – Apr 2025",
        points: ["Built a PostgreSQL database with 100% data integrity and created 8 Looker Studio dashboards to identify key user trends.", "Overlaid time-series data across 8 dashboards during a 12-week campaign, improving anomaly detection by 25%.", "Earned a 4-star rating for fostering a respectful, inclusive team environment."],
        tags: ["PostgreSQL", "Looker Studio", "ETL"] },
      { group: "ops", role: "Project Management Associate (Early Intern)", org: "Excelerate", place: "Remote", period: "Mar 2025 – Apr 2025",
        points: ["Managed a Jira Kanban framework for a 5-member team across 20+ tasks.", "Directed scheduling across three international teams and wrote guidelines in Jira and Confluence, reducing turnaround time by 22% for 50+ deliverables."],
        tags: ["Jira", "Confluence", "Kanban"] },
      { group: "ops", role: "Program & Operations Associate", org: "United Youth Network (UYN)", place: "Dhaka, Bangladesh · Part-time", period: "Jan 2023 – Feb 2025",
        points: ["Reviewed 50–80 participant records per cycle for eligibility compliance.", "Maintained auditable Excel records for 100+ beneficiaries, including distribution lists, consent forms and monitoring logs."],
        tags: ["Excel", "Data verification", "Documentation"] }
    ]
  },
  /* Skills: the skills page and the home section (one tab per group; home.tab is the tab that opens first).
     Every skill shows a small tile. icons says which, by skill name (a level after ":" or a note in brackets can be left off):
       "python"   a logo, the file assets/icons/python.svg (logos sit on a white tile, like the company logos)
       "ic:chart" a line icon drawn by js/main.js (the names are listed in SKILL_ICONS there)
       "lt:En"    a lettermark, for a skill with no logo of its own (the languages)
     A skill not listed takes its group's icon. To add a logo: put the SVG in assets/icons/ and add the name here.
     suites: a tool made of several apps (Microsoft Office, Google Workspace) shows its apps as small icons under its name:
     [file in assets/icons/, app name]. */
  skills: {
    heading: "Skills",
    tagline: "Everything in one place, grouped by area.",
    home: { heading: "Tools, platforms and skills", tab: "tools", more: "All skills", label: "Skill groups", hint: "Pull a cube off and let it go" },
    icons: {
      "Data Annotation": "ic:bbox", "Video Annotation": "ic:video", "Dashcam Event Tagging": "ic:car", "Driver Behavior Analysis": "ic:wheel",
      "Audio Transcription": "ic:mic", "Speech & Noise Tagging": "ic:audio", "Voiceover / Audio Quality Evaluation": "ic:headphones",
      "Content Moderation": "ic:shield", "Toxicity & Hate Speech Review": "ic:alert", "PII Identification": "ic:id", "Image Dataset Preparation": "ic:image",
      "Object & Content Tagging": "ic:tag", "Data Labeling": "ic:tag", "Reference-Based Quality Evaluation": "ic:compare", "Bengali–English Annotation": "ic:translate",
      "Quality Assurance": "ic:qa", "Annotation Quality Assurance": "ic:seal", "Quality Control": "ic:sliders", "Data Validation": "ic:check",
      "Data Maintenance": "ic:db", "Guideline Adherence": "ic:book", "Edge-Case Handling": "ic:alert", "Inter-Annotator Consistency": "ic:users",
      "Discrepancy & Root-Cause Analysis": "ic:search", "Compliance Review": "ic:shield", "Self-QA": "ic:check", "Auditing": "ic:clipboard",
      "Productivity / AHT Tracking": "ic:clock",
      "Microsoft Office Suite": "microsoft", "Google Workspace": "google", "Python": "python", "Pandas": "pandas",
      "NumPy": "numpy", "Matplotlib": "matplotlib", "Seaborn": "seaborn", "SQL": "ic:db", "PostgreSQL": "postgresql", "Google Looker Studio": "looker",
      "SPSS": "spss", "Jira": "jira", "Canva": "canva",
      "Analytical Skills": "ic:chart", "Data Visualization": "ic:pie", "Exploratory Data Analysis": "ic:scatter", "ETL": "ic:flow", "Data Management": "ic:db",
      "Data Masking & Privacy Protocols": "ic:lock", "Research Methods": "ic:book", "Survey & Questionnaire Design": "ic:clipboard", "Artificial Intelligence (AI)": "ic:sparkle",
      "Independent Remote Work": "ic:globe", "Cross-Functional Collaboration": "ic:users", "Adaptability": "ic:refresh", "Multitasking": "ic:layers",
      "Project Management": "ic:kanban", "Documentation & Reporting": "ic:doc", "Presentation Skills": "ic:present", "Public Speaking": "ic:mic", "Fast Typing": "ic:keyboard",
      "Bengali": "lt:বা", "English": "lt:En", "Hindi": "lt:हि", "Urdu": "lt:اُ"
    },
    suites: {
      "Microsoft Office Suite": [["word", "Word"], ["excel", "Excel"], ["powerpoint", "PowerPoint"], ["outlook", "Outlook"]],
      "Google Workspace": [["gdocs", "Docs"], ["gsheets", "Sheets"], ["gslides", "Slides"], ["gdrive", "Drive"]]
    },
    groups: [
      { id: "annotation", label: "Annotation", icon: "ic:tag", list: ["Data Annotation", "Video Annotation", "Dashcam Event Tagging", "Driver Behavior Analysis", "Audio Transcription", "Speech & Noise Tagging", "Voiceover / Audio Quality Evaluation", "Content Moderation", "Toxicity & Hate Speech Review", "PII Identification", "Image Dataset Preparation", "Object & Content Tagging", "Data Labeling", "Reference-Based Quality Evaluation", "Bengali–English Annotation"] },
      { id: "quality", label: "Quality & Review", icon: "ic:qa", list: ["Quality Assurance", "Annotation Quality Assurance", "Quality Control", "Data Validation", "Data Maintenance", "Guideline Adherence (SoT)", "Edge-Case Handling", "Inter-Annotator Consistency", "Discrepancy & Root-Cause Analysis", "Compliance Review", "Self-QA", "Auditing", "Productivity / AHT Tracking"] },
      { id: "tools", label: "Tools & Platforms", icon: "ic:grid", list: ["Microsoft Office Suite", "Google Workspace", "Python", "Pandas", "NumPy", "Matplotlib", "Seaborn", "SQL", "PostgreSQL", "Google Looker Studio", "SPSS", "Jira", "Canva"] },
      { id: "data", label: "Data & Analytics", icon: "ic:chart", list: ["Analytical Skills", "Data Visualization", "Exploratory Data Analysis", "ETL", "Data Management", "Data Masking & Privacy Protocols", "Research Methods", "Survey & Questionnaire Design", "Artificial Intelligence (AI)"] },
      { id: "professional", label: "Professional", icon: "ic:users", list: ["Independent Remote Work", "Cross-Functional Collaboration", "Adaptability", "Multitasking", "Project Management", "Documentation & Reporting", "Presentation Skills", "Public Speaking", "Fast Typing (60 WPM)"] },
      { id: "languages", label: "Languages", icon: "ic:translate", list: ["Bengali: Native", "English: Fluent", "Hindi: Conversational", "Urdu: Conversational"] }
    ]
  },
  /* Certifications: the certifications page shows all of them; the home section shows the first home.count, and its "Show all"
     button opens the rest in place. issuers: the tiles beside each certificate, by issuer name (same kinds as skills.icons: a logo
     file in assets/icons/, "ic:" or "lt:"; a name with its own extension, such as "disasterready.png", is used as it is).
     length: how long the course took, as the certificate gives it. skillsLabel: a heading in place of "Skills covered".
     url: the credential's own page ("View credential"); the button stays hidden while it is empty. */
  certs: {
    heading: "Certifications",
    tagline: "Credentials from Microsoft and LinkedIn Learning, UNICEF, BCG and DisasterReady.",
    home: { heading: "Certifications", intro: "Select a certification to see its details and its card.", more: "Full details", count: 4, showAll: "Show all certifications ({n})", showLess: "Show fewer", close: "Close", show: "Show the card", hide: "Hide the card", open: "View credential", issued: "Issued {date}", skills: "Skills covered" },
    issuers: { "Microsoft & LinkedIn Learning": ["microsoft", "linkedin"], "UNICEF": ["unicef"], "BCG via Forage": ["bcg", "forage"], "DisasterReady": ["disasterready.png"] },
    items: [
      { title: "Career Essentials in Generative AI", issuer: "Microsoft & LinkedIn Learning", issued: "May 2025", length: "5 h 43 min",
        about: "Beginner learning path on how generative AI works, how to write effective prompts, how to use Microsoft Copilot to streamline work, and the ethical risks of these tools.",
        skills: ["Artificial Intelligence (AI)", "Multitasking", "Generative AI", "Prompt Writing", "Microsoft Copilot", "AI Ethics"],
        url: "https://www.linkedin.com/learning/certificates/f7ebb322d321b4fe0b242e2ea8f79a4d77e677f786c0d5646aa6762dd569839e/" },
      { title: "Career Essentials in Data Analysis", issuer: "Microsoft & LinkedIn Learning", issued: "May 2025", length: "9 h 13 min",
        about: "Three-course learning path covering core data analysis concepts, hands-on practice with analytics and visualization tools, and how to produce quality data sets and accurate visualizations.",
        skills: ["Data Analysis", "Data Analytics", "Data Visualization", "Data Quality"],
        url: "https://www.linkedin.com/learning/certificates/1c7415fcbbf25324304f9c2cd792c7a4227f5dd0a3a0530536968922b96f4019/" },
      { title: "Career Essentials in Administrative Assistance", issuer: "Microsoft & LinkedIn Learning", issued: "May 2025", length: "11 h 41 min",
        about: "Learning path on what it takes to succeed as an administrative professional: communication, writing, time management and collaboration with Microsoft 365.",
        skills: ["Business Communications", "Writing Skills", "Time Management", "Microsoft 365"],
        url: "https://www.linkedin.com/learning/certificates/f6f768ec963cf4c48068324d9a0cc680c1e7b7226896491caa52c49d1c972ae1/" },
      { title: "Community Engagement for Behaviour and Social Change in Humanitarian Action", issuer: "UNICEF", issued: "May 2025",
        about: "UNICEF course, taken on its Agora learning platform, on community engagement for behaviour and social change under UNICEF's Core Commitments for Children (CCCs) in humanitarian action.",
        skills: ["Community Engagement", "Social and Behaviour Change", "Humanitarian Action"], url: "" },
      { title: "Career Essentials in Business Analysis", issuer: "Microsoft & LinkedIn Learning", issued: "May 2025", length: "11 h 53 min",
        about: "Learning path on the work of a business analyst: gathering requirements from stakeholders, analysing business needs and supporting projects from start to finish.",
        skills: ["Requirements Gathering", "Project Management", "Business Analysis"],
        url: "https://www.linkedin.com/learning/certificates/5dea50458bc11d6b78e0a05140ca609216a33be7953128a6c8c54de470809390/" },
      { title: "Build Your Generative AI Productivity Skills", issuer: "Microsoft & LinkedIn Learning", issued: "May 2025", length: "4 h 51 min",
        about: "Learning path on using generative AI tools in everyday work to get more done, and on applying AI to business tasks.",
        skills: ["Artificial Intelligence for Business", "AI Productivity", "Generative AI"],
        url: "https://www.linkedin.com/learning/certificates/dfa4b5267a6013444ab0ca4e20168f4a3383961249c129fb09da30f4a61ffd0b/" },
      { title: "Career Essentials in System Administration", issuer: "Microsoft & LinkedIn Learning", issued: "May 2025", length: "5 h 5 min",
        about: "Course on the foundations of system administration: managing systems and networks and keeping them secure.",
        skills: ["System Administration", "Network Administration", "Network Security"],
        url: "https://www.linkedin.com/learning/certificates/78fa72fdf12d1476c40c97d42b2065394f9168876dbc6856bec0639befec22bd/" },
      { title: "Climate & Sustainability Job Simulation", issuer: "BCG via Forage", issued: "May 2025",
        about: "Boston Consulting Group job simulation on Forage: practical tasks taking a client's sustainability work from a baseline to a lasting plan.",
        skillsLabel: "Tasks completed", skills: ["Setting the Baseline", "Context and Benchmarking", "Costs and Benefits", "Adding Value", "Risks and Opportunities", "Making it Stick"], url: "" },
      { title: "Core Humanitarian Essentials", issuer: "DisasterReady", issued: "May 2025", length: "6 h 30 min",
        about: "Course from the Cornerstone OnDemand Foundation's DisasterReady program on the essentials of working in humanitarian response.",
        skills: ["Humanitarian Action"], url: "" },
      { title: "Project Management Essentials Certificate", issuer: "DisasterReady", issued: "Feb 2025",
        about: "Free, assessment-based program aligned to the Project DPro Guide and built for humanitarian and development professionals, covering how to design, plan, implement and close projects.",
        skills: ["Data Management", "Project Management", "Project Design", "Project Planning", "Project Implementation", "Project Closure"], url: "" },
      { title: "MEAL Essentials Certificate", issuer: "DisasterReady", issued: "Feb 2025",
        about: "DisasterReady certificate on monitoring, evaluation, accountability and learning (MEAL) for humanitarian and development programs.",
        skills: ["Monitoring", "Evaluation", "Accountability", "Learning"], url: "" }
    ]
  },
  contact: {
    heading: "Let's work together",
    intro: "Available for remote, contract-based annotation and AI data work.",
    email: "sanjidjamanhimel@gmail.com",
    note: "Dhaka, Bangladesh · GMT+6",
    linkedin: "https://www.linkedin.com/in/sanjidjamanhimel",
    github: "" /* PLACEHOLDER: add your GitHub profile URL here, e.g. "https://github.com/yourname". Hidden while empty. */
  },
  /* The "My story" page (story.html, js/story.js): a scroll-driven 3D story of a plush robot that knows nothing until it learns from
     labeled data. It has no project list of its own: the stations are every project in work that has a "data" field, the archive
     cards are their close-ups and the certifications in certs, the big figures are hero.facts, the labels around the glowing frame
     are process.steps and the tags on the data are labels, below. The contact scene uses contact. Only the words are here.
     chapters names the six scenes on the chapter rail, in order. */
  story: {
    nav: "My story",
    title: "My story | Md. Sanjid Jaman Himel",
    description: "A short 3D story of how labeled data teaches AI, and where my annotation and QA work fits in.",
    skip: "Skip the story",
    loading: "Loading the story",
    scroll: "Scroll",
    chapters: ["Origin", "Unlabeled", "Where I come in", "Projects", "Archive", "Let's talk"],
    /* labels: the names handed out in turn to the pieces of data that pass through the glowing frame, by kind of data */
    labels: {
      video: ["event", "driver behavior"],
      audio: ["speech", "noise", "speaker"],
      text: ["neutral", "insult", "PII"],
      image: ["masked", "composite tile"]
    },
    hero: { kicker: "My story", heading: "Every AI starts out knowing nothing.", text: "It learns from data that people label. Scroll to see where I come in." },
    unknown: { statement: "Unlabeled", text: "Video, audio, text and images arrive raw. To an AI, it is all noise." },
    portal: { kicker: "Annotation & QA", heading: "This is where I come in.", text: "I label each item to the guidelines and check it before it moves on." },
    work: { kicker: "Projects", heading: "The work, project by project.", open: "View details" },
    archive: { kicker: "Archive", heading: "A look back at the work.", text: "Close-ups from my projects and the certifications behind them.", certs: "Certifications" },
    contact: { email: "Email me", work: "See my work", linkedin: "LinkedIn" },
    describe: "Illustration: a soft robot that knows nothing sits in a dark room of unlabeled data, walks through a glowing labeling frame, lights up, passes my projects and waves at the end.",
    note: "Illustrative 3D story. No client data is shown."
  },
  /* footer: the brand (profile.tagline and roles), a button, and two columns of links: explore (sections of the home page) and the pages of the menu */
  footer: {
    year: 2027,
    cta: "Get in touch",
    exploreLabel: "Explore",
    pagesLabel: "Pages",
    explore: [
      { label: "Projects", href: "#projects" },
      { label: "Results in numbers", href: "#impact" },
      { label: "Quality process", href: "#process" },
      { label: "Technical stack", href: "#skills" },
      { label: "Experience", href: "#experience" },
      { label: "Education", href: "#education" },
      { label: "Certifications", href: "#credentials" }
    ]
  }
};
