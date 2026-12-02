import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, Pattern, Rect } from 'react-native-svg';

import { ACCENT } from '@/constants/theme';

import type { Article, ArticleCategory } from '../api/articles-api';
import { CATEGORY_LABELS, SEVERITY_COLORS, SEVERITY_LABELS } from '../lib/categories';

const COVERS: Record<ArticleCategory, { color: string; icon: SymbolViewProps['name'] }> = {
  security: { color: '#E5484D', icon: { ios: 'shield.fill', android: 'shield', web: 'shield' } },
  release: { color: '#3E9BFF', icon: { ios: 'arrow.up.circle.fill', android: 'upgrade', web: 'upgrade' } },
  launch: { color: ACCENT.solid, icon: { ios: 'sparkles', android: 'rocket_launch', web: 'rocket_launch' } },
  news: { color: '#12A594', icon: { ios: 'newspaper.fill', android: 'article', web: 'article' } },
  discussion: {
    color: '#FFB224',
    icon: { ios: 'bubble.left.and.bubble.right.fill', android: 'forum', web: 'forum' },
  },
};

const CVSS = /CVSS (\d+(?:\.\d)?)/;

/**
 * The picture of an article that has none: its category's sign on a quiet pattern, with the
 * feed's name. A vulnerability shows its severity instead, the one thing to read first.
 */
export function ArticleCover({ article }: { article: Article }) {
  const cover = COVERS[article.category];
  const color = article.severity ? SEVERITY_COLORS[article.severity] : cover.color;
  const score = CVSS.exec(article.title)?.[1];

  return (
    <View style={{ position: 'absolute', inset: 0, backgroundColor: '#101114' }}>
      <CoverPattern category={article.category} color={color} />
      {/* A soft light of the category's colour behind the sign, fading well before the text. */}
      <View
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `radial-gradient(ellipse at 50% 24%, ${color}55 0%, ${color}1F 32%, rgba(0,0,0,0) 62%)`,
        }}
      />
      <View style={{ position: 'absolute', top: '9%', left: 0, right: 0, alignItems: 'center', gap: 14 }}>
        <View
          style={{
            width: 104,
            height: 104,
            borderRadius: 32,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: `${color}26`,
            borderWidth: 1.5,
            borderColor: `${color}80`,
          }}>
          <SymbolView name={cover.icon} size={52} weight="bold" tintColor={color} />
        </View>
        {article.severity ? (
          <View style={{ alignItems: 'center' }}>
            <Text style={{ color, fontSize: 40, lineHeight: 44, fontWeight: '900', letterSpacing: -1 }}>
              {SEVERITY_LABELS[article.severity].toUpperCase()}
            </Text>
            {score && (
              <Text style={{ color: 'rgba(255,255,255,0.72)', fontSize: 17, fontWeight: '700' }}>CVSS {score}</Text>
            )}
          </View>
        ) : (
          <Text
            numberOfLines={1}
            style={{
              maxWidth: '80%',
              color: 'rgba(255,255,255,0.72)',
              fontSize: 13,
              fontWeight: '800',
              letterSpacing: 2,
              textTransform: 'uppercase',
            }}>
            {article.source?.name ?? CATEGORY_LABELS[article.category]}
          </Text>
        )}
      </View>
    </View>
  );
}

/** One texture per category, faint enough to stay a background. */
function CoverPattern({ category, color }: { category: ArticleCategory; color: string }) {
  const id = `cover-${category}`;
  const stroke = { stroke: color, strokeOpacity: 0.16, strokeWidth: 1.5 };

  return (
    <Svg width="100%" height="100%" style={{ position: 'absolute' }}>
      <Defs>
        {category === 'security' && (
          // Hazard stripes.
          <Pattern id={id} width={28} height={28} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <Line x1={0} y1={0} x2={0} y2={28} {...stroke} strokeWidth={10} strokeOpacity={0.07} />
          </Pattern>
        )}
        {category === 'release' && (
          // Rings, like version numbers climbing.
          <Pattern id={id} width={72} height={72} patternUnits="userSpaceOnUse">
            <Circle cx={36} cy={36} r={12} fill="none" {...stroke} />
            <Circle cx={36} cy={36} r={26} fill="none" {...stroke} strokeOpacity={0.09} />
          </Pattern>
        )}
        {category === 'launch' && (
          <Pattern id={id} width={22} height={22} patternUnits="userSpaceOnUse">
            <Circle cx={3} cy={3} r={1.6} fill={color} fillOpacity={0.22} />
          </Pattern>
        )}
        {category === 'news' && (
          // Lines of text.
          <Pattern id={id} width={160} height={36} patternUnits="userSpaceOnUse">
            <Line x1={0} y1={10} x2={120} y2={10} {...stroke} />
            <Line x1={0} y1={24} x2={84} y2={24} {...stroke} strokeOpacity={0.09} />
          </Pattern>
        )}
        {category === 'discussion' && (
          // Speech bubbles.
          <Pattern id={id} width={96} height={64} patternUnits="userSpaceOnUse">
            <Rect x={6} y={8} width={52} height={20} rx={10} fill="none" {...stroke} />
            <Rect x={38} y={38} width={52} height={20} rx={10} fill="none" {...stroke} strokeOpacity={0.09} />
          </Pattern>
        )}
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
