import type { HiddenStats } from '../save';

export type Decision = 'approve' | 'delete' | 'tag';

export type TagLabel = 'yalan_haber' | 'inceleniyor';

export type Effect = Partial<HiddenStats> & { flags?: string[] };

export type Post = {
  id: string;
  day: number;
  author: string;
  time_ago: string;
  text: string;
  /** Description of the pixel scene: alt text and the inspect view's caption. */
  image?: string;
  /** Key into src/data/images.ts for the photo. */
  img?: string;
  tags: string[];
  /** What the magnifier reveals on inspect. */
  hidden_detail?: string;
  effects?: Partial<Record<Decision, Effect>>;
};

export type Rule = {
  id: string;
  /** Short label shown to the player, e.g. "K5". */
  code: string;
  from_day: number;
  until_day?: number;
  text: string;
  /** Each listed condition must match; inside one condition any value is enough. */
  when: {
    any_tag?: string[];
    any_word?: string[];
    author?: string[];
  };
  expect: Decision;
  /** Rules with higher priority are tried first, whatever their day (e.g. @resmi_ses is never deleted). */
  priority?: number;
  /** For expect "tag": the label the rule asks for. */
  tag_label?: TagLabel;
};

export type Author = {
  name: string;
  bio: string;
  score: number;
  badge?: string;
  color: string;
  /** Key into src/data/images.ts. */
  avatar?: string;
};

export type DayConfig = {
  day: number;
  duration_sec: number;
  halis_note: string;
};

export type DecisionRecord = {
  postId: string;
  decision: Decision;
  tagLabel?: TagLabel;
  expected: Decision;
  ruleId: string | null;
  correct: boolean;
};

export type Expense = {
  id: string;
  label: string;
  amount: number;
  /** Price changes from a given day on (GDD: the medicine gets dearer on day 8). */
  changes?: { from_day: number; amount: number }[];
};

export type Economy = {
  start_savings: number;
  /** Full wage when the quota is met; a partial quota pays its share (GDD). */
  daily_wage: number;
  speed_bonus: number;
  /** Share of shift time that must remain to earn the speed bonus. */
  speed_bonus_min_time_left: number;
  warning_penalty: number;
  evict_after_unpaid_rent_days: number;
  expenses: Expense[];
};

export type NightReply = { text: string; effects: Effect };

export type NightMessage = {
  id: string;
  day: number;
  /** An author id, or "ev" for narration, "halis", "bilinmeyen". */
  from: string;
  text: string;
  if_flag?: string;
  if_not_flag?: string;
  replies?: NightReply[];
};
