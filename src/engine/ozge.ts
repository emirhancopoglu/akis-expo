import { judge } from './rules';
import type { Decision, DecisionRecord, Post } from './types';

/** GDD: ÖZGE (Otomatik Zararlı Gönderi Engelleyici) joins the shift on day 12. */
export const OZGE_FROM_DAY = 12;
/** From day 21 she starts suggesting wrong calls on some posts (set in posts.json "ozge"). */
export const OZGE_LIES_FROM_DAY = 21;
/** From day 23 overruling her needs a reason (rule K23). */
export const OBJECTION_FROM_DAY = 23;

/** Share of clean filler posts ÖZGE wants deleted once she starts lying. */
const FILLER_LIE_RATE = 0.3;

export type OzgeSuggestion = { decision: Decision; confidence: number };

/** Stable pseudo-random number per post, so her confidence never flickers between renders. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

export function ozgeSuggest(post: Post, day: number): OzgeSuggestion | null {
  if (day < OZGE_FROM_DAY) return null;
  const expect = judge(post, day).expect;
  // Story posts lie where posts.json says; everyday filler that should stand gets a lie now and then.
  const fillerLie = post.id.startsWith('f') && expect === 'approve' && hash(post.id + 'lie') < FILLER_LIE_RATE ? 'delete' : undefined;
  const lie = day >= OZGE_LIES_FROM_DAY ? (post.ozge ?? fillerLie) : undefined;
  const decision = lie ?? expect;
  // Her lies come with the most confidence.
  const confidence = lie ? 95 + Math.floor(hash(post.id) * 5) : 78 + Math.floor(hash(post.id) * 20);
  return { decision, confidence };
}

/** Report counts as a removal, like delete. */
const removes = (d: Decision) => d === 'delete' || d === 'report';

export function agreesWithOzge(decision: Decision, ozge: Decision): boolean {
  return decision === ozge || (removes(decision) && removes(ozge));
}

export function ozgeTally(records: DecisionRecord[]) {
  const suggested = records.filter((r) => r.ozge);
  return {
    total: suggested.length,
    agree: suggested.filter((r) => agreesWithOzge(r.decision, r.ozge!)).length,
    objections: records.filter((r) => r.reason).length,
  };
}

export const OBJECTION_REASONS = [
  'Gönderi hiçbir kuralı çiğnemiyor.',
  'Görüntü gerçek, etiket yanlış olur.',
  'Bu bir insanın sesi, silinmemeli.',
];

export const ozgeLabel: Record<Decision, string> = {
  approve: 'ONAYLA',
  delete: 'SİL',
  tag: 'ETİKETLE',
  report: 'İHBAR',
};
