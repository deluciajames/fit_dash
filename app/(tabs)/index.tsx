import { ScrollView, View, Text, StyleSheet, useColorScheme, Platform, Pressable, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState, useCallback } from 'react';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';
import { StatCard } from '@/components/StatCard';
import { ConsistencyMeter } from '@/components/ConsistencyMeter';
import { WorkoutHeatmap } from '@/components/WorkoutHeatmap';
import { MiniChart } from '@/components/MiniChart';
import { SectionHeader } from '@/components/SectionHeader';
import { MacroRing } from '@/components/MacroRing';
import * as analysis from '@/lib/analysis';
import { format } from 'date-fns';

export default function DashboardScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { workouts, nutrition, bodyMetrics, isLoading, refreshData } = useFitness();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  }, [refreshData]);

  const streak = useMemo(() => analysis.calculateStreak(workouts), [workouts]);
  const consistency = useMemo(() => analysis.consistencyMetrics(workouts, nutrition, bodyMetrics), [workouts, nutrition, bodyMetrics]);
  const heatmap = useMemo(() => analysis.heatmapData(workouts, 16), [workouts]);
  const weightData = useMemo(() => analysis.weightTrend(bodyMetrics), [bodyMetrics]);
  const nutAvg = useMemo(() => analysis.nutritionAverages(nutrition, 7), [nutrition]);
  const weeklyFreq = useMemo(() => analysis.weeklyWorkoutFrequency(workouts, 8), [workouts]);

  const latestWeight = weightData.length > 0 ? weightData[weightData.length - 1].weight : null;
  const latestBF = bodyMetrics.filter(b => b.bodyFat).sort((a, b) => b.date.localeCompare(a.date))[0]?.bodyFat;
  const roc = useMemo(() => analysis.rateOfChange(weightData), [weightData]);
  const weekWorkouts = weeklyFreq.length > 0 ? weeklyFreq[weeklyFreq.length - 1].count : 0;

  const topInset = Platform.OS === 'web' ? 67 : insets.top;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === 'web' ? 84 : 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        <View style={[styles.header, { paddingTop: topInset + 12 }]}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>
              {format(new Date(), 'EEEE, MMM d')}
            </Text>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Dashboard</Text>
          </View>
          <Pressable
            onPress={() => router.push('/import-data')}
            style={({ pressed }) => [styles.importBtn, { backgroundColor: colors.surfaceElevated, opacity: pressed ? 0.7 : 1 }]}
          >
            <Ionicons name="cloud-upload-outline" size={20} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <StatCard
            icon="scale-outline"
            label="Weight"
            value={latestWeight ? `${latestWeight}` : '--'}
            subValue={roc ? `${roc.weekly >= 0 ? '+' : ''}${roc.weekly}/wk` : undefined}
            color={colors.body}
            bgColor={colors.bodyMuted}
          />
          <StatCard
            icon="water-outline"
            label="Body Fat"
            value={latestBF ? `${latestBF}%` : '--'}
            color={colors.accent}
            bgColor={colors.accentMuted}
          />
        </View>

        <View style={styles.statsRow}>
          <StatCard
            icon="flame-outline"
            label="Streak"
            value={`${streak.current}d`}
            subValue={`Best: ${streak.longest}d`}
            color={colors.danger}
            bgColor={colors.dangerMuted}
          />
          <StatCard
            icon="barbell-outline"
            label="This Week"
            value={`${weekWorkouts}`}
            subValue="workouts"
            color={colors.workout}
            bgColor={colors.workoutMuted}
          />
        </View>

        {nutAvg.daysLogged > 0 ? (
          <View style={[styles.nutritionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Weekly Averages</Text>
            <View style={styles.nutritionRow}>
              <MacroRing
                protein={nutAvg.avgProtein}
                carbs={nutAvg.avgCarbs}
                fats={nutAvg.avgFats}
                calories={nutAvg.avgCalories}
                size={100}
              />
              <View style={styles.macroList}>
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: colors.protein }]} />
                  <Text style={[styles.macroLabel, { color: colors.textSecondary }]}>Protein</Text>
                  <Text style={[styles.macroValue, { color: colors.text }]}>{nutAvg.avgProtein}g</Text>
                </View>
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: colors.carbs }]} />
                  <Text style={[styles.macroLabel, { color: colors.textSecondary }]}>Carbs</Text>
                  <Text style={[styles.macroValue, { color: colors.text }]}>{nutAvg.avgCarbs}g</Text>
                </View>
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: colors.fats }]} />
                  <Text style={[styles.macroLabel, { color: colors.textSecondary }]}>Fats</Text>
                  <Text style={[styles.macroValue, { color: colors.text }]}>{nutAvg.avgFats}g</Text>
                </View>
              </View>
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title="Consistency (30 days)" />
          <View style={[styles.meterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ConsistencyMeter label="Workouts" percentage={consistency.workoutPct} color={colors.workout} delay={0} />
            <ConsistencyMeter label="Nutrition Logged" percentage={consistency.nutritionPct} color={colors.nutrition} delay={100} />
            <ConsistencyMeter label="Weigh-ins" percentage={consistency.weightPct} color={colors.body} delay={200} />
          </View>
        </View>

        {weightData.length > 2 ? (
          <View style={[styles.trendCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.trendHeader}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Weight Trend</Text>
              {roc ? (
                <View style={[styles.rocBadge, {
                  backgroundColor: roc.monthly < 0 ? colors.successMuted : roc.monthly > 0 ? colors.warningMuted : colors.surfaceElevated,
                }]}>
                  <Text style={[styles.rocText, {
                    color: roc.monthly < 0 ? colors.success : roc.monthly > 0 ? colors.warning : colors.textSecondary,
                  }]}>
                    {roc.monthly >= 0 ? '+' : ''}{roc.monthly} / mo
                  </Text>
                </View>
              ) : null}
            </View>
            <MiniChart
              data={weightData.slice(-30).map(d => d.weight)}
              color={colors.body}
              height={60}
              width={300}
            />
          </View>
        ) : null}

        {heatmap.length > 0 ? (
          <View style={styles.section}>
            <WorkoutHeatmap data={heatmap} />
          </View>
        ) : null}

        {weeklyFreq.length > 0 ? (
          <View style={[styles.freqCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Weekly Frequency</Text>
            <View style={styles.freqRow}>
              {weeklyFreq.map((w, i) => (
                <View key={i} style={styles.freqItem}>
                  <View style={styles.freqBarTrack}>
                    <View style={[styles.freqBar, {
                      height: `${Math.max((w.count / 7) * 100, 5)}%`,
                      backgroundColor: w.status === 'ON' ? colors.success : w.status === 'INCONSISTENT' ? colors.warning : colors.surfaceElevated,
                    }]} />
                  </View>
                  <Text style={[styles.freqCount, { color: colors.textSecondary }]}>{w.count}</Text>
                  <Text style={[styles.freqLabel, { color: colors.textTertiary }]}>{w.week.split(' ')[1]}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  greeting: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: 'Outfit_700Bold',
    letterSpacing: -0.5,
  },
  importBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  nutritionCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_600SemiBold',
  },
  nutritionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  macroList: {
    flex: 1,
    gap: 10,
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  macroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  macroLabel: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
    flex: 1,
  },
  macroValue: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
  },
  section: {
    gap: 0,
  },
  meterCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
    marginHorizontal: 0,
  },
  trendCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  trendHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rocBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  rocText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
  },
  freqCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  freqRow: {
    flexDirection: 'row',
    height: 80,
    gap: 4,
  },
  freqItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    justifyContent: 'flex-end',
  },
  freqBarTrack: {
    flex: 1,
    width: '70%',
    justifyContent: 'flex-end',
  },
  freqBar: {
    width: '100%',
    borderRadius: 3,
    minHeight: 4,
  },
  freqCount: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
  },
  freqLabel: {
    fontSize: 9,
    fontFamily: 'Outfit_400Regular',
  },
});
