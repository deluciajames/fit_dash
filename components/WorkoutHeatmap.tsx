import { View, Text, StyleSheet, useColorScheme } from 'react-native';
import { useThemeColors } from '@/constants/colors';
import { format, getDay } from 'date-fns';

interface HeatmapProps {
  data: { date: string; count: number }[];
}

export function WorkoutHeatmap({ data }: HeatmapProps) {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);

  const weeks: { date: string; count: number }[][] = [];
  let currentWeek: { date: string; count: number }[] = [];

  for (let i = 0; i < data.length; i++) {
    const dayOfWeek = getDay(new Date(data[i].date + 'T12:00:00'));
    const adjustedDay = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

    if (adjustedDay === 0 && currentWeek.length > 0) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push(data[i]);
  }
  if (currentWeek.length > 0) weeks.push(currentWeek);

  const getColor = (count: number) => {
    if (count === 0) return colors.heatmapEmpty;
    if (count === 1) return colors.heatmap1;
    if (count === 2) return colors.heatmap2;
    if (count === 3) return colors.heatmap3;
    return colors.heatmap4;
  };

  const dayLabels = ['M', '', 'W', '', 'F', '', 'S'];

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.text }]}>Training Activity</Text>
      <View style={styles.grid}>
        <View style={styles.dayLabels}>
          {dayLabels.map((d, i) => (
            <Text key={i} style={[styles.dayLabel, { color: colors.textTertiary }]}>{d}</Text>
          ))}
        </View>
        <View style={styles.weeksContainer}>
          {weeks.map((week, wi) => (
            <View key={wi} style={styles.week}>
              {week.map((day, di) => (
                <View
                  key={di}
                  style={[styles.cell, { backgroundColor: getColor(day.count) }]}
                />
              ))}
            </View>
          ))}
        </View>
      </View>
      <View style={styles.legend}>
        <Text style={[styles.legendText, { color: colors.textTertiary }]}>Less</Text>
        {[0, 1, 2, 3, 4].map(level => (
          <View
            key={level}
            style={[styles.legendCell, { backgroundColor: getColor(level) }]}
          />
        ))}
        <Text style={[styles.legendText, { color: colors.textTertiary }]}>More</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  title: {
    fontSize: 15,
    fontFamily: 'Outfit_600SemiBold',
  },
  grid: {
    flexDirection: 'row',
    gap: 4,
  },
  dayLabels: {
    gap: 2,
    justifyContent: 'space-between',
    paddingVertical: 1,
  },
  dayLabel: {
    fontSize: 9,
    fontFamily: 'Outfit_400Regular',
    width: 12,
    height: 10,
    lineHeight: 10,
  },
  weeksContainer: {
    flexDirection: 'row',
    gap: 2,
    flex: 1,
  },
  week: {
    gap: 2,
    flex: 1,
  },
  cell: {
    aspectRatio: 1,
    borderRadius: 2,
    flex: 1,
    maxHeight: 12,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
  },
  legendText: {
    fontSize: 10,
    fontFamily: 'Outfit_400Regular',
    marginHorizontal: 2,
  },
  legendCell: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
});
