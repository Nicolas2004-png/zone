import { router } from 'expo-router';
import { StyleProp, TextStyle } from 'react-native';
import { colors } from '@/theme';
import { splitHashtags } from '@/utils/hashtags';
import { splitMentions } from '@/utils/mentions';
import { ZText } from './ZText';

type Props = { text: string; style?: StyleProp<TextStyle>; variant?: React.ComponentProps<typeof ZText>['variant'] };

/** Texto donde los #hashtags y las @menciones se ven en color y se pueden tocar (abren las publicaciones de ese tema). */
export function HashtagText({ text, style, variant }: Props) {
  return (
    <ZText variant={variant} style={style}>
      {splitHashtags(text).map((p, i) =>
        p.tag ? (
          <ZText key={i} variant={variant} style={{ color: colors.accent }} onPress={() => router.push(`/hashtag/${encodeURIComponent(p.tag as string)}`)}>
            {p.text}
          </ZText>
        ) : (
          splitMentions(p.text).map((m, j) =>
            m.mention ? (
              <ZText key={`${i}-${j}`} variant={variant} style={{ color: colors.accent }} onPress={() => router.push(`/user/${m.mention}`)}>
                {m.text}
              </ZText>
            ) : (
              m.text
            ),
          )
        ),
      )}
    </ZText>
  );
}
