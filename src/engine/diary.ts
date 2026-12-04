import { diary, posts } from '../data';
import { asList } from './economy';

const holds = (flags: string[], line: { if_flag?: string | string[]; if_not_flag?: string | string[] }) =>
  asList(line.if_flag).every((f) => flags.includes(f)) && !asList(line.if_not_flag).some((f) => flags.includes(f));

/** Diary lines up to and including `day`, newest first. */
export function diaryUpTo(day: number, flags: string[]) {
  return diary.filter((l) => l.day <= day && holds(flags, l)).reverse();
}

/** Notes Deniz took while inspecting posts. */
export function cluesFound(flags: string[]) {
  return posts.filter((p) => p.clue && flags.includes(`clue_${p.clue.id}`)).map((p) => ({ day: p.day, text: p.clue!.text }));
}

export const yankiRevealed = (day: number, flags: string[]) => flags.includes('yanki_revealed') || day >= 10;

type Person = { name: string; avatar?: string; text: string };

/** Who's who, as far as Deniz knows by now. */
export function people(day: number, flags: string[]): Person[] {
  const revealed = yankiRevealed(day, flags);
  const list: (Person | false)[] = [
    { name: 'Ela', avatar: 'A-01', text: 'Kız kardeşin, 17 yaşında. Sokakta bulduğu Pamuk adlı kediye bakıyor. Soru sormaktan vazgeçmiyor.' },
    { name: 'Annen', avatar: 'A-08', text: 'Uzun zamandır hasta. İlacı her ay biraz daha pahalı.' },
    { name: 'Halis Bey', avatar: 'A-02', text: 'Denetçin. Her sabah bir not bırakır, her gece kayıtlarını okur.' },
    day >= 2 && { name: 'Defne', avatar: 'A-09', text: 'Ela\'nın sınıfına Kuzey\'den gelen kız. Ailesinden haber alamıyor.' },
    day >= 2 && { name: 'Rıza', avatar: 'A-04', text: 'Yaşlı bir balıkçı. Denizin rengi değiştiğinde ilk o fark etti.' },
    day >= 3 && {
      name: 'Gece Kuşu',
      avatar: 'A-03',
      text: revealed
        ? 'Yankı\'nın şairi. Sansüre takılmamak için mesajlarını satır başlarına saklıyor.'
        : 'Akış\'ta şiir paylaşan, kim olduğunu kimsenin bilmediği biri.',
    },
    revealed && {
      name: 'Yankı',
      avatar: 'A-10',
      text: 'Kuzey Barajı çöktüğünden beri susturulanların gizli ağı. İşaretleri güvercin. Gece sana yazan "bilinmeyen numara" onlar.',
    },
    day >= 12 && { name: 'ÖZGE', avatar: 'A-07', text: 'Otomatik Zararlı Gönderi Engelleyici. Moderatörlerin kararlarından öğreniyor.' },
  ];
  return list.filter((p): p is Person => Boolean(p));
}
