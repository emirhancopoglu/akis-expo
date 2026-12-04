import type { DayConfig, Post, Rule } from '../engine/types';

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
export function buildPosts(story: Post[], days: DayConfig[], rules: Rule[], filler: Filler): Post[] {
  const used = new Map<string, Set<number>>();
  const out: Post[] = [];

  for (const cfg of [...days].sort((a, b) => a.day - b.day)) {
    const rand = mulberry32(cfg.day * 7919 + 17);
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
