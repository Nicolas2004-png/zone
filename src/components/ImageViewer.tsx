// Foto a pantalla completa (como en Facebook): se ve entera sin recortar, con zoom de pellizco,
// arrastre cuando está ampliada y doble toque para acercar o volver.
import { useRef, useState } from 'react';
import { Animated, Modal, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/i18n/useT';
import { spacing, onMedia } from '@/theme';

type Props = { visible: boolean; uri: string; onClose: () => void };

const MAX_ZOOM = 5;
type Touch = { pageX: number; pageY: number };
const dist = (a: Touch, b: Touch) => Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);

export function ImageViewer({ visible, uri, onClose }: Props) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scale = useRef(new Animated.Value(1)).current;
  const pan = useRef(new Animated.ValueXY()).current;
  const state = useRef({ scale: 1, x: 0, y: 0, startDist: 0, startScale: 1, lastTap: 0, moved: false }).current;
  const [, force] = useState(0);

  const reset = () => {
    state.scale = 1;
    state.x = 0;
    state.y = 0;
    Animated.parallel([
      Animated.timing(scale, { toValue: 1, duration: 160, useNativeDriver: true }),
      Animated.timing(pan, { toValue: { x: 0, y: 0 }, duration: 160, useNativeDriver: true }),
    ]).start();
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        state.moved = false;
        const touches = e.nativeEvent.touches as unknown as Touch[];
        if (touches.length === 2) {
          state.startDist = dist(touches[0], touches[1]);
          state.startScale = state.scale;
        }
        pan.setOffset({ x: state.x, y: state.y });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: (e, g) => {
        const touches = e.nativeEvent.touches as unknown as Touch[];
        if (Math.abs(g.dx) + Math.abs(g.dy) > 6) state.moved = true;
        if (touches.length >= 2) {
          state.moved = true;
          if (!state.startDist) {
            state.startDist = dist(touches[0], touches[1]);
            state.startScale = state.scale;
          }
          const s = Math.min(MAX_ZOOM, Math.max(1, (state.startScale * dist(touches[0], touches[1])) / state.startDist));
          state.scale = s;
          scale.setValue(s);
        } else if (state.scale > 1) {
          pan.setValue({ x: g.dx, y: g.dy });
        }
      },
      onPanResponderRelease: (_e, g) => {
        state.startDist = 0;
        pan.flattenOffset();
        if (state.scale > 1) {
          state.x += g.dx;
          state.y += g.dy;
          // límites: no dejar la foto fuera de la pantalla
          const maxX = (width * (state.scale - 1)) / 2;
          const maxY = (height * (state.scale - 1)) / 2;
          state.x = Math.max(-maxX, Math.min(maxX, state.x));
          state.y = Math.max(-maxY, Math.min(maxY, state.y));
          Animated.timing(pan, { toValue: { x: state.x, y: state.y }, duration: 120, useNativeDriver: true }).start();
        } else {
          state.x = 0;
          state.y = 0;
          // deslizar hacia abajo con la foto sin zoom la cierra
          if (g.dy > 120 && Math.abs(g.dx) < 80) {
            onClose();
            return;
          }
          pan.setValue({ x: 0, y: 0 });
        }
        // doble toque: acerca o vuelve
        if (!state.moved) {
          const now = Date.now();
          if (now - state.lastTap < 300) {
            state.lastTap = 0;
            if (state.scale > 1) reset();
            else {
              state.scale = 2.5;
              Animated.timing(scale, { toValue: 2.5, duration: 160, useNativeDriver: true }).start();
            }
          } else state.lastTap = now;
        }
        force((n) => n + 1);
      },
    }),
  ).current;

  const close = () => {
    state.scale = 1;
    state.x = 0;
    state.y = 0;
    scale.setValue(1);
    pan.setOffset({ x: 0, y: 0 });
    pan.setValue({ x: 0, y: 0 });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.root}>
        <View style={StyleSheet.absoluteFill} {...responder.panHandlers}>
          <Animated.View style={[styles.fill, { transform: [{ translateX: pan.x }, { translateY: pan.y }, { scale }] }]}>
            <Image source={{ uri }} style={styles.fill} contentFit="contain" />
          </Animated.View>
        </View>
        <Pressable onPress={close} hitSlop={14} style={[styles.close, { top: insets.top + spacing.sm }]} accessibilityRole="button" accessibilityLabel={t('Cerrar')}>
          <Ionicons name="close" size={28} color={onMedia} />
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  fill: { flex: 1, width: '100%' },
  close: { position: 'absolute', right: spacing.md, padding: spacing.sm, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 24 },
});
