import { View, Text, StyleSheet, useColorScheme, Platform, Pressable, ScrollView, Alert, ActivityIndicator, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';
import { format } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { useMemo, useState, useCallback } from 'react';

type SupTaken = { id: string; amount: number | null; taken: boolean };
import { getApiUrl } from '@/lib/query-client';
import { fetch } from 'expo/fetch';
import Svg, { Circle } from 'react-native-svg';

const MOOD_OPTIONS: { score: number; icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
  { score: 1, icon: 'sad-outline', label: 'Bad' },
  { score: 2, icon: 'sad', label: 'Low' },
  { score: 3, icon: 'remove-circle-outline', label: 'Okay' },
  { score: 4, icon: 'happy-outline', label: 'Good' },
  { score: 5, icon: 'happy', label: 'Great' },
];

function CompletionRing({ percent, size, colors }: { percent: number; size: number; colors: any }) {
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.border}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={percent >= 100 ? colors.success : colors.primary}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <Text style={{ fontSize: 22, fontFamily: 'Outfit_700Bold', color: percent >= 100 ? colors.success : colors.primary }}>
          {Math.round(percent)}%
        </Text>
      </View>
    </View>
  );
}

export default function TodayScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const {
    workouts, nutrition, bodyMetrics,
    supplementPlans, dailyLog, goals,
    saveDailyLog, refreshData,
  } = useFitness();

  const [seedLoading, setSeedLoading] = useState(false);

  const today = format(new Date(), 'yyyy-MM-dd');
  const topInset = Platform.OS === 'web' ? 67 : insets.top;

  const todayWorkouts = useMemo(() => workouts.filter(w => w.date === today), [workouts, today]);
  const todayNutrition = useMemo(() => nutrition.filter(n => n.date === today), [nutrition, today]);
  const todayCals = useMemo(() => todayNutrition.reduce((s, n) => s + n.calories, 0), [todayNutrition]);
  const todayProtein = useMemo(() => todayNutrition.reduce((s, n) => s + n.protein, 0), [todayNutrition]);
  const todayCarbs = useMemo(() => todayNutrition.reduce((s, n) => s + n.carbs, 0), [todayNutrition]);
  const todayFats = useMemo(() => todayNutrition.reduce((s, n) => s + n.fats, 0), [todayNutrition]);

  const supplementsTaken = useMemo((): SupTaken[] => {
    const raw = dailyLog?.supplementsTaken;
    if (!raw || !Array.isArray(raw)) return [];
    if (raw.length > 0 && typeof raw[0] === 'string') {
      return (raw as unknown as string[]).map(id => ({ id, amount: null, taken: true }));
    }
    return (raw as any[]).map(entry => ({
      id: entry.id,
      amount: entry.amount ?? (entry.dosage != null ? parseFloat(entry.dosage) || null : null),
      taken: entry.taken ?? true,
    }));
  }, [dailyLog]);

  const [editingSupId, setEditingSupId] = useState<string | null>(null);

  const getSupEntry = useCallback((supId: string): SupTaken | undefined => {
    return supplementsTaken.find(s => s.id === supId);
  }, [supplementsTaken]);

  const updateSupplement = useCallback((supId: string, updates: Partial<SupTaken>) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const current = [...supplementsTaken];
    const idx = current.findIndex(s => s.id === supId);
    if (idx >= 0) {
      current[idx] = { ...current[idx], ...updates };
    } else {
      const plan = supplementPlans.find(p => p.id === supId);
      current.push({ id: supId, amount: plan?.amount ?? null, taken: true, ...updates });
    }
    saveDailyLog({ date: today, supplementsTaken: current });
  }, [supplementsTaken, supplementPlans, today, saveDailyLog]);

  const toggleSupplement = useCallback((supId: string) => {
    const entry = getSupEntry(supId);
    if (entry) {
      updateSupplement(supId, { taken: !entry.taken });
    } else {
      const plan = supplementPlans.find(p => p.id === supId);
      updateSupplement(supId, { amount: plan?.amount ?? null, taken: true });
    }
  }, [getSupEntry, updateSupplement, supplementPlans]);

  const setMood = useCallback((score: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    saveDailyLog({ date: today, moodScore: score });
  }, [today, saveDailyLog]);

  const setSleepHours = useCallback((hours: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    saveDailyLog({ date: today, sleepHours: hours });
  }, [today, saveDailyLog]);

  const setSleepQuality = useCallback((q: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    saveDailyLog({ date: today, sleepQuality: q });
  }, [today, saveDailyLog]);

  const setAlcoholDrinks = useCallback((drinks: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    saveDailyLog({ date: today, alcoholDrinks: drinks });
  }, [today, saveDailyLog]);

  const completionPercent = useMemo(() => {
    const checks: boolean[] = [];
    if (goals?.calorieTarget) {
      const ratio = todayCals / goals.calorieTarget;
      checks.push(ratio >= 0.9 && ratio <= 1.1);
    }
    if (goals?.workoutsPerWeek) {
      checks.push(todayWorkouts.length > 0);
    }
    if (goals?.sleepHoursTarget && dailyLog?.sleepHours) {
      checks.push(dailyLog.sleepHours >= goals.sleepHoursTarget);
    }
    const activeSupps = supplementPlans.filter(s => s.active);
    if (activeSupps.length > 0) {
      const allTaken = activeSupps.every(s => {
        const entry = supplementsTaken.find(t => t.id === s.id);
        return entry?.taken === true;
      });
      checks.push(allTaken);
    }
    if (dailyLog?.moodScore) {
      checks.push(true);
    }
    if (checks.length === 0) return 0;
    return (checks.filter(Boolean).length / checks.length) * 100;
  }, [goals, todayCals, todayWorkouts, dailyLog, supplementPlans, supplementsTaken]);

  const handleLoadMyData = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSeedLoading(true);
    try {
      const baseUrl = getApiUrl();
      const url = new URL('/api/seed-data', baseUrl);
      const res = await fetch(url.toString(), { method: 'POST', credentials: 'include' });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = await res.json();
      await refreshData();
      Alert.alert('Data Loaded', `Imported ${data.summary.workoutDays} workouts, ${data.summary.nutritionDays} nutrition days, and ${data.summary.bodyMetricDays} body metrics.`);
    } catch (err: any) {
      Alert.alert('Import Failed', err.message || 'Something went wrong');
    } finally {
      setSeedLoading(false);
    }
  };

  const hasNoData = workouts.length === 0 && nutrition.length === 0 && bodyMetrics.length === 0;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === 'web' ? 84 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingTop: topInset + 12 }}>
          <View style={styles.headerRow}>
            <View>
              <Text style={[styles.title, { color: colors.text }]}>Today</Text>
              <Text style={[styles.dateText, { color: colors.textSecondary }]}>{format(new Date(), 'EEEE, MMMM d')}</Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable onPress={() => router.push('/goals' as any)} hitSlop={8} style={[styles.headerBtn, { backgroundColor: colors.surface }]}>
                <Ionicons name="flag-outline" size={18} color={colors.textSecondary} />
              </Pressable>
              <Pressable onPress={() => router.push('/supplement-plan' as any)} hitSlop={8} style={[styles.headerBtn, { backgroundColor: colors.surface }]}>
                <Ionicons name="medical-outline" size={18} color={colors.textSecondary} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Completion Ring */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.completionRow}>
            <CompletionRing percent={completionPercent} size={80} colors={colors} />
            <View style={styles.completionInfo}>
              <Text style={[styles.completionTitle, { color: colors.text }]}>
                {completionPercent >= 100 ? 'All goals met!' : 'Daily Progress'}
              </Text>
              <Text style={[styles.completionSub, { color: colors.textSecondary }]}>
                {goals ? 'Track your goals below' : 'Set goals to track progress'}
              </Text>
              {!goals && (
                <Pressable onPress={() => router.push('/goals' as any)} style={[styles.setGoalsBtn, { backgroundColor: colors.primaryMuted }]}>
                  <Text style={[styles.setGoalsBtnText, { color: colors.primary }]}>Set Goals</Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>

        {/* Workout Section */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Pressable style={styles.sectionRow} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/log-workout' as any); }}>
            <View style={[styles.iconBadge, { backgroundColor: colors.workoutMuted }]}>
              <Ionicons name="barbell" size={18} color={colors.workout} />
            </View>
            <View style={styles.sectionInfo}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Workout</Text>
              <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
                {todayWorkouts.length > 0
                  ? `${todayWorkouts.length} session${todayWorkouts.length > 1 ? 's' : ''} logged`
                  : 'Not logged yet'}
              </Text>
            </View>
            {todayWorkouts.length > 0 ? (
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            ) : (
              <Ionicons name="add-circle-outline" size={24} color={colors.textTertiary} />
            )}
          </Pressable>
        </View>

        {/* Nutrition Section */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Pressable style={styles.sectionRow} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/log-nutrition' as any); }}>
            <View style={[styles.iconBadge, { backgroundColor: colors.nutritionMuted }]}>
              <Ionicons name="restaurant" size={18} color={colors.nutrition} />
            </View>
            <View style={styles.sectionInfo}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Nutrition</Text>
              {todayNutrition.length > 0 ? (
                <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
                  {todayCals} cal · P {todayProtein}g · C {todayCarbs}g · F {todayFats}g
                </Text>
              ) : (
                <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>Not logged yet</Text>
              )}
            </View>
            {todayNutrition.length > 0 && goals?.calorieTarget ? (
              <Ionicons
                name={todayCals >= goals.calorieTarget * 0.9 && todayCals <= goals.calorieTarget * 1.1 ? 'checkmark-circle' : 'ellipse-outline'}
                size={24}
                color={todayCals >= goals.calorieTarget * 0.9 && todayCals <= goals.calorieTarget * 1.1 ? colors.success : colors.textTertiary}
              />
            ) : (
              <Ionicons name="add-circle-outline" size={24} color={colors.textTertiary} />
            )}
          </Pressable>
          {goals?.calorieTarget && todayNutrition.length > 0 ? (
            <View style={[styles.progressBarBg, { backgroundColor: colors.border }]}>
              <View style={[styles.progressBarFill, { width: `${Math.min((todayCals / goals.calorieTarget) * 100, 100)}%`, backgroundColor: todayCals > goals.calorieTarget * 1.1 ? colors.danger : colors.primary }]} />
            </View>
          ) : null}
        </View>

        {/* Supplements Section */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionRow}>
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(155, 138, 255, 0.15)' }]}>
              <Ionicons name="medical" size={18} color="#9B8AFF" />
            </View>
            <View style={styles.sectionInfo}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Supplements</Text>
              <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
                {supplementPlans.filter(s => s.active).length === 0
                  ? 'No plan set'
                  : `${supplementsTaken.filter(s => s.taken).length}/${supplementPlans.filter(s => s.active).length} taken`}
              </Text>
            </View>
            {supplementPlans.filter(s => s.active).length > 0 &&
              supplementsTaken.filter(s => s.taken).length === supplementPlans.filter(s => s.active).length ? (
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            ) : (
              <Pressable onPress={() => router.push('/supplement-plan' as any)} hitSlop={8}>
                <Ionicons name="settings-outline" size={20} color={colors.textTertiary} />
              </Pressable>
            )}
          </View>
          {supplementPlans.filter(s => s.active).map((sup) => {
            const entry = getSupEntry(sup.id);
            const isTaken = entry?.taken === true;
            const planAmount = sup.amount;
            const actualAmount = entry?.amount ?? planAmount;
            const isEditing = editingSupId === sup.id;
            const amountDiffers = entry?.amount != null && planAmount != null && entry.amount !== planAmount;
            const unitLabel = sup.unit || '';
            return (
              <View key={sup.id} style={styles.supRow}>
                <Pressable style={styles.supCheckArea} onPress={() => toggleSupplement(sup.id)}>
                  <Ionicons
                    name={isTaken ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={isTaken ? colors.success : colors.textTertiary}
                  />
                  <Text style={[styles.checkLabel, { color: colors.text, opacity: isTaken ? 0.8 : 1 }]}>
                    {sup.name}
                  </Text>
                </Pressable>
                <View style={styles.supDosageArea}>
                  {isEditing ? (
                    <TextInput
                      style={[styles.supDosageInput, { color: colors.text, backgroundColor: colors.background, borderColor: colors.primary }]}
                      defaultValue={actualAmount != null ? String(actualAmount) : ''}
                      autoFocus
                      keyboardType="decimal-pad"
                      onEndEditing={(e) => {
                        const val = parseFloat(e.nativeEvent.text);
                        updateSupplement(sup.id, { amount: isNaN(val) ? null : val });
                        setEditingSupId(null);
                      }}
                      onBlur={() => setEditingSupId(null)}
                    />
                  ) : (
                    <Pressable onPress={() => setEditingSupId(sup.id)} hitSlop={6}>
                      <Text style={[styles.supDosageText, { color: amountDiffers ? colors.accent : colors.textTertiary }]}>
                        {actualAmount != null ? String(actualAmount) : '--'}
                      </Text>
                    </Pressable>
                  )}
                  {unitLabel ? (
                    <Text style={[styles.supUnitLabel, { color: colors.textTertiary }]}>{unitLabel}</Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        {/* Sleep Section */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionRow}>
            <View style={[styles.iconBadge, { backgroundColor: 'rgba(155, 138, 255, 0.15)' }]}>
              <Ionicons name="moon" size={18} color="#9B8AFF" />
            </View>
            <View style={styles.sectionInfo}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Sleep</Text>
              <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
                {dailyLog?.sleepHours ? `${dailyLog.sleepHours}h logged` : 'Not logged yet'}
                {goals?.sleepHoursTarget && dailyLog?.sleepHours ? ` / ${goals.sleepHoursTarget}h goal` : ''}
              </Text>
            </View>
            {dailyLog?.sleepHours && goals?.sleepHoursTarget && dailyLog.sleepHours >= goals.sleepHoursTarget ? (
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            ) : null}
          </View>
          <View style={styles.sleepRow}>
            <View style={styles.stepperRow}>
              <Pressable
                onPress={() => setSleepHours(Math.max(0, (dailyLog?.sleepHours ?? 8) - 0.5))}
                style={[styles.stepperBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
              >
                <Ionicons name="remove" size={18} color={colors.text} />
              </Pressable>
              <TextInput
                style={[styles.sleepInput, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
                value={dailyLog?.sleepHours != null ? String(dailyLog.sleepHours) : '8'}
                keyboardType="decimal-pad"
                onEndEditing={(e) => {
                  const val = parseFloat(e.nativeEvent.text);
                  if (!isNaN(val) && val >= 0 && val <= 24) setSleepHours(val);
                }}
              />
              <Text style={[styles.sleepUnit, { color: colors.textSecondary }]}>hrs</Text>
              <Pressable
                onPress={() => setSleepHours(Math.min(24, (dailyLog?.sleepHours ?? 8) + 0.5))}
                style={[styles.stepperBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
              >
                <Ionicons name="add" size={18} color={colors.text} />
              </Pressable>
            </View>
            <View style={styles.qualityRow}>
              {[1, 2, 3, 4, 5].map((q) => (
                <Pressable key={q} onPress={() => setSleepQuality(q)}>
                  <Ionicons
                    name={q <= (dailyLog?.sleepQuality || 0) ? 'star' : 'star-outline'}
                    size={20}
                    color={q <= (dailyLog?.sleepQuality || 0) ? colors.accent : colors.textTertiary}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {/* Mood Section */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionRow}>
            <View style={[styles.iconBadge, { backgroundColor: colors.accentMuted }]}>
              <Ionicons name="happy" size={18} color={colors.accent} />
            </View>
            <View style={styles.sectionInfo}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Mood</Text>
              <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
                {dailyLog?.moodScore ? MOOD_OPTIONS.find(m => m.score === dailyLog.moodScore)?.label || 'Logged' : 'How are you feeling?'}
              </Text>
            </View>
            {dailyLog?.moodScore ? (
              <Ionicons name={MOOD_OPTIONS.find(m => m.score === dailyLog.moodScore)?.icon || 'happy'} size={24} color={colors.accent} />
            ) : null}
          </View>
          <View style={styles.moodRow}>
            {MOOD_OPTIONS.map((m) => (
              <Pressable
                key={m.score}
                onPress={() => setMood(m.score)}
                style={[
                  styles.moodBtn,
                  {
                    backgroundColor: dailyLog?.moodScore === m.score ? colors.accentMuted : colors.background,
                    borderColor: dailyLog?.moodScore === m.score ? colors.accent : colors.border,
                  },
                ]}
              >
                <Ionicons name={m.icon} size={24} color={dailyLog?.moodScore === m.score ? colors.accent : colors.textSecondary} />
                <Text style={[styles.moodLabel, { color: dailyLog?.moodScore === m.score ? colors.accent : colors.textSecondary }]}>{m.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Alcohol Section */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionRow}>
            <View style={[styles.iconBadge, { backgroundColor: colors.dangerMuted }]}>
              <Ionicons name="wine" size={18} color={colors.danger} />
            </View>
            <View style={styles.sectionInfo}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Alcohol</Text>
              <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
                {dailyLog?.alcoholDrinks != null && dailyLog.alcoholDrinks > 0
                  ? `${dailyLog.alcoholDrinks} drink${dailyLog.alcoholDrinks !== 1 ? 's' : ''}`
                  : dailyLog?.alcoholDrinks === 0 ? 'None today' : 'Not logged'}
              </Text>
            </View>
          </View>
          <View style={styles.alcoholRow}>
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                onPress={() => setAlcoholDrinks(n)}
                style={[
                  styles.alcoholBtn,
                  {
                    backgroundColor: dailyLog?.alcoholDrinks === n ? (n === 0 ? colors.successMuted : colors.dangerMuted) : colors.background,
                    borderColor: dailyLog?.alcoholDrinks === n ? (n === 0 ? colors.success : colors.danger) : colors.border,
                  },
                ]}
              >
                <Text style={[styles.alcoholBtnText, { color: dailyLog?.alcoholDrinks === n ? (n === 0 ? colors.success : colors.danger) : colors.text }]}>
                  {n === 0 ? 'None' : n}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickRow}>
          <Pressable
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/log-body' as any); }}
            style={[styles.quickBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name="body" size={18} color={colors.body} />
            <Text style={[styles.quickBtnText, { color: colors.text }]}>Body</Text>
          </Pressable>
          <Pressable
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/import-data' as any); }}
            style={[styles.quickBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Ionicons name="cloud-upload" size={18} color={colors.info} />
            <Text style={[styles.quickBtnText, { color: colors.text }]}>Import</Text>
          </Pressable>
        </View>

        {/* Seed data section */}
        {hasNoData && (
          <Pressable
            onPress={handleLoadMyData}
            disabled={seedLoading}
            style={({ pressed }) => [
              styles.seedButton,
              { backgroundColor: colors.primaryMuted, borderColor: colors.primary, opacity: pressed ? 0.7 : 1 },
              seedLoading && { opacity: 0.6 },
            ]}
          >
            {seedLoading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="cloud-download" size={20} color={colors.primary} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.seedButtonText, { color: colors.primary }]}>
                {seedLoading ? 'Loading...' : 'Load My Data'}
              </Text>
              <Text style={[styles.seedSubText, { color: colors.textTertiary }]}>Import 5000+ days of fitness data</Text>
            </View>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, gap: 10 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  headerActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  headerBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontFamily: 'Outfit_700Bold', letterSpacing: -0.5 },
  dateText: { fontSize: 14, fontFamily: 'Outfit_400Regular', marginTop: 2 },
  card: { borderRadius: 14, borderWidth: 1, padding: 16 },
  completionRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  completionInfo: { flex: 1 },
  completionTitle: { fontSize: 17, fontFamily: 'Outfit_700Bold' },
  completionSub: { fontSize: 13, fontFamily: 'Outfit_400Regular', marginTop: 2 },
  setGoalsBtn: { marginTop: 8, paddingVertical: 6, paddingHorizontal: 14, borderRadius: 8, alignSelf: 'flex-start' },
  setGoalsBtnText: { fontSize: 13, fontFamily: 'Outfit_600SemiBold' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBadge: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sectionInfo: { flex: 1 },
  sectionTitle: { fontSize: 15, fontFamily: 'Outfit_600SemiBold' },
  sectionSub: { fontSize: 12, fontFamily: 'Outfit_400Regular', marginTop: 1 },
  progressBarBg: { height: 4, borderRadius: 2, marginTop: 12 },
  progressBarFill: { height: 4, borderRadius: 2 },
  supRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 },
  supCheckArea: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, paddingLeft: 4 },
  checkLabel: { fontSize: 14, fontFamily: 'Outfit_500Medium', flex: 1 },
  supDosageArea: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  supDosageInput: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, fontSize: 13, fontFamily: 'Outfit_400Regular', width: 56, textAlign: 'center' },
  supDosageText: { fontSize: 13, fontFamily: 'Outfit_500Medium', paddingVertical: 4, paddingHorizontal: 6 },
  supUnitLabel: { fontSize: 12, fontFamily: 'Outfit_400Regular' },
  sleepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepperBtn: { width: 32, height: 32, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sleepInput: { width: 48, height: 32, borderRadius: 8, borderWidth: 1, textAlign: 'center', fontSize: 15, fontFamily: 'Outfit_600SemiBold', paddingVertical: 0 },
  sleepUnit: { fontSize: 13, fontFamily: 'Outfit_400Regular' },
  qualityRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  moodRow: { flexDirection: 'row', gap: 6, marginTop: 12 },
  moodBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, borderWidth: 1, gap: 4 },
  moodLabel: { fontSize: 11, fontFamily: 'Outfit_500Medium' },
  alcoholRow: { flexDirection: 'row', gap: 6, marginTop: 12 },
  alcoholBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, borderWidth: 1 },
  alcoholBtnText: { fontSize: 14, fontFamily: 'Outfit_600SemiBold' },
  quickRow: { flexDirection: 'row', gap: 10 },
  quickBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 14, borderRadius: 12, borderWidth: 1 },
  quickBtnText: { fontSize: 14, fontFamily: 'Outfit_600SemiBold' },
  seedButton: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 14, borderWidth: 1, gap: 12 },
  seedButtonText: { fontSize: 15, fontFamily: 'Outfit_600SemiBold' },
  seedSubText: { fontSize: 12, fontFamily: 'Outfit_400Regular', marginTop: 2 },
});
