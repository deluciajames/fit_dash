import { View, Text, StyleSheet, useColorScheme } from 'react-native';
import { useThemeColors } from '@/constants/colors';
import Animated, { useAnimatedStyle, withTiming, useSharedValue, withDelay } from 'react-native-reanimated';
import { useEffect } from 'react';

interface ConsistencyMeterProps {
  label: string;
  percentage: number;
  color: string;
  delay?: number;
}

export function ConsistencyMeter({ label, percentage, color, delay = 0 }: ConsistencyMeterProps) {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const width = useSharedValue(0);

  useEffect(() => {
    width.value = withDelay(delay, withTiming(percentage, { duration: 800 }));
  }, [percentage, delay]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${width.value}%`,
    backgroundColor: color,
  }));

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
        <Text style={[styles.pct, { color: colors.text }]}>{percentage}%</Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surfaceElevated }]}>
        <Animated.View style={[styles.bar, barStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontFamily: 'Outfit_500Medium',
  },
  pct: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: 3,
  },
});
