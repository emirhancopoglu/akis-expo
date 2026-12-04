import { arcs, authors } from '../data';
import type { GameSave } from '../save';
import { holds } from './radio';

export type EndingId = 'golge' | 'sessiz_ortak' | 'kacis' | 'yankinin_sesi' | 'sadik_memur';

export type Ending = { id: EndingId; title: string; body: string; image: string };

/** GDD secret ending: overrule ÖZGE with a reason at least this often. */
export const SECRET_OBJECTIONS = 20;

const endings: Record<EndingId, Omit<Ending, 'id'>> = {
  golge: {
    title: 'GÖLGE',
    image: 'E-03',
    body:
      '@gece_kusu bir daha yazmadı. Liman yolunda bir öğretmenin evi boşaltıldı. Kıdemli Moderatör rozetin cebinde, ama gece şiirsiz geçiyor. Akış hiç bu kadar sessiz olmamıştı.',
  },
  sessiz_ortak: {
    title: 'SESSİZ ORTAK',
    image: 'E-06',
    body:
      'ÖZGE ilk kararını verdi: gönderiyi onayladı. Sonra bir sonrakini. Senin itirazlarınla eğitilmişti. Bakanlık neyin değiştiğini hiç anlamadı. Makine artık senin vicdanınla bakıyor.',
  },
  kacis: {
    title: 'KAÇIŞ',
    image: 'E-05',
    body:
      'Feribot gece yarısı kalktı. Annen, Ela, Pamuk ve sen. Telefon mutfak masasında kaldı, ekranı hâlâ yanıyor. Arkanda Selvara yağmurun içinde küçülüyor.',
  },
  yankinin_sesi: {
    title: "YANKI'NIN SESİ",
    image: 'E-04',
    body:
      'Baraj fotoğrafı bütün şehre yayıldı. Ertesi sabah kapı çalındı, ama sokaklar doluydu. Kimse "Evet" demiyordu artık. Ela bir gün kapıdan girdi, ıslak, gülümseyerek.',
  },
  sadik_memur: {
    title: 'SADIK MEMUR',
    image: 'E-02',
    body:
      'Otuz gün, tek bir hata yok sayılır. ÖZGE artık tek başına çalışıyor; sana yeni bir masa verdiler. Kira ödendi, ilaç alındı. Yağmur dinmedi. Ela\'nın odası hâlâ boş.',
  },
};

/** Endings are checked in order after the last night; the first that applies wins. */
export function endingFor(save: GameSave): Ending {
  const has = (f: string) => save.flags.includes(f);
  let id: EndingId = 'sadik_memur';
  if (has('reported_gece_kusu')) id = 'golge';
  else if (save.objections >= SECRET_OBJECTIONS && save.stats.vicdan >= save.stats.sadakat) id = 'sessiz_ortak';
  else if (has('escape_plan')) id = 'kacis';
  else if (has('yanki_d27_approved')) id = 'yankinin_sesi';
  return { id, ...endings[id] };
}

export type ArcEnding = { name: string; avatar?: string; color: string; text: string };

/** "Onlara ne oldu?": Rıza, Defne and Gece Kuşu, each by the choices the player made about them. */
export function arcEndings(flags: string[]): ArcEnding[] {
  return arcs.map((arc) => {
    const outcome =
      arc.outcomes.find(
        (o) => holds(flags, o) && (!o.min || o.min.of.filter((f) => flags.includes(f)).length >= o.min.n),
      ) ?? arc.outcomes[arc.outcomes.length - 1];
    const author = authors[arc.author];
    return { name: arc.name, avatar: author?.avatar, color: author?.color ?? '#9aa1b8', text: outcome.text };
  });
}
