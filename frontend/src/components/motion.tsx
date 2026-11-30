import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

import { motion } from '@/theme/tokens';

const native = Platform.OS !== 'web';

/** True when the user asked the system for reduced motion (iOS, Android, and prefers-reduced-motion on web). */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => active && setReduced(value))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      sub?.remove();
    };
  }, []);
  return reduced;
}

/** Fades and slides its content up once `show` is true (on mount by default). */
export function FadeIn({
  children, delay = 0, distance = motion.distance, show = true, style,
}: {
  children: ReactNode;
  delay?: number;
  distance?: number;
  show?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!show) {
      return;
    }
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.enter,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: native,
    });
    animation.start();
    return () => animation.stop();
  }, [show, reduced, delay, progress]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
        },
      ]}>
      {children}
    </Animated.View>
  );
}

/**
 * Like FadeIn, but waits until the block scrolls into view (web: IntersectionObserver). On phones and
 * tablets running the native app it animates on mount.
 */
export function Reveal({
  children, delay = 0, style, fill = false,
}: {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  /** Stretch to the parent's height (cards in a grid row). */
  fill?: boolean;
}) {
  const [node, setNode] = useState<unknown>(null);
  const canObserve = Platform.OS === 'web' && typeof IntersectionObserver !== 'undefined';
  const [visible, setVisible] = useState(!canObserve);

  useEffect(() => {
    if (!canObserve || !node || visible) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    );
    observer.observe(node as Element);
    return () => observer.disconnect();
  }, [canObserve, node, visible]);

  return (
    <Animated.View ref={setNode as never} style={[fill && { flex: 1 }, style]}>
      <FadeIn show={visible} delay={delay} style={fill ? { flex: 1 } : undefined}>
        {children}
      </FadeIn>
    </Animated.View>
  );
}

/** Counts from 0 to `target` once `run` is true (immediately with reduced motion). */
export function useCountUp(target: number, run: boolean, duration = 1100): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run || reduced) {
      return; // with reduced motion the hook returns the target directly
    }
    const animated = new Animated.Value(0);
    const id = animated.addListener(({ value: v }) => setValue(Math.round(v)));
    const animation = Animated.timing(animated, {
      toValue: target,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();
    return () => {
      animation.stop();
      animated.removeListener(id);
    };
  }, [target, run, reduced, duration]);
  return reduced && run ? target : value;
}

/** Lifts and slightly grows its content while `active` (a hovered card's icon). Still with reduced motion. */
export function Bounce({ active, children }: { active: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) {
      value.setValue(0);
      return;
    }
    const a = Animated.spring(value, { toValue: active ? 1 : 0, friction: 5, tension: 140, useNativeDriver: native });
    a.start();
    return () => a.stop();
  }, [active, reduced, value]);
  return (
    <Animated.View
      style={{
        alignSelf: 'flex-start',
        transform: [
          { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
          { scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
          { rotate: value.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-4deg'] }) },
        ],
      }}>
      {children}
    </Animated.View>
  );
}
