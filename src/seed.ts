// Starting content. Examples carry no history, so no statistic is ever invented.
import { save } from './store';
import { today } from './lib';

export const CATEGORIES: [string, string, string, string, string, string][] = [
  ['faith', 'Faith', '#A987A7', 'My walk with God.', 'A steady, honest prayer life that shapes how I spend my days.', 'I make room for God before I make room for noise.'],
  ['health', 'Health & Wellness', '#A5AD91', 'Movement, rest and care.', 'A body I look after with patience: moving, sleeping and eating well.', 'I care for myself gently and consistently.'],
  ['money', 'Financial Growth', '#C6A66B', 'Earning, saving and stewardship.', 'Bills paid calmly, a cushion saved and money that has a plan.', 'I am a wise and patient steward.'],
  ['career', 'Career & Education', '#C98D9C', 'Work, study and skill.', 'Work I am proud of and skills that keep growing.', 'I am capable of learning what my goals require.'],
  ['growth', 'Personal Development', '#B79BB5', 'Who I am becoming.', 'A woman who keeps small promises to herself.', 'Small steps still move me forward.'],
  ['relationships', 'Relationships', '#D9AAB8', 'Family, friendship and love.', 'Close, kind relationships that I show up for.', 'I give and receive love with an open heart.'],
  ['home', 'Lifestyle & Home', '#B9A590', 'My space and daily rhythm.', 'A peaceful home and unhurried mornings.', 'I create calm wherever I am.'],
  ['travel', 'Experiences & Travel', '#8F9A7C', 'Places and memories.', 'New places, seen slowly and remembered well.', 'My life has room for wonder.'],
];

export function seed(name: string, examples: boolean, year: number) {
  save('settings', { id: 'me', name, year, currency: 'K', onboarded: true });
  CATEGORIES.forEach(([id, n, color, description, vision, affirmation], order) =>
    save('categories', { id, name: n, color, description, vision, affirmation, order }));
  const board = `board-${year}`;
  save('boards', { id: board, name: `My ${year} vision`, year });
  if (!examples) return;
  const start = today(), due = (md: string) => `${year}-${md}`;
  const tiles: [string, string, string, number][] = [
    ['money', 'Financial freedom', 'Money with a plan and room to breathe', 260],
    ['home', 'Dream home', 'Warm light, soft linen, a place that is mine', 320],
    ['career', 'Career success', 'Do excellent work and ask for the opportunity', 220],
    ['health', 'Fitness and wellness', 'Strong, rested and glowing from within', 300],
    ['faith', 'Faith', 'Pray first', 240],
    ['travel', 'Travel', 'Somewhere new before the year ends', 340],
    ['relationships', 'Relationships', 'Be present with my people', 230],
    ['growth', 'Personal growth', 'I am building it, one day at a time', 280],
  ];
  tiles.forEach(([categoryId, caption, statement, height], order) =>
    save('pins', { id: `ex-pin-${order}`, boardId: board, categoryId, caption, statement, height, order, pinned: order < 2 }));
  const goal = (id: string, categoryId: string, title: string, description: string, md: string, extra: object) =>
    save('goals', { id, categoryId, title, description, year, start, due: due(md), priority: 'Medium', ...extra });
  const steps = (...t: string[]) => t.map((title, i) => ({ id: 'm' + i, title, done: false }));
  goal('ex-fund', 'money', 'Build an emergency fund', 'Set aside a cushion for surprises.', '12-15', { measure: 'kwacha saved', target: 10000, current: 0, priority: 'High' });
  goal('ex-bible', 'faith', 'Read the Gospels', 'Matthew, Mark, Luke and John.', '06-30', { milestones: steps('Matthew', 'Mark', 'Luke', 'John') });
  goal('ex-move', 'health', 'Move my body regularly', 'Three sessions most weeks.', '12-31', { measure: 'sessions', target: 120, current: 0 });
  goal('ex-skill', 'career', 'Finish a course that moves my work forward', 'Choose, schedule and complete it.', '09-30', { milestones: steps('Choose the course', 'Enrol', 'Complete half', 'Finish and record what I learnt') });
  const habits: [string, string, string, object?][] = [
    ['Morning prayer', 'faith', ''], ['Bible reading', 'faith', 'ex-bible'], ['Exercise', 'health', 'ex-move', { freq: 'weekly', times: 3 }],
    ['Drink water', 'health', ''], ['Journaling', 'growth', ''], ['Sleep on time', 'health', ''], ['Set money aside', 'money', 'ex-fund', { freq: 'weekly', times: 1 }],
  ];
  habits.forEach(([n, categoryId, goalId, x], i) => save('habits', { id: `ex-habit-${i}`, name: n, categoryId, goalId, freq: 'daily', start, ...x }));
  ['Choose my top three goals for the year', 'Add my own photos to the vision board', 'Plan next week'].forEach((title, i) =>
    save('tasks', { id: `ex-task-${i}`, title, date: start, priority: i < 2 ? 'High' : 'Medium' }));
  save('plans', { id: 'ex-plan', name: 'The Gospels', books: ['Matthew', 'Mark', 'Luke', 'John'], read: [] });
  save('savings', { id: 'ex-save-1', name: 'Emergency fund', target: 10000, saved: 0 });
  save('savings', { id: 'ex-save-2', name: 'New laptop', target: 15000, saved: 0 });
}
