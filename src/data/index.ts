import type { Author, DayConfig, DiaryLine, Economy, NightMessage, Post, Rule } from '../engine/types';
import { buildPosts, Filler } from './build';
import authorsJson from './authors.json';
import daysJson from './days.json';
import diaryJson from './diary.json';
import economyJson from './economy.json';
import fillerJson from './filler.json';
import nightJson from './night.json';
import postsJson from './posts.json';
import rulesJson from './rules.json';

// Content lives in JSON so a new day means writing data, not code (GDD).
export const rules = rulesJson as Rule[];
export const authors = authorsJson as Record<string, Author>;
export const days = daysJson as DayConfig[];
export const economy = economyJson as Economy;
export const nightMessages = nightJson as NightMessage[];
export const diary = diaryJson as DiaryLine[];

/** Every post of the game: handwritten story posts plus procedural filler, built once at startup. */
export const posts: Post[] = buildPosts(postsJson as Post[], days, rules, fillerJson as Filler);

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
