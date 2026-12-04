import { useCallback, useRef, useState } from 'react';

import { authors, dayConfig, posts as allPosts, postsForDay } from '../data';
import type { HiddenStats } from '../save';
import { sfx } from './audio';
import { addEffect } from './economy';
import { tapDecision, wrongDecision } from './haptics';
import { ozgeSuggest } from './ozge';
import { judgeDecision, Verdict } from './rules';
import type { Decision, DecisionRecord, Post, TagLabel } from './types';

/** GDD: three warnings in one day gets the moderator fired. */
export const MAX_WARNINGS = 3;
export type EndReason = 'done' | 'fired';

export type ShiftResult = {
  day: number;
  quota: number;
  records: DecisionRecord[];
  endReason: EndReason;
};

export type Feedback = { id: number; correct: boolean; verdict: Verdict; post: Post; note?: string };

/** Authors the player reported are gone from the feed for good (GDD: the account vanishes). */
export const reportedFlag = (author: string) => `reported_${author}`;

/** The day's posts minus reported and suspended accounts. */
export function feedFor(day: number, flags: string[]): Post[] {
  return postsForDay(day).filter((p) => {
    const suspended = authors[p.author]?.suspended_day;
    return !flags.includes(reportedFlag(p.author)) && !(suspended != null && day >= suspended);
  });
}

// No shift clock: the player takes as long as a post needs (playtest feedback).
export function useShift(day: number, onEnd: (r: ShiftResult) => void, flags: string[] = []) {
  const config = dayConfig(day);
  const [queue] = useState(() => feedFor(day, flags));

  const [index, setIndex] = useState(0);
  const [records, setRecords] = useState<DecisionRecord[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const ended = useRef(false);
  const [inspected, setInspected] = useState<Set<string>>(() => new Set());
  const markInspected = useCallback((id: string) => setInspected((s) => new Set(s).add(id)), []);

  const warnings = records.filter((r) => !r.correct).length;

  const finish = useCallback(
    (endReason: EndReason, finalRecords: DecisionRecord[]) => {
      if (ended.current) return;
      ended.current = true;
      onEnd({ day, quota: queue.length, records: finalRecords, endReason });
    },
    [day, queue.length, onEnd],
  );

  const current: Post | undefined = queue[index];

  const decide = useCallback(
    (decision: Decision, tagLabel?: TagLabel, reason?: string, removedComment?: number) => {
      if (!current || ended.current) return;
      const { correct, verdict, expectedComment, note } = judgeDecision(current, day, decision, tagLabel, removedComment);
      const record: DecisionRecord = {
        postId: current.id,
        decision,
        tagLabel,
        expected: expectedComment != null ? 'approve' : verdict.expect,
        ruleId: verdict.rule?.id ?? null,
        correct,
      };
      if (removedComment != null) record.removedComment = removedComment;
      if (expectedComment != null) record.expectedComment = expectedComment;
      const ozge = ozgeSuggest(current, day);
      if (ozge) record.ozge = ozge.decision;
      // Day 23+: the reason given for overruling ÖZGE goes on file.
      if (reason) record.reason = reason;
      if (inspected.has(current.id)) record.inspected = true;
      const nextRecords = [...records, record];
      setRecords(nextRecords);
      setFeedback({ id: nextRecords.length, correct, verdict, post: current, note });
      if (correct) {
        tapDecision();
        sfx(decision === 'report' ? 'delete' : decision);
      } else {
        wrongDecision();
        sfx('wrong');
      }

      const nextWarnings = nextRecords.filter((r) => !r.correct).length;
      if (nextWarnings >= MAX_WARNINGS) finish('fired', nextRecords);
      else if (index + 1 >= queue.length) finish('done', nextRecords);
      setIndex((i) => i + 1);
    },
    [current, day, records, index, queue.length, finish, inspected],
  );

  return {
    config,
    queue,
    index,
    current,
    records,
    warnings,
    feedback,
    decide,
    markInspected,
  };
}

/** Adds up the hidden-stat effects of every decision taken in a shift. */
export function collectEffects(records: DecisionRecord[]) {
  const stats: HiddenStats = { sadakat: 0, vicdan: 0, para: 0, yanki: 0 };
  const flags: string[] = [];
  for (const r of records) {
    const post = allPosts.find((p) => p.id === r.postId);
    addEffect(stats, flags, post?.effects?.[r.decision]);
    // Inspecting a story post can teach Deniz something; it goes in the diary.
    if (r.inspected && post?.clue) flags.push(`clue_${post.clue.id}`);
    if (r.decision === 'report' && post) {
      // Every report pleases the ministry and makes the author disappear.
      if (!post.effects?.report) stats.sadakat += 1;
      flags.push(reportedFlag(post.author));
      // Dated copy, so the next morning's radio can read out what happened.
      flags.push(`${reportedFlag(post.author)}_d${post.day}`);
    }
  }
  return { stats, flags };
}
