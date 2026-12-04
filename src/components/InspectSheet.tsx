import { Image, StyleSheet, Text, View } from 'react-native';

import { authorOf, posts } from '../data';
import { images } from '../data/images';
import type { Post } from '../engine/types';
import { colors, fonts } from '../theme';
import Avatar from './Avatar';
import Sheet from './Sheet';

type Props = { post: Post | null; costSec: number; onClose: () => void };

// GDD "İncele": enlarge the photo, open the profile and its history. Costs time.
export default function InspectSheet({ post, costSec, onClose }: Props) {
  if (!post) return null;
  const author = authorOf(post);
  const history = posts.filter((p) => p.author === post.author && p.day < post.day).slice(-3).reverse();

  return (
    <Sheet visible title="İNCELE" subtitle={`−${costSec} sn · kapat ▼`} onClose={onClose}>
      <View style={styles.profile}>
        <Avatar name={author.name} color={author.color} avatar={author.avatar} size={48} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.handle}>@{post.author}</Text>
          <Text style={styles.meta}>Vatandaşlık skoru {author.score}</Text>
        </View>
      </View>
      <Text style={styles.bio}>{author.bio}</Text>

      {author.suspended_day != null && post.day >= author.suspended_day ? (
        <Text style={styles.suspended}>HESAP ASKIYA ALINDI</Text>
      ) : null}

      {post.image ? (
        <View style={styles.block}>
          <Text style={styles.label}>BÜYÜTEÇ</Text>
          {post.img && images[post.img] ? (
            <Image source={images[post.img]} style={styles.photo} resizeMode="cover" />
          ) : null}
          <Text style={styles.text}>{post.image}.</Text>
          <Text style={[styles.text, post.hidden_detail ? styles.detail : styles.muted]}>
            {post.hidden_detail ?? 'Dikkat çeken bir ayrıntı yok.'}
          </Text>
        </View>
      ) : post.hidden_detail ? (
        <View style={styles.block}>
          <Text style={styles.label}>BÜYÜTEÇ</Text>
          <Text style={[styles.text, styles.detail]}>{post.hidden_detail}</Text>
        </View>
      ) : null}

      <View style={styles.block}>
        <Text style={styles.label}>PROFİL GEÇMİŞİ</Text>
        {history.length === 0 ? (
          <Text style={[styles.text, styles.muted]}>Önceki gönderi yok.</Text>
        ) : (
          history.map((h) => (
            <Text key={h.id} style={styles.text}>
              <Text style={styles.muted}>Gün {h.day} · </Text>
              {h.text}
            </Text>
          ))
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  suspended: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 2, color: colors.danger },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  handle: { fontFamily: fonts.bold, fontSize: 16, color: colors.bg },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.inkMuted },
  bio: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: colors.bg },
  block: { borderWidth: 3, borderColor: colors.bg, padding: 10, gap: 6 },
  photo: { width: '100%', aspectRatio: 316 / 212, borderWidth: 2, borderColor: colors.bg },
  label: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 2, color: colors.inkMuted },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: colors.bg },
  detail: { fontFamily: fonts.semibold, color: '#9c5a10' },
  muted: { color: colors.inkMuted },
});
