import { radio } from '../data';
import { asList } from './economy';
import type { Conditions } from './types';

export const holds = (flags: string[], c: Conditions) =>
  asList(c.if_flag).every((f) => flags.includes(f)) && !asList(c.if_not_flag).some((f) => flags.includes(f));

export type Broadcast = { text: string; news: string[] };

/**
 * The morning radio for a day: the ministry's broadcast, then headlines that follow from
 * yesterday's decisions (a warning approved, a post deleted, an account reported).
 * Day 1 has none: the intro already opens with the radio.
 */
export function radioFor(day: number, flags: string[]): Broadcast | null {
  const broadcast = radio.broadcasts.find((b) => b.day === day);
  if (!broadcast) return null;
  const news = radio.news.filter((n) => n.day === day && holds(flags, n)).map((n) => n.text);

  // Reports from yesterday's shift, in the ministry's own words.
  const suffix = `_d${day - 1}`;
  for (const f of flags) {
    if (!f.startsWith('reported_') || !f.endsWith(suffix)) continue;
    // reported_<author>_d<day>, written by collectEffects in shift.ts.
    const author = f.slice('reported_'.length, -suffix.length);
    if (radio.reported.silent.includes(author)) continue;
    const special = radio.reported[author];
    const line = typeof special === 'string' ? special : radio.reported.default.replace('{author}', author);
    news.push(line);
  }
  return { text: broadcast.text, news };
}
