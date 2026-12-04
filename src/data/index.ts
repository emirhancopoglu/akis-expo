import type { Author, DayConfig, Post, Rule } from '../engine/types';
import authorsJson from './authors.json';
import daysJson from './days.json';
import postsJson from './posts.json';
import rulesJson from './rules.json';

// Content lives in JSON so a new day means writing data, not code (GDD).
export const rules = rulesJson as Rule[];
export const posts = postsJson as Post[];
export const authors = authorsJson as Record<string, Author>;
export const days = daysJson as DayConfig[];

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
