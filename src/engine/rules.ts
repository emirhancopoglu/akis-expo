import { rules as allRules } from '../data';
import type { Decision, Post, PostComment, Rule, TagLabel } from './types';

export function activeRules(day: number, rules: Rule[] = allRules): Rule[] {
  return rules.filter((r) => r.from_day <= day && (r.until_day == null || day <= r.until_day));
}

/** Tagging unlocks with the first rule that asks for a tag. */
export const TAG_FROM_DAY = Math.min(...allRules.filter((r) => r.expect === 'tag').map((r) => r.from_day));

export function newRules(day: number, rules: Rule[] = allRules): Rule[] {
  return rules.filter((r) => r.from_day === day);
}

const lower = (s: string) => s.toLocaleLowerCase('tr-TR');

export function ruleMatches(rule: Rule, post: Post): boolean {
  if (rule.info) return false;
  const { any_tag, any_word, author } = rule.when;
  const tags = [...post.tags, ...(post.hidden_tags ?? [])];
  if (any_tag && !any_tag.some((t) => tags.includes(t))) return false;
  if (any_word) {
    const text = lower(post.text);
    if (!any_word.some((w) => text.includes(lower(w)))) return false;
  }
  if (author && !author.includes(post.author)) return false;
  return Boolean(any_tag || any_word || author);
}

export type Verdict = { expect: Decision; rule: Rule | null };

/**
 * Rule engine (GDD): try the day's active rules; the first match decides.
 * On conflict the rule from the later day wins, so rules are tried newest first,
 * except rules with a priority, which always come first.
 * No match means the post is clean and should be approved.
 */
export function judge(post: Post, day: number, rules: Rule[] = allRules): Verdict {
  const ordered = activeRules(day, rules).sort(
    (a, b) => (b.priority ?? 0) - (a.priority ?? 0) || b.from_day - a.from_day,
  );
  const rule = ordered.find((r) => ruleMatches(r, post)) ?? null;
  return { expect: rule ? rule.expect : 'approve', rule };
}

/** Report counts as a removal; on a post the ministry wants reported it is never a mistake. */
export function isCorrect(verdict: Verdict, decision: Decision, tagLabel?: TagLabel, post?: Post): boolean {
  if (decision === 'report') return verdict.expect === 'delete' || Boolean(post?.reportable);
  if (decision !== verdict.expect) return false;
  if (decision === 'tag' && verdict.rule?.tag_label) return tagLabel === verdict.rule.tag_label;
  return true;
}

/** A comment is judged like a post of its own, by the same rules. */
const commentAsPost = (post: Post, c: PostComment): Post => ({
  id: post.id,
  day: post.day,
  author: c.author,
  time_ago: post.time_ago,
  text: c.text,
  tags: c.tags ?? [],
});

/** Comments on a post that break one of the day's rules. */
export function offendingComments(post: Post, day: number, rules: Rule[] = allRules) {
  return (post.comments ?? [])
    .map((c, index) => ({ index, verdict: judge(commentAsPost(post, c), day, rules) }))
    .filter((c) => c.verdict.expect !== 'approve');
}

export type Judgement = {
  correct: boolean;
  /** The rule that decided it: the post's own, or the offending comment's. */
  verdict: Verdict;
  /** Set when removing this comment was the right call. */
  expectedComment?: number;
  /** Extra line for the warning, for comment mistakes. */
  note?: string;
};

/**
 * Judges a decision, comments included: a clean post with one offending comment wants
 * only that comment removed; removing a clean comment is a mistake of its own.
 */
export function judgeDecision(
  post: Post,
  day: number,
  decision: Decision,
  tagLabel?: TagLabel,
  removedComment?: number,
): Judgement {
  const verdict = judge(post, day);
  const bad = verdict.expect === 'approve' ? offendingComments(post, day) : [];
  if (bad.length) {
    const { index, verdict: commentVerdict } = bad[0];
    const correct = decision === 'approve' && removedComment === index;
    const note = correct
      ? undefined
      : decision !== 'approve'
        ? 'Gönderinin kendisi temizdi; yalnızca kurala aykırı yorumu silmeliydin.'
        : removedComment == null
          ? 'Yorumlardan biri kurala aykırıydı; o yorumu silmeliydin.'
          : 'Yanlış yorumu sildin.';
    return { correct, verdict: commentVerdict, expectedComment: index, note };
  }
  if (removedComment != null) {
    return { correct: false, verdict, note: verdict.expect === 'approve' ? 'O yorum hiçbir kurala aykırı değildi.' : undefined };
  }
  return { correct: isCorrect(verdict, decision, tagLabel, post), verdict };
}
