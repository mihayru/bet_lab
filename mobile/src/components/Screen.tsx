import { useHeaderHeight } from 'expo-router/react-navigation';
import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  RefreshControl,
  ScrollView,
  StyleSheet,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { colors } from '@/theme';

/** Scrolls the screen so that content down to `bottom` (content y) is above the keyboard. */
const RevealContext = createContext<((bottom: number) => void) | null>(null);

export function useReveal(): ((bottom: number) => void) | null {
  return useContext(RevealContext);
}

interface ScreenProps {
  testID?: string;
  children: ReactNode;
  /** Enables pull-to-refresh. */
  onRefresh?: () => void;
  refreshing?: boolean;
}

const REVEAL_MARGIN = 16;

/**
 * Scrollable screen body.
 * - KeyboardAvoidingView shrinks the screen above the keyboard (Expo's keyboard guide for SDK 58:
 *   `padding` on both platforms, the header height as the offset).
 * - When a field of a FormCard gets focus, the screen scrolls until the whole form, including its
 *   submit button, is visible above the keyboard. Tests can tap the button without scrolling.
 */
export function Screen({
  testID,
  children,
  onRefresh,
  refreshing = false,
}: ScreenProps): ReactNode {
  const headerHeight = useHeaderHeight();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const viewportHeight = useRef(0);
  const scrollY = useRef(0);
  const target = useRef<number | null>(null);

  const apply = useCallback(() => {
    if (target.current === null || viewportHeight.current === 0) {
      return;
    }
    const y = target.current + REVEAL_MARGIN - viewportHeight.current;
    if (y > scrollY.current) {
      scrollRef.current?.scrollTo({ y, animated: true });
    }
  }, []);

  const reveal = useCallback(
    (bottom: number) => {
      target.current = bottom;
      apply();
    },
    [apply],
  );

  // The viewport shrinks after the keyboard is shown, so the reveal is applied again on layout.
  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      viewportHeight.current = event.nativeEvent.layout.height;
      apply();
    },
    [apply],
  );

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = event.nativeEvent.contentOffset.y;
  }, []);

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', apply);
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      target.current = null;
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [apply]);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        ref={scrollRef}
        testID={testID}
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onLayout={onLayout}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.muted}
              colors={[colors.accent]}
              progressBackgroundColor={colors.surface}
            />
          ) : undefined
        }
      >
        <RevealContext.Provider value={reveal}>{children}</RevealContext.Provider>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    gap: 12,
  },
});
