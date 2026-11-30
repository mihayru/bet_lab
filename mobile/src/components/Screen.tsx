import { useHeaderHeight } from 'expo-router/react-navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  RefreshControl,
  ScrollView,
  StyleSheet,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type ViewInstance,
} from 'react-native';
import { colors } from '@/theme';

/** Asks the screen to keep the given view (a form) fully above the keyboard. */
type Reveal = (target: RefObject<ViewInstance | null>) => void;

const RevealContext = createContext<Reveal | null>(null);

export function useReveal(): Reveal | null {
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
 *   submit button, is above the keyboard. The form is measured on screen when the keyboard is up,
 *   so the result does not depend on earlier layout (a message that appeared above the form).
 */
export function Screen({
  testID,
  children,
  onRefresh,
  refreshing = false,
}: ScreenProps): ReactNode {
  const headerHeight = useHeaderHeight();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const target = useRef<RefObject<ViewInstance | null> | null>(null);

  const revealAbove = useCallback((keyboardTop: number) => {
    target.current?.current?.measureInWindow((_x, y, _width, height) => {
      const overlap = y + height + REVEAL_MARGIN - keyboardTop;
      if (overlap > 0) {
        scrollRef.current?.scrollTo({ y: scrollY.current + overlap, animated: true });
      }
    });
  }, []);

  const reveal = useCallback<Reveal>(
    (form) => {
      target.current = form;
      // The keyboard may already be up (focus moved from another field): no show event follows.
      const keyboard = Keyboard.isVisible() ? Keyboard.metrics() : undefined;
      if (keyboard) {
        revealAbove(keyboard.screenY);
      }
    },
    [revealAbove],
  );

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = event.nativeEvent.contentOffset.y;
  }, []);

  // The target is not cleared when the keyboard hides: a late hide event (from a submit that
  // closed the keyboard) can arrive after the next field already took focus.
  // Keeping it is harmless, the screen only scrolls when the form is under the keyboard.
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', (event) => {
      revealAbove(event.endCoordinates.screenY);
    });
    return () => {
      shown.remove();
    };
  }, [revealAbove]);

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
