import { View, Text, StyleSheet, useColorScheme, Platform, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';
import { FormInput } from '@/components/FormInput';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { format } from 'date-fns';
import { MUSCLE_GROUPS } from '@/lib/types';
import type { WorkoutExercise, WorkoutSet } from '@/lib/types';

export default function LogWorkoutScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { addWorkout } = useFitness();

  const topInset = Platform.OS === 'web' ? 67 : insets.top;

  const [exercises, setExercises] = useState<WorkoutExercise[]>([
    { name: '', muscleGroup: 'Chest', sets: [{ reps: 0, weight: 0 }] },
  ]);
  const [notes, setNotes] = useState('');

  const addExercise = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExercises(prev => [...prev, { name: '', muscleGroup: 'Chest', sets: [{ reps: 0, weight: 0 }] }]);
  };

  const addSet = (exerciseIdx: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExercises(prev => {
      const copy = [...prev];
      const lastSet = copy[exerciseIdx].sets[copy[exerciseIdx].sets.length - 1];
      copy[exerciseIdx] = {
        ...copy[exerciseIdx],
        sets: [...copy[exerciseIdx].sets, { reps: lastSet?.reps || 0, weight: lastSet?.weight || 0 }],
      };
      return copy;
    });
  };

  const removeSet = (exerciseIdx: number, setIdx: number) => {
    setExercises(prev => {
      const copy = [...prev];
      if (copy[exerciseIdx].sets.length <= 1) return prev;
      copy[exerciseIdx] = {
        ...copy[exerciseIdx],
        sets: copy[exerciseIdx].sets.filter((_, i) => i !== setIdx),
      };
      return copy;
    });
  };

  const removeExercise = (idx: number) => {
    if (exercises.length <= 1) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setExercises(prev => prev.filter((_, i) => i !== idx));
  };

  const updateExercise = (idx: number, field: string, value: string) => {
    setExercises(prev => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
  };

  const updateSet = (exerciseIdx: number, setIdx: number, field: keyof WorkoutSet, value: string) => {
    setExercises(prev => {
      const copy = [...prev];
      const sets = [...copy[exerciseIdx].sets];
      sets[setIdx] = { ...sets[setIdx], [field]: parseFloat(value) || 0 };
      copy[exerciseIdx] = { ...copy[exerciseIdx], sets };
      return copy;
    });
  };

  const handleSave = async () => {
    const validExercises = exercises.filter(e => e.name.trim());
    if (validExercises.length === 0) {
      Alert.alert('Missing Info', 'Please add at least one exercise name.');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await addWorkout({
      id: Crypto.randomUUID(),
      date: format(new Date(), 'yyyy-MM-dd'),
      exercises: validExercises,
      notes: notes || undefined,
      source: 'manual',
    });
    router.back();
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="close" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Log Workout</Text>
        <Pressable onPress={handleSave} style={styles.headerBtn}>
          <Ionicons name="checkmark" size={24} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {exercises.map((exercise, exIdx) => (
          <View key={exIdx} style={[styles.exerciseCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.exerciseHeader}>
              <Text style={[styles.exerciseNum, { color: colors.primary }]}>Exercise {exIdx + 1}</Text>
              {exercises.length > 1 ? (
                <Pressable onPress={() => removeExercise(exIdx)}>
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </Pressable>
              ) : null}
            </View>

            <TextInput
              style={[styles.nameInput, { color: colors.text, borderBottomColor: colors.border }]}
              value={exercise.name}
              onChangeText={v => updateExercise(exIdx, 'name', v)}
              placeholder="Exercise name"
              placeholderTextColor={colors.textTertiary}
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.muscleScroll}>
              {MUSCLE_GROUPS.map(mg => (
                <Pressable
                  key={mg}
                  onPress={() => updateExercise(exIdx, 'muscleGroup', mg)}
                  style={[
                    styles.muscleChip,
                    {
                      backgroundColor: exercise.muscleGroup === mg ? colors.primaryMuted : colors.surfaceElevated,
                      borderColor: exercise.muscleGroup === mg ? colors.primary : 'transparent',
                    },
                  ]}
                >
                  <Text style={[styles.muscleChipText, {
                    color: exercise.muscleGroup === mg ? colors.primary : colors.textSecondary,
                  }]}>{mg}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.setsHeader}>
              <Text style={[styles.setLabel, { color: colors.textTertiary, flex: 0.5 }]}>Set</Text>
              <Text style={[styles.setLabel, { color: colors.textTertiary, flex: 1 }]}>Weight</Text>
              <Text style={[styles.setLabel, { color: colors.textTertiary, flex: 1 }]}>Reps</Text>
              <Text style={[styles.setLabel, { color: colors.textTertiary, flex: 1 }]}>RPE</Text>
              <View style={{ width: 24 }} />
            </View>

            {exercise.sets.map((set, sIdx) => (
              <View key={sIdx} style={styles.setRow}>
                <Text style={[styles.setNum, { color: colors.textTertiary }]}>{sIdx + 1}</Text>
                <TextInput
                  style={[styles.setInput, { color: colors.text, backgroundColor: colors.surfaceElevated }]}
                  value={set.weight > 0 ? String(set.weight) : ''}
                  onChangeText={v => updateSet(exIdx, sIdx, 'weight', v)}
                  placeholder="0"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="decimal-pad"
                />
                <TextInput
                  style={[styles.setInput, { color: colors.text, backgroundColor: colors.surfaceElevated }]}
                  value={set.reps > 0 ? String(set.reps) : ''}
                  onChangeText={v => updateSet(exIdx, sIdx, 'reps', v)}
                  placeholder="0"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="number-pad"
                />
                <TextInput
                  style={[styles.setInput, { color: colors.text, backgroundColor: colors.surfaceElevated }]}
                  value={set.rpe ? String(set.rpe) : ''}
                  onChangeText={v => updateSet(exIdx, sIdx, 'rpe', v)}
                  placeholder="--"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="decimal-pad"
                />
                <Pressable onPress={() => removeSet(exIdx, sIdx)} style={styles.removeSetBtn}>
                  <Ionicons name="remove-circle-outline" size={18} color={colors.textTertiary} />
                </Pressable>
              </View>
            ))}

            <Pressable
              onPress={() => addSet(exIdx)}
              style={[styles.addSetBtn, { backgroundColor: colors.surfaceElevated }]}
            >
              <Ionicons name="add" size={16} color={colors.primary} />
              <Text style={[styles.addSetText, { color: colors.primary }]}>Add Set</Text>
            </Pressable>
          </View>
        ))}

        <Pressable
          onPress={addExercise}
          style={[styles.addExerciseBtn, { borderColor: colors.primary }]}
        >
          <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
          <Text style={[styles.addExerciseText, { color: colors.primary }]}>Add Exercise</Text>
        </Pressable>

        <View style={{ paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_600SemiBold',
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  exerciseCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exerciseNum: {
    fontSize: 12,
    fontFamily: 'Outfit_600SemiBold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nameInput: {
    fontSize: 16,
    fontFamily: 'Outfit_500Medium',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  muscleScroll: {
    marginHorizontal: -4,
  },
  muscleChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginHorizontal: 3,
    borderWidth: 1,
  },
  muscleChipText: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
  },
  setsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  setLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_500Medium',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  setNum: {
    fontSize: 13,
    fontFamily: 'Outfit_500Medium',
    width: 20,
    textAlign: 'center',
  },
  setInput: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    fontSize: 15,
    fontFamily: 'Outfit_500Medium',
    textAlign: 'center',
  },
  removeSetBtn: {
    width: 24,
    alignItems: 'center',
  },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  addSetText: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
  },
  addExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    gap: 6,
  },
  addExerciseText: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
  },
});
