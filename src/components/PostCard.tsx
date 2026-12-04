import { Image, StyleSheet, Text, View } from 'react-native';

import { authorOf } from '../data';
import { images } from '../data/images';
import type { Post } from '../engine/types';
import { body, colors, fonts } from '../theme';
import Avatar from './Avatar';

/** Card border on each side; the photo spans exactly the space between them. */
const BORDER = 4;
const PHOTO_RATIO = 212 / 316;

export default function PostCard({ post, width }: { post: Post; width: number }) {
  const author = authorOf(post);
  // An explicit pixel size: '100%' plus aspectRatio left a gap on the right on some devices.
  const photoWidth = width - BORDER * 2;
  return (
    <View style={[styles.card, { width }]}>
      <View style={styles.head}>
        <Avatar name={author.name} color={author.color} avatar={author.avatar} />
        <View style={styles.headText}>
          <Text style={styles.handle}>@{post.author}</Text>
          <Text style={styles.meta}>
            Skor {author.score} · {post.time_ago} önce
          </Text>
        </View>
        {author.badge ? <Text style={styles.badge}>{author.badge}</Text> : null}
      </View>

      {post.img && images[post.img] ? (
        <Image
          source={images[post.img]}
          style={[styles.photo, { width: photoWidth, height: Math.round(photoWidth * PHOTO_RATIO) }]}
          resizeMode="cover"
          accessibilityLabel={post.image}
        />
      ) : post.image ? (
        <View style={styles.image}>
          <Text style={styles.imageText}>[ {post.image} ]</Text>
        </View>
      ) : null}

      <Text style={styles.body}>{post.text}</Text>

      {post.comments?.length ? (
        <View style={styles.comments}>
          <Text style={styles.commentsLabel}>YORUMLAR ({post.comments.length})</Text>
          {post.comments.map((c, i) => (
            <Text key={i} style={styles.comment}>
              <Text style={styles.commentAuthor}>@{c.author} </Text>
              {c.text}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.paper,
    borderWidth: BORDER,
    borderColor: colors.night,
    shadowColor: colors.night,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 3,
    borderBottomColor: colors.bg,
  },
  headText: { flex: 1, gap: 2 },
  handle: { fontFamily: fonts.bold, fontSize: 15, color: colors.bg },
  meta: { fontFamily: fonts.regular, fontSize: body(11), color: colors.inkMuted },
  badge: {
    fontFamily: fonts.medium,
    fontSize: body(11),
    backgroundColor: colors.bg,
    color: colors.paper,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  image: {
    height: 150,
    backgroundColor: '#b9b6ac',
    borderBottomWidth: 3,
    borderBottomColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  photo: { borderBottomWidth: 3, borderBottomColor: colors.bg },
  imageText: { fontFamily: fonts.regular, fontSize: body(12), color: colors.inkMuted, textAlign: 'center' },
  body: {
    fontFamily: fonts.regular,
    fontSize: body(15),
    lineHeight: body(21),
    color: colors.bg,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 14,
  },
  comments: { borderTopWidth: 3, borderTopColor: colors.bg, paddingHorizontal: 12, paddingVertical: 8, gap: 4, backgroundColor: '#e2ddcf' },
  commentsLabel: { fontFamily: fonts.semibold, fontSize: 10, letterSpacing: 1, color: colors.inkMuted },
  comment: { fontFamily: fonts.regular, fontSize: body(12), lineHeight: body(16), color: colors.bg },
  commentAuthor: { fontFamily: fonts.semibold, fontSize: 11, color: colors.inkMuted },
});
