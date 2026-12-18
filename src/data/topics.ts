import type { EnglishLevel, TopicItem, VoiceName } from '../types';

export const ASSETS = {
  tutorMark: '/src/assets/images/speakeasy_tutor_mark_1797530513856.jpg',
  welcomeScene: '/src/assets/images/speakeasy_welcome_scene_1797530514274.jpg',
  topicMovies: '/src/assets/images/topic_movies_stories_1797530516428.jpg',
  topicTravel: '/src/assets/images/topic_daily_travel_1797530517783.jpg',
  topicFood: '/src/assets/images/topic_food_culture_1797530517449.jpg',
  topicMusic: '/src/assets/images/topic_music_reels_1797530516327.jpg',
} as const;

export const LEVEL_META: Record<
  EnglishLevel,
  { label: string; shortDesc: string; band: string }
> = {
  beginner: {
    label: 'Beginner',
    band: 'A1–A2',
    shortDesc: 'Short, clear sentences and everyday words at a gentle pace.',
  },
  intermediate: {
    label: 'Intermediate',
    band: 'B1–B2',
    shortDesc: 'Natural daily chat with helpful new expressions woven in.',
  },
  advanced: {
    label: 'Advanced',
    band: 'C1–C2',
    shortDesc: 'Nuanced, idiomatic conversation and richer vocabulary.',
  },
};

export const VOICE_OPTIONS: Array<{ id: VoiceName; label: string; tone: string }> = [
  { id: 'Kore', label: 'Kore', tone: 'Warm' },
  { id: 'Puck', label: 'Puck', tone: 'Bright' },
  { id: 'Zephyr', label: 'Zephyr', tone: 'Calm' },
];

export function getDefaultGreeting(level: EnglishLevel): { text: string; hints: string[] } {
  if (level === 'beginner') {
    return {
      text: "Hi! Welcome! I'm SpeakEasy, and I'm excited to practice English with you.\n\nLet's start with something simple. What do you like to do in your free time?",
      hints: [
        'I like watching videos on my phone.',
        'I usually listen to music and relax.',
        'I enjoy spending time with my friends.',
      ],
    };
  }
  if (level === 'advanced') {
    return {
      text: "Hi! Welcome! I'm SpeakEasy, and I'm excited to practice English with you.\n\nTo kick things off, how have you been unwinding in your free time lately?",
      hints: [
        'Lately I have been getting lost in...',
        'Honestly, my favorite way to decompress is...',
        'I recently picked up a habit of...',
      ],
    };
  }
  return {
    text: "Hi! Welcome! I'm SpeakEasy, and I'm excited to practice English with you.\n\nLet's start with an everyday topic. What do you like to do in your free time?",
    hints: [
      'I usually scroll through reels to relax.',
      'I like watching movies or listening to music.',
      'I love grabbing coffee or going for walks.',
    ],
  };
}

export const TOPICS: TopicItem[] = [
  {
    id: 'movies-stories',
    title: 'Movies and stories',
    category: 'Culture',
    description: 'Talk about favorite films, tearjerkers, endings you loved, or shows you watched late at night.',
    image: ASSETS.topicMovies,
    imageAlt: 'Pocket journal, vintage paper cinema tickets, and reading glasses on a stone cafe table',
    openers: {
      beginner: {
        text: "Movies are a great topic! It's fun to share the stories we enjoy.\n\nWhat is the last movie or show you watched?",
        hints: ['The last movie I watched was...', 'I really like sad romance movies.', 'I watched a comedy with my family.'],
      },
      intermediate: {
        text: "I love talking about movies and shows! Some stories really stay with you long after they end.\n\nDo you usually prefer happy endings or emotional, sad stories?",
        hints: ['I definitely prefer sad stories because...', 'Usually I like happy endings to relax.', 'It really depends on my mood, like...'],
      },
      advanced: {
        text: "Great choice — nothing sparks a better conversation than a story that leaves an impression.\n\nWhat is a film or series that stayed with you far longer than you expected?",
        hints: ['One film that genuinely lingered with me is...', 'I am drawn to bittersweet stories where...', 'Most recently, I was blown away by...'],
      },
    },
  },
  {
    id: 'free-time-reels',
    title: 'Music, reels, and unwinding',
    category: 'Everyday',
    description: 'Chat about what pops up on your feed, songs on repeat, and how you spend quiet evenings.',
    image: ASSETS.topicMusic,
    imageAlt: 'Matte charcoal headphones resting beside a kraft record sleeve on a sunlit oak desk',
    openers: {
      beginner: {
        text: "We all need time to relax after a busy day! Music and short videos make that easy.\n\nWhat kind of videos or songs do you like the most?",
        hints: ['I like funny videos and sad songs.', 'I watch a lot of short reels.', 'I listen to pop music every night.'],
      },
      intermediate: {
        text: "It is so easy to lose track of time when you're relaxing with headphones on or scrolling through reels.\n\nWhat kind of short videos or music have you been into lately?",
        hints: ['I have been watching a lot of...', 'Lately I cannot stop listening to...', 'Before bed I usually put on...'],
      },
      advanced: {
        text: "The algorithm tends to know our moods better than we do sometimes.\n\nWhat kind of music, podcasts, or short clips have been dominating your downtime lately?",
        hints: ['My feed has been completely full of...', 'Whenever I need to switch off, I...', 'I stumbled across this great artist who...'],
      },
    },
  },
  {
    id: 'travel-places',
    title: 'Travel and quiet journeys',
    category: 'Places',
    description: 'Share a memorable trip, a scenic ride, or the one place at the top of your wish list.',
    image: ASSETS.topicTravel,
    imageAlt: 'Train compartment table with an open travel notebook and espresso cup looking out at misty hills',
    openers: {
      beginner: {
        text: "Talking about travel is always exciting, even from home!\n\nIf you could visit one city or country next month, where would you go?",
        hints: ['I would love to visit Japan.', 'I want to go somewhere near the beach.', 'I want to see the mountains.'],
      },
      intermediate: {
        text: "There is something special about stepping into a new place, even for just a weekend.\n\nWhat is one trip you still think about often, and what made it memorable?",
        hints: ['My favorite trip so far was to...', 'What I remember most is the...', 'I have not traveled far yet, but...'],
      },
      advanced: {
        text: "Some people travel for the landmarks, and others travel for the slow mornings in an unfamiliar neighborhood.\n\nWhat kind of traveler are you, and where has felt most rewarding to explore?",
        hints: ['I lean toward slow travel where I can...', 'A place that completely surprised me was...', 'Even on a short trip, I love...'],
      },
    },
  },
  {
    id: 'food-comfort',
    title: 'Food and comfort meals',
    category: 'Everyday',
    description: 'Describe home-cooked dishes, street food you crave, coffee habits, or cooking disasters.',
    image: ASSETS.topicFood,
    imageAlt: 'Two handmade ceramic bowls, fresh herbs, and warm tea on a sunlit limestone table',
    openers: {
      beginner: {
        text: "Food is one of the easiest and best things to talk about!\n\nWhat is your favorite meal to eat when you feel tired or hungry?",
        hints: ['My favorite comfort food is...', 'I really love eating noodles and tea.', 'I like food cooked by my mom.'],
      },
      intermediate: {
        text: "Everyone has that one dish that instantly makes a long day feel better.\n\nWhat is your go-to comfort food, and do you like cooking it yourself or ordering in?",
        hints: ['My go-to comfort meal is definitely...', 'I prefer ordering in because...', 'I actually love making it at home...'],
      },
      advanced: {
        text: "Food carries so much memory — sometimes a single smell takes you straight back years.\n\nIs there a dish tied to a specific memory or person that you still crave?",
        hints: ['Whenever it rains, I immediately crave...', 'There is a family dish that always...', 'Nothing beats the street food I had...'],
      },
    },
  },
  {
    id: 'daily-routines',
    title: 'Mornings and small habits',
    category: 'Everyday',
    description: 'Practice talking about your schedule, favorite part of the day, and tiny habits that keep you grounded.',
    openers: {
      beginner: {
        text: "Let's chat about your daily life! Everyone has their own rhythm.\n\nAre you a morning person, or do you like staying up late at night?",
        hints: ['I am a night person for sure.', 'I like waking up early in the morning.', 'I wake up early, but I feel sleepy.'],
      },
      intermediate: {
        text: "It's always interesting to hear how different people structure their day.\n\nWhat is your favorite part of your normal weekday, and why?",
        hints: ['My favorite part is definitely the evening...', 'I really look forward to my first...', 'Honestly, the quiet hour right before...'],
      },
      advanced: {
        text: "Small routines shape our days far more than big resolutions ever seem to.\n\nWhat is one tiny daily habit that makes a surprisingly big difference in your mood?",
        hints: ['Taking even twenty minutes to...', 'I have noticed my whole day shifts when...', 'I am still trying to build the habit of...'],
      },
    },
  },
  {
    id: 'friendships-people',
    title: 'Friends and first impressions',
    category: 'Relationships',
    description: 'Talk about how you met a close friend, making small talk, and what makes someone easy to be around.',
    openers: {
      beginner: {
        text: "Talking about good friends always brings up nice memories.\n\nHow did you meet your best friend?",
        hints: ['We met at school a few years ago.', 'We used to live in the same street.', 'We met online and talked every day.'],
      },
      intermediate: {
        text: "Sometimes you meet someone and feel comfortable with them right away, almost like you've known them for years.\n\nWhat kind of personality makes you feel most relaxed around a person?",
        hints: ['I feel relaxed around people who...', 'I really appreciate someone with a good...', 'I am a bit shy at first, so...'],
      },
      advanced: {
        text: "The way we make and keep friendships changes a lot as we grow older.\n\nWhat separates a casual acquaintance from a friend you can genuinely be yourself with?",
        hints: ['For me, it comes down to whether...', 'I think comfort in silence says...', 'The friendships that last are usually...'],
      },
    },
  },
  {
    id: 'work-study',
    title: 'Work, study, and goals',
    category: 'Growth',
    description: 'Practice describing what you are learning, projects you care about, or what you hope to do next.',
    openers: {
      beginner: {
        text: "It is wonderful that you are taking time to practice English!\n\nAre you a student right now, or do you have a job?",
        hints: ['I am a student right now.', 'I work in an office.', 'I am looking for a new job.'],
      },
      intermediate: {
        text: "Practicing English for work or study is such a practical goal.\n\nWhat are you focusing on right now — classes, a job, or a personal skill you want to build?",
        hints: ['Right now I am focusing on...', 'One skill I really want to improve is...', 'I am studying because I hope to...'],
      },
      advanced: {
        text: "Balancing day-to-day responsibilities with longer-term ambitions is never effortless.\n\nWhat project or goal has been occupying most of your energy lately?",
        hints: ['At the moment, I am pouring energy into...', 'The trickiest part has been figuring out...', 'I am hoping to transition toward...'],
      },
    },
  },
  {
    id: 'weekend-plans',
    title: 'Weekends and ideal days',
    category: 'Everyday',
    description: 'Describe a recent weekend, fun plans coming up, or your dream day off with zero errands.',
    openers: {
      beginner: {
        text: "Weekends are the best time to slow down and recharge!\n\nWhat do you usually do on Sundays?",
        hints: ['On Sundays I sleep late and rest.', 'I usually stay home and watch movies.', 'I like going out with my family.'],
      },
      intermediate: {
        text: "Imagine you have a completely free Sunday with zero chores and no deadlines.\n\nHow would you spend it from morning to night?",
        hints: ['I would sleep in and then...', 'Honestly, I would stay in bed and...', 'I would probably meet a friend for...'],
      },
      advanced: {
        text: "There is a real art to taking a day off without ending up feeling like you wasted it.\n\nWhat does a genuinely restorative weekend look like for you?",
        hints: ['For me, the sweet spot is mixing...', 'I only feel truly rested when I...', 'Sometimes the best weekend is one with...'],
      },
    },
  },
];
