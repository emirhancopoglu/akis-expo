import type { Arc, Author, DayConfig, DiaryLine, Economy, NightMessage, Post, Radio, Rule } from '../engine/types';
import { buildPosts, Comments, Filler } from './build';
import arcsJson from './arcs.json';
import authorsJson from './authors.json';
import commentsJson from './comments.json';
import daysJson from './days.json';
import diaryJson from './diary.json';
import economyJson from './economy.json';
import fillerJson from './filler.json';
import nightJson from './night.json';
import postsJson from './posts.json';
import radioJson from './radio.json';
import rulesJson from './rules.json';

// Content lives in JSON so a new day means writing data, not code (GDD).
export const rules = rulesJson as Rule[];
export const authors = authorsJson as Record<string, Author>;
export const days = daysJson as DayConfig[];
export const economy = economyJson as Economy;
export const nightMessages = nightJson as NightMessage[];
export const diary = diaryJson as DiaryLine[];
export const radio = radioJson as Radio;
export const arcs = arcsJson as Arc[];

/** Every post of the game: handwritten story posts plus procedural filler, built once at startup. */
export const posts: Post[] = buildPosts(postsJson as Post[], days, rules, fillerJson as Filler, commentsJson as Comments);

export const LAST_DAY = Math.max(...days.map((d) => d.day));

export function dayConfig(day: number): DayConfig {
  const found = days.find((d) => d.day === day);
  if (!found) throw new Error(`No config for day ${day}`);
  return found;
}

export function postsForDay(day: number): Post[] {
  return posts.filter((p) => p.day === day);
}

export function authorOf(post: Post): Author {
  return (
    authors[post.author] ?? { name: post.author, bio: '', score: 0, color: '#9aa1b8' }
  );
}
