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
      band: { text: "Sanjid.", colors: ["#6fe3a9", "#53d0c4"], badColors: ["#ff7d8c", "#f2b65e"] }, /* colors with good data, badColors when the Good/Bad data switch is on Bad */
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
  nav: [
    { label: "See my work", href: "work.html", dynamic: "projects" },
    { label: "Education", href: "education.html" },
    { label: "Work Experience", href: "experience.html" },
    { label: "Skills", href: "skills.html" },
    { label: "Certifications", href: "certifications.html" },
    { label: "Contact me", href: "index.html#contact", cta: true }
  ],
  ctas: [
    { label: "See my work", href: "#work", primary: true },
    { label: "Education", href: "education.html" },
    { label: "Work Experience", href: "experience.html" },
    { label: "Skills", href: "skills.html" },
    { label: "Certifications", href: "certifications.html" },
    { label: "Contact me", href: "#contact", accent: true }
  ],
  /* Home hero: the text is in profile above; the ID card is profile.lanyard. hello is the label over the framed portrait (when it stands in for the card),
     nameTag the tag on the frame that appears when the mouse is over the name.
     facts are not shown in the hero: they are engraved on the base plate of the AI data factory (block "factory" below).
     A value of "projects" is replaced by the number of projects in work. */
  hero: {
    hello: "Hi, I'm Sanjid",
    nameTag: "Name",
    facts: [
      { value: "projects", label: "annotation projects" },
      { value: "4", label: "data types: video, audio, text, images" },
      { value: "2", label: "main languages: Bengali and English" }
    ]
  },
  /* "Worked with" logos (names as in orgs). Each logo leads to the work done there, worked out automatically: one project opens its
     case study, several open a small menu ("projects", "menu"), no project but a role in experience opens that role ("experience"). */
  clients: { heading: "Worked with", hint: "Click a logo to see the work", projects: "{n} projects", menu: "Projects with {org}", experience: "Work experience", items: ["Rooya Bangladesh", "Sigma AI", "Innodata", "Babel Audio", "DataKothon Research Lab", "Excelerate", "Aman Graphics & Designs Limited"] },
  impact: {
    heading: "Results in numbers",
    eyebrow: "02 · Results",
    items: [
      { value: "100%", label: "accuracy on Bengali audio transcription", pct: 100 },
      { value: "100%", label: "guideline adherence across 100+ SoT evaluations", pct: 100 },
      { value: "4,000+", label: "Bengali audio segments transcribed" },
      { value: "3,700+", label: "content items reviewed for toxicity and risk" }
    ]
  },
  /* AI data factory (home page, right under the hero; its switch also recolours the hero): an illustrative 3D machine that turns raw files into an AI, once with good data and once with bad.
     The cards on the belt are the projects in work that have a "factory" entry (see the projects below and README.md); the check lights at
     station 2 are the steps of process; the plate shows hero.facts. All words of the section, also those painted inside the 3D scene, are here. */
  factory: {
    eyebrow: "01 · Why it matters",
    heading: "AI is only as good as its data",
    intro: "Same raw files, same AI factory. Switch the data quality and see what the AI learns.",
    switchLabel: "Data quality",
    choose: "Choose the data",
    modes: { good: "Good data", bad: "Bad data" },
    modeHints: { good: "Labeled and checked", bad: "Rushed, never checked" },
    now: "Now showing",
    lines: { good: "Good data in, better AI out.", bad: "Bad data in, worse AI out." },
    /* status: the short sign under each step, with good and with bad data */
    stations: [
      { name: "Raw data", text: "Video, audio, text and images arrive with no labels.", status: { good: "Files arrive unlabeled", bad: "Files arrive unlabeled" } },
      { name: "Annotation & QA", text: "My work. I label each item to the guidelines and check it before it moves on.", bad: "Labels are rushed and nobody checks them.", status: { good: "Labeled and checked", bad: "Rushed, not checked" } },
      { name: "Train", text: "The AI learns from the labels it gets, right or wrong.", status: { good: "Learns the right pattern", bad: "Learns the mistakes" } },
      { name: "Test", text: "The AI is tried on examples it has not seen before.", status: { good: "Passes new examples", bad: "Fails new examples" } },
      { name: "AI output", text: "The answer shows what the data taught the AI.", status: { good: "Gives the right answer", bad: "Gives the wrong answer" } }
    ],
    stationsLabel: "How a file moves through the factory",
    /* what each stop is doing while it works on the followed file; Annotation & QA has two stops, Label and Check */
    doing: ["Collecting", "Labeling", "Checking", "Learning", "Testing", "Answering"],
    following: "Following",
    fixing: "Sent back and fixed",
    legend: { label: "Signs", none: "No label yet", working: "Working", right: "Right", wrong: "Wrong", fixed: "Sent back and fixed", block: "One AI block per file" },
    meter: { label: "AI", text: "Built from {n} of {total} files" },
    pause: "Pause",
    play: "Play",
    overview: "Overview",
    results: {
      heading: "This file",
      file: "Raw file",
      good: "With good data",
      bad: "With bad data",
      label: "Label",
      answer: "AI answer",
      link: "See this project",
      prev: "Previous file",
      next: "Next file"
    },
    describe: "Illustration of a production line for AI data: five stations joined by a conveyor belt that stops at each one. Files with no label wait in an inbox at Raw data. At Annotation & QA a head draws a box and adds a tag, then a scanner checks the file. At Train the tag flows into a small neural network, at Test the AI's guess on a new example is compared with the correct answer, and at AI output the AI answers and the file becomes one block of the AI. With good data every file is checked, one mistake is sent back and fixed, and the AI answers correctly. With bad data nothing is checked, the labels are wrong and the AI answers wrong just as confidently.",
    announce: "{mode}. {line} For {file}, the AI now answers: {answer}.",
    note: "Illustrative animation. No client data or real model results are shown.",
    hint: "Follow the highlighted file from step to step. Hover or tap a station to read what it does, click it to look closer.",
    /* words painted inside the scene */
    scene: {
      badge: { good: "My work", bad: "No QA" },
      zone: "AI train-test factory",
      plateTitle: "Sanjid Jaman Himel · data annotation",
      noLabel: "No label",
      labelWord: "Label",
      sentBack: "Sent back",
      notChecked: "Not checked",
      types: ["Video", "Audio", "Text", "Images"],
      curve: "Learning curve",
      model: "AI model",
      newExample: "New example",
      guess: "AI's guess",
      key: "Correct answer",
      rawFile: "Raw file",
      answer: "AI answer",
      art: { chat: "animal word" }
    }
  },
  about: {
    heading: "About",
    eyebrow: "04 · About",
    lead: "Bengali–English data annotation and QA specialist for AI training data.",
    paragraphs: [
      "I label, transcribe and review video, audio and text to the guidelines, and self-check every submission before it goes out."
    ],
    topLabel: "Top skills",
    top: ["Data Annotation", "Quality Assurance", "Data Validation", "Analytical Skills", "Data Maintenance"],
    facts: [{ k: "Based in", v: "Dhaka, Bangladesh" }, { k: "Languages", v: "Bengali (native), English (fluent)" }, { k: "Works with", v: "Video, audio, text and images" }]
  },
  work: {
    heading: "Explore my work",
    eyebrow: "03 · Selected work",
    intro: "Choose a project to see the brief, how I worked and the results.",
    note: "Visuals are illustrations; client data is never shown.",
    /* factory (optional, per project): puts the project on the belt of the AI data factory. art is the raw file drawn on its card:
       road (road view), overlap (two voices), chat (chat bubble), wave (clear voice), noise (background noise) or face (photo tile).
       good and bad are the labels it gets with good and with bad data; right and wrong are the AI's answers it leads to.
       The home page shows the projects as a showcase, all in the site's accent colour. Per project (all optional): label (selector button), word (the large faded word),
       and closeups: three close-ups of the visual, each with a caption taken from the project's
       "steps.N" (step N, counted from 0), "edges.N" (item N of edges) or "edges" (the whole edges list). */
    showcase: {
      selector: "Choose a project",
      results: "Results",
      role: "Role",
      period: "Period",
      view: "View details",
      copy: "Copy project link",
      copied: "Link copied",
      copiedShort: "Copied",
      inspect: "Hold to inspect",
      openGallery: "Open gallery",
      closeup: "Close-up",
      illustrative: "Illustrative visual",
      live: "Project {n} of {total}: {title}",
      gallery: { full: "Full visual", prev: "Previous", next: "Next", close: "Close gallery" }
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
      open: "Open case study",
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
              "Apply the same annotation rules consistently across every clip."
            ],
            edges: { title: "What I check on every event", list: ["Does the captured event match the footage?", "Is the event type labeled correctly?", "Is it linked to the right driver?"] },
            metrics: [{ v: "Current", l: "full-time role" }, { v: "2", l: "camera views per clip" }],
            tags: ["Video annotation", "Driver behavior analysis", "Event tagging", "AI output review"] },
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
            factory: { art: "overlap", good: "speaker 1 · speaker 2", bad: "speaker 1", right: "Two speakers", wrong: "One speaker" },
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
            factory: { art: "chat", good: "insult · targeted", bad: "neutral · literal", right: "Insult", wrong: "Harmless" },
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
            factory: { art: "wave", good: "clarity · pass", bad: "clarity · fail", right: "Clear voice", wrong: "Unclear voice" },
            tags: ["Audio QA", "SoT guidelines", "Data Compute", "Reference-based evaluation"] },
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
            factory: { art: "noise", good: "noise", bad: "speech", right: "Noise", wrong: "Speech" },
            tags: ["Speech tagging", "Noise tagging", "Transcription"] },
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
            factory: { art: "face", good: "masked", bad: "not masked", right: "Identity hidden", wrong: "Identity exposed" },
            tags: ["Python", "OpenCV", "Pillow", "Pandas", "Data privacy"] }
        ]
      }
      /* Data Analysis and ML & AI fields are hidden until projects exist. To bring one back, add after the object above:
         , { id: "analysis", label: "Data Analysis", tagline: "...", items: [ ...projects ] } */
    ]
  },
  focus: {
    heading: "What I annotate",
    eyebrow: "05 · Focus",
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
    eyebrow: "06 · Process",
    steps: [
      { title: "Study the guidelines", text: "Read the Source of Truth (SoT) rules before the first task." },
      { title: "Annotate consistently", text: "Apply the same rules to every clip, segment and item." },
      { title: "Work the edge cases", text: "Handle difficult utterances, overlapping speech, noise and sensitive content with care." },
      { title: "Self-QA", text: "Review my own work before it is submitted." },
      { title: "Track and report", text: "Monitor volume, handling time and quality, and give accurate feedback." }
    ]
  },
  explore: {
    heading: "More about me",
    eyebrow: "07 · Explore",
    intro: "Open a page for the full story.",
    items: [
      { n: "01", title: "Education", text: "My degree and academic research projects.", href: "education.html" },
      { n: "02", title: "Work Experience", text: "My full-time role at Rooya and earlier work in data validation, research and operations.", href: "experience.html" },
      { n: "03", title: "Skills", text: "Annotation, quality, tools, data and language skills in one place.", href: "skills.html" },
      { n: "04", title: "Certifications", text: "Microsoft, LinkedIn Learning and DisasterReady credentials.", href: "certifications.html" }
    ]
  },
  education: {
    heading: "Education",
    tagline: "My degree and schooling, plus the academic research that shaped how I work with data.",
    degrees: [
      { name: "BSS in Sociology", org: "Bangladesh University of Professionals (BUP), Mirpur, Dhaka", period: "2025", note: "Thesis on AI integration in education." },
      { name: "Higher Secondary Certificate (Science)", org: "Cantonment Public School & College, Mymensingh" },
      { name: "Secondary School Certificate (Science)", org: "Islami Academy School & College, Trishal, Mymensingh" }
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
  experience: {
    heading: "Work Experience",
    tagline: "My full-time role and earlier work in data validation, research and operations, newest first.",
    note: "My annotation contract work with Sigma AI, Innodata and Babel Audio is shown as projects in",
    noteLink: { label: "See my work", href: "work.html" },
    filters: [{ id: "all", label: "All roles" }, { id: "ai", label: "AI & Annotation" }, { id: "data", label: "Data & QA" }, { id: "ops", label: "Operations" }],
    items: [
      { group: "ai", current: true, role: "Data Annotation Analyst", org: "Rooya Bangladesh", place: "Full-time · Bangladesh", period: "Sep 2026 – Present",
        points: ["Annotate dashcam footage of moving vehicles, tagging safety-critical events (harsh braking, acceleration, cornering) within an AI Operations team.", "Review road-view and driver-facing footage and analyze how each AI-captured event relates to what is visible.", "Assign the correct driver to captured events to keep records accurate and attributable."],
        tags: ["Video annotation", "Driver behavior analysis", "Event tagging"] },
      { group: "data", role: "Junior Executive", org: "Aman Graphics & Designs Limited", place: "Dhaka, Bangladesh", period: "Sep 2025 – Aug 2026",
        points: ["Performed daily QA and data validation on export-related records for accuracy, legitimacy and compliance in cash incentive claims (Commercial, RMG section).", "Resolved audit observations through targeted data verification, improving submission approval rates.", "Cross-verified multi-source datasets (bank records, internal documents, submissions) across 20+ weekly assignments under strict SOP compliance.", "Worked with 3–5 internal stakeholders to resolve data inconsistencies and reduce rework."],
        tags: ["Data validation", "Compliance", "Auditing", "SOP"] },
      { group: "data", role: "Research Intern", org: "DataKothon Research Lab", place: "Remote", period: "May 2024 – Aug 2025",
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
  skills: {
    heading: "Skills",
    tagline: "Everything in one place, grouped by area.",
    groups: [
      { id: "annotation", label: "Annotation", list: ["Data Annotation", "Video Annotation", "Dashcam Event Tagging", "Driver Behavior Analysis", "Audio Transcription", "Speech & Noise Tagging", "Voiceover / Audio Quality Evaluation", "Content Moderation", "Toxicity & Hate Speech Review", "PII Identification", "Image Dataset Preparation", "Object & Content Tagging", "Data Labeling", "Reference-Based Quality Evaluation", "Bengali–English Annotation"] },
      { id: "quality", label: "Quality & Review", list: ["Quality Assurance", "Annotation Quality Assurance", "Quality Control", "Data Validation", "Data Maintenance", "Guideline Adherence (SoT)", "Edge-Case Handling", "Inter-Annotator Consistency", "Discrepancy & Root-Cause Analysis", "Compliance Review", "Self-QA", "Auditing", "Productivity / AHT Tracking"] },
      { id: "tools", label: "Tools & Platforms", list: ["Labelbox", "Data Compute Platform", "Python", "OpenCV", "Pillow", "Pandas", "NumPy", "Matplotlib", "Seaborn", "SQL", "PostgreSQL", "Google Looker Studio", "SPSS", "NVivo", "Kobo Toolbox", "Jira", "Confluence", "Microsoft Office Suite (Word, Excel, PowerPoint, Outlook)", "Google Workspace (Docs, Sheets, Slides, Drive)", "Canva"] },
      { id: "data", label: "Data & Analytics", list: ["Analytical Skills", "Data Visualization", "Exploratory Data Analysis", "ETL", "Data Management", "Data Masking & Privacy Protocols", "Research Methods", "Survey & Questionnaire Design", "Artificial Intelligence (AI)"] },
      { id: "professional", label: "Professional", list: ["Independent Remote Work", "Cross-Functional Collaboration", "Adaptability", "Multitasking", "Project Management", "Documentation & Reporting", "Presentation Skills", "Public Speaking", "Fast Typing (60 WPM)"] },
      { id: "languages", label: "Languages", list: ["Bengali: Native", "English: Fluent", "Hindi: Conversational", "Urdu: Conversational"] }
    ]
  },
  certs: {
    heading: "Certifications",
    tagline: "Credentials from Microsoft, LinkedIn Learning and DisasterReady.",
    /* Credential links Sanjid sent, not yet matched to certificates. Paste the right one into each "url" below:
       https://www.linkedin.com/learning/certificates/f6f768ec963cf4c48068324d9a0cc680c1e7b7226896491caa52c49d1c972ae1/
       https://www.linkedin.com/learning/certificates/1c7415fcbbf25324304f9c2cd792c7a4227f5dd0a3a0530536968922b96f4019/
       https://www.linkedin.com/learning/certificates/f7ebb322d321b4fe0b242e2ea8f79a4d77e677f786c0d5646aa6762dd569839e/
       The "View credential" button stays hidden while a url is empty. */
    items: [
      { title: "Career Essentials in Generative AI", issuer: "Microsoft & LinkedIn Learning", issued: "May 2025",
        about: "Beginner learning path on how generative AI works, how to write effective prompts, how to use Microsoft Copilot to streamline work, and the ethical risks of these tools.",
        skills: ["Artificial Intelligence (AI)", "Multitasking", "Generative AI", "Prompt Writing", "Microsoft Copilot", "AI Ethics"], url: "" },
      { title: "Career Essentials in Data Analysis", issuer: "Microsoft & LinkedIn Learning", issued: "2025",
        about: "Three-course learning path covering core data analysis concepts, hands-on practice with analytics and visualization tools, and how to produce quality data sets and accurate visualizations.",
        skills: ["Data Analysis", "Data Analytics", "Data Visualization", "Data Quality"], url: "" },
      { title: "Career Essentials in Administrative Assistance", issuer: "Microsoft & LinkedIn Learning", issued: "2025",
        about: "Learning path on what it takes to succeed as an administrative professional: communication, writing, time management and collaboration with Microsoft 365.",
        skills: ["Communication", "Writing Skills", "Time Management", "Microsoft 365"], url: "" },
      { title: "Project Management Essentials Certificate", issuer: "DisasterReady", issued: "Feb 2025",
        about: "Free, assessment-based program aligned to the Project DPro Guide and built for humanitarian and development professionals, covering how to design, plan, implement and close projects.",
        skills: ["Data Management", "Project Management", "Project Design", "Project Planning", "Project Implementation", "Project Closure"], url: "" }
    ]
  },
  tools: {
    heading: "Toolbox",
    eyebrow: "08 · Toolbox",
    groups: [
      { name: "Platforms", list: ["Labelbox", "Data Compute Platform"] },
      { name: "Data & code", list: ["Python", "Pandas", "NumPy", "SQL"] },
      { name: "Work tools", list: ["Jira", "Microsoft Office Suite (Word, Excel, PowerPoint, Outlook)", "Google Workspace (Docs, Sheets, Slides, Drive)"] },
      { name: "Languages", list: ["English (Fluent)", "Bengali (Native)", "Hindi", "Urdu"] }
    ]
  },
  contact: {
    heading: "Let's work together",
    eyebrow: "09 · Contact",
    intro: "Available for remote, contract-based annotation and AI data work.",
    email: "sanjidjamanhimel@gmail.com",
    note: "Dhaka, Bangladesh · GMT+6",
    linkedin: "https://www.linkedin.com/in/sanjidjamanhimel",
    github: "" /* PLACEHOLDER: add your GitHub profile URL here, e.g. "https://github.com/yourname". Hidden while empty. */
  },
  footer: { year: 2027 }
};
