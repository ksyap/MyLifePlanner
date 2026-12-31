import {
  CURRENT_SCHEMA_VERSION,
  type PlannerDataSnapshot,
} from '@/types/domain'
import { DEFAULT_DEMO_DATE } from '@/lib/dates'
import { deepClone } from '@/lib/utils'

const SEED_DATA: PlannerDataSnapshot = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  settings: {
    theme: 'light',
    styleTheme: 'clean',
    textSize: 'large',
    dateMode: 'demo',
    demoDate: DEFAULT_DEMO_DATE,
    affirmations: [
      'I have enough time for everything that truly matters today.',
      'Unhurried days are a quiet form of wealth.',
      'Consistency is gentle; a small step still honours the path.',
      'I choose presence over productivity, and curiosity over perfection.',
      'My energy is worth protecting — rest is part of the rhythm.',
      'There is no race left to run; today is mine to savour.',
    ],
    dashboardWidgets: {
      showSchedule: true,
      showHabits: true,
      showPomodoro: true,
      showCurrentlyReading: true,
      showGoalsSummary: true,
      showFinanceSummary: false,
    },
    showHolidaysOnCalendar: true,
  },

  values: [
    {
      id: 'val_peace',
      name: 'Inner Peace',
      description: 'Moving through days unhurried, present, and calm.',
      color: 'sage',
      order: 0,
      archived: false,
      createdAt: '2027-01-01',
    },
    {
      id: 'val_vitality',
      name: 'Vitality',
      description: 'Protecting physical energy and health for decades ahead.',
      color: 'slate',
      order: 1,
      archived: false,
      createdAt: '2027-01-01',
    },
    {
      id: 'val_curiosity',
      name: 'Curiosity',
      description: 'Learning and creating purely for joy, not deadlines.',
      color: 'sand',
      order: 2,
      archived: false,
      createdAt: '2027-01-01',
    },
    {
      id: 'val_connection',
      name: 'Connection',
      description: 'Unhurried, undistracted time with family and close friends.',
      color: 'terracotta',
      order: 3,
      archived: false,
      createdAt: '2027-01-01',
    },
  ],

  goals: [
    {
      id: 'goal_peace_2027',
      year: 2027,
      title: 'Cultivate an Unhurried Retirement Rhythm',
      description:
        'Transition gracefully out of decades of career urgency into a calm, intentional daily cadence with protected quiet mornings.',
      valueId: 'val_peace',
      status: 'active',
      createdAt: '2027-01-01',
      milestones: [
        {
          id: 'ms_peace_q1',
          goalId: 'goal_peace_2027',
          quarter: 'Q1',
          title: 'Establish a calm screen-free morning routine before 08:30',
          completed: true,
          completedAt: '2027-01-03',
        },
        {
          id: 'ms_peace_q2',
          goalId: 'goal_peace_2027',
          quarter: 'Q2',
          title: 'Declutter home study & archive old work materials',
          completed: false,
        },
        {
          id: 'ms_peace_q3',
          goalId: 'goal_peace_2027',
          quarter: 'Q3',
          title: 'Take a 5-day slow nature retreat in Cameron Highlands or Janda Baik',
          completed: false,
        },
        {
          id: 'ms_peace_q4',
          goalId: 'goal_peace_2027',
          quarter: 'Q4',
          title: 'Complete a calm year-end reflection & design 2028 rhythm',
          completed: false,
        },
      ],
    },
    {
      id: 'goal_vitality_2027',
      year: 2027,
      title: 'Build Sustainable Strength & Longevity',
      description:
        'Maintain mobility, cardiovascular ease, and restful sleep so the next thirty years feel light and capable.',
      valueId: 'val_vitality',
      status: 'active',
      createdAt: '2027-01-01',
      milestones: [
        {
          id: 'ms_vit_q1',
          goalId: 'goal_vitality_2027',
          quarter: 'Q1',
          title: 'Complete comprehensive annual health screening & blood panel',
          completed: false,
        },
        {
          id: 'ms_vit_q2',
          goalId: 'goal_vitality_2027',
          quarter: 'Q2',
          title: 'Build up to 3 gentle strength & mobility sessions per week',
          completed: false,
        },
        {
          id: 'ms_vit_q3',
          goalId: 'goal_vitality_2027',
          quarter: 'Q3',
          title: 'Walk a scenic 10 km nature trail comfortably at an easy pace',
          completed: false,
        },
        {
          id: 'ms_vit_q4',
          goalId: 'goal_vitality_2027',
          quarter: 'Q4',
          title: 'Review health markers & refine 2028 movement routine',
          completed: false,
        },
      ],
    },
    {
      id: 'goal_curiosity_2027',
      year: 2027,
      title: 'Explore Watercolour, Reading & Slow Travel',
      description:
        'Pursue creative crafts and reading purely for delight — zero pressure to monetise or perform.',
      valueId: 'val_curiosity',
      status: 'active',
      createdAt: '2027-01-01',
      milestones: [
        {
          id: 'ms_cur_q1',
          goalId: 'goal_curiosity_2027',
          quarter: 'Q1',
          title: 'Set up a cosy watercolour & reading corner at home',
          completed: true,
          completedAt: '2027-01-02',
        },
        {
          id: 'ms_cur_q2',
          goalId: 'goal_curiosity_2027',
          quarter: 'Q2',
          title: 'Fill first pocket sketchbook with 12 neighbourhood & garden studies',
          completed: false,
        },
        {
          id: 'ms_cur_q3',
          goalId: 'goal_curiosity_2027',
          quarter: 'Q3',
          title: 'Read 12 unhurried books across history, philosophy, and fiction',
          completed: false,
        },
        {
          id: 'ms_cur_q4',
          goalId: 'goal_curiosity_2027',
          quarter: 'Q4',
          title: 'Take a slow heritage & café sketching trip to Penang and Ipoh',
          completed: false,
        },
      ],
    },
    {
      id: 'goal_connection_2027',
      year: 2027,
      title: 'Deepen Unhurried Time with Family & Old Friends',
      description:
        'Be genuinely present for the people I love — unhurried coffees, home-cooked lunches, and thoughtful check-ins.',
      valueId: 'val_connection',
      status: 'active',
      createdAt: '2027-01-01',
      milestones: [
        {
          id: 'ms_con_q1',
          goalId: 'goal_connection_2027',
          quarter: 'Q1',
          title: 'Host a relaxed Chinese New Year family reunion dinner',
          completed: false,
        },
        {
          id: 'ms_con_q2',
          goalId: 'goal_connection_2027',
          quarter: 'Q2',
          title: 'Reconnect for unhurried kopitiam breakfasts with 6 old friends',
          completed: false,
        },
        {
          id: 'ms_con_q3',
          goalId: 'goal_connection_2027',
          quarter: 'Q3',
          title: 'Organise a multi-generational weekend getaway with family',
          completed: false,
        },
        {
          id: 'ms_con_q4',
          goalId: 'goal_connection_2027',
          quarter: 'Q4',
          title: 'Compile a small printed photo book of 2027 family moments',
          completed: false,
        },
      ],
    },
  ],

  routines: [],

  habits: [
    {
      id: 'hab_walk',
      title: 'Morning Sunlight Walk',
      valueId: 'val_vitality',
      goalId: 'goal_vitality_2027',
      fullTarget: '35-minute brisk walk at the park before 08:00',
      mvdLabel: '10-minute gentle stroll around the garden',
      frequency: 'daily',
      preferredTime: '06:30',
      durationMinutes: 60,
      archived: false,
      order: 0,
      createdAt: '2027-01-01',
    },
    {
      id: 'hab_quiet_tea',
      title: 'Screen-Free Tea & Stillness',
      valueId: 'val_peace',
      goalId: 'goal_peace_2027',
      fullTarget: '20 minutes of quiet tea, breathing, or gentle journaling',
      mvdLabel: '5 slow breaths with morning tea before checking phone',
      frequency: 'daily',
      preferredTime: '08:30',
      durationMinutes: 30,
      archived: false,
      order: 1,
      createdAt: '2027-01-01',
    },
    {
      id: 'hab_read',
      title: 'Unhurried Reading',
      valueId: 'val_curiosity',
      goalId: 'goal_curiosity_2027',
      fullTarget: '30 minutes with a physical book',
      mvdLabel: 'Read 3 pages without rushing',
      frequency: 'daily',
      archived: false,
      order: 2,
      createdAt: '2027-01-01',
    },
    {
      id: 'hab_strength',
      title: 'Mobility & Light Strength',
      valueId: 'val_vitality',
      goalId: 'goal_vitality_2027',
      fullTarget: '30-minute bodyweight & resistance band session',
      mvdLabel: '8 minutes of shoulder & hip stretches',
      frequency: 'custom',
      customDays: [1, 3, 5],
      preferredTime: '18:00',
      durationMinutes: 30,
      archived: false,
      order: 3,
      createdAt: '2027-01-01',
    },
    {
      id: 'hab_reach_out',
      title: 'Warm Check-in with Loved One',
      valueId: 'val_connection',
      goalId: 'goal_connection_2027',
      fullTarget: 'Call or meet a family member or close friend',
      mvdLabel: 'Send one thoughtful voice note or message',
      frequency: 'weekdays',
      archived: false,
      order: 4,
      createdAt: '2027-01-01',
    },
    {
      id: 'hab_sketch',
      title: 'Weekend Watercolour Play',
      valueId: 'val_curiosity',
      goalId: 'goal_curiosity_2027',
      fullTarget: '45 minutes painting a small study for fun',
      mvdLabel: '5-minute pencil thumbnail sketch',
      frequency: 'weekends',
      preferredTime: '10:00',
      durationMinutes: 60,
      archived: false,
      order: 5,
      createdAt: '2027-01-01',
    },
  ],

  habitLogs: [
    // 2026-12-29 (Tue)
    { id: 'hl_1', habitId: 'hab_walk', date: '2026-12-29', status: 'completed' },
    { id: 'hl_2', habitId: 'hab_quiet_tea', date: '2026-12-29', status: 'completed' },
    { id: 'hl_3', habitId: 'hab_read', date: '2026-12-29', status: 'mvd' },
    { id: 'hl_4', habitId: 'hab_reach_out', date: '2026-12-29', status: 'completed' },
    // 2026-12-30 (Wed)
    { id: 'hl_5', habitId: 'hab_walk', date: '2026-12-30', status: 'completed' },
    { id: 'hl_6', habitId: 'hab_quiet_tea', date: '2026-12-30', status: 'completed' },
    { id: 'hl_7', habitId: 'hab_read', date: '2026-12-30', status: 'completed' },
    { id: 'hl_8', habitId: 'hab_strength', date: '2026-12-30', status: 'mvd' },
    // 2026-12-31 (Thu)
    { id: 'hl_9', habitId: 'hab_walk', date: '2026-12-31', status: 'mvd' },
    { id: 'hl_10', habitId: 'hab_quiet_tea', date: '2026-12-31', status: 'completed' },
    { id: 'hl_11', habitId: 'hab_read', date: '2026-12-31', status: 'completed' },
    { id: 'hl_12', habitId: 'hab_reach_out', date: '2026-12-31', status: 'completed' },
    // 2027-01-01 (Fri - First day of retirement!)
    { id: 'hl_13', habitId: 'hab_walk', date: '2027-01-01', status: 'completed' },
    { id: 'hl_14', habitId: 'hab_quiet_tea', date: '2027-01-01', status: 'completed' },
    { id: 'hl_15', habitId: 'hab_read', date: '2027-01-01', status: 'completed' },
    { id: 'hl_16', habitId: 'hab_strength', date: '2027-01-01', status: 'completed' },
    { id: 'hl_17', habitId: 'hab_reach_out', date: '2027-01-01', status: 'completed' },
    // 2027-01-02 (Sat)
    { id: 'hl_18', habitId: 'hab_walk', date: '2027-01-02', status: 'completed' },
    { id: 'hl_19', habitId: 'hab_quiet_tea', date: '2027-01-02', status: 'completed' },
    { id: 'hl_20', habitId: 'hab_read', date: '2027-01-02', status: 'mvd' },
    { id: 'hl_21', habitId: 'hab_sketch', date: '2027-01-02', status: 'completed' },
    // 2027-01-03 (Sun)
    { id: 'hl_22', habitId: 'hab_walk', date: '2027-01-03', status: 'mvd' },
    { id: 'hl_23', habitId: 'hab_quiet_tea', date: '2027-01-03', status: 'completed' },
    { id: 'hl_24', habitId: 'hab_read', date: '2027-01-03', status: 'completed' },
    { id: 'hl_25', habitId: 'hab_sketch', date: '2027-01-03', status: 'mvd' },
    // 2027-01-04 (Mon - Demo Today: morning habits done!)
    { id: 'hl_26', habitId: 'hab_walk', date: '2027-01-04', status: 'completed' },
    { id: 'hl_27', habitId: 'hab_quiet_tea', date: '2027-01-04', status: 'completed' },
  ],

  actions: [
    {
      id: 'act_1',
      title: 'Book January comprehensive health screening at Sunway Medical',
      notes: 'Ask for fasting lipid panel, HbA1c, and vitamin D.',
      priority: 'high',
      bucket: 'today',
      pinnedToday: true,
      dueDate: '2027-01-06',
      completed: false,
      valueId: 'val_vitality',
      goalId: 'goal_vitality_2027',
      milestoneId: 'ms_vit_q1',
      createdAt: '2027-01-02',
    },
    {
      id: 'act_2',
      title: 'Call Mum to plan Wednesday home-cooked lunch',
      priority: 'medium',
      bucket: 'today',
      pinnedToday: true,
      completed: false,
      valueId: 'val_connection',
      goalId: 'goal_connection_2027',
      createdAt: '2027-01-03',
    },
    {
      id: 'act_3',
      title: 'Review January dividend payouts & monthly retirement budget',
      notes: 'Double check EPF dividend credit and fixed deposit maturity dates.',
      priority: 'medium',
      bucket: 'today',
      pinnedToday: true,
      completed: false,
      valueId: 'val_peace',
      createdAt: '2027-01-03',
    },
    {
      id: 'act_4',
      title: 'Pick up cold-press watercolour paper & size 6 round brush',
      priority: 'low',
      bucket: 'week',
      completed: false,
      valueId: 'val_curiosity',
      goalId: 'goal_curiosity_2027',
      milestoneId: 'ms_cur_q1',
      createdAt: '2027-01-02',
    },
    {
      id: 'act_5',
      title: 'Message Wei Ming to set a kopitiam breakfast date',
      priority: 'low',
      bucket: 'week',
      completed: false,
      valueId: 'val_connection',
      goalId: 'goal_connection_2027',
      milestoneId: 'ms_con_q2',
      createdAt: '2027-01-03',
    },
    {
      id: 'act_6',
      title: 'Unsubscribe from old work newsletters & mute career Slack',
      priority: 'medium',
      bucket: 'week',
      completed: true,
      completedAt: '2027-01-04',
      valueId: 'val_peace',
      goalId: 'goal_peace_2027',
      createdAt: '2027-01-01',
    },
    {
      id: 'act_7',
      title: 'Research quiet boutique stays in Janda Baik for Q3 retreat',
      priority: 'low',
      bucket: 'someday',
      completed: false,
      valueId: 'val_peace',
      goalId: 'goal_peace_2027',
      milestoneId: 'ms_peace_q3',
      createdAt: '2027-01-02',
    },
    {
      id: 'act_8',
      title: 'Sort & label digital family photo archive from 2024–2026',
      priority: 'low',
      bucket: 'someday',
      completed: false,
      valueId: 'val_connection',
      createdAt: '2027-01-03',
    },
  ],

  dailyPriorities: [
    {
      id: 'dp_1',
      date: '2027-01-04',
      title: 'Enjoy a slow first Monday morning without checking email',
      completed: true,
      valueId: 'val_peace',
      order: 0,
    },
    {
      id: 'dp_2',
      date: '2027-01-04',
      title: 'Schedule annual health screening for mid-January',
      completed: false,
      valueId: 'val_vitality',
      order: 1,
    },
    {
      id: 'dp_3',
      date: '2027-01-04',
      title: 'Call Mum & check in on plans for the week',
      completed: false,
      valueId: 'val_connection',
      order: 2,
    },
  ],

  scheduleBlocks: [
    {
      id: 'sb_3',
      date: '2027-01-04',
      startTime: '11:00',
      durationMinutes: 30,
      label: 'Call Mum & plan Wednesday lunch',
      valueId: 'val_connection',
      linkedActionId: 'act_2',
    },
    {
      id: 'sb_4',
      date: '2027-01-04',
      startTime: '15:00',
      durationMinutes: 60,
      label: 'January cashflow & dividend check-in',
      valueId: 'val_peace',
      linkedActionId: 'act_3',
    },
  ],

  dailyReviews: {
    '2027-01-01': {
      date: '2027-01-01',
      peaceRating: 5,
      winPrompt: 'Waking up without an alarm on the first morning of retirement and listening to the rain.',
      frictionPrompt: 'A brief phantom urge to check work email around 09:00 — smiled and let it pass.',
      tomorrowFocus: 'Set up the reading corner and enjoy an unhurried Saturday.',
      updatedAt: '2027-01-01T21:15:00+08:00',
    },
    '2027-01-02': {
      date: '2027-01-02',
      peaceRating: 4,
      winPrompt: 'Painted a tiny frangipani watercolour study on the balcony with iced kopi.',
      frictionPrompt: 'Spent a bit too long scrolling news in the afternoon.',
      tomorrowFocus: 'Quiet Sunday family dinner and early rest.',
      updatedAt: '2027-01-02T21:30:00+08:00',
    },
    '2027-01-03': {
      date: '2027-01-03',
      peaceRating: 5,
      winPrompt: 'Long unhurried dinner with family where nobody glanced at a watch.',
      frictionPrompt: 'None — felt grounded and grateful all day.',
      tomorrowFocus: 'Savour my very first retired Monday at a gentle pace.',
      updatedAt: '2027-01-03T21:00:00+08:00',
    },
    '2027-01-04': {
      date: '2027-01-04',
      peaceRating: 4,
      winPrompt: 'Morning walk at Taman Rimba felt serene while everyone else rushed through traffic.',
      frictionPrompt: '',
      tomorrowFocus: '',
      updatedAt: '2027-01-04T10:30:00+08:00',
    },
  },

  weeklyPlans: {
    '2027-01-04': {
      weekStart: '2027-01-04',
      intention: 'Ease into my first full week of retirement with open mornings and zero artificial urgency.',
      priorities: [
        {
          id: 'wp_1',
          title: 'Book January health screening & establish Mon/Wed/Fri mobility rhythm',
          completed: false,
          valueId: 'val_vitality',
          goalId: 'goal_vitality_2027',
          milestoneId: 'ms_vit_q1',
          actionId: 'act_1',
        },
        {
          id: 'wp_2',
          title: 'Settle January retirement cashflow & verify dividend schedule',
          completed: false,
          valueId: 'val_peace',
          actionId: 'act_3',
        },
        {
          id: 'wp_3',
          title: 'Spend unhurried lunch with Mum & reconnect with Wei Ming',
          completed: false,
          valueId: 'val_connection',
          goalId: 'goal_connection_2027',
        },
      ],
      updatedAt: '2027-01-04T08:45:00+08:00',
    },
  },

  weeklyReviews: {
    '2026-12-28': {
      weekStart: '2026-12-28',
      effortlessPrompt: 'Morning walks and quiet tea came naturally once work handovers were finally done.',
      stressPrompt: 'Clearing out the last few admin emails on Dec 30 felt slightly draining.',
      carryForwardPrompt: 'Keep afternoons loosely scheduled so there is always breathing room.',
      updatedAt: '2027-01-03T20:15:00+08:00',
    },
    '2027-01-04': {
      weekStart: '2027-01-04',
      effortlessPrompt: 'Starting the week without a commute felt deeply restorative.',
      stressPrompt: '',
      carryForwardPrompt: '',
      updatedAt: '2027-01-04T10:45:00+08:00',
    },
  },

  monthlyPlans: {
    '2027-01': {
      month: '2027-01',
      theme: 'Gentle Beginnings',
      intention:
        'Let January be a soft exhale — no rushing to fill every hour. Anchor health, quiet mornings, and warm family time.',
      focusItems: [
        {
          id: 'mf_1',
          title: 'Protect screen-free mornings until 08:30',
          completed: true,
          valueId: 'val_peace',
          goalId: 'goal_peace_2027',
        },
        {
          id: 'mf_2',
          title: 'Complete annual medical check-up & baseline blood panel',
          completed: false,
          valueId: 'val_vitality',
          goalId: 'goal_vitality_2027',
        },
        {
          id: 'mf_3',
          title: 'Finish first book of 2027 & paint two small watercolour studies',
          completed: false,
          valueId: 'val_curiosity',
          goalId: 'goal_curiosity_2027',
        },
        {
          id: 'mf_4',
          title: 'Plan relaxed Chinese New Year family gathering for February',
          completed: false,
          valueId: 'val_connection',
          goalId: 'goal_connection_2027',
        },
      ],
      updatedAt: '2027-01-01T10:00:00+08:00',
    },
  },

  monthlyReviews: {
    '2027-01': {
      month: '2027-01',
      valueScores: {
        val_peace: 9,
        val_vitality: 8,
        val_curiosity: 8,
        val_connection: 9,
      },
      achievements: 'Transitioned smoothly into retired mornings without feeling restless.',
      memorableMoments: 'Rainy New Year morning with hot oolong tea and no meetings on the horizon.',
      challengesLessons: 'Remind myself that an empty afternoon is not wasted time.',
      notesNextMonth: 'Keep February light around Chinese New Year visiting.',
      updatedAt: '2027-01-04T09:00:00+08:00',
    },
  },

  journalEntries: [
    {
      id: 'jrn_1',
      date: '2027-01-01',
      title: 'The Quiet First Morning of Retirement',
      content: `# A New Chapter Begins

For thirty years, the first weekday of January meant quarterly targets, inbox triage, and a quiet tightening in my shoulders. This morning, I woke naturally at 06:25 to the sound of birds and soft rain outside the window.

> "How we spend our days is, of course, how we spend our lives."

I brewed a pot of tieguanyin, sat on the balcony, and realised I do not need a grand productivity system for 2027. I only need a gentle rhythm that honours:

- **Inner Peace** — leaving wide margins in every day
- **Vitality** — walking in the morning sun
- **Curiosity** — learning without deadlines
- **Connection** — lingering over meals with the people I love

Here is to a calm, spacious year.`,
      gratitude: 'Grateful for good health, financial sufficiency, and the freedom to choose my pace.',
      mood: 'Grateful',
      tags: ['retirement', 'new-year', 'mindset'],
      valueId: 'val_peace',
      updatedAt: '2027-01-01T09:15:00+08:00',
    },
    {
      id: 'jrn_2',
      date: '2027-01-02',
      title: 'Setting Up the Watercolour & Reading Corner',
      content: `Cleared the small wooden desk near the east window this morning. With the work monitor packed away, the whole room feels twice as bright.

I laid out a modest set of 12 watercolour pans, a ceramic water jar, and two books I have meant to read for years. Painted a loose, slightly lopsided frangipani flower — and felt a surprising wave of joy because **nobody needs to grade it**.

### Small reminder
Begin as a beginner again. Delight matters more than polish.`,
      gratitude: 'Morning light through the east window and a fresh sketchbook.',
      mood: 'Energized',
      tags: ['creativity', 'watercolour', 'home'],
      valueId: 'val_curiosity',
      updatedAt: '2027-01-02T16:40:00+08:00',
    },
    {
      id: 'jrn_3',
      date: '2027-01-03',
      title: 'Sunday Dinner Without Watching the Clock',
      content: `We lingered at the dining table for nearly three hours tonight. Usually by 20:30 on a Sunday my mind would already be drifting toward Monday's meetings.

Tonight I actually listened to every story Mum told about her old neighbourhood in Ipoh. There is a tenderness in unhurried conversation that you only notice when you stop rushing to the next thing.`,
      gratitude: 'Mum’s laughter and her steamed fish with ginger and soy.',
      mood: 'Calm',
      tags: ['family', 'presence', 'sunday'],
      valueId: 'val_connection',
      updatedAt: '2027-01-03T21:20:00+08:00',
    },
    {
      id: 'jrn_4',
      date: '2027-01-04',
      title: 'My First Retired Monday',
      content: `Walked along the lakeside path at 07:00 while commuters queued on the highway in the distance. It felt surreal — almost like playing truant, except with a deep sense of earned calm.

I noticed how little I actually need to put on today's list:

1. Take care of my body
2. Call Mum
3. Check January finances calmly

Everything else can wait or not happen at all.`,
      gratitude: 'Cool morning air at Taman Rimba and quiet gratitude for the years that brought me here.',
      mood: 'Reflective',
      tags: ['monday', 'rhythm', 'gratitude'],
      valueId: 'val_peace',
      updatedAt: '2027-01-04T09:50:00+08:00',
    },
  ],

  calendarEvents: [
    {
      id: 'ev_1',
      title: 'Home-cooked Lunch with Mum',
      date: '2027-01-06',
      allDay: false,
      startTime: '12:30',
      endTime: '14:30',
      category: 'Family',
      notes: 'Bring fresh papaya and chrysanthemum tea.',
    },
    {
      id: 'ev_2',
      title: 'Kopitiam Breakfast with Wei Ming',
      date: '2027-01-08',
      allDay: false,
      startTime: '08:30',
      endTime: '10:00',
      category: 'Personal',
      notes: 'Meet at Bangsar corner kopitiam.',
    },
    {
      id: 'ev_3',
      title: 'Annual Health Screening',
      date: '2027-01-14',
      allDay: false,
      startTime: '08:00',
      endTime: '11:30',
      category: 'Health',
      notes: 'Fasting from 22:00 the night before; plain water is fine.',
    },
    {
      id: 'ev_4',
      title: 'Botanical Watercolour Workshop',
      date: '2027-01-17',
      allDay: false,
      startTime: '10:00',
      endTime: '12:30',
      category: 'Learning',
      notes: 'Small community studio in Taman Tun.',
    },
    {
      id: 'ev_5',
      title: 'Family CNY Reunion Dinner',
      date: '2027-02-05',
      allDay: false,
      startTime: '18:30',
      endTime: '21:30',
      category: 'Family',
      notes: 'Keep the menu simple and enjoyable.',
    },
    {
      id: 'ev_6',
      title: 'Slow Weekend Escape to Fraser’s Hill',
      date: '2027-01-23',
      endDate: '2027-01-24',
      allDay: true,
      category: 'Travel',
      notes: 'Birdwatching walk, cool air, and a good book.',
    },
  ],

  publicHolidays: [
    { id: 'hol_2027_01', date: '2027-01-01', name: "New Year's Day", region: 'National', enabled: true },
    { id: 'hol_2027_02', date: '2027-01-22', name: 'Thaipusam', region: 'Selected States', enabled: true },
    { id: 'hol_2027_03', date: '2027-02-01', name: 'Federal Territory Day', region: 'KL / Putrajaya / Labuan', enabled: true },
    { id: 'hol_2027_04', date: '2027-02-06', name: 'Chinese New Year', region: 'National', enabled: true },
    { id: 'hol_2027_05', date: '2027-02-07', name: 'Chinese New Year (Day 2)', region: 'National', enabled: true },
    { id: 'hol_2027_06', date: '2027-03-10', name: 'Hari Raya Aidilfitri', region: 'National', enabled: true },
    { id: 'hol_2027_07', date: '2027-03-11', name: 'Hari Raya Aidilfitri (Day 2)', region: 'National', enabled: true },
    { id: 'hol_2027_08', date: '2027-05-01', name: 'Labour Day', region: 'National', enabled: true },
    { id: 'hol_2027_09', date: '2027-05-17', name: 'Hari Raya Haji', region: 'National', enabled: true },
    { id: 'hol_2027_10', date: '2027-05-20', name: 'Wesak Day', region: 'National', enabled: true },
    { id: 'hol_2027_11', date: '2027-06-06', name: 'Awal Muharram', region: 'National', enabled: true },
    { id: 'hol_2027_12', date: '2027-06-07', name: "Yang di-Pertuan Agong's Birthday", region: 'National', enabled: true },
    { id: 'hol_2027_13', date: '2027-08-15', name: 'Maulidur Rasul', region: 'National', enabled: true },
    { id: 'hol_2027_14', date: '2027-08-31', name: 'Hari Merdeka (National Day)', region: 'National', enabled: true },
    { id: 'hol_2027_15', date: '2027-09-16', name: 'Malaysia Day', region: 'National', enabled: true },
    { id: 'hol_2027_16', date: '2027-10-29', name: 'Deepavali', region: 'National', enabled: true },
    { id: 'hol_2027_17', date: '2027-12-25', name: 'Christmas Day', region: 'National', enabled: true },
  ],

  transactions: [
    // Income (MYR in integer sen)
    {
      id: 'tx_1',
      date: '2027-01-02',
      type: 'income',
      category: 'Dividends & Passive Income',
      amountSen: 540000, // RM 5,400.00
      description: 'Monthly dividend & REIT distribution',
      notes: 'KLCI dividend portfolio + ASB/ETF quarterly allocation.',
    },
    {
      id: 'tx_2',
      date: '2027-01-03',
      type: 'income',
      category: 'EPF / Fixed Deposit Draw',
      amountSen: 320000, // RM 3,200.00
      description: 'Monthly retirement drawdown transfer',
      notes: 'Planned calm monthly living transfer.',
    },
    // Expenses
    {
      id: 'tx_3',
      date: '2027-01-01',
      type: 'expense',
      category: 'Utilities',
      amountSen: 46500, // RM 465.00
      description: 'TNB electricity, Air Selangor & Unifi fibre',
    },
    {
      id: 'tx_4',
      date: '2027-01-02',
      type: 'expense',
      category: 'Groceries',
      amountSen: 34250, // RM 342.50
      description: 'Weekly market produce, fish, and pantry staples',
    },
    {
      id: 'tx_5',
      date: '2027-01-02',
      type: 'expense',
      category: 'Leisure',
      amountSen: 18800, // RM 188.00
      description: 'Watercolour starter pans & cotton sketchbook',
    },
    {
      id: 'tx_6',
      date: '2027-01-03',
      type: 'expense',
      category: 'Family',
      amountSen: 38000, // RM 380.00
      description: 'Sunday family dinner ingredients & dessert',
    },
    {
      id: 'tx_7',
      date: '2027-01-03',
      type: 'expense',
      category: 'Transport',
      amountSen: 12500, // RM 125.00
      description: 'Petrol top-up & Touch ’n Go reload',
    },
    {
      id: 'tx_8',
      date: '2027-01-04',
      type: 'expense',
      category: 'Dining',
      amountSen: 4850, // RM 48.50
      description: 'Morning kopitiam & fresh pastries',
    },
    {
      id: 'tx_9',
      date: '2027-01-04',
      type: 'expense',
      category: 'Health & Wellness',
      amountSen: 24000, // RM 240.00
      description: 'Supplements & resistance bands for home mobility',
    },
    {
      id: 'tx_10',
      date: '2027-01-04',
      type: 'expense',
      category: 'Groceries',
      amountSen: 19600, // RM 196.00
      description: 'Organic vegetables, oats, and oolong tea leaves',
    },
  ],

  budgets: [
    { category: 'Groceries', limitSen: 120000 }, // RM 1,200
    { category: 'Utilities', limitSen: 65000 }, // RM 650
    { category: 'Dining', limitSen: 70000 }, // RM 700
    { category: 'Health & Wellness', limitSen: 80000 }, // RM 800
    { category: 'Transport', limitSen: 45000 }, // RM 450
    { category: 'Family', limitSen: 100000 }, // RM 1,000
    { category: 'Leisure', limitSen: 60000 }, // RM 600
  ],
}

export function createSeedSnapshot(): PlannerDataSnapshot {
  return deepClone(SEED_DATA)
}
