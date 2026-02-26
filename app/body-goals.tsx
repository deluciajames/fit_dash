import { View, Text, StyleSheet, useColorScheme, TextInput, Pressable, FlatList, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, useMemo, useEffect, useRef } from 'react';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';

const METRIC_OPTIONS = [
  { name: 'weight', label: 'Weight', unit: 'lbs' },
  { name: 'bodyFat', label: 'Body Fat', unit: '%' },
  { name: 'chest', label: 'Chest', unit: 'in' },
  { name: 'waist', label: 'Waist', unit: 'in' },
  { name: 'hips', label: 'Hips', unit: 'in' },
  { name: 'arms', label: 'Arms', unit: 'in' },
  { name: 'thighs', label: 'Thighs', unit: 'in' },
];

function getEarliestValue(bodyMetrics: any[], metricName: string): number | null {
  const sorted = [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date));
  for (const m of sorted) {
    if (metricName === 'weight' && m.weight != null) return m.weight;
    if (metricName === 'bodyFat' && m.bodyFat != null) return m.bodyFat;
    if (m.measurements) {
      if (metricName === 'arms') {
        const l = m.measurements.leftArm ?? m.measurements.arms;
        const r = m.measurements.rightArm;
        if (l != null && r != null) return Math.min(l, r);
        if (l != null) return l;
        if (r != null) return r;
      } else if (metricName === 'thighs') {
        const l = m.measurements.leftThigh ?? m.measurements.thighs;
        const r = m.measurements.rightThigh;
        if (l != null && r != null) return Math.min(l, r);
        if (l != null) return l;
        if (r != null) return r;
      } else if (m.measurements[metricName] != null) {
        return m.measurements[metricName];
      }
    }
  }
  return null;
}

function getLatestValue(bodyMetrics: any[], metricName: string): number | null {
  const sorted = [...bodyMetrics].sort((a, b) => b.date.localeCompare(a.date));
  for (const m of sorted) {
    if (metricName === 'weight' && m.weight != null) return m.weight;
    if (metricName === 'bodyFat' && m.bodyFat != null) return m.bodyFat;
    if (m.measurements) {
      if (metricName === 'arms') {
        const l = m.measurements.leftArm ?? m.measurements.arms;
        const r = m.measurements.rightArm;
        if (l != null && r != null) return Math.min(l, r);
        if (l != null) return l;
        if (r != null) return r;
      } else if (metricName === 'thighs') {
        const l = m.measurements.leftThigh ?? m.measurements.thighs;
        const r = m.measurements.rightThigh;
        if (l != null && r != null) return Math.min(l, r);
        if (l != null) return l;
        if (r != null) return r;
      } else if (m.measurements[metricName] != null) {
        return m.measurements[metricName];
      }
    }
  }
  return null;
}

function calcProgress(start: number, goal: number, current: number): number {
  const range = goal - start;
  if (range === 0) return current === goal ? 100 : 0;
  const progress = ((current - start) / range) * 100;
  return Math.max(0, Math.min(100, progress));
}

export default function BodyGoalsScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { bodyGoals, addBodyGoal, deleteBodyGoal, bodyMetrics } = useFitness();

  const [selectedMetric, setSelectedMetric] = useState(METRIC_OPTIONS[0]);
  const [startValue, setStartValue] = useState('');
  const [goalValue, setGoalValue] = useState('');
  const [note, setNote] = useState('');
  const initialPopulated = useRef(false);

  useEffect(() => {
    if (!initialPopulated.current && bodyMetrics.length > 0) {
      const earliest = getEarliestValue(bodyMetrics, selectedMetric.name);
      if (earliest != null) {
        setStartValue(String(earliest));
      }
      initialPopulated.current = true;
    }
  }, [bodyMetrics]);

  const suggestedStart = useMemo(() => {
    const val = getEarliestValue(bodyMetrics, selectedMetric.name);
    return val != null ? String(val) : '';
  }, [bodyMetrics, selectedMetric]);

  const selectMetric = (m: typeof METRIC_OPTIONS[number]) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMetric(m);
    const earliest = getEarliestValue(bodyMetrics, m.name);
    setStartValue(earliest != null ? String(earliest) : '');
  };

  const goalsWithProgress = useMemo(() => {
    return bodyGoals.map(g => {
      const current = getLatestValue(bodyMetrics, g.metricName);
      const progress = current != null ? calcProgress(g.startValue, g.goalValue, current) : null;
      const label = METRIC_OPTIONS.find(m => m.name === g.metricName)?.label || g.metricName;
      return { ...g, current, progress, label };
    });
  }, [bodyGoals, bodyMetrics]);

  const handleAdd = async () => {
    const sv = parseFloat(startValue);
    const gv = parseFloat(goalValue);
    if (!Number.isFinite(sv) || !Number.isFinite(gv)) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await addBodyGoal({
      id: Crypto.randomUUID(),
      userId: '',
      metricName: selectedMetric.name,
      startValue: sv,
      goalValue: gv,
      unit: selectedMetric.unit,
      inspirationNote: note.trim() || null,
    });
    setStartValue('');
    setGoalValue('');
    setNote('');
  };

  const handleDelete = async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await deleteBodyGoal(id);
  };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const canAdd = Number.isFinite(parseFloat(startValue)) && Number.isFinite(parseFloat(goalValue));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={28} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Body Goals</Text>
        <View style={{ width: 28 }} />
      </View>

      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Set starting and target measurements to track your transformation progress.
      </Text>

      <FlatList
        data={goalsWithProgress}
        keyExtractor={(item) => item.id}
        scrollEnabled={!!goalsWithProgress.length}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={[styles.goalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.goalHeader}>
              <View style={styles.goalHeaderLeft}>
                <Ionicons name="body" size={20} color={colors.primary} />
                <Text style={[styles.goalLabel, { color: colors.text }]}>{item.label}</Text>
              </View>
              <Pressable onPress={() => handleDelete(item.id)} hitSlop={8}>
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </Pressable>
            </View>

            <View style={styles.goalValues}>
              <View style={styles.goalValueCol}>
                <Text style={[styles.goalValueLabel, { color: colors.textTertiary }]}>Start</Text>
                <Text style={[styles.goalValueNum, { color: colors.textSecondary }]}>
                  {item.startValue}{item.unit}
                </Text>
              </View>
              <View style={styles.goalValueCol}>
                <Text style={[styles.goalValueLabel, { color: colors.textTertiary }]}>Current</Text>
                <Text style={[styles.goalValueNum, { color: colors.text }]}>
                  {item.current != null ? `${item.current}${item.unit}` : '--'}
                </Text>
              </View>
              <View style={styles.goalValueCol}>
                <Text style={[styles.goalValueLabel, { color: colors.textTertiary }]}>Goal</Text>
                <Text style={[styles.goalValueNum, { color: colors.primary }]}>
                  {item.goalValue}{item.unit}
                </Text>
              </View>
            </View>

            <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: item.progress != null && item.progress >= 100 ? colors.success : colors.primary,
                    width: `${item.progress ?? 0}%`,
                  },
                ]}
              />
            </View>
            <Text style={[styles.progressText, {
              color: item.progress != null && item.progress >= 100 ? colors.success : colors.primary,
            }]}>
              {item.progress != null ? `${Math.round(item.progress)}% progress` : 'No current data'}
            </Text>

            {item.inspirationNote ? (
              <Text style={[styles.noteText, { color: colors.textTertiary }]}>{item.inspirationNote}</Text>
            ) : null}
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="body-outline" size={40} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No body goals set</Text>
            <Text style={[styles.emptySubText, { color: colors.textTertiary }]}>
              Add a goal below to start tracking your progress
            </Text>
          </View>
        }
      />

      <View style={[styles.addSection, { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 12 }]}>
        <View style={styles.metricChips}>
          {METRIC_OPTIONS.map((m) => (
            <Pressable
              key={m.name}
              onPress={() => selectMetric(m)}
              style={[
                styles.metricChip,
                {
                  backgroundColor: selectedMetric.name === m.name ? colors.primary : colors.background,
                  borderColor: selectedMetric.name === m.name ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={[styles.metricChipText, {
                color: selectedMetric.name === m.name ? '#fff' : colors.textSecondary,
              }]}>{m.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.valueRow}>
          <View style={styles.valueInputWrap}>
            <Text style={[styles.inputLabel, { color: colors.textTertiary }]}>Start ({selectedMetric.unit})</Text>
            <TextInput
              style={[styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
              placeholder={suggestedStart || '0'}
              placeholderTextColor={suggestedStart ? colors.textSecondary : colors.textTertiary}
              value={startValue}
              onChangeText={setStartValue}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.valueInputWrap}>
            <Text style={[styles.inputLabel, { color: colors.textTertiary }]}>Goal ({selectedMetric.unit})</Text>
            <TextInput
              style={[styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
              placeholder="0"
              placeholderTextColor={colors.textTertiary}
              value={goalValue}
              onChangeText={setGoalValue}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        <TextInput
          style={[styles.input, styles.noteInput, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
          placeholder="Inspiration note (optional)"
          placeholderTextColor={colors.textTertiary}
          value={note}
          onChangeText={setNote}
        />

        <Pressable
          style={[styles.addBtn, { backgroundColor: canAdd ? colors.primary : colors.border }]}
          onPress={handleAdd}
          disabled={!canAdd}
        >
          <Ionicons name="add" size={20} color={canAdd ? '#fff' : colors.textTertiary} />
          <Text style={[styles.addBtnText, { color: canAdd ? '#fff' : colors.textTertiary }]}>Add Goal</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 20, fontFamily: 'Outfit_700Bold' },
  subtitle: { fontSize: 14, fontFamily: 'Outfit_400Regular', paddingHorizontal: 20, marginBottom: 16, lineHeight: 20 },
  list: { paddingHorizontal: 20, paddingBottom: 16 },
  goalCard: { borderRadius: 14, borderWidth: 1, padding: 16, marginBottom: 10 },
  goalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  goalHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goalLabel: { fontSize: 16, fontFamily: 'Outfit_600SemiBold' },
  goalValues: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  goalValueCol: { alignItems: 'center', flex: 1 },
  goalValueLabel: { fontSize: 11, fontFamily: 'Outfit_500Medium', marginBottom: 2 },
  goalValueNum: { fontSize: 16, fontFamily: 'Outfit_700Bold' },
  progressBar: { height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 6 },
  progressFill: { height: 6, borderRadius: 3 },
  progressText: { fontSize: 12, fontFamily: 'Outfit_600SemiBold', textAlign: 'center' },
  noteText: { fontSize: 12, fontFamily: 'Outfit_400Regular', marginTop: 8, fontStyle: 'italic' },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 15, fontFamily: 'Outfit_500Medium', marginTop: 12 },
  emptySubText: { fontSize: 13, fontFamily: 'Outfit_400Regular', marginTop: 4, textAlign: 'center', paddingHorizontal: 40 },
  addSection: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 16 },
  metricChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  metricChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  metricChipText: { fontSize: 12, fontFamily: 'Outfit_600SemiBold' },
  valueRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  valueInputWrap: { flex: 1 },
  inputLabel: { fontSize: 11, fontFamily: 'Outfit_500Medium', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, fontFamily: 'Outfit_400Regular' },
  noteInput: { marginBottom: 10 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 10, paddingVertical: 14, gap: 6 },
  addBtnText: { fontSize: 15, fontFamily: 'Outfit_600SemiBold' },
});
