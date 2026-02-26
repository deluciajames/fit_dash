import { View, Text, StyleSheet, useColorScheme, TextInput, Pressable, ScrollView, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, useEffect, useMemo } from 'react';
import * as Haptics from 'expo-haptics';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';

type MacroMode = 'grams' | 'percent';

function gramsToPercent(grams: number, calsPerGram: number, totalCals: number): number {
  if (!totalCals) return 0;
  return Math.round((grams * calsPerGram / totalCals) * 100);
}

function percentToGrams(pct: number, calsPerGram: number, totalCals: number): number {
  if (!totalCals) return 0;
  return Math.round((pct / 100) * totalCals / calsPerGram);
}

export default function GoalsScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { goals, saveGoals } = useFitness();

  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fats, setFats] = useState('');
  const [workoutsPerWeek, setWorkoutsPerWeek] = useState('');
  const [sleepHours, setSleepHours] = useState('');
  const [macroMode, setMacroMode] = useState<MacroMode>('grams');

  useEffect(() => {
    if (goals) {
      setCalories(goals.calorieTarget?.toString() || '');
      setProtein(goals.proteinTarget?.toString() || '');
      setCarbs(goals.carbsTarget?.toString() || '');
      setFats(goals.fatsTarget?.toString() || '');
      setWorkoutsPerWeek(goals.workoutsPerWeek?.toString() || '');
      setSleepHours(goals.sleepHoursTarget?.toString() || '');
    }
  }, [goals]);

  const calNum = parseInt(calories) || 0;

  const displayProtein = useMemo(() => {
    if (macroMode === 'grams') return protein;
    const g = parseInt(protein) || 0;
    return g && calNum ? gramsToPercent(g, 4, calNum).toString() : '';
  }, [macroMode, protein, calNum]);

  const displayCarbs = useMemo(() => {
    if (macroMode === 'grams') return carbs;
    const g = parseInt(carbs) || 0;
    return g && calNum ? gramsToPercent(g, 4, calNum).toString() : '';
  }, [macroMode, carbs, calNum]);

  const displayFats = useMemo(() => {
    if (macroMode === 'grams') return fats;
    const g = parseInt(fats) || 0;
    return g && calNum ? gramsToPercent(g, 9, calNum).toString() : '';
  }, [macroMode, fats, calNum]);

  const handleMacroChange = (macro: 'protein' | 'carbs' | 'fats', value: string) => {
    const setter = macro === 'protein' ? setProtein : macro === 'carbs' ? setCarbs : setFats;
    if (macroMode === 'grams') {
      setter(value);
    } else {
      const pct = parseInt(value) || 0;
      const calsPerGram = macro === 'fats' ? 9 : 4;
      const grams = percentToGrams(pct, calsPerGram, calNum);
      setter(grams.toString());
    }
  };

  const toggleMacroMode = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setMacroMode(prev => prev === 'grams' ? 'percent' : 'grams');
  };

  const macroTotal = useMemo(() => {
    if (macroMode !== 'percent' || !calNum) return null;
    const p = parseInt(protein) || 0;
    const c = parseInt(carbs) || 0;
    const f = parseInt(fats) || 0;
    const pPct = gramsToPercent(p, 4, calNum);
    const cPct = gramsToPercent(c, 4, calNum);
    const fPct = gramsToPercent(f, 9, calNum);
    return pPct + cPct + fPct;
  }, [macroMode, protein, carbs, fats, calNum]);

  const handleSave = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await saveGoals({
      calorieTarget: calories ? parseInt(calories) : null,
      proteinTarget: protein ? parseInt(protein) : null,
      carbsTarget: carbs ? parseInt(carbs) : null,
      fatsTarget: fats ? parseInt(fats) : null,
      workoutsPerWeek: workoutsPerWeek ? parseInt(workoutsPerWeek) : null,
      sleepHoursTarget: sleepHours ? parseFloat(sleepHours) : null,
    });
    Alert.alert('Saved', 'Your goals have been updated.');
    router.back();
  };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const renderField = (label: string, value: string, onChange: (v: string) => void, placeholder: string, suffix?: string) => (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <View style={styles.fieldInput}>
        <TextInput
          style={[styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          value={value}
          onChangeText={onChange}
          keyboardType="numeric"
        />
        {suffix ? <Text style={[styles.suffix, { color: colors.textSecondary }]}>{suffix}</Text> : null}
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={28} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Daily Goals</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="restaurant" size={18} color={colors.nutrition} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Nutrition</Text>
          </View>
          {renderField('Calories', calories, setCalories, '2000', 'kcal')}

          <View style={styles.modeRow}>
            <Text style={[styles.modeLabel, { color: colors.textSecondary }]}>Macros in</Text>
            <Pressable onPress={toggleMacroMode} style={[styles.modeToggle, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={[styles.modeOption, macroMode === 'grams' && { backgroundColor: colors.primary }]}>
                <Text style={[styles.modeOptionText, { color: macroMode === 'grams' ? '#fff' : colors.textSecondary }]}>Grams</Text>
              </View>
              <View style={[styles.modeOption, macroMode === 'percent' && { backgroundColor: colors.primary }]}>
                <Text style={[styles.modeOptionText, { color: macroMode === 'percent' ? '#fff' : colors.textSecondary }]}>%</Text>
              </View>
            </Pressable>
          </View>

          {renderField('Protein', displayProtein, (v) => handleMacroChange('protein', v), macroMode === 'grams' ? '150' : '30', macroMode === 'grams' ? 'g' : '%')}
          {renderField('Carbs', displayCarbs, (v) => handleMacroChange('carbs', v), macroMode === 'grams' ? '200' : '40', macroMode === 'grams' ? 'g' : '%')}
          {renderField('Fats', displayFats, (v) => handleMacroChange('fats', v), macroMode === 'grams' ? '65' : '30', macroMode === 'grams' ? 'g' : '%')}

          {macroMode === 'percent' && macroTotal != null ? (
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: macroTotal === 100 ? colors.success : macroTotal > 100 ? colors.danger : colors.textSecondary }]}>
                Total: {macroTotal}%{macroTotal !== 100 ? ` (should be 100%)` : ''}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="barbell" size={18} color={colors.workout} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Workouts</Text>
          </View>
          {renderField('Workouts per week', workoutsPerWeek, setWorkoutsPerWeek, '4', 'days')}
        </View>

        <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="moon" size={18} color="#9B8AFF" />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Sleep</Text>
          </View>
          {renderField('Sleep target', sleepHours, setSleepHours, '8', 'hours')}
        </View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 12 }]}>
        <Pressable style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Save Goals</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 20, fontFamily: 'Outfit_700Bold' },
  content: { paddingHorizontal: 20, paddingBottom: 20 },
  section: { borderRadius: 14, borderWidth: 1, padding: 16, marginBottom: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontFamily: 'Outfit_600SemiBold' },
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontFamily: 'Outfit_500Medium', marginBottom: 6 },
  fieldInput: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, fontFamily: 'Outfit_400Regular' },
  suffix: { fontSize: 14, fontFamily: 'Outfit_400Regular', width: 40 },
  modeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  modeLabel: { fontSize: 13, fontFamily: 'Outfit_500Medium' },
  modeToggle: { flexDirection: 'row', borderRadius: 8, borderWidth: 1, overflow: 'hidden' },
  modeOption: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 7 },
  modeOptionText: { fontSize: 13, fontFamily: 'Outfit_600SemiBold' },
  totalRow: { marginTop: -4, marginBottom: 4 },
  totalLabel: { fontSize: 12, fontFamily: 'Outfit_500Medium', textAlign: 'right' },
  footer: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 16 },
  saveBtn: { borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 16, fontFamily: 'Outfit_700Bold', color: '#fff' },
});
