import type { Post } from './types';
import type { Verdict } from './rules';

/** How the magnifier words each hidden tag. */
const findingText: Record<string, string> = {
  guvercin: 'Fotoğrafın köşesinde bir güvercin simgesi var.',
  kuzey: 'Fotoğraftaki tabelada "Kuzey" yazıyor.',
  baraj: 'Arka planda barajın duvarı seçiliyor.',
  sel: 'Fotoğraftaki sokaklar sular altında.',
  su_baskini: 'Fotoğraf bir su baskınını gösteriyor.',
  yabanci_dil: 'Fotoğraftaki yazı yabancı dilde.',
  kufur: 'Fotoğraftaki duvar yazısında küfür var.',
  bakanlik_elestiri: 'Fotoğraftaki pankart Bakanlığı eleştiriyor.',
  kayip_isim: 'Fotoğraftaki direkte bir kayıp ilanı asılı.',
  oylama_hayir: 'Fotoğraftaki rozette "HAYIR" yazıyor.',
};

export function findingsFor(post: Post): string[] {
  return (post.hidden_tags ?? []).map((t) => findingText[t] ?? `Gizli ayrıntı: ${t}`);
}

/** True when the rule that decided this post only matched because of something hidden. */
export function decidedByHiddenTag(post: Post, verdict: Verdict): boolean {
  const any = verdict.rule?.when.any_tag;
  if (!any || !post.hidden_tags?.length) return false;
  return any.some((t) => post.hidden_tags!.includes(t)) && !any.some((t) => post.tags.includes(t));
}
