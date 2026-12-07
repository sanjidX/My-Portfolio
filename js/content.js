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
       It is the main figure of the hero. About shows it only on the 3D ID card below, and Contact has no portrait. */
    photo: { base: "assets/profile", sizes: [480, 800, 1024], alt: "Black-and-white portrait of Md. Sanjid Jaman Himel in a dark suit and tie", position: "50% 16%" },
    /* About section: a 3D ID card on a lanyard (js/lanyard.js), drawn from the text below once the fonts load.
       With reduced motion, data saver, no WebGL or any error, About shows its text alone (the portrait is already in the hero). Set enabled to false to turn the card off.
       The card photo is assets/lanyard-photo.js (assets/profile-800.jpg as a data URL); replace it when the portrait changes. */
    lanyard: {
      enabled: true,
      alt: "3D ID card on a lanyard. Front: black-and-white portrait of Md. Sanjid Jaman Himel in a dark suit and tie, with the name Md. Sanjid Jaman Himel and the title Data Annotation Analyst. Back: Sanjid., sanjidjamanhimel@gmail.com and linkedin.com/in/sanjidjamanhimel.",
      hint: "Drag me or click to flip",
      flipLabel: "Flip card",
      front: { name: "Md. Sanjid Jaman Himel", title: "Data Annotation Analyst" },
      back: { wordmark: "Sanjid.", rows: [{ k: "Email", v: "sanjidjamanhimel@gmail.com" }, { k: "LinkedIn", v: "linkedin.com/in/sanjidjamanhimel" }] },
      band: { text: "Sanjid.", colors: ["#6366f1", "#22d3ee"] },
      settings: { orientation: "portrait", cardColor: "#0b0d1c", finish: "glossy", metal: "silver", cornerRadius: 0.3, size: 0.62, strapLength: 0.4, strapWidth: 0.65, gravity: 1, damping: 0.6, elasticity: 0.4, breeze: 0.25 }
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
  /* Home hero: an "annotation canvas". The portrait card is the main figure; visitors can try the tools. Nothing they draw is saved or sent anywhere.
     Tools: "key" is the keyboard shortcut (it works while the mouse or focus is in the hero). Accents recolour the hero only: "dark" and "light" are the colours per theme.
     Facts: value "projects" counts every project in work.categories automatically. */
  hero: {
    hello: "Hi, I'm Sanjid",
    autoBox: "Person ✓",
    nameTag: "Name",
    tryIt: "Try it: pick Box and label something",
    toolbar: "Annotation tools",
    toolsButton: "Tools",
    done: "Done",
    tools: [
      { id: "select", label: "Select", key: "V", hint: "Hover my name to select it" },
      { id: "box", label: "Box", key: "B", hint: "Drag to draw a box, then pick a label" },
      { id: "highlight", label: "Highlight", key: "H", hint: "Paint a stroke; it fades by itself" },
      { id: "zoom", label: "Zoom", key: "Z", hint: "Drag an area to zoom in, up to 3x" },
      { id: "accent", label: "Accent colour" },
      { id: "reset", label: "Reset", key: "R", hint: "Cleared and back to the start" }
    ],
    labels: ["Person", "Text", "Logo", "Other"],
    labelPrompt: "Pick a label for this box",
    boxLimit: "8 boxes is the most. Press Reset to start again",
    zoomed: "Zoomed in. Click or press Esc to return",
    accents: [
      { name: "Indigo", dark: "#818cf8", light: "#4f46e5" },
      { name: "Cyan", dark: "#22d3ee", light: "#0e7490" },
      { name: "Violet", dark: "#a78bfa", light: "#6d28d9" },
      { name: "Sky", dark: "#38bdf8", light: "#0369a1" },
      { name: "Teal", dark: "#2dd4bf", light: "#0f766e" }
    ],
    facts: [
      { value: "projects", label: "annotation projects" },
      { value: "4", label: "data types: video, audio, text, images" },
      { value: "2", label: "main languages: Bengali and English" }
    ]
  },
  clients: { heading: "Worked with", items: ["Rooya Bangladesh", "Sigma AI", "Innodata", "Babel Audio", "DataKothon Research Lab", "Excelerate", "Aman Graphics & Designs Limited"] },
  impact: {
    heading: "Results in numbers",
    eyebrow: "01 · Results",
    items: [
      { value: "100%", label: "accuracy on Bengali audio transcription", pct: 100 },
      { value: "100%", label: "guideline adherence across 100+ SoT evaluations", pct: 100 },
      { value: "4,000+", label: "Bengali audio segments transcribed" },
      { value: "3,700+", label: "content items reviewed for toxicity and risk" }
    ]
  },
  about: {
    heading: "About",
    eyebrow: "03 · About",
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
    eyebrow: "02 · Selected work",
    intro: "Choose a project to see the brief, how I worked and the results.",
    note: "Visuals are illustrations; client data is never shown.",
    /* The home page shows the projects as a showcase. Per project (all optional): label (selector button), word (the large faded word),
       tint (background wash colour) and closeups: three close-ups of the visual, each with a caption taken from the project's
       "steps.N" (step N, counted from 0), "edges.N" (item N of edges) or "edges" (the whole edges list). */
    showcase: {
      selector: "Choose a project",
      results: "Results",
      role: "Role",
      period: "Period",
      view: "View case study",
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
    categories: [
      {
        id: "annotation", label: "Data Annotation", tagline: "Video, audio and text data, annotated and quality-checked against the guidelines.",
        items: [
          { visual: "video", id: "dashcam", title: "Dashcam Video Event Tagging", org: "Rooya Bangladesh", period: "Sep 2026 – Present", type: "Video annotation",
            label: "Dashcam video", word: "VIDEO", tint: "#22d3ee",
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
            label: "Bengali transcription", word: "SPEECH", tint: "#6366f1",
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
            tags: ["Transcription", "Bengali", "Speaker labeling", "Timestamps", "Edge cases"] },
          { visual: "context", id: "toxicity", title: "Toxicity & Hate Speech Evaluation", org: "Innodata", period: "Dec 2025 – Jan 2026", type: "Content moderation",
            label: "Toxicity review", word: "CONTEXT", tint: "#fb7185",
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
            tags: ["Toxicity review", "Hate speech", "Cultural context", "PII identification", "Self-QA"] },
          { visual: "voice", id: "voiceover", title: "Bengali Voiceover Evaluation", org: "Innodata", period: "Jan 2026", type: "Audio quality evaluation",
            label: "Voiceover evaluation", word: "VOICE", tint: "#a78bfa",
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
            tags: ["Audio QA", "SoT guidelines", "Data Compute", "Reference-based evaluation"] },
          { visual: "noise", id: "noise-tagging", title: "Speech & Noise Tagging", org: "Babel Audio", period: "Jul 2026 – Present", type: "Audio annotation",
            label: "Noise tagging", word: "SOUND", tint: "#38bdf8",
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
            tags: ["Speech tagging", "Noise tagging", "Transcription"] },
          { visual: "dataset", id: "image-datasets", title: "Image Dataset Preparation", org: "DataKothon Research Lab", period: "May 2024 – Aug 2025", type: "Computer vision data",
            label: "Image datasets", word: "IMAGES", tint: "#2dd4bf",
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
            tags: ["Python", "OpenCV", "Pillow", "Pandas", "Data privacy"] }
        ]
      }
      /* Data Analysis and ML & AI fields are hidden until projects exist. To bring one back, add after the object above:
         , { id: "analysis", label: "Data Analysis", tagline: "...", items: [ ...projects ] } */
    ]
  },
  focus: {
    heading: "What I annotate",
    eyebrow: "04 · Focus",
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
    eyebrow: "05 · Process",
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
    eyebrow: "06 · Explore",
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
    eyebrow: "07 · Toolbox",
    groups: [
      { name: "Platforms", list: ["Labelbox", "Data Compute Platform"] },
      { name: "Data & code", list: ["Python", "Pandas", "NumPy", "SQL"] },
      { name: "Work tools", list: ["Jira", "Microsoft Office Suite (Word, Excel, PowerPoint, Outlook)", "Google Workspace (Docs, Sheets, Slides, Drive)"] },
      { name: "Languages", list: ["English (Fluent)", "Bengali (Native)", "Hindi", "Urdu"] }
    ]
  },
  contact: {
    heading: "Let's work together",
    eyebrow: "08 · Contact",
    intro: "Available for remote, contract-based annotation and AI data work.",
    email: "sanjidjamanhimel@gmail.com",
    note: "Dhaka, Bangladesh · GMT+6",
    linkedin: "https://www.linkedin.com/in/sanjidjamanhimel",
    github: "" /* PLACEHOLDER: add your GitHub profile URL here, e.g. "https://github.com/yourname". Hidden while empty. */
  },
  footer: { year: 2027 }
};
