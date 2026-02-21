import { View, Text, StyleSheet, useColorScheme, Platform, ScrollView, Pressable, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { parseFitNotes, parseHevy, parseMFP, detectFormat } from '@/lib/csv-parser';

type ImportResult = {
  workouts: number;
  nutrition: number;
  format: string;
} | null;

export default function ImportDataScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { importWorkouts, importNutrition } = useFitness();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult>(null);

  const topInset = Platform.OS === 'web' ? 67 : insets.top;

  const handlePick = async () => {
    try {
      const doc = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'application/csv', '*/*'],
        copyToCacheDirectory: true,
      });

      if (doc.canceled || !doc.assets?.[0]) return;

      setLoading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const file = doc.assets[0];
      const content = await FileSystem.readAsStringAsync(file.uri);

      const fmt = detectFormat(content);

      if (fmt === 'unknown') {
        Alert.alert(
          'Unknown Format',
          'Could not detect the file format. Supported formats: FitNotes, Hevy, MyFitnessPal CSV exports.',
        );
        setLoading(false);
        return;
      }

      let workoutCount = 0;
      let nutritionCount = 0;

      if (fmt === 'fitnotes') {
        const workouts = parseFitNotes(content);
        if (workouts.length > 0) {
          await importWorkouts(workouts);
          workoutCount = workouts.length;
        }
      } else if (fmt === 'hevy') {
        const workouts = parseHevy(content);
        if (workouts.length > 0) {
          await importWorkouts(workouts);
          workoutCount = workouts.length;
        }
      } else if (fmt === 'mfp') {
        const entries = parseMFP(content);
        if (entries.length > 0) {
          await importNutrition(entries);
          nutritionCount = entries.length;
        }
      }

      setResult({
        workouts: workoutCount,
        nutrition: nutritionCount,
        format: fmt === 'fitnotes' ? 'FitNotes' : fmt === 'hevy' ? 'Hevy' : 'MyFitnessPal',
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      Alert.alert('Error', 'Failed to import file. Please check the format and try again.');
    } finally {
      setLoading(false);
    }
  };

  const sources = [
    { name: 'FitNotes', icon: 'barbell' as const, desc: 'Workout data (exercises, sets, reps, weight)', color: colors.workout },
    { name: 'Hevy', icon: 'fitness' as const, desc: 'Workout data with RPE tracking', color: colors.primary },
    { name: 'MyFitnessPal', icon: 'nutrition' as const, desc: 'Nutrition data (calories, macros)', color: colors.nutrition },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="close" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Import Data</Text>
        <View style={styles.headerBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Supported Formats</Text>
          <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
            Export CSV from any of these apps and import below
          </Text>
          {sources.map(src => (
            <View key={src.name} style={[styles.sourceRow, { borderBottomColor: colors.border }]}>
              <View style={[styles.sourceIcon, { backgroundColor: `${src.color}20` }]}>
                <Ionicons name={src.icon} size={18} color={src.color} />
              </View>
              <View style={styles.sourceInfo}>
                <Text style={[styles.sourceName, { color: colors.text }]}>{src.name}</Text>
                <Text style={[styles.sourceDesc, { color: colors.textTertiary }]}>{src.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <Pressable
          onPress={handlePick}
          disabled={loading}
          style={({ pressed }) => [
            styles.importButton,
            { backgroundColor: colors.primary, opacity: pressed || loading ? 0.7 : 1 },
          ]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons name="document-attach" size={20} color="#fff" />
              <Text style={styles.importButtonText}>Select CSV File</Text>
            </>
          )}
        </Pressable>

        {result ? (
          <View style={[styles.resultCard, { backgroundColor: colors.successMuted, borderColor: colors.success }]}>
            <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            <View style={styles.resultInfo}>
              <Text style={[styles.resultTitle, { color: colors.success }]}>Import Successful</Text>
              <Text style={[styles.resultDesc, { color: colors.text }]}>
                Format: {result.format}
                {result.workouts > 0 ? `\n${result.workouts} workout sessions imported` : ''}
                {result.nutrition > 0 ? `\n${result.nutrition} nutrition entries imported` : ''}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>How to Export</Text>
          <View style={styles.step}>
            <View style={[styles.stepNum, { backgroundColor: colors.primaryMuted }]}>
              <Text style={[styles.stepNumText, { color: colors.primary }]}>1</Text>
            </View>
            <Text style={[styles.stepText, { color: colors.textSecondary }]}>Open your fitness app (FitNotes, Hevy, etc.)</Text>
          </View>
          <View style={styles.step}>
            <View style={[styles.stepNum, { backgroundColor: colors.primaryMuted }]}>
              <Text style={[styles.stepNumText, { color: colors.primary }]}>2</Text>
            </View>
            <Text style={[styles.stepText, { color: colors.textSecondary }]}>Go to Settings and find "Export" or "Backup"</Text>
          </View>
          <View style={styles.step}>
            <View style={[styles.stepNum, { backgroundColor: colors.primaryMuted }]}>
              <Text style={[styles.stepNumText, { color: colors.primary }]}>3</Text>
            </View>
            <Text style={[styles.stepText, { color: colors.textSecondary }]}>Export as CSV and import the file here</Text>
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
  card: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: 'Outfit_600SemiBold',
  },
  cardSubtitle: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
    marginTop: -6,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
  },
  sourceIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceInfo: {
    flex: 1,
    gap: 2,
  },
  sourceName: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
  },
  sourceDesc: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
  },
  importButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  importButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Outfit_600SemiBold',
  },
  resultCard: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
    alignItems: 'flex-start',
  },
  resultInfo: {
    flex: 1,
    gap: 4,
  },
  resultTitle: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
  },
  resultDesc: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
    lineHeight: 18,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontSize: 12,
    fontFamily: 'Outfit_700Bold',
  },
  stepText: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
    flex: 1,
  },
});
