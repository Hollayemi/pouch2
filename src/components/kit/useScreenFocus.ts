import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

/**
 * True while this screen is the focused one. Tabs keep their screens mounted, so status bar styling has to
 * follow focus rather than mount, otherwise a hidden light screen would leave dark icons on a light page.
 */
export function useScreenFocus() {
  const navigation = useNavigation();
  const [focused, setFocused] = useState(() => navigation.isFocused());
  useEffect(() => {
    const onFocus = navigation.addListener('focus', () => setFocused(true));
    const onBlur = navigation.addListener('blur', () => setFocused(false));
    return () => {
      onFocus();
      onBlur();
    };
  }, [navigation]);
  return focused;
}
