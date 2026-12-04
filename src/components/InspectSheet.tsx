import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { authorOf, authors, posts } from '../data';
import { images } from '../data/images';
import { findingsFor } from '../engine/findings';
import type { Post } from '../engine/types';
import { body, colors, fonts } from '../theme';
import Avatar from './Avatar';
import Sheet from './Sheet';

type Props = { post: Post | null; day: number; onClose: () => void };

const PHOTO_RATIO = 212 / 316;

/**
 * "İncele" is where the moderator finds what the card does not show:
 * things hidden in the photo (rules still apply to them), copycat official accounts,
 * suspended profiles and the account's whole history. Story clues go into Deniz's diary.
 */
export default function InspectSheet({ post, day, onClose }: Props) {
  const { width } = useWindowDimensions();
  if (!post) return null;
  const author = authorOf(post);
  const photoWidth = Math.min(width, 520) - 32 - 26;
  const history = posts
    .filter((p) => p.author === post.author && p.id !== post.id && p.day <= day)
    .filter((p) => p.day < post.day || posts.indexOf(p) < posts.indexOf(post))
    .reverse();
  const findings = findingsFor(post);
  const real = author.impostor_of ? authors[author.impostor_of] : undefined;
  const suspended = author.suspended_day != null && post.day >= author.suspended_day;

  return (
    <Sheet visible title="İNCELE" onClose={onClose}>
      <View style={styles.profile}>
        <Avatar name={author.name} color={author.color} avatar={author.avatar} size={48} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.handle}>@{post.author}</Text>
          <Text style={styles.meta}>Vatandaşlık puanı {author.score}</Text>
        </View>
      </View>
      <Text style={styles.bio}>{author.bio}</Text>

      {real ? (
        <View style={[styles.block, styles.alert]}>
          <Text style={styles.alertTitle}>DOĞRULANMAMIŞ HESAP</Text>
          <Text style={styles.text}>
            Bu hesap @{author.impostor_of} değil, onu taklit ediyor. Resmî hesaplara tanınan koruma bu hesap için geçerli değil.
          </Text>
        </View>
      ) : null}
      {suspended ? (
        <View style={[styles.block, styles.alert]}>
          <Text style={styles.alertTitle}>HESAP ASKIYA ALINDI</Text>
        </View>
      ) : null}

      {post.image || post.hidden_detail || findings.length ? (
        <View style={styles.block}>
          <Text style={styles.label}>BÜYÜTEÇ</Text>
          {post.img && images[post.img] ? (
            <Image
              source={images[post.img]}
              style={[styles.photo, { width: photoWidth, height: Math.round(photoWidth * PHOTO_RATIO) }]}
              resizeMode="cover"
            />
          ) : null}
          {post.image ? <Text style={styles.text}>{post.image}.</Text> : null}
          {findings.map((f) => (
            <Text key={f} style={styles.finding}>
              BULGU: {f}
            </Text>
          ))}
          {post.hidden_detail ? <Text style={[styles.text, styles.detail]}>{post.hidden_detail}</Text> : null}
          {!findings.length && !post.hidden_detail ? (
            <Text style={[styles.text, styles.muted]}>Dikkat çeken bir ayrıntı yok.</Text>
          ) : null}
        </View>
      ) : null}

      {post.clue ? (
        <View style={[styles.block, styles.note]}>
          <Text style={styles.label}>DEFTERE NOT ALINDI</Text>
          <Text style={styles.text}>{post.clue.text}</Text>
        </View>
      ) : null}

      <View style={styles.block}>
        <Text style={styles.label}>PROFİL GEÇMİŞİ ({history.length})</Text>
        {history.length === 0 ? (
          <Text style={[styles.text, styles.muted]}>Daha önce paylaşım yapmamış.</Text>
        ) : (
          history.map((h) => (
            <Text key={h.id} style={styles.text}>
              <Text style={styles.muted}>{h.day}. gün · </Text>
              {h.text}
            </Text>
          ))
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  handle: { fontFamily: fonts.bold, fontSize: 16, color: colors.bg },
  meta: { fontFamily: fonts.regular, fontSize: body(12), color: colors.inkMuted },
  bio: { fontFamily: fonts.regular, fontSize: body(14), lineHeight: body(19), color: colors.bg },
  block: { borderWidth: 3, borderColor: colors.bg, padding: 10, gap: 6 },
  alert: { borderColor: colors.danger },
  alertTitle: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 2, color: colors.dangerDeep },
  note: { borderColor: '#9c5a10', borderStyle: 'dashed' },
  photo: { borderWidth: 2, borderColor: colors.bg },
  label: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 2, color: colors.inkMuted },
  text: { fontFamily: fonts.regular, fontSize: body(14), lineHeight: body(19), color: colors.bg },
  finding: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: colors.dangerDeep },
  detail: { fontFamily: fonts.semibold, color: '#9c5a10' },
  muted: { color: colors.inkMuted },
});
