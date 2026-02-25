import { View, Text, StyleSheet, useColorScheme, TextInput, Pressable, ScrollView, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';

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
          {renderField('Protein', protein, setProtein, '150', 'g')}
          {renderField('Carbs', carbs, setCarbs, '200', 'g')}
          {renderField('Fats', fats, setFats, '65', 'g')}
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
  footer: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 16 },
  saveBtn: { borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  saveBtnText: { fontSize: 16, fontFamily: 'Outfit_700Bold', color: '#fff' },
});
