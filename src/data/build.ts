import type { DayConfig, Post, PostComment, Rule } from '../engine/types';

type Template = { t: string; tags?: string[]; author?: string; image?: string; img?: string; hidden_tags?: string[] };

type Category = {
  id: string;
  from_day: number;
  weight: number;
  /** Rules this category exercises; on the day such a rule arrives the category is guaranteed. */
  rules?: string[];
  tags?: string[];
  author?: string;
  templates: Template[];
};

export type Filler = { authors: string[]; slots: Record<string, string[]>; categories: Category[] };

export type Comments = {
  from_day: number;
  /** Share of eligible filler posts that get comments. */
  rate: number;
  /** Share of comment threads with one comment that breaks a rule. */
  bad_rate: number;
  /** Filler categories whose posts are clean enough to carry comments. */
  categories: string[];
  clean: string[];
  bad: { t: string; tags: string[] }[];
};

/** Tags that a plain "delete" rule removes on this day; only these make a comment offending. */
function deletedTags(rules: Rule[], day: number): Set<string> {
  const tags = new Set<string>();
  for (const r of rules) {
    if (r.info || r.expect !== 'delete' || r.from_day > day || (r.until_day != null && day > r.until_day)) continue;
    if (r.when.author || r.when.any_word) continue;
    r.when.any_tag?.forEach((t) => tags.add(t));
  }
  return tags;
}

/** Two or three comments, at most one of them offending under the day's rules. */
function commentThread(post: Post, day: number, rules: Rule[], filler: Filler, pool: Comments, rand: () => number) {
  const others = filler.authors.filter((a) => a !== post.author);
  const count = 2 + Math.floor(rand() * 2);
  const out: PostComment[] = [];
  const usedText = new Set<string>();
  while (out.length < count) {
    const t = pick(pool.clean, rand);
    if (usedText.has(t)) continue;
    usedText.add(t);
    out.push({ author: pick(others, rand), text: t });
  }
  const banned = deletedTags(rules, day);
  const bad = pool.bad.filter((b) => b.tags.every((t) => banned.has(t)));
  if (bad.length && rand() < pool.bad_rate) {
    const b = pick(bad, rand);
    out[Math.floor(rand() * out.length)] = { author: pick(others, rand), text: b.t, tags: b.tags };
  }
  return out;
}

/** Small seeded PRNG so every install builds the same days. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(list: T[], rand: () => number): T => list[Math.floor(rand() * list.length)];

function weighted(categories: Category[], rand: () => number): Category {
  const total = categories.reduce((s, c) => s + c.weight, 0);
  let r = rand() * total;
  for (const c of categories) {
    r -= c.weight;
    if (r <= 0) return c;
  }
  return categories[categories.length - 1];
}

/**
 * Days are handwritten story posts plus procedural everyday filler up to the day's quota.
 * Filler comes from src/data/filler.json; each template is used once before any repeats.
 * Story posts are spread evenly through the shift.
 */
export function buildPosts(story: Post[], days: DayConfig[], rules: Rule[], filler: Filler, comments?: Comments): Post[] {
  const used = new Map<string, Set<number>>();
  const out: Post[] = [];

  for (const cfg of [...days].sort((a, b) => a.day - b.day)) {
    const rand = mulberry32(cfg.day * 7919 + 17);
    // Comments draw from their own sequence so adding them did not change the feed itself.
    const commentRand = mulberry32(cfg.day * 104729 + 3);
    const dayStory = story.filter((p) => p.day === cfg.day);
    const need = Math.max(0, cfg.quota - dayStory.length);

    const available = filler.categories.filter((c) => c.from_day <= cfg.day);
    const newRuleIds = rules.filter((r) => r.from_day === cfg.day).map((r) => r.id);
    const picks: Category[] = [];
    for (const c of available) {
      if (c.rules?.some((id) => newRuleIds.includes(id))) picks.push(c, c);
    }
    while (picks.length < need) picks.push(weighted(available, rand));

    const generated = picks.slice(0, need).map((cat, i) => {
      const seen = used.get(cat.id) ?? new Set<number>();
      if (seen.size >= cat.templates.length) seen.clear();
      let idx = Math.floor(rand() * cat.templates.length);
      while (seen.has(idx)) idx = (idx + 1) % cat.templates.length;
      seen.add(idx);
      used.set(cat.id, seen);
      const tpl = cat.templates[idx];
      const text = tpl.t.replace(/\{(\w+)\}/g, (_, slot: string) => pick(filler.slots[slot] ?? [slot], rand));
      const post: Post = {
        id: `f${String(cfg.day).padStart(2, '0')}_${String(i + 1).padStart(2, '0')}`,
        day: cfg.day,
        author: tpl.author ?? cat.author ?? pick(filler.authors, rand),
        time_ago: '',
        text,
        tags: [...(cat.tags ?? []), ...(tpl.tags ?? [])],
      };
      if (tpl.image) post.image = tpl.image;
      if (tpl.img) post.img = tpl.img;
      if (tpl.hidden_tags) post.hidden_tags = tpl.hidden_tags;
      const canComment =
        comments && cfg.day >= comments.from_day && comments.categories.includes(cat.id) && !post.img && !post.image;
      if (canComment && commentRand() < comments.rate) {
        post.comments = commentThread(post, cfg.day, rules, filler, comments, commentRand);
      }
      return post;
    });

    // Shuffle the filler, then drop story posts in at even intervals.
    for (let i = generated.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [generated[i], generated[j]] = [generated[j], generated[i]];
    }
    const total = dayStory.length + generated.length;
    const slots: (Post | null)[] = Array(total).fill(null);
    dayStory.forEach((p, k) => {
      let at = Math.min(total - 1, Math.floor(((k + 0.5) * total) / dayStory.length));
      while (slots[at]) at = (at + 1) % total;
      slots[at] = p;
    });
    let g = 0;
    let minutes = 1;
    for (let i = 0; i < total; i++) {
      const p = slots[i] ?? generated[g++];
      out.push({ ...p, time_ago: `${minutes} dk` });
      minutes += 1 + Math.floor(rand() * 3);
    }
  }
  return out;
}
