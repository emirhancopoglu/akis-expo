import type { HiddenStats } from '../save';

/** 'report' (GDD day 8+) removes the post like delete, pays a bonus and makes the author vanish. */
export type Decision = 'approve' | 'delete' | 'tag' | 'report';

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
  /**
   * Tags only the magnifier reveals (a dove in the photo, a sign saying "Kuzey").
   * Rules see them anyway: skipping the inspection is how a moderator gets caught out.
   */
  hidden_tags?: string[];
  /** A note Deniz writes in the diary the first time this post is inspected. */
  clue?: { id: string; text: string };
  effects?: Partial<Record<Decision, Effect>>;
  /** Reporting this post is what the ministry wants: it is not a mistake even if the rules say approve. */
  reportable?: boolean;
  /** Forces ÖZGE's suggestion for this post (act 3 lies, set pieces). */
  ozge?: Decision;
  /**
   * Comments under the post. When the post itself is clean but one comment breaks a rule,
   * the right call is to remove only that comment; deleting the whole post over-censors.
   */
  comments?: PostComment[];
};

export type PostComment = { author: string; text: string; tags?: string[] };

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
  /** Announcement only (e.g. "ÖZGE starts today"): listed in the bulletin, never matches a post. */
  info?: boolean;
};

export type Author = {
  name: string;
  bio: string;
  score: number;
  badge?: string;
  color: string;
  /** Key into src/data/images.ts. */
  avatar?: string;
  /** From this day on the account shows as suspended. */
  suspended_day?: number;
  /** A copycat account (e.g. @resmi.ses): it looks official, rules protecting the real one do not apply. */
  impostor_of?: string;
};

export type DayConfig = {
  day: number;
  /** Posts in the shift. Story posts come first, procedural filler makes up the rest. */
  quota: number;
  halis_note: string;
};

export type DecisionRecord = {
  postId: string;
  decision: Decision;
  tagLabel?: TagLabel;
  expected: Decision;
  ruleId: string | null;
  correct: boolean;
  /** What ÖZGE suggested, from day 12 on. */
  ozge?: Decision;
  /** Reason picked when overruling ÖZGE (day 23 on). */
  reason?: string;
  /** The player opened İncele on this post before deciding. */
  inspected?: boolean;
  /** Index of the comment the player removed (the post itself was approved). */
  removedComment?: number;
  /** Index of the comment that should have been removed, when that was the right call. */
  expectedComment?: number;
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
  warning_penalty: number;
  report_bonus: number;
  evict_after_unpaid_rent_days: number;
  expenses: Expense[];
};

export type NightReply = {
  text: string;
  effects: Effect;
  /** Money this reply spends; it is disabled when savings fall short. */
  cost?: number;
  /** What the sender writes back. */
  answer?: string;
};

/** Flag conditions shared by diary lines, radio news and side-character outcomes. */
export type Conditions = { if_flag?: string | string[]; if_not_flag?: string | string[] };

/** The morning radio: the ministry's broadcast, then news that follows from yesterday's decisions. */
export type Radio = {
  broadcasts: { day: number; text: string }[];
  news: ({ day: number; text: string } & Conditions)[];
  /** Read out the morning after a report; "{author}" is replaced. Authors in "silent" have their own news. */
  reported: { default: string; silent: string[] } & Record<string, string | string[]>;
};

/** A side character's ending: the first outcome whose conditions hold is shown on the ending screen. */
export type Arc = {
  id: string;
  name: string;
  /** Their Akış account, for the avatar. */
  author: string;
  outcomes: ({ text: string; min?: { n: number; of: string[] } } & Conditions)[];
};

/** One line of Deniz's diary; shown from its day on when its conditions hold. */
export type DiaryLine = { day: number; text: string; if_flag?: string | string[]; if_not_flag?: string | string[] };

export type NightMessage = {
  id: string;
  day: number;
  /** An author id, or "ev" for narration, "halis", "bilinmeyen". */
  from: string;
  text: string;
  /** Shown only when the player has every one of these flags. */
  if_flag?: string | string[];
  /** Hidden when the player has any of these flags. */
  if_not_flag?: string | string[];
  /** Shown only when each listed hidden stat is at least this much. */
  if_min?: Partial<Record<'sadakat' | 'vicdan' | 'yanki' | 'para', number>>;
  replies?: NightReply[];
  /** Narration that mentions the radio plays it instead of the night music. */
  music?: 'radio_march' | 'radio_soft';
};
