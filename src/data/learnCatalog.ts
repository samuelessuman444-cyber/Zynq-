import {
  LearningPath,
  LessonCourse,
  PremiumPlanSpec,
  QuizQuestion,
  StudyCategory,
  StudyTopicMeta,
  StudyTopicName,
} from '../types/zynq';

export const TELECEL_CASH_DETAILS = {
  methodLabel: 'Telecel Cash',
  telecelNumber: '0500717586',
  accountName: 'Isaac Nhyira Essuman',
  whatsappDisplay: '0204704510',
  whatsappE164: '233204704510',
  activationNote: 'Premium is activated after payment confirmation.',
};

export const FREE_DAILY_AI_LIMIT = 10;

export const PREMIUM_PLANS: PremiumPlanSpec[] = [
  {
    id: 'monthly',
    name: 'Orbit Monthly',
    priceGhs: 25,
    durationDays: 30,
    billingLabel: '₵25 / month',
    description: 'Unlimited Orbit AI, Pro Mastery lessons, and Premium Orbit badge.',
  },
  {
    id: 'quarterly',
    name: 'Orbit Termly',
    priceGhs: 65,
    durationDays: 90,
    billingLabel: '₵65 / 3 months',
    badgeText: 'Save 13%',
    description: 'Ideal for an entire school term or deep coding sprint.',
  },
  {
    id: 'annual',
    name: 'Orbit Annual',
    priceGhs: 220,
    durationDays: 365,
    billingLabel: '₵220 / year',
    badgeText: 'Best value',
    description: 'Full year access to all Study Tracks, exam prep packs, and unlimited AI.',
  },
];

export const STUDY_CATEGORIES: StudyCategory[] = [
  'Programming',
  'Science',
  'Core & STEM',
  'Business & Humanities',
  'Arts & Lifestyle',
];

export const STUDY_TOPIC_CATALOG: StudyTopicMeta[] = [
  // Programming
  { name: 'Python', category: 'Programming', summary: 'Clean syntax, data structures, scripting, and problem solving.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'JavaScript', category: 'Programming', summary: 'Async logic, DOM mastery, closures, and modern web engineering.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'HTML', category: 'Programming', summary: 'Semantic structure, forms, accessibility, and SEO foundations.', levels: ['Intro', 'Intermediate'] },
  { name: 'CSS', category: 'Programming', summary: 'Flexbox, Grid, typography, and responsive design systems.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'Java', category: 'Programming', summary: 'Object-oriented design, JVM memory, and strongly typed backends.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'C++', category: 'Programming', summary: 'Pointers, memory ownership, STL containers, and fast algorithms.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'PHP', category: 'Programming', summary: 'Server-side web apps, routing, PDO security, and APIs.', levels: ['Intro', 'Intermediate'] },
  { name: 'SQL', category: 'Programming', summary: 'Relational schemas, joins, indexing, and analytical queries.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },

  // Science
  { name: 'Biology', category: 'Science', summary: 'Cellular systems, genetics, metabolism, and ecosystems.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'Chemistry', category: 'Science', summary: 'Atomic bonding, stoichiometry, reaction kinetics, and acids.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'Physics', category: 'Science', summary: 'Mechanics, waves, electromagnetism, and energy conservation.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'Astronomy', category: 'Science', summary: 'Orbital mechanics, stellar lifecycles, and exoplanets.', levels: ['Intro', 'Intermediate'] },
  { name: 'Environment', category: 'Science', summary: 'Climate systems, biodiversity, energy transitions, and conservation.', levels: ['Intro', 'Intermediate'] },
  { name: 'General Science', category: 'Science', summary: 'Scientific method, experimental design, and evidence literacy.', levels: ['Intro', 'Intermediate'] },

  // Core & STEM
  { name: 'Mathematics', category: 'Core & STEM', summary: 'Probability intuition, calculus, linear algebra, and proofs.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'Technology', category: 'Core & STEM', summary: 'Systems architecture, networks, hardware craft, and latency.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'Exam Preparation', category: 'Core & STEM', summary: 'Active recall, spaced repetition, and timed test strategies.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },

  // Business & Humanities
  { name: 'Business & Entrepreneurship', category: 'Business & Humanities', summary: 'Unit economics, pricing, customer discovery, and cash flow.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'Languages', category: 'Business & Humanities', summary: 'Spaced vocabulary, grammar patterns, and conversational fluency.', levels: ['Intro', 'Intermediate'] },
  { name: 'History', category: 'Business & Humanities', summary: 'Primary sources, trade networks, and turning-point analysis.', levels: ['Intro', 'Intermediate'] },
  { name: 'Geography', category: 'Business & Humanities', summary: 'Cartography, urban patterns, watersheds, and geopolitics.', levels: ['Intro', 'Intermediate'] },
  { name: 'Personal Development', category: 'Business & Humanities', summary: 'Deep work habits, decision hygiene, and deliberate practice.', levels: ['Intro', 'Intermediate'] },

  // Arts & Lifestyle
  { name: 'Design', category: 'Arts & Lifestyle', summary: 'Typographic hierarchy, color systems, and spatial grids.', levels: ['Intro', 'Intermediate', 'Deep Dive'] },
  { name: 'Health', category: 'Arts & Lifestyle', summary: 'Sleep architecture, nutrition basics, and sustainable fitness.', levels: ['Intro', 'Intermediate'] },
  { name: 'Arts & Creativity', category: 'Arts & Lifestyle', summary: 'Visual storytelling, sketching rhythm, and creative constraint.', levels: ['Intro', 'Intermediate'] },
  { name: 'Music', category: 'Arts & Lifestyle', summary: 'Chord voicings, groove pocket, and arrangement mechanics.', levels: ['Intro', 'Intermediate'] },
  { name: 'Football', category: 'Arts & Lifestyle', summary: 'Half-space tactics, pressing traps, and spatial awareness.', levels: ['Intro', 'Intermediate'] },
  { name: 'Fashion', category: 'Arts & Lifestyle', summary: 'Cloth weight, pattern geometry, and silhouette drape.', levels: ['Intro', 'Intermediate'] },
  { name: 'Comedy', category: 'Arts & Lifestyle', summary: 'Rule of three, setup pacing, and deadpan misdirection.', levels: ['Intro', 'Intermediate'] },
];

export const ALL_STUDY_TOPICS: StudyTopicName[] = STUDY_TOPIC_CATALOG.map((t) => t.name);

export const EXPANDED_LESSON_COURSES: LessonCourse[] = [
  // Programming
  {
    id: 'lesson-python-1',
    topic: 'Python',
    category: 'Programming',
    title: 'Python Lists, Dicts & Comprehension Patterns',
    subtitle: 'Write expressive, readable data transforms without nested boilerplate',
    duration: '6 min',
    progress: 0,
    xpReward: 110,
    level: 'Intro',
    sections: [
      {
        heading: '1. Choose dictionaries for O(1) lookups',
        body: 'Scanning a list with `in` takes linear time. Indexing by key in a Python `dict` stays fast even as your dataset grows to hundreds of thousands of entries.',
        note: 'Pattern: counts[item] = counts.get(item, 0) + 1',
      },
      {
        heading: '2. Keep comprehensions readable',
        body: 'List comprehensions shine for single-pass map and filter operations: `[x.strip() for x in names if x]`. If you need two nested conditions, switch back to a clean loop.',
      },
    ],
  },
  {
    id: 'lesson-python-2',
    topic: 'Python',
    category: 'Programming',
    title: 'Generators & Memory-Safe Data Pipelines',
    subtitle: 'Stream million-line logs with `yield` instead of blowing RAM',
    duration: '8 min',
    progress: 0,
    xpReward: 140,
    level: 'Deep Dive',
    isPro: true,
    sections: [
      {
        heading: '1. Lazy evaluation with yield',
        body: 'A generator produces one value at a time and pauses execution state between calls. Processing a 2GB CSV row-by-row uses constant memory.',
      },
      {
        heading: '2. Composing generator expressions',
        body: 'Chain small single-responsibility generators together so parsing, filtering, and aggregation stay modular and testable.',
      },
    ],
  },
  {
    id: 'lesson-js-1',
    topic: 'JavaScript',
    category: 'Programming',
    title: 'The Event Loop, Microtasks & Async/Await',
    subtitle: 'Understand why Promises resolve before setTimeout(0)',
    duration: '6 min',
    progress: 0,
    xpReward: 120,
    level: 'Intermediate',
    sections: [
      {
        heading: '1. Call stack vs microtask queue',
        body: 'JavaScript executes synchronous frames first, drains every pending Promise `.then` microtask immediately after, and only then picks up the next macrotask timer.',
      },
      {
        heading: '2. Parallelize independent awaits',
        body: 'Sequential `await` stalls network waterfalls. Use `Promise.all([fetchA(), fetchB()])` whenever requests do not depend on each other.',
      },
    ],
  },
  {
    id: 'lesson-html-1',
    topic: 'HTML',
    category: 'Programming',
    title: 'Semantic Landmarks & Accessible Forms',
    subtitle: 'Make screen readers, keyboard nav, and search crawlers effortless',
    duration: '5 min',
    progress: 0,
    xpReward: 95,
    level: 'Intro',
    sections: [
      {
        heading: '1. Landmarks beat generic divs',
        body: 'Use `<header>`, `<main>`, `<nav>`, `<article>`, and `<section>` so assistive tools and crawlers understand hierarchy without guesswork.',
      },
      {
        heading: '2. Native buttons and paired labels',
        body: 'Always pair `<label for="...">` with inputs and use `<button type="button|submit">` instead of clickable `<div>` elements.',
      },
    ],
  },
  {
    id: 'lesson-css-1',
    topic: 'CSS',
    category: 'Programming',
    title: 'CSS Grid vs Flexbox: Choosing the Right Axis',
    subtitle: 'Build fluid responsive shells in 10 lines without media-query clutter',
    duration: '5 min',
    progress: 0,
    xpReward: 100,
    level: 'Intro',
    sections: [
      {
        heading: '1. Flexbox for 1D content flow',
        body: 'Use Flexbox when items should wrap or align along a single row or column—navigation bars, action strips, and badge rows.',
      },
      {
        heading: '2. Grid for 2D layout structure',
        body: 'Use `grid-template-columns: repeat(auto-fit, minmax(220px, 1fr))` to create self-adapting card grids cleanly.',
      },
    ],
  },
  {
    id: 'lesson-java-1',
    topic: 'Java',
    category: 'Programming',
    title: 'Interfaces, Records & Immutability in Modern Java',
    subtitle: 'Model clean domain types with Java 17+ records and interfaces',
    duration: '6 min',
    progress: 0,
    xpReward: 115,
    level: 'Intermediate',
    sections: [
      {
        heading: '1. Program to interfaces, not implementations',
        body: 'Accept `List<T>` or `Map<K,V>` in method signatures so callers can swap implementations without touching business logic.',
      },
      {
        heading: '2. Concise data carriers with records',
        body: 'A `record UserSummary(String id, int xp) {}` automatically generates constructors, equals, hashCode, and toString.',
      },
    ],
  },
  {
    id: 'lesson-cpp-1',
    topic: 'C++',
    category: 'Programming',
    title: 'RAII, Smart Pointers & Zero-Leak Ownership',
    subtitle: 'Why modern C++ rarely needs raw `new` and `delete`',
    duration: '7 min',
    progress: 0,
    xpReward: 135,
    level: 'Deep Dive',
    isPro: true,
    sections: [
      {
        heading: '1. Tie lifetime to scope',
        body: 'Resource Acquisition Is Initialization (RAII) binds memory, files, and locks to stack objects whose destructors run deterministically on scope exit.',
      },
      {
        heading: '2. Prefer unique_ptr by default',
        body: 'Use `std::make_unique` for single ownership and pass raw references or spans when functions only borrow data.',
      },
    ],
  },
  {
    id: 'lesson-php-1',
    topic: 'PHP',
    category: 'Programming',
    title: 'Prepared Statements & Safe Request Validation in PHP',
    subtitle: 'Eliminate SQL injection and keep modern PHP 8 backends strict',
    duration: '5 min',
    progress: 0,
    xpReward: 100,
    level: 'Intro',
    sections: [
      {
        heading: '1. Parameterize every PDO query',
        body: 'Never concatenate user input into SQL strings. Bind values with `$stmt = $pdo->prepare(...)` and `$stmt->execute([...])`.',
      },
      {
        heading: '2. Strict types and match expressions',
        body: 'Declare `strict_types=1` and replace brittle switch chains with exhaustive `match` expressions.',
      },
    ],
  },
  {
    id: 'lesson-sql-1',
    topic: 'SQL',
    category: 'Programming',
    title: 'Joins, Aggregations & Composite Indexes',
    subtitle: 'Write analytical queries that run in milliseconds, not minutes',
    duration: '6 min',
    progress: 0,
    xpReward: 120,
    level: 'Intermediate',
    sections: [
      {
        heading: '1. Understand LEFT vs INNER joins',
        body: 'INNER JOIN drops unmatched rows; LEFT JOIN preserves the left table so you can spot zero-activity users or empty categories.',
      },
      {
        heading: '2. Index columns you filter and sort by',
        body: 'A composite index `(user_id, created_at DESC)` lets the database serve timeline queries directly in order without sorting huge tables.',
      },
    ],
  },

  // Science
  {
    id: 'lesson-biology-1',
    topic: 'Biology',
    category: 'Science',
    title: 'ATP, Cellular Respiration & Energy Currency',
    subtitle: 'How cells turn glucose into usable mechanical and chemical work',
    duration: '5 min',
    progress: 0,
    xpReward: 100,
    level: 'Intro',
    sections: [
      {
        heading: '1. ATP as a rechargeable battery',
        body: 'Cells break the third phosphate bond of ATP to drive muscle contraction, ion pumps, and synthesis—then recharge ADP back inside mitochondria.',
      },
      {
        heading: '2. Aerobic vs anaerobic yield',
        body: 'Glycolysis without oxygen nets 2 ATP quickly; oxidative phosphorylation with oxygen produces ~30–32 ATP per glucose molecule.',
      },
    ],
  },
  {
    id: 'lesson-chemistry-1',
    topic: 'Chemistry',
    category: 'Science',
    title: 'Moles, Stoichiometry & Limiting Reactants',
    subtitle: 'Think of balanced chemical equations as exact kitchen recipes',
    duration: '6 min',
    progress: 0,
    xpReward: 110,
    level: 'Intermediate',
    sections: [
      {
        heading: '1. Why chemists count in moles',
        body: 'Atoms have tiny, differing masses. One mole (6.022 × 10²³ particles) lets you weigh grams in the lab and know exact particle ratios.',
      },
      {
        heading: '2. Spot the limiting reactant first',
        body: 'Just as 2 slices of bread + 1 slice of cheese make 1 sandwich, whichever reactant runs out first caps your maximum theoretical yield.',
      },
    ],
  },
  {
    id: 'lesson-physics-1',
    topic: 'Physics',
    category: 'Science',
    title: 'Free-Body Diagrams & Conservation of Momentum',
    subtitle: 'Solve collisions and inclines cleanly by isolating forces first',
    duration: '6 min',
    progress: 0,
    xpReward: 115,
    level: 'Intermediate',
    sections: [
      {
        heading: '1. Draw every force before touching equations',
        body: 'Separate gravity, normal force, friction, and tension along perpendicular axes. Almost every mechanics error comes from missing a force component.',
      },
      {
        heading: '2. Momentum is conserved even when energy isn’t',
        body: 'In inelastic collisions, kinetic energy converts to heat and sound, but total vector momentum stays strictly constant if net external force is zero.',
      },
    ],
  },
  {
    id: 'lesson-astronomy-1',
    topic: 'Astronomy',
    category: 'Science',
    title: 'Kepler’s Orbits & How We Detect Exoplanets',
    subtitle: 'Measuring tiny dips in starlight from light-years away',
    duration: '5 min',
    progress: 0,
    xpReward: 95,
    level: 'Intro',
    sections: [
      {
        heading: '1. Transit photometry',
        body: 'When a planet crosses in front of its host star, brightness dips by a fraction proportional to `(R_planet / R_star)²`, revealing the planet’s size.',
      },
      {
        heading: '2. Radial velocity wobble',
        body: 'Both star and planet orbit their shared center of mass, shifting the star’s light spectrum slightly blue and red as it wobbles.',
      },
    ],
  },
  {
    id: 'lesson-environment-1',
    topic: 'Environment',
    category: 'Science',
    title: 'Carbon Sinks, Feedback Loops & Grid Storage',
    subtitle: 'Why intermittency and thermal inertia shape climate strategy',
    duration: '5 min',
    progress: 0,
    xpReward: 95,
    level: 'Intro',
    sections: [
      {
        heading: '1. Flows vs cumulative stock',
        body: 'Oceans and soils exchange carbon continuously, while fossil emissions add cumulative stock to the atmosphere unless balanced by durable sinks.',
      },
      {
        heading: '2. Matching clean generation to demand',
        body: 'Combining solar/wind overbuilding, transmission lines, and battery or pumped-hydro storage keeps grid frequency stable.',
      },
    ],
  },
  {
    id: 'lesson-gensci-1',
    topic: 'General Science',
    category: 'Science',
    title: 'Controls, Confounders & Falsifiable Hypotheses',
    subtitle: 'How to tell a real causal effect from noisy correlation',
    duration: '4 min',
    progress: 0,
    xpReward: 90,
    level: 'Intro',
    sections: [
      {
        heading: '1. Change one variable while controlling others',
        body: 'Randomization balances unknown confounders across control and treatment groups so observed differences actually reflect the intervention.',
      },
    ],
  },

  // Business & Humanities & Exam Prep
  {
    id: 'lesson-business-1',
    topic: 'Business & Entrepreneurship',
    category: 'Business & Humanities',
    title: 'Unit Economics, Margins & Customer Payback',
    subtitle: 'Know whether growth creates profit or accelerates cash burn',
    duration: '6 min',
    progress: 0,
    xpReward: 115,
    level: 'Intermediate',
    sections: [
      {
        heading: '1. Gross margin funds everything else',
        body: 'Revenue minus direct delivery costs leaves gross profit. Healthy software or digital products need strong unit margins to survive support and marketing costs.',
      },
      {
        heading: '2. Track CAC payback in months',
        body: 'Measure how many months of gross profit from one customer it takes to recover what you spent acquiring them.',
      },
    ],
  },
  {
    id: 'lesson-languages-1',
    topic: 'Languages',
    category: 'Business & Humanities',
    title: 'High-Frequency Roots & Active Output Drills',
    subtitle: 'Reach conversational range with the top 500 functional frames',
    duration: '5 min',
    progress: 0,
    xpReward: 95,
    level: 'Intro',
    sections: [
      {
        heading: '1. Learn sentence frames, not isolated nouns',
        body: 'Pairing core verbs ("I want to…", "Could you…", "Because…") with everyday vocabulary unlocks real conversation far faster than memorizing random word lists.',
      },
    ],
  },
  {
    id: 'lesson-design-1',
    topic: 'Design',
    category: 'Arts & Lifestyle',
    title: 'Typographic Scale, Contrast & 8px Spatial Rhythm',
    subtitle: 'Why quiet alignment feels more authoritative than extra decoration',
    duration: '5 min',
    progress: 0,
    xpReward: 105,
    level: 'Intermediate',
    sections: [
      {
        heading: '1. Establish three clear text levels',
        body: 'Pair confident display headings, comfortable 15px body text, and restrained muted metadata so readers scan effortlessly.',
      },
    ],
  },
  {
    id: 'lesson-history-1',
    topic: 'History',
    category: 'Business & Humanities',
    title: 'Reading Primary Sources & Trade Network Shifts',
    subtitle: 'Separate who wrote a chronicle from what actually changed on the ground',
    duration: '5 min',
    progress: 0,
    xpReward: 95,
    level: 'Intro',
    sections: [
      {
        heading: '1. Ask who paid for the record',
        body: 'Royal inscriptions emphasize triumph; tax ledgers, ship manifests, and letters reveal everyday prices, migration, and diplomacy.',
      },
    ],
  },
  {
    id: 'lesson-geography-1',
    topic: 'Geography',
    category: 'Business & Humanities',
    title: 'River Basins, Ports & Why Cities Form Where They Do',
    subtitle: 'How topography and transport bottlenecks shape population density',
    duration: '5 min',
    progress: 0,
    xpReward: 95,
    level: 'Intro',
    sections: [
      {
        heading: '1. Break-of-bulk points become hubs',
        body: 'Wherever cargo must transfer from ocean vessels to river barges or rail lines, warehouses, finance, and dense neighborhoods cluster.',
      },
    ],
  },
  {
    id: 'lesson-health-1',
    topic: 'Health',
    category: 'Arts & Lifestyle',
    title: 'Circadian Anchors, Recovery & Zone 2 Endurance',
    subtitle: 'Practical habits that compound energy and mental clarity',
    duration: '5 min',
    progress: 0,
    xpReward: 90,
    level: 'Intro',
    sections: [
      {
        heading: '1. Morning light sets evening sleep timing',
        body: 'Consistent wake times and bright outdoor light early in the day anchor melatonin release roughly 14–16 hours later.',
      },
    ],
  },
  {
    id: 'lesson-examprep-1',
    topic: 'Exam Preparation',
    category: 'Core & STEM',
    title: 'Active Recall, Spaced Intervals & Timed Past Papers',
    subtitle: 'Replace passive highlighting with retrieval drills that stick',
    duration: '6 min',
    progress: 0,
    xpReward: 130,
    level: 'Deep Dive',
    isPro: true,
    sections: [
      {
        heading: '1. Close the book before testing yourself',
        body: 'Re-reading feels fluent because you recognize words. Struggling to recall from blank paper builds actual exam memory pathways.',
      },
      {
        heading: '2. Maintain an error log',
        body: 'Categorize missed practice questions into concept gaps vs misreads vs timing pressure—and review only your error log every 3 days.',
      },
    ],
  },
  {
    id: 'lesson-personal-1',
    topic: 'Personal Development',
    category: 'Business & Humanities',
    title: 'Time-Blocking & Single-Tab Deep Practice',
    subtitle: 'Protect 90-minute focus sprints from shallow context switching',
    duration: '4 min',
    progress: 0,
    xpReward: 90,
    level: 'Intro',
    sections: [
      {
        heading: '1. Attention residue costs 15–20 minutes',
        body: 'Checking chat mid-problem leaves part of your working memory stuck on the message. Batch replies after one clear milestone.',
      },
    ],
  },
  {
    id: 'lesson-arts-1',
    topic: 'Arts & Creativity',
    category: 'Arts & Lifestyle',
    title: 'Thumbnails, Value Contrast & Creative Constraints',
    subtitle: 'Test ten small compositions in five minutes before committing',
    duration: '5 min',
    progress: 0,
    xpReward: 95,
    level: 'Intro',
    sections: [
      {
        heading: '1. Design in three values first',
        body: 'If a composition reads clearly using just black, mid-gray, and light paper at postage-stamp size, color and detail will elevate it automatically.',
      },
    ],
  },
];

export const EXPANDED_LEARNING_PATHS: LearningPath[] = [
  {
    id: 'path-programming-web',
    topic: 'JavaScript',
    category: 'Programming',
    title: 'Full-Stack Web Foundations',
    description: 'Master HTML structure, CSS layout systems, async JavaScript, and relational SQL.',
    lessonIds: ['lesson-html-1', 'lesson-css-1', 'lesson-js-1', 'lesson-sql-1'],
    badgeName: 'Web Architect',
  },
  {
    id: 'path-programming-systems',
    topic: 'Python',
    category: 'Programming',
    title: 'Algorithms & Systems Languages',
    description: 'Build fluency across Python pipelines, modern Java types, PHP safety, and C++ RAII.',
    lessonIds: ['lesson-python-1', 'lesson-python-2', 'lesson-java-1', 'lesson-cpp-1', 'lesson-php-1'],
    badgeName: 'Systems Builder',
  },
  {
    id: 'path-science-core',
    topic: 'Physics',
    category: 'Science',
    title: 'Natural Science Core',
    description: 'Connect cellular energy, stoichiometry, Newtonian mechanics, and cosmic scale.',
    lessonIds: ['lesson-gensci-1', 'lesson-biology-1', 'lesson-chemistry-1', 'lesson-physics-1', 'lesson-astronomy-1'],
    badgeName: 'Lab Thinker',
  },
  {
    id: 'path-founders-craft',
    topic: 'Business & Entrepreneurship',
    category: 'Business & Humanities',
    title: 'Strategy, Exam & Focus Mastery',
    description: 'Sharpen unit economics, active recall exam prep, and deliberate deep work.',
    lessonIds: ['lesson-business-1', 'lesson-examprep-1', 'lesson-personal-1', 'lesson-design-1'],
    badgeName: 'Sharp Strategist',
  },
];

export const EXPANDED_QUIZ_BANK: QuizQuestion[] = [
  {
    id: 'q-py-1',
    topic: 'Python',
    category: 'Programming',
    difficulty: 'Intro',
    prompt: 'Why is checking `key in my_dict` dramatically faster than `item in my_list` on 100,000 elements?',
    options: [
      'Dictionaries store values sorted alphabetically',
      'Dictionaries use hash-table lookups averaging O(1) time',
      'Lists compress strings before searching',
      'Python compiles dictionaries to C++ automatically',
    ],
    correctIndex: 1,
    explanation: 'Python dictionaries hash keys directly to bucket slots for O(1) average membership checks, whereas lists scan linearly O(n).',
    xpReward: 45,
  },
  {
    id: 'q-js-1',
    topic: 'JavaScript',
    category: 'Programming',
    difficulty: 'Intermediate',
    prompt: 'Which runs FIRST after the synchronous call stack clears in JavaScript?',
    options: [
      'setTimeout(fn, 0)',
      'requestAnimationFrame',
      'Pending Promise .then() microtasks',
      'setInterval callbacks',
    ],
    correctIndex: 2,
    explanation: 'The event loop drains the entire Promise microtask queue immediately after the current call stack empties before moving to macrotasks.',
    xpReward: 45,
  },
  {
    id: 'q-sql-1',
    topic: 'SQL',
    category: 'Programming',
    difficulty: 'Intermediate',
    prompt: 'Which SQL join keeps all rows from the left table even when no matching row exists in the right table?',
    options: ['INNER JOIN', 'CROSS JOIN', 'LEFT JOIN', 'SELF JOIN'],
    correctIndex: 2,
    explanation: 'LEFT JOIN preserves every row from the left table and fills unmatched right-side columns with NULL.',
    xpReward: 45,
  },
  {
    id: 'q-bio-1',
    topic: 'Biology',
    category: 'Science',
    difficulty: 'Intro',
    prompt: 'Which cellular process generates the largest ATP yield per molecule of glucose?',
    options: [
      'Anaerobic fermentation',
      'Oxidative phosphorylation in mitochondria',
      'Passive osmosis',
      'Cytosolic glycolysis alone',
    ],
    correctIndex: 1,
    explanation: 'With oxygen present as the final electron acceptor, mitochondrial oxidative phosphorylation produces ~30–32 ATP total per glucose.',
    xpReward: 40,
  },
  {
    id: 'q-chem-1',
    topic: 'Chemistry',
    category: 'Science',
    difficulty: 'Intermediate',
    prompt: 'In a reaction `2H₂ + O₂ → 2H₂O`, if you have 4 moles of H₂ and 1 mole of O₂, what is the limiting reactant?',
    options: ['H₂', 'O₂', 'H₂O', 'Both run out equally'],
    correctIndex: 1,
    explanation: '4 moles of H₂ require 2 moles of O₂ to react completely. Having only 1 mole of O₂ makes O₂ the limiting reactant.',
    xpReward: 45,
  },
  {
    id: 'q-phys-1',
    topic: 'Physics',
    category: 'Science',
    difficulty: 'Intermediate',
    prompt: 'During a perfectly inelastic collision where two skaters hold onto each other, what quantity is strictly conserved (assuming zero net external force)?',
    options: [
      'Kinetic energy only',
      'Total linear momentum',
      'Individual speeds',
      'Potential energy',
    ],
    correctIndex: 1,
    explanation: 'Some kinetic energy turns into internal energy/heat, but total vector momentum remains conserved whenever external net impulse is zero.',
    xpReward: 45,
  },
  {
    id: 'q-biz-1',
    topic: 'Business & Entrepreneurship',
    category: 'Business & Humanities',
    difficulty: 'Intermediate',
    prompt: 'What does CAC payback period measure?',
    options: [
      'Total venture funding raised',
      'Months of gross profit needed to recover customer acquisition cost',
      'Annual employee retention rate',
      'Website bounce percentage',
    ],
    correctIndex: 1,
    explanation: 'CAC payback tells you how quickly gross margin from a newly acquired customer returns the cash spent to acquire them.',
    xpReward: 45,
  },
  {
    id: 'q-exam-1',
    topic: 'Exam Preparation',
    category: 'Core & STEM',
    difficulty: 'Intro',
    prompt: 'Which study technique produces stronger long-term exam recall than re-reading highlighted notes?',
    options: [
      'Highlighting in three different colors',
      'Testing yourself from a blank page (active recall) spaced across days',
      'Reading notes once for 6 straight hours before sleep',
      'Listening to lectures at 2x speed without pauses',
    ],
    correctIndex: 1,
    explanation: 'Spaced active retrieval forces memory reconstruction, beating passive recognition every time.',
    xpReward: 45,
  },
];
