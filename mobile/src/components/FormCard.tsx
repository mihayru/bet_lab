import { createContext, useCallback, useContext, useRef, type ReactNode } from 'react';
import type { LayoutChangeEvent, ViewProps } from 'react-native';
import { Card } from './Card';
import { useReveal } from './Screen';

const FieldFocusContext = createContext<(() => void) | null>(null);

/** Called by TextField on focus. Outside a FormCard it does nothing. */
export function useOnFieldFocus(): (() => void) | null {
  return useContext(FieldFocusContext);
}

/**
 * A Card holding a form. Must be a direct child of <Screen>, so its layout `y` is measured in
 * the scroll content. When one of its fields gets focus, the screen scrolls the card's bottom
 * (where the submit button is) above the keyboard.
 */
export function FormCard({ onLayout, ...props }: ViewProps): ReactNode {
  const reveal = useReveal();
  const bottom = useRef(0);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      bottom.current = event.nativeEvent.layout.y + event.nativeEvent.layout.height;
      onLayout?.(event);
    },
    [onLayout],
  );

  const onFieldFocus = useCallback(() => reveal?.(bottom.current), [reveal]);

  return (
    <FieldFocusContext.Provider value={onFieldFocus}>
      <Card onLayout={handleLayout} {...props} />
    </FieldFocusContext.Provider>
  );
}
