import { View, Text, StyleSheet, useColorScheme, Platform, ScrollView, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';
import { FormInput } from '@/components/FormInput';
import { MacroRing } from '@/components/MacroRing';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { format } from 'date-fns';

export default function LogNutritionScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { addNutrition } = useFitness();

  const topInset = Platform.OS === 'web' ? 67 : insets.top;

  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fats, setFats] = useState('');

  const calNum = parseInt(calories) || 0;
  const proNum = parseInt(protein) || 0;
  const carbNum = parseInt(carbs) || 0;
  const fatNum = parseInt(fats) || 0;

  const calculatedCals = proNum * 4 + carbNum * 4 + fatNum * 9;

  const handleSave = async () => {
    if (calNum <= 0 && (proNum <= 0 && carbNum <= 0 && fatNum <= 0)) {
      Alert.alert('Missing Info', 'Please enter calories or macros.');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await addNutrition({
      id: Crypto.randomUUID(),
      date: format(new Date(), 'yyyy-MM-dd'),
      calories: calNum > 0 ? calNum : calculatedCals,
      protein: proNum,
      carbs: carbNum,
      fats: fatNum,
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Log Nutrition</Text>
        <Pressable onPress={handleSave} style={styles.headerBtn}>
          <Ionicons name="checkmark" size={24} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.ringSection}>
          <MacroRing
            protein={proNum}
            carbs={carbNum}
            fats={fatNum}
            calories={calNum > 0 ? calNum : calculatedCals}
            size={140}
          />
          {calculatedCals > 0 && calNum === 0 ? (
            <Text style={[styles.calcNote, { color: colors.textTertiary }]}>
              Calculated from macros
            </Text>
          ) : null}
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <FormInput
            label="Calories"
            value={calories}
            onChangeText={setCalories}
            placeholder="e.g., 2400"
            keyboardType="numeric"
            suffix="cal"
          />
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Macronutrients</Text>

          <View style={styles.macroRow}>
            <View style={[styles.macroDot, { backgroundColor: colors.protein }]} />
            <FormInput
              label="Protein"
              value={protein}
              onChangeText={setProtein}
              placeholder="0"
              keyboardType="numeric"
              suffix="g"
            />
          </View>

          <View style={styles.macroRow}>
            <View style={[styles.macroDot, { backgroundColor: colors.carbs }]} />
            <FormInput
              label="Carbs"
              value={carbs}
              onChangeText={setCarbs}
              placeholder="0"
              keyboardType="numeric"
              suffix="g"
            />
          </View>

          <View style={styles.macroRow}>
            <View style={[styles.macroDot, { backgroundColor: colors.fats }]} />
            <FormInput
              label="Fats"
              value={fats}
              onChangeText={setFats}
              placeholder="0"
              keyboardType="numeric"
              suffix="g"
            />
          </View>
        </View>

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
    gap: 16,
  },
  ringSection: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  calcNote: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
  },
  card: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_600SemiBold',
    marginBottom: 2,
  },
  macroRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  macroDot: {
    width: 4,
    height: 36,
    borderRadius: 2,
    marginBottom: 6,
  },
});
