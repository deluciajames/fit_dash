import { View, Text, StyleSheet, useColorScheme } from 'react-native';
import { useThemeColors } from '@/constants/colors';

interface VolumeChartProps {
  data: { label: string; value: number }[];
  color: string;
  maxValue?: number;
}

export function VolumeChart({ data, color, maxValue }: VolumeChartProps) {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);

  const max = maxValue || Math.max(...data.map(d => d.value), 1);

  return (
    <View style={styles.container}>
      {data.map((item, idx) => (
        <View key={idx} style={styles.barContainer}>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.bar,
                {
                  backgroundColor: color,
                  height: `${Math.max((item.value / max) * 100, 2)}%`,
                },
              ]}
            />
          </View>
          <Text style={[styles.label, { color: colors.textTertiary }]} numberOfLines={1}>
            {item.label}
          </Text>
          <Text style={[styles.value, { color: colors.textSecondary }]}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    height: 120,
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    height: '100%',
    justifyContent: 'flex-end',
  },
  barTrack: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: '70%',
    borderRadius: 4,
    minHeight: 3,
  },
  label: {
    fontSize: 9,
    fontFamily: 'Outfit_400Regular',
    textAlign: 'center',
  },
  value: {
    fontSize: 10,
    fontFamily: 'Outfit_600SemiBold',
  },
});
