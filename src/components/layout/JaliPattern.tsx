import { useCallback, useMemo, useState } from 'react';
import { Image, StyleSheet, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';

/**
 * Two bakes of the same lattice. React Native has no `filter: invert()`, so the
 * light-on-maroon variant the design layers over gradients is its own asset.
 */
const JALI_DARK = require('@assets/images/jali.jpeg') as number;
const JALI_LIGHT = require('@assets/images/jali-light.png') as number;

/** Safety valve: a very large surface with a tiny tile must not spawn thousands of views. */
const MAX_TILES = 96;

export type JaliPatternProps = {
  /** Tile size in points. Larger reads as a subtler texture. */
  tile?: number;
  opacity?: number;
  /**
   * `light` renders the white-on-transparent lattice for maroon surfaces (headers,
   * splash, book spines); `dark` renders the printed pattern over pale surfaces
   * (empty states, PDF pages).
   */
  variant?: 'light' | 'dark';
  style?: ViewStyle;
};

/**
 * The Jali lattice used throughout the brand.
 *
 * Tiled explicitly rather than with `resizeMode="repeat"`, because that mode repeats
 * at the asset's intrinsic size — which changes with screen density — and the design
 * calls for a specific tile size per context (70pt on the Shijra tab button, 340pt
 * on the splash).
 *
 * Absolutely positioned and non-interactive: drop it inside any container with
 * `overflow: hidden` and it fills the parent behind the content.
 */
export function JaliPattern({
  tile = 240,
  opacity = 0.18,
  variant = 'light',
  style,
}: JaliPatternProps): React.JSX.Element {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) =>
      Math.abs(current.width - width) < 1 && Math.abs(current.height - height) < 1
        ? current
        : { width, height },
    );
  }, []);

  const source = variant === 'light' ? JALI_LIGHT : JALI_DARK;

  const tiles = useMemo(() => {
    if (size.width <= 0 || size.height <= 0) return [];
    const columns = Math.ceil(size.width / tile);
    const rows = Math.ceil(size.height / tile);
    if (columns * rows > MAX_TILES) {
      // Fall back to a single stretched tile rather than flooding the tree.
      return [{ key: 'single', left: 0, top: 0, width: size.width, height: size.height }];
    }
    return Array.from({ length: columns * rows }, (_unused, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      return {
        key: `${row}-${column}`,
        left: column * tile,
        top: row * tile,
        width: tile,
        height: tile,
      };
    });
  }, [size.width, size.height, tile]);

  return (
    <View
      onLayout={onLayout}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { opacity, overflow: 'hidden' }, style]}
    >
      {tiles.map((item) => (
        <Image
          key={item.key}
          source={source}
          resizeMode="cover"
          fadeDuration={0}
          style={{
            position: 'absolute',
            left: item.left,
            top: item.top,
            width: item.width,
            height: item.height,
          }}
        />
      ))}
    </View>
  );
}
