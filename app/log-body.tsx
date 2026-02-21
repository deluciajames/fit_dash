import { View, Text, StyleSheet, useColorScheme, Platform, ScrollView, Pressable, Alert } from 'react-native';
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

export default function LogBodyScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { addBodyMetric } = useFitness();

  const topInset = Platform.OS === 'web' ? 67 : insets.top;

  const [weight, setWeight] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [chest, setChest] = useState('');
  const [waist, setWaist] = useState('');
  const [hips, setHips] = useState('');
  const [leftArm, setLeftArm] = useState('');
  const [rightArm, setRightArm] = useState('');
  const [leftThigh, setLeftThigh] = useState('');
  const [rightThigh, setRightThigh] = useState('');

  const handleSave = async () => {
    if (!weight && !bodyFat && !chest && !waist) {
      Alert.alert('Missing Info', 'Please enter at least one measurement.');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const measurements = {
      chest: parseFloat(chest) || undefined,
      waist: parseFloat(waist) || undefined,
      hips: parseFloat(hips) || undefined,
      leftArm: parseFloat(leftArm) || undefined,
      rightArm: parseFloat(rightArm) || undefined,
      leftThigh: parseFloat(leftThigh) || undefined,
      rightThigh: parseFloat(rightThigh) || undefined,
    };

    const hasMeasurements = Object.values(measurements).some(v => v !== undefined);

    await addBodyMetric({
      id: Crypto.randomUUID(),
      date: format(new Date(), 'yyyy-MM-dd'),
      weight: parseFloat(weight) || undefined,
      bodyFat: parseFloat(bodyFat) || undefined,
      measurements: hasMeasurements ? measurements : undefined,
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>Log Body Metrics</Text>
        <Pressable onPress={handleSave} style={styles.headerBtn}>
          <Ionicons name="checkmark" size={24} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Primary Metrics</Text>
          <FormInput label="Weight" value={weight} onChangeText={setWeight} placeholder="e.g., 185" keyboardType="decimal-pad" suffix="lbs" />
          <FormInput label="Body Fat" value={bodyFat} onChangeText={setBodyFat} placeholder="e.g., 15" keyboardType="decimal-pad" suffix="%" />
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Body Measurements</Text>
          <Text style={[styles.cardSubtitle, { color: colors.textTertiary }]}>All measurements in inches</Text>
          <View style={styles.measureGrid}>
            <View style={styles.measureHalf}>
              <FormInput label="Chest" value={chest} onChangeText={setChest} placeholder="--" keyboardType="decimal-pad" suffix="in" />
            </View>
            <View style={styles.measureHalf}>
              <FormInput label="Waist" value={waist} onChangeText={setWaist} placeholder="--" keyboardType="decimal-pad" suffix="in" />
            </View>
          </View>
          <View style={styles.measureGrid}>
            <View style={styles.measureHalf}>
              <FormInput label="Hips" value={hips} onChangeText={setHips} placeholder="--" keyboardType="decimal-pad" suffix="in" />
            </View>
            <View style={styles.measureHalf}>
              <FormInput label="L. Arm" value={leftArm} onChangeText={setLeftArm} placeholder="--" keyboardType="decimal-pad" suffix="in" />
            </View>
          </View>
          <View style={styles.measureGrid}>
            <View style={styles.measureHalf}>
              <FormInput label="R. Arm" value={rightArm} onChangeText={setRightArm} placeholder="--" keyboardType="decimal-pad" suffix="in" />
            </View>
            <View style={styles.measureHalf}>
              <FormInput label="L. Thigh" value={leftThigh} onChangeText={setLeftThigh} placeholder="--" keyboardType="decimal-pad" suffix="in" />
            </View>
          </View>
          <FormInput label="R. Thigh" value={rightThigh} onChangeText={setRightThigh} placeholder="--" keyboardType="decimal-pad" suffix="in" />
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
  card: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_600SemiBold',
  },
  cardSubtitle: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
    marginTop: -8,
  },
  measureGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  measureHalf: {
    flex: 1,
  },
});
