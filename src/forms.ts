// Field definitions shared by more than one screen.
import { Field } from './ui';
import { all } from './store';
import { categories } from './lib';

export const catField: Field = { k: 'categoryId', label: 'Life category', type: 'select', get options() { return categories().map((c) => [c.id, c.name] as [string, string]); } };
const goalOptions = () => all('goals').filter((g) => !g.archived).map((g) => [g.id, g.title] as [string, string]);
export const PRIORITIES = ['High', 'Medium', 'Low'];
export const WEEKDAYS: [string, string][] = [['1', 'Mon'], ['2', 'Tue'], ['3', 'Wed'], ['4', 'Thu'], ['5', 'Fri'], ['6', 'Sat'], ['0', 'Sun']];

export const goalFields = (): Field[] => [
  { k: 'title', label: 'Goal', required: true },
  catField,
  { k: 'description', label: 'Description', type: 'textarea' },
  { k: 'year', label: 'Planning year', type: 'number', required: true },
  { k: 'start', label: 'Start date', type: 'date', required: true },
  { k: 'due', label: 'Target date', type: 'date' },
  { k: 'priority', label: 'Priority', type: 'select', options: PRIORITIES },
  { k: 'measure', label: 'Measurable outcome', hint: 'For example: books read, kwacha saved, sessions completed.' },
  { k: 'target', label: 'Target number', type: 'number', hint: 'Progress comes from milestones if you add any, otherwise from this number.' },
  { k: 'current', label: 'Current number', type: 'number' },
  { k: 'notes', label: 'Notes', type: 'textarea' },
];

export const habitFields = (): Field[] => [
  { k: 'name', label: 'Habit', required: true },
  catField,
  { k: 'freq', label: 'Frequency', type: 'select', required: true, options: [['daily', 'Every day'], ['days', 'On chosen days'], ['weekly', 'A number of times a week']] },
  { k: 'days', label: 'Days', type: 'checks', options: WEEKDAYS, show: (v) => v.freq === 'days' },
  { k: 'times', label: 'Times a week', type: 'number', show: (v) => v.freq === 'weekly' },
  { k: 'start', label: 'Starting', type: 'date', required: true },
  { k: 'reminder', label: 'Reminder time', type: 'time', hint: 'Reminders appear while the app is open. They are not phone notifications.' },
  { k: 'goalId', label: 'Linked goal', type: 'select', get options() { return goalOptions(); } },
];

export const taskFields: Field[] = [
  { k: 'title', label: 'Task', required: true },
  { k: 'date', label: 'Date', type: 'date', required: true },
  { k: 'time', label: 'Time (scheduled activity)', type: 'time' },
  { k: 'priority', label: 'Priority', type: 'select', options: PRIORITIES },
  catField,
];

export const PROMPTS: Record<string, string[]> = {
  Daily: ['What did I accomplish today?', 'What can I improve tomorrow?', 'What am I currently working towards?'],
  Gratitude: ['What am I grateful for today?'],
  Prayer: ['What am I praying for?'],
  'Self-reflection': ['What did I learn about myself?'],
  Spiritual: ['Where did I notice God this week?', 'What do I want to bring to prayer next week?'],
  Weekly: ['What went well this week?', 'What needs more care next week?'],
  Monthly: ['What changed this month?', 'What do I want to carry into next month?'],
  Wellness: ['How has my body felt lately?', 'What helped me rest?'],
};
export const journalFields: Field[] = [
  { k: 'type', label: 'Journal', type: 'select', required: true, options: Object.keys(PROMPTS) },
  { k: 'date', label: 'Date', type: 'date', required: true },
  { k: 'title', label: 'Title' },
  catField,
  { k: 'body', label: 'Write here', type: 'textarea', rows: 9, required: true },
];
