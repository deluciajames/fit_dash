import { View, Text, StyleSheet, useColorScheme, Platform, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { subDays, subMonths, format } from 'date-fns';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';
import { SectionHeader } from '@/components/SectionHeader';
import { VolumeChart } from '@/components/VolumeChart';
import { MiniChart } from '@/components/MiniChart';
import { SegmentedControl } from '@/components/FormInput';
import { EmptyState } from '@/components/EmptyState';
import * as analysis from '@/lib/analysis';

const DATE_RANGES = [
  { label: '30d', days: 30 },
  { label: '60d', days: 60 },
  { label: '90d', days: 90 },
  { label: '6mo', days: 180 },
  { label: '1yr', days: 365 },
  { label: 'All', days: 0 },
] as const;

const BODY_METRIC_LABELS: Record<string, string> = {
  weight: 'Weight', bodyFat: 'Body Fat', chest: 'Chest',
  upperWaist: 'Upper Waist', lowerWaist: 'Lower Waist',
  hips: 'Hips', arms: 'Upper Arms', forearms: 'Forearms', thighs: 'Thighs',
};

const PAIRED_METRICS: Record<string, { left: string; right: string }> = {
  arms: { left: 'leftArm', right: 'rightArm' },
  forearms: { left: 'leftForearm', right: 'rightForearm' },
  thighs: { left: 'leftThigh', right: 'rightThigh' },
};

function getLatestBodyValue(bodyMetrics: any[], metricName: string): number | null {
  const sorted = [...bodyMetrics].sort((a, b) => b.date.localeCompare(a.date));
  for (const m of sorted) {
    if (metricName === 'weight') { if (m.weight != null) return m.weight; else continue; }
    if (metricName === 'bodyFat') { if (m.bodyFat != null) return m.bodyFat; else continue; }
    if (!m.measurements) continue;
    const pair = PAIRED_METRICS[metricName];
    if (pair) {
      const l = m.measurements[pair.left];
      const r = m.measurements[pair.right];
      if (l != null && r != null) return Math.min(l, r);
      if (l != null) return l;
      if (r != null) return r;
    } else if (m.measurements[metricName] != null) {
      return m.measurements[metricName];
    } else if ((metricName === 'upperWaist' || metricName === 'lowerWaist') && m.measurements.waist != null) {
      return m.measurements.waist;
    }
  }
  return null;
}

function calcProgress(start: number, goal: number, current: number): number {
  const range = goal - start;
  if (range === 0) return current === goal ? 100 : 0;
  return Math.max(0, Math.min(100, ((current - start) / range) * 100));
}

export default function AnalyzeScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { workouts, nutrition, bodyMetrics, bodyGoals } = useFitness();
  const [activeTab, setActiveTab] = useState('Training');
  const [bodyDateRange, setBodyDateRange] = useState(0);

  const topInset = Platform.OS === 'web' ? 67 : insets.top;

  const exerciseNames = useMemo(() => analysis.allExerciseNames(workouts), [workouts]);
  const volumeByMG = useMemo(() => analysis.volumeByMuscleGroup(workouts, 7), [workouts]);
  const repDist = useMemo(() => analysis.repRangeDistribution(workouts, 30), [workouts]);
  const corrData = useMemo(() => analysis.correlationData(workouts, nutrition, 12), [workouts, nutrition]);
  const weightTrendAll = useMemo(() => analysis.weightTrend(bodyMetrics), [bodyMetrics]);
  const bfTrendAll = useMemo(() => analysis.bodyFatTrend(bodyMetrics), [bodyMetrics]);
  const lbmTrendAll = useMemo(() => analysis.leanMassTrend(bodyMetrics), [bodyMetrics]);

  const bodyDateCutoff = useMemo(() => {
    if (bodyDateRange === 0) return null;
    return format(subDays(new Date(), bodyDateRange), 'yyyy-MM-dd');
  }, [bodyDateRange]);

  const weightTrend = useMemo(() => bodyDateCutoff ? weightTrendAll.filter(d => d.date >= bodyDateCutoff) : weightTrendAll, [weightTrendAll, bodyDateCutoff]);
  const bfTrend = useMemo(() => bodyDateCutoff ? bfTrendAll.filter(d => d.date >= bodyDateCutoff) : bfTrendAll, [bfTrendAll, bodyDateCutoff]);
  const lbmTrend = useMemo(() => bodyDateCutoff ? lbmTrendAll.filter(d => d.date >= bodyDateCutoff) : lbmTrendAll, [lbmTrendAll, bodyDateCutoff]);
  const nutAvg7 = useMemo(() => analysis.nutritionAverages(nutrition, 7), [nutrition]);
  const nutAvg30 = useMemo(() => analysis.nutritionAverages(nutrition, 30), [nutrition]);

  const volumeChartData = useMemo(() => {
    return Array.from(volumeByMG.entries())
      .map(([label, value]) => ({ label: label.substring(0, 5), value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [volumeByMG]);

  const totalRepDist = repDist.strength + repDist.hypertrophy + repDist.endurance;
  const successWeeks = corrData.filter(w => w.meetsTraining && w.meetsNutrition).length;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === 'web' ? 84 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingTop: topInset + 12 }}>
          <Text style={[styles.title, { color: colors.text }]}>Analyze</Text>
        </View>

        <SegmentedControl
          options={['Training', 'Nutrition', 'Body', 'Patterns']}
          selected={activeTab}
          onSelect={setActiveTab}
        />

        {activeTab === 'Training' ? (
          <View style={styles.tabContent}>
            {workouts.length === 0 ? (
              <EmptyState
                icon="barbell-outline"
                title="No training data"
                message="Log workouts or import data to see your training analysis."
                actionLabel="Log Workout"
                onAction={() => router.push('/log-workout')}
              />
            ) : (
              <>
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Volume by Muscle Group (7d)</Text>
                  {volumeChartData.length > 0 ? (
                    <VolumeChart data={volumeChartData} color={colors.workout} />
                  ) : (
                    <Text style={[styles.emptyText, { color: colors.textTertiary }]}>No data this week</Text>
                  )}
                </View>

                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Rep Range Distribution (30d)</Text>
                  {totalRepDist > 0 ? (
                    <View style={styles.repDistContainer}>
                      <View style={styles.repDistBar}>
                        <View style={[styles.repSegment, { flex: repDist.strength || 0.01, backgroundColor: colors.danger }]} />
                        <View style={[styles.repSegment, { flex: repDist.hypertrophy || 0.01, backgroundColor: colors.workout }]} />
                        <View style={[styles.repSegment, { flex: repDist.endurance || 0.01, backgroundColor: colors.success }]} />
                      </View>
                      <View style={styles.repDistLegend}>
                        <View style={styles.legendItem}>
                          <View style={[styles.legendDot, { backgroundColor: colors.danger }]} />
                          <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Strength (1-5)</Text>
                          <Text style={[styles.legendValue, { color: colors.text }]}>{Math.round((repDist.strength / totalRepDist) * 100)}%</Text>
                        </View>
                        <View style={styles.legendItem}>
                          <View style={[styles.legendDot, { backgroundColor: colors.workout }]} />
                          <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Hypertrophy (6-12)</Text>
                          <Text style={[styles.legendValue, { color: colors.text }]}>{Math.round((repDist.hypertrophy / totalRepDist) * 100)}%</Text>
                        </View>
                        <View style={styles.legendItem}>
                          <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
                          <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Endurance (13+)</Text>
                          <Text style={[styles.legendValue, { color: colors.text }]}>{Math.round((repDist.endurance / totalRepDist) * 100)}%</Text>
                        </View>
                      </View>
                    </View>
                  ) : null}
                </View>

                {exerciseNames.length > 0 ? (
                  <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>Exercise Progression</Text>
                    <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>Tap to view detailed history</Text>
                    <View style={styles.exerciseList}>
                      {exerciseNames.slice(0, 12).map(name => (
                        <Pressable
                          key={name}
                          onPress={() => router.push({ pathname: '/exercise-detail', params: { name } })}
                          style={({ pressed }) => [
                            styles.exerciseItem,
                            { backgroundColor: colors.surfaceElevated, opacity: pressed ? 0.7 : 1 },
                          ]}
                        >
                          <Text style={[styles.exerciseName, { color: colors.text }]} numberOfLines={1}>{name}</Text>
                          <Ionicons name="chevron-forward" size={14} color={colors.textTertiary} />
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}
              </>
            )}
          </View>
        ) : null}

        {activeTab === 'Nutrition' ? (
          <View style={styles.tabContent}>
            {nutrition.length === 0 ? (
              <EmptyState
                icon="nutrition-outline"
                title="No nutrition data"
                message="Log your meals or import data to see nutrition analysis."
                actionLabel="Log Nutrition"
                onAction={() => router.push('/log-nutrition')}
              />
            ) : (
              <>
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>7-Day vs 30-Day Averages</Text>
                  <View style={styles.compareGrid}>
                    <View style={styles.compareCol}>
                      <Text style={[styles.compareHeader, { color: colors.textTertiary }]}>7-Day Avg</Text>
                      <Text style={[styles.compareValue, { color: colors.text }]}>{nutAvg7.avgCalories} cal</Text>
                      <Text style={[styles.compareSub, { color: colors.protein }]}>P: {nutAvg7.avgProtein}g</Text>
                      <Text style={[styles.compareSub, { color: colors.carbs }]}>C: {nutAvg7.avgCarbs}g</Text>
                      <Text style={[styles.compareSub, { color: colors.fats }]}>F: {nutAvg7.avgFats}g</Text>
                    </View>
                    <View style={[styles.compareDivider, { backgroundColor: colors.border }]} />
                    <View style={styles.compareCol}>
                      <Text style={[styles.compareHeader, { color: colors.textTertiary }]}>30-Day Avg</Text>
                      <Text style={[styles.compareValue, { color: colors.text }]}>{nutAvg30.avgCalories} cal</Text>
                      <Text style={[styles.compareSub, { color: colors.protein }]}>P: {nutAvg30.avgProtein}g</Text>
                      <Text style={[styles.compareSub, { color: colors.carbs }]}>C: {nutAvg30.avgCarbs}g</Text>
                      <Text style={[styles.compareSub, { color: colors.fats }]}>F: {nutAvg30.avgFats}g</Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Logging Consistency</Text>
                  <View style={styles.consistRow}>
                    <View style={styles.consistItem}>
                      <Text style={[styles.consistValue, { color: colors.text }]}>{nutAvg7.daysLogged}/7</Text>
                      <Text style={[styles.consistLabel, { color: colors.textTertiary }]}>This Week</Text>
                    </View>
                    <View style={styles.consistItem}>
                      <Text style={[styles.consistValue, { color: colors.text }]}>{nutAvg30.daysLogged}/30</Text>
                      <Text style={[styles.consistLabel, { color: colors.textTertiary }]}>This Month</Text>
                    </View>
                  </View>
                </View>
              </>
            )}
          </View>
        ) : null}

        {activeTab === 'Body' ? (
          <View style={styles.tabContent}>
            {bodyMetrics.length === 0 ? (
              <EmptyState
                icon="body-outline"
                title="No body data"
                message="Log your weight and measurements to see body composition analysis."
                actionLabel="Log Body Metrics"
                onAction={() => router.push('/log-body')}
              />
            ) : (
              <>
                <View style={styles.dateFilterRow}>
                  {DATE_RANGES.map((r) => (
                    <Pressable
                      key={r.days}
                      onPress={() => setBodyDateRange(r.days)}
                      style={[
                        styles.dateFilterChip,
                        { backgroundColor: bodyDateRange === r.days ? colors.primary : colors.surface, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.dateFilterText, { color: bodyDateRange === r.days ? '#fff' : colors.textSecondary }]}>
                        {r.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {weightTrend.length > 2 ? (
                  <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>Weight Over Time</Text>
                    <View style={styles.chartWrap}>
                      <MiniChart data={weightTrend.map(d => d.weight)} color={colors.body} height={80} width={300} />
                    </View>
                    <View style={styles.rangeRow}>
                      <Text style={[styles.rangeText, { color: colors.textTertiary }]}>
                        Low: {Math.min(...weightTrend.map(d => d.weight))} lbs
                      </Text>
                      <Text style={[styles.rangeText, { color: colors.textTertiary }]}>
                        High: {Math.max(...weightTrend.map(d => d.weight))} lbs
                      </Text>
                    </View>
                  </View>
                ) : null}

                {bfTrend.length > 1 ? (
                  <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>Body Fat Trend</Text>
                    <View style={styles.chartWrap}>
                      <MiniChart data={bfTrend.map(d => d.bodyFat)} color={colors.accent} height={80} width={300} />
                    </View>
                  </View>
                ) : null}

                {lbmTrend.length > 2 ? (
                  <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>Lean Body Mass</Text>
                    <View style={styles.chartWrap}>
                      <MiniChart data={lbmTrend.map(d => d.leanMass)} color={colors.primary} height={80} width={300} />
                    </View>
                    <View style={styles.rangeRow}>
                      <Text style={[styles.rangeText, { color: colors.textTertiary }]}>
                        Low: {Math.min(...lbmTrend.map(d => d.leanMass))} lbs
                      </Text>
                      <Text style={[styles.rangeText, { color: colors.textTertiary }]}>
                        High: {Math.max(...lbmTrend.map(d => d.leanMass))} lbs
                      </Text>
                    </View>
                  </View>
                ) : null}

                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Recent Measurements</Text>
                  {bodyMetrics.slice(-5).reverse().map(b => (
                    <View key={b.id} style={[styles.measureRow, { borderBottomColor: colors.border }]}>
                      <Text style={[styles.measureDate, { color: colors.textSecondary }]}>{b.date}</Text>
                      <View style={styles.measureValues}>
                        {b.weight ? <Text style={[styles.measureVal, { color: colors.text }]}>{b.weight} lbs</Text> : null}
                        {b.bodyFat ? <Text style={[styles.measureVal, { color: colors.accent }]}>{b.bodyFat}%</Text> : null}
                      </View>
                    </View>
                  ))}
                </View>

                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.bodyGoalHeader}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>Body Goals</Text>
                    <Pressable onPress={() => router.push('/body-goals' as any)} hitSlop={8}>
                      <Ionicons name="settings-outline" size={18} color={colors.textTertiary} />
                    </Pressable>
                  </View>
                  {bodyGoals.length === 0 ? (
                    <Pressable onPress={() => router.push('/body-goals' as any)} style={styles.bodyGoalEmpty}>
                      <Ionicons name="body-outline" size={24} color={colors.textTertiary} />
                      <Text style={[styles.bodyGoalEmptyText, { color: colors.textSecondary }]}>
                        Set target measurements to track your transformation
                      </Text>
                    </Pressable>
                  ) : (
                    <View style={styles.bodyGoalList}>
                      {bodyGoals.map(g => {
                        const current = getLatestBodyValue(bodyMetrics, g.metricName);
                        const progress = current != null ? calcProgress(g.startValue, g.goalValue, current) : null;
                        const label = BODY_METRIC_LABELS[g.metricName] || g.metricName;
                        return (
                          <View key={g.id} style={styles.bodyGoalRow}>
                            <View style={styles.bodyGoalInfo}>
                              <Text style={[styles.bodyGoalLabel, { color: colors.text }]}>{label}</Text>
                              <Text style={[styles.bodyGoalDetail, { color: colors.textTertiary }]}>
                                {current != null ? `${current}` : '--'} / {g.goalValue}{g.unit}
                              </Text>
                            </View>
                            <View style={styles.bodyGoalProgressWrap}>
                              <View style={[styles.bodyGoalProgressBar, { backgroundColor: colors.border }]}>
                                <View style={[styles.bodyGoalProgressFill, {
                                  backgroundColor: progress != null && progress >= 100 ? colors.success : colors.primary,
                                  width: `${progress ?? 0}%`,
                                }]} />
                              </View>
                              <Text style={[styles.bodyGoalPercent, {
                                color: progress != null && progress >= 100 ? colors.success : colors.primary,
                              }]}>
                                {progress != null ? `${Math.round(progress)}%` : '--'}
                              </Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              </>
            )}
          </View>
        ) : null}

        {activeTab === 'Patterns' ? (
          <View style={styles.tabContent}>
            {workouts.length === 0 && nutrition.length === 0 ? (
              <EmptyState
                icon="analytics-outline"
                title="No pattern data yet"
                message="Track workouts and nutrition to discover which combinations produce the best results."
              />
            ) : (
              <>
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Success Pattern Analysis</Text>
                  <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
                    Weeks meeting both training (3+ sessions) and nutrition (2000+ cal, 150g+ protein) thresholds
                  </Text>
                  <View style={styles.successStat}>
                    <Text style={[styles.successCount, { color: colors.primary }]}>{successWeeks}</Text>
                    <Text style={[styles.successLabel, { color: colors.textSecondary }]}>of {corrData.length} weeks met both criteria</Text>
                  </View>
                </View>

                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>Weekly Breakdown</Text>
                  {corrData.map((week, i) => (
                    <View key={i} style={[styles.corrRow, { borderBottomColor: colors.border }]}>
                      <Text style={[styles.corrWeek, { color: colors.textSecondary }]}>{week.week}</Text>
                      <View style={styles.corrBadges}>
                        <View style={[styles.corrBadge, {
                          backgroundColor: week.meetsTraining ? colors.successMuted : colors.dangerMuted,
                        }]}>
                          <Text style={[styles.corrBadgeText, {
                            color: week.meetsTraining ? colors.success : colors.danger,
                          }]}>{week.workoutCount}x</Text>
                        </View>
                        <View style={[styles.corrBadge, {
                          backgroundColor: week.meetsNutrition ? colors.successMuted : colors.dangerMuted,
                        }]}>
                          <Text style={[styles.corrBadgeText, {
                            color: week.meetsNutrition ? colors.success : colors.danger,
                          }]}>{week.avgCalories}cal</Text>
                        </View>
                      </View>
                      {week.meetsTraining && week.meetsNutrition ? (
                        <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                      ) : (
                        <Ionicons name="ellipse-outline" size={18} color={colors.textTertiary} />
                      )}
                    </View>
                  ))}
                </View>
              </>
            )}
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
  title: {
    fontSize: 28,
    fontFamily: 'Outfit_700Bold',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  tabContent: {
    gap: 12,
  },
  card: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_600SemiBold',
  },
  cardSubtitle: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 16,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
    textAlign: 'center',
    paddingVertical: 20,
  },
  exerciseList: {
    gap: 6,
    marginTop: 4,
  },
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  exerciseName: {
    fontSize: 14,
    fontFamily: 'Outfit_500Medium',
    flex: 1,
  },
  repDistContainer: {
    gap: 12,
  },
  repDistBar: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    gap: 2,
  },
  repSegment: {
    borderRadius: 6,
  },
  repDistLegend: {
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
    flex: 1,
  },
  legendValue: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
  },
  compareGrid: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  compareCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  compareDivider: {
    width: 1,
    height: '100%',
    marginHorizontal: 12,
  },
  compareHeader: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  compareValue: {
    fontSize: 18,
    fontFamily: 'Outfit_700Bold',
  },
  compareSub: {
    fontSize: 13,
    fontFamily: 'Outfit_500Medium',
  },
  consistRow: {
    flexDirection: 'row',
    gap: 16,
  },
  consistItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  consistValue: {
    fontSize: 20,
    fontFamily: 'Outfit_700Bold',
  },
  consistLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
  },
  chartWrap: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  rangeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rangeText: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
  },
  measureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
  },
  measureDate: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
  },
  measureValues: {
    flexDirection: 'row',
    gap: 12,
  },
  measureVal: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
  },
  successStat: {
    alignItems: 'center',
    paddingVertical: 8,
    gap: 4,
  },
  successCount: {
    fontSize: 36,
    fontFamily: 'Outfit_700Bold',
  },
  successLabel: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
  },
  corrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
    gap: 10,
  },
  corrWeek: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
    width: 50,
  },
  corrBadges: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  corrBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  corrBadgeText: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
  },
  dateFilterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  dateFilterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  dateFilterText: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
  },
  bodyGoalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bodyGoalEmpty: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  bodyGoalEmptyText: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
    textAlign: 'center',
  },
  bodyGoalList: {
    gap: 10,
    marginTop: 8,
  },
  bodyGoalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  bodyGoalInfo: {
    flex: 1,
  },
  bodyGoalLabel: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
  },
  bodyGoalDetail: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
    marginTop: 1,
  },
  bodyGoalProgressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: 140,
  },
  bodyGoalProgressBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  bodyGoalProgressFill: {
    height: 6,
    borderRadius: 3,
  },
  bodyGoalPercent: {
    fontSize: 13,
    fontFamily: 'Outfit_700Bold',
    width: 36,
    textAlign: 'right',
  },
});
