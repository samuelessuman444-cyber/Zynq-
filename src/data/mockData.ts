import {
  AchievementItem,
  Author,
  ChatThread,
  FeedPost,
  LearningPath,
  LessonCourse,
  NotificationItem,
  QuizQuestion,
  TopicName,
  TopicOrbit,
} from '../types/zynq';

export const TOPICS: TopicName[] = [
  'Mathematics',
  'Football',
  'Music',
  'Technology',
  'Fashion',
  'Comedy',
];

export const CURRENT_USER: Author & {
  xp: number;
  nextLevelXp: number;
  level: number;
  streakDays: number;
} = {
  id: 'user-me',
  name: 'Maya Okafor',
  handle: 'maya.okafor',
  avatarUrl: '/src/assets/images/avatar_user_main_1796498627830.jpg',
  initials: 'MO',
  bio: 'Industrial design notes, 5-a-side tactical clips, and late-night calculus refreshers. Keeping curiosity practical.',
  followers: 1420,
  following: 284,
  xp: 1840,
  nextLevelXp: 2400,
  level: 7,
  streakDays: 11,
};

export const AUTHORS: Record<string, Author> = {
  tunde: {
    id: 'auth-tunde',
    name: 'Tunde Adeyemi',
    handle: 'tunde.calc',
    initials: 'TA',
    bio: 'Applied math tutor breaking down geometry and probability without jargon.',
    followers: 18400,
    following: 312,
    isFollowing: true,
    verifiedRole: 'Mathematics',
  },
  marcus: {
    id: 'auth-marcus',
    name: 'Marcus Reid',
    handle: 'marcus_10',
    initials: 'MR',
    bio: 'Grassroots coach & film analyst. Half-spaces, pressing triggers, cage football.',
    followers: 9340,
    following: 410,
    isFollowing: true,
    verifiedRole: 'Football',
  },
  naya: {
    id: 'auth-naya',
    name: 'Naya Lin',
    handle: 'naya.wav',
    initials: 'NL',
    bio: 'Session keys, Rhodes voicings, and tape loops out of Hackney.',
    followers: 24100,
    following: 195,
    isFollowing: false,
    verifiedRole: 'Music',
  },
  kieran: {
    id: 'auth-kieran',
    name: 'Kieran Patel',
    handle: 'dev_kieran',
    initials: 'KP',
    bio: 'Firmware & small hardware builds. Writing about latency and repairability.',
    followers: 12750,
    following: 528,
    isFollowing: true,
    verifiedRole: 'Technology',
  },
  sara: {
    id: 'auth-sara',
    name: 'Sara Lindqvist',
    handle: 'sara.cut',
    initials: 'SL',
    bio: 'Pattern maker working with heavyweight wool, selvedge, and zero-waste cuts.',
    followers: 15900,
    following: 244,
    isFollowing: false,
    verifiedRole: 'Fashion',
  },
  femi: {
    id: 'auth-femi',
    name: 'Femi Balogun',
    handle: 'femi_dry',
    initials: 'FB',
    bio: 'Observational standup notes and deadpan observations from daily commutes.',
    followers: 31200,
    following: 180,
    isFollowing: true,
    verifiedRole: 'Comedy',
  },
};

export const INITIAL_POSTS: FeedPost[] = [
  {
    id: 'post-4',
    kind: 'video',
    topic: 'Music',
    author: AUTHORS.naya,
    timeAgo: '2h',
    caption:
      'One minute breakdown: swap a standard minor 7th for a rootless m9 voicing with the 9th rubbed right against the minor 3rd. #Music',
    videoDuration: '0:54',
    videoPosterUrl: '/src/assets/images/video_music_synth_1796498628146.jpg',
    videoVisualMode: 'synth',
    isReel: true,
    isFallbackSample: true,
    likes: 295,
    liked: false,
    commentsCount: 31,
    shares: 42,
    views: 1840,
    saved: false,
    comments: [],
  },
  {
    id: 'post-9',
    kind: 'video',
    topic: 'Football',
    author: AUTHORS.marcus,
    timeAgo: '8h',
    caption:
      '42-second board breakdown: why baiting the opposite fullback creates a free 2v1 pocket inside the right half-space. #Football',
    videoDuration: '0:42',
    videoPosterUrl: '/src/assets/images/post_football_dusk_1796498626341.jpg',
    videoVisualMode: 'tactics',
    isReel: true,
    isFallbackSample: true,
    likes: 311,
    liked: false,
    commentsCount: 29,
    shares: 48,
    views: 2410,
    saved: false,
    comments: [],
  },
];

export const SAMPLE_FALLBACK_REELS: FeedPost[] = INITIAL_POSTS;

export const TOPIC_ORBITS: TopicOrbit[] = [
  {
    name: 'Mathematics',
    followers: '48.2k',
    followersCount: 48200,
    activeToday: '312 notes',
    summary: 'Visual proofs, linear algebra intuition, probability puzzles, and clean derivations.',
    isJoined: true,
  },
  {
    name: 'Football',
    followers: '92.6k',
    followersCount: 92600,
    activeToday: '640 clips',
    summary: 'Half-space tactics, pressing geometry, first-touch drills, and local pitch culture.',
    isJoined: true,
  },
  {
    name: 'Music',
    followers: '61.4k',
    followersCount: 61400,
    activeToday: '285 loops',
    summary: 'Chord voicings, analog synthesis, drum pocket theory, and arrangement breakdowns.',
    isJoined: false,
  },
  {
    name: 'Technology',
    followers: '74.9k',
    followersCount: 74900,
    activeToday: '418 builds',
    summary: 'Systems thinking, custom hardware, latency craft, and human-scale software.',
    isJoined: true,
  },
  {
    name: 'Fashion',
    followers: '39.8k',
    followersCount: 39800,
    activeToday: '194 cuts',
    summary: 'Pattern geometry, textile weight, tailoring details, and utilitarian silhouettes.',
    isJoined: false,
  },
  {
    name: 'Comedy',
    followers: '83.1k',
    followersCount: 83100,
    activeToday: '510 bits',
    summary: 'Dry observations, tight setups, timing mechanics, and everyday absurdity.',
    isJoined: false,
  },
];

export const LESSON_COURSES: LessonCourse[] = [
  {
    id: 'lesson-math-1',
    topic: 'Mathematics',
    title: 'Bayes’ Theorem Without Formulas First',
    subtitle: 'Updating intuition with area diagrams before touching algebra',
    duration: '6 min',
    progress: 68,
    xpReward: 120,
    level: 'Intro',
    sections: [
      {
        heading: '1. Start with a crowd, not percentages',
        body: 'Whenever a conditional probability problem feels slippery, convert percentages into a concrete group of 1,000 people. Human intuition handles counts far better than nested decimals.',
        note: 'Example: 1% prevalence means 10 actual cases out of 1,000.',
      },
      {
        heading: '2. Compare true positives against false alarms',
        body: 'Even a 95% accurate test triggers ~50 false positives among 990 unaffected people. Your updated belief is simply True Positives divided by All Positives.',
      },
      {
        heading: '3. Why priors anchor reality',
        body: 'Rare events require disproportionately strong evidence to become likely. That ratio—not test accuracy alone—governs real-world decisions from diagnostics to spam filters.',
      },
    ],
  },
  {
    id: 'lesson-math-2',
    topic: 'Mathematics',
    title: 'Euler’s Identity as Unit-Circle Motion',
    subtitle: 'Picturing imaginary exponents as smooth rotation rather than algebra magic',
    duration: '5 min',
    progress: 0,
    xpReward: 110,
    level: 'Intermediate',
    sections: [
      {
        heading: '1. Multiplication by i is a 90° turn',
        body: 'On the complex plane, multiplying any point by i rotates it a quarter-turn counterclockwise without changing its distance from zero.',
      },
      {
        heading: '2. Continuous rotation at angle θ',
        body: 'The expression e^(iθ) traces the unit circle at unit speed. At θ = π radians (halfway around), you arrive directly at -1.',
        note: 'Therefore e^(iπ) + 1 = 0 simply says: walk halfway around the circle and step right by 1 to return to zero.',
      },
    ],
  },
  {
    id: 'lesson-football-1',
    topic: 'Football',
    title: 'Reading Pressing Triggers in 4-4-2',
    subtitle: 'How one backward pass sets off a coordinated touchline trap',
    duration: '5 min',
    progress: 35,
    xpReward: 100,
    level: 'Intermediate',
    sections: [
      {
        heading: '1. The cover shadow is your extra defender',
        body: 'A smart striker doesn’t sprint straight at the ball-carrier. They arc their run so the goalkeeper or nearest center-back falls directly inside their passing shadow.',
      },
      {
        heading: '2. Wait for the bounce pass',
        body: 'The best cue to jump is a square pass toward a fullback facing their own touchline. With limited vision and the sideline acting as a defender, options drop to two.',
      },
    ],
  },
  {
    id: 'lesson-music-1',
    topic: 'Music',
    title: 'Rootless Voicings & Voice Leading',
    subtitle: 'Moving two fingers instead of jumping your whole hand',
    duration: '7 min',
    progress: 100,
    xpReward: 140,
    level: 'Intermediate',
    sections: [
      {
        heading: '1. Let the bass player own the root',
        body: 'When you drop the root from your left hand, you free up room for the 3rd, 7th, 9th, and 13th—the guide tones that actually define chord color.',
      },
      {
        heading: '2. Half-step gravity in ii–V–I',
        body: 'Notice how the 7th of Dm9 (C) slides down a single semitone to become the 3rd of G13 (B). Minimal motion makes progressions sound inevitable.',
      },
    ],
  },
  {
    id: 'lesson-tech-1',
    topic: 'Technology',
    title: 'Why 16ms Still Rules Interface Feel',
    subtitle: 'Frame budgets, input latency, and compositor-only motion',
    duration: '5 min',
    progress: 20,
    xpReward: 110,
    level: 'Deep Dive',
    sections: [
      {
        heading: '1. Stay off the layout thread during drags',
        body: 'Mutating top, left, or width forces geometry recalculation on every frame. Animating transform and opacity keeps work on the GPU compositor.',
      },
      {
        heading: '2. Perception beats raw throughput',
        body: 'Users tolerate slower background work when immediate tactile confirmation arrives within 100ms of touch.',
      },
    ],
  },
  {
    id: 'lesson-fashion-1',
    topic: 'Fashion',
    title: 'Cloth Weight, GSM & Silhouette Drape',
    subtitle: 'Choosing fabric density to match structural intent',
    duration: '4 min',
    progress: 0,
    xpReward: 90,
    level: 'Intro',
    sections: [
      {
        heading: '1. GSM tells you mass, weave tells you stiffness',
        body: 'A 380gsm loose-weave wool collapses softly over the shoulder, whereas a 320gsm tight twill holds an architectural box cut.',
      },
      {
        heading: '2. Seam placement shifts posture',
        body: 'Moving a shoulder seam 1.2cm forward gives arms clean forward reach without widening the silhouette.',
      },
    ],
  },
  {
    id: 'lesson-comedy-1',
    topic: 'Comedy',
    title: 'The Rule of Three & Misdirection Timing',
    subtitle: 'Building a quiet pattern before breaking it on beat three',
    duration: '4 min',
    progress: 0,
    xpReward: 90,
    level: 'Intro',
    sections: [
      {
        heading: '1. Two establishes, three subverts',
        body: 'Item one sets the premise, item two confirms the rhythm, and item three lands just outside expectation while still obeying the same logic.',
      },
      {
        heading: '2. Trim every filler syllable',
        body: 'Put the surprise word at the very end of the sentence so the laugh lands cleanly without stepping on your own setup.',
      },
    ],
  },
];

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'path-math',
    topic: 'Mathematics',
    title: 'Visual Intuition Track',
    description: 'Build geometric instincts for probability and complex rotation before equations.',
    lessonIds: ['lesson-math-1', 'lesson-math-2'],
    badgeName: 'Geometric Thinker',
  },
  {
    id: 'path-football',
    topic: 'Football',
    title: 'Tactical Press & Space',
    description: 'Read cover shadows, touchline traps, and half-space pockets.',
    lessonIds: ['lesson-football-1'],
    badgeName: 'Touchline Tactician',
  },
  {
    id: 'path-music',
    topic: 'Music',
    title: 'Harmonic Voicings',
    description: 'Smooth guide-tone voice leading and modern keyboard chord shells.',
    lessonIds: ['lesson-music-1'],
    badgeName: 'Guide Tone Ear',
  },
  {
    id: 'path-tech',
    topic: 'Technology',
    title: 'Low-Latency Systems',
    description: 'Frame budgets, compositor pipelines, and tactile responsiveness.',
    lessonIds: ['lesson-tech-1'],
    badgeName: 'Frame Crafter',
  },
  {
    id: 'path-fashion',
    topic: 'Fashion',
    title: 'Pattern & Drape',
    description: 'Fabric weight, weave stiffness, and functional seam geometry.',
    lessonIds: ['lesson-fashion-1'],
    badgeName: 'Atelier Eye',
  },
  {
    id: 'path-comedy',
    topic: 'Comedy',
    title: 'Setup & Subversion',
    description: 'Pattern rhythm, deadpan timing, and compact punchlines.',
    lessonIds: ['lesson-comedy-1'],
    badgeName: 'Clean Beat',
  },
];

export const DAILY_CHALLENGE: QuizQuestion = {
  id: 'daily-1',
  topic: 'Mathematics',
  prompt:
    'A fair 6-sided die is rolled twice. Without counting every pair one by one, what is the probability that both rolls show the exact same number?',
  options: ['1 / 36', '1 / 6', '1 / 12', '2 / 6'],
  correctIndex: 1,
  explanation:
    'The first roll can be anything (probability 1). The second roll simply needs to match whatever came up first—a 1 in 6 chance.',
  xpReward: 60,
};

export const PREVIEW_QUIZ: QuizQuestion[] = [
  {
    id: 'q-1',
    topic: 'Music',
    prompt: 'Which two chord tones form the essential "guide tone" shell of a seventh chord?',
    options: ['Root and 5th', '3rd and 7th', '5th and 9th', 'Root and 9th'],
    correctIndex: 1,
    explanation:
      'The 3rd defines major vs minor quality, while the 7th determines harmonic tension and function.',
    xpReward: 40,
  },
  {
    id: 'q-2',
    topic: 'Football',
    prompt: 'What is the primary purpose of an arcing pressing run toward a defender?',
    options: [
      'To cover more distance for stamina',
      'To block a passing lane inside the cover shadow',
      'To draw an offside trap',
      'To force a throw-in every time',
    ],
    correctIndex: 1,
    explanation:
      'Curving the approach cuts off the central or backward switch while closing down the ball-carrier.',
    xpReward: 40,
  },
  {
    id: 'q-3',
    topic: 'Technology',
    prompt: 'Which CSS properties can be animated on the compositor without triggering layout recalculation?',
    options: [
      'width and margin-left',
      'top and height',
      'transform and opacity',
      'padding and border-width',
    ],
    correctIndex: 2,
    explanation:
      'Transform and opacity bypass layout and paint stages, running smoothly at 60–120fps.',
    xpReward: 40,
  },
  {
    id: 'q-4',
    topic: 'Mathematics',
    prompt: 'When a medical test has 95% accuracy for a rare 1% condition, why are many positive results still false alarms?',
    options: [
      'The math reverses when percentages are odd',
      'Because the unaffected group (99%) is much larger than the affected group (1%)',
      'Tests always lose accuracy after 1,000 samples',
      'Priors cancel out false positives automatically',
    ],
    correctIndex: 1,
    explanation:
      'Even a small false-positive rate (5%) applied to a huge healthy population (990 of 1,000) outnumbers true positives from a 1% base rate.',
    xpReward: 45,
  },
  {
    id: 'q-5',
    topic: 'Fashion',
    prompt: 'What does GSM measure when evaluating tailored coat or jersey fabric?',
    options: [
      'Stitch density per sleeve seam',
      'Grams per square meter (fabric weight)',
      'Garment shrinkage margin',
      'Grain slope angle',
    ],
    correctIndex: 1,
    explanation:
      'GSM stands for grams per square meter—combined with weave tightness, it determines how stiff or fluid a garment drapes.',
    xpReward: 40,
  },
  {
    id: 'q-6',
    topic: 'Comedy',
    prompt: 'In the Rule of Three structure, what is the role of the second beat?',
    options: [
      'Deliver the loudest punchline',
      'Introduce a completely unrelated topic',
      'Confirm the expected pattern so beat three can break it cleanly',
      'Repeat the setup word-for-word',
    ],
    correctIndex: 2,
    explanation:
      'Beat one sets a premise and beat two locks in the pattern; without beat two confirming the rhythm, beat three has nothing to subvert.',
    xpReward: 40,
  },
];

export const INITIAL_CHATS: ChatThread[] = [];
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];
export const ACHIEVEMENTS: AchievementItem[] = [];
