import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { authors, dayConfig, posts as allPosts, postsForDay } from '../data';
import type { HiddenStats } from '../save';
import { sfx } from './audio';
import { addEffect } from './economy';
import { tapDecision, wrongDecision } from './haptics';
import { ozgeSuggest } from './ozge';
import { isCorrect, judge, Verdict } from './rules';
import type { Decision, DecisionRecord, Post, TagLabel } from './types';

/** GDD: three warnings in one day gets the moderator fired. */
export const MAX_WARNINGS = 3;
/** Inspecting a post costs shift time (GDD: "Zaman yer"). */
export const INSPECT_COST_MS = 5000;

export type EndReason = 'done' | 'timeout' | 'fired';

export type ShiftResult = {
  day: number;
  quota: number;
  records: DecisionRecord[];
  durationMs: number;
  timeLeftMs: number;
  endReason: EndReason;
};

export type Feedback = { id: number; correct: boolean; verdict: Verdict; post: Post };

/** Authors the player reported are gone from the feed for good (GDD: the account vanishes). */
export const reportedFlag = (author: string) => `reported_${author}`;

/** The day's posts minus reported and suspended accounts. */
export function feedFor(day: number, flags: string[]): Post[] {
  return postsForDay(day).filter((p) => {
    const suspended = authors[p.author]?.suspended_day;
    return !flags.includes(reportedFlag(p.author)) && !(suspended != null && day >= suspended);
  });
}

export function useShift(day: number, paused: boolean, onEnd: (r: ShiftResult) => void, flags: string[] = []) {
  const config = dayConfig(day);
  const [queue] = useState(() => feedFor(day, flags));
  const durationMs = config.duration_sec * 1000;

  const [index, setIndex] = useState(0);
  const [records, setRecords] = useState<DecisionRecord[]>([]);
  const [timeLeftMs, setTimeLeftMs] = useState(durationMs);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [backgrounded, setBackgrounded] = useState(false);
  const ended = useRef(false);
  const [over, setOver] = useState(false);

  // GDD: the shift pauses when the phone sleeps or the app leaves the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setBackgrounded(s !== 'active'));
    return () => sub.remove();
  }, []);

  const running = !paused && !backgrounded && !over;

  useEffect(() => {
    if (!running) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const dt = now - last;
      last = now;
      setTimeLeftMs((t) => Math.max(0, t - dt));
    }, 200);
    return () => clearInterval(id);
  }, [running]);

  const warnings = records.filter((r) => !r.correct).length;

  const finish = useCallback(
    (endReason: EndReason, finalRecords: DecisionRecord[], left: number) => {
      if (ended.current) return;
      ended.current = true;
      setOver(true);
      onEnd({ day, quota: queue.length, records: finalRecords, durationMs, timeLeftMs: left, endReason });
    },
    [day, queue.length, durationMs, onEnd],
  );

  useEffect(() => {
    if (timeLeftMs === 0) finish('timeout', records, 0);
  }, [timeLeftMs, records, finish]);

  const current: Post | undefined = queue[index];

  const decide = useCallback(
    (decision: Decision, tagLabel?: TagLabel, reason?: string) => {
      if (!current || ended.current) return;
      const verdict = judge(current, day);
      const correct = isCorrect(verdict, decision, tagLabel, current);
      const record: DecisionRecord = {
        postId: current.id,
        decision,
        tagLabel,
        expected: verdict.expect,
        ruleId: verdict.rule?.id ?? null,
        correct,
      };
      const ozge = ozgeSuggest(current, day);
      if (ozge) record.ozge = ozge.decision;
      // Day 23+: the reason given for overruling ÖZGE goes on file.
      if (reason) record.reason = reason;
      const nextRecords = [...records, record];
      setRecords(nextRecords);
      setFeedback({ id: nextRecords.length, correct, verdict, post: current });
      if (correct) {
        tapDecision();
        sfx(decision === 'report' ? 'delete' : decision);
      } else {
        wrongDecision();
        sfx('wrong');
      }

      const nextWarnings = nextRecords.filter((r) => !r.correct).length;
      if (nextWarnings >= MAX_WARNINGS) finish('fired', nextRecords, timeLeftMs);
      else if (index + 1 >= queue.length) finish('done', nextRecords, timeLeftMs);
      setIndex((i) => i + 1);
    },
    [current, day, records, index, queue.length, timeLeftMs, finish],
  );

  const spendTime = useCallback((ms: number) => {
    setTimeLeftMs((t) => Math.max(0, t - ms));
  }, []);

  return {
    config,
    queue,
    index,
    current,
    next: queue[index + 1] as Post | undefined,
    records,
    warnings,
    timeLeftMs,
    durationMs,
    feedback,
    decide,
    spendTime,
  };
}

/** Adds up the hidden-stat effects of every decision taken in a shift. */
export function collectEffects(records: DecisionRecord[]) {
  const stats: HiddenStats = { sadakat: 0, vicdan: 0, para: 0, yanki: 0 };
  const flags: string[] = [];
  for (const r of records) {
    const post = allPosts.find((p) => p.id === r.postId);
    addEffect(stats, flags, post?.effects?.[r.decision]);
    if (r.decision === 'report' && post) {
      // Every report pleases the ministry and makes the author disappear.
      if (!post.effects?.report) stats.sadakat += 1;
      flags.push(reportedFlag(post.author));
    }
  }
  return { stats, flags };
}
