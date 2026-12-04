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
  /** Description of the pixel scene. Rendered as a placeholder box until art lands. */
  image?: string;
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
  /** For expect "tag": the label the rule asks for. */
  tag_label?: TagLabel;
};

export type Author = {
  name: string;
  bio: string;
  score: number;
  badge?: string;
  color: string;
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
