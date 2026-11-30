import { createContext, useCallback, useContext, useRef, type ReactNode } from 'react';
import { View, type ViewInstance, type ViewProps } from 'react-native';
import { Card } from './Card';
import { useReveal } from './Screen';

const FieldFocusContext = createContext<(() => void) | null>(null);

/** Called by TextField on focus. Outside a FormCard it does nothing. */
export function useOnFieldFocus(): (() => void) | null {
  return useContext(FieldFocusContext);
}

/**
 * A Card holding a form inside a <Screen>. When one of its fields gets focus, the screen scrolls
 * the whole card (its bottom is the submit button) above the keyboard.
 */
export function FormCard(props: ViewProps): ReactNode {
  const reveal = useReveal();
  const ref = useRef<ViewInstance>(null);
  const onFieldFocus = useCallback(() => reveal?.(ref), [reveal]);

  return (
    <FieldFocusContext.Provider value={onFieldFocus}>
      {/* A plain View around the card gives a ref to measure. */}
      <View ref={ref} collapsable={false}>
        <Card {...props} />
      </View>
    </FieldFocusContext.Provider>
  );
}
