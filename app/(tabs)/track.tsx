import { View, Text, StyleSheet, useColorScheme, Platform, Pressable, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';
import { format, parseISO } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { getApiUrl } from '@/lib/query-client';
import { fetch } from 'expo/fetch';

interface QuickAction {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  color: string;
  bg: string;
  route: string;
}

export default function TrackScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { workouts, nutrition, bodyMetrics, importWorkouts, importNutrition, importBodyMetrics, refreshData } = useFitness();
  const [seedLoading, setSeedLoading] = useState(false);
  const [seedProgress, setSeedProgress] = useState('');

  const topInset = Platform.OS === 'web' ? 67 : insets.top;

  const handleLoadMyData = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSeedLoading(true);
    setSeedProgress('Fetching data from server...');
    try {
      const baseUrl = getApiUrl();
      const url = new URL('/api/seed-data', baseUrl);
      const res = await fetch(url.toString());
      if (!res.ok) {
        throw new Error(`Server error: ${res.status}`);
      }
      const data = await res.json();

      setSeedProgress(`Importing ${data.summary.workoutDays} workouts...`);
      if (data.workouts?.length > 0) {
        await importWorkouts(data.workouts);
      }

      setSeedProgress(`Importing ${data.summary.nutritionDays} nutrition entries...`);
      if (data.nutrition?.length > 0) {
        await importNutrition(data.nutrition);
      }

      setSeedProgress(`Importing ${data.summary.bodyMetricDays} body metrics...`);
      if (data.bodyMetrics?.length > 0) {
        await importBodyMetrics(data.bodyMetrics);
      }

      setSeedProgress('');
      await refreshData();
      Alert.alert(
        'Data Loaded',
        `Imported ${data.summary.workoutDays} workouts, ${data.summary.nutritionDays} nutrition days, and ${data.summary.bodyMetricDays} body metrics from ${data.summary.dateRange?.first} to ${data.summary.dateRange?.last}.`
      );
    } catch (err: any) {
      Alert.alert('Import Failed', err.message || 'Something went wrong');
    } finally {
      setSeedLoading(false);
      setSeedProgress('');
    }
  };

  const actions: QuickAction[] = [
    { icon: 'barbell', label: 'Workout', color: colors.workout, bg: colors.workoutMuted, route: '/log-workout' },
    { icon: 'nutrition', label: 'Nutrition', color: colors.nutrition, bg: colors.nutritionMuted, route: '/log-nutrition' },
    { icon: 'body', label: 'Body', color: colors.body, bg: colors.bodyMuted, route: '/log-body' },
    { icon: 'cloud-upload', label: 'Import', color: colors.info, bg: colors.infoMuted, route: '/import-data' },
  ];

  const recentEntries = useMemo(() => {
    const entries: { id: string; type: string; title: string; subtitle: string; date: string; color: string }[] = [];

    for (const w of workouts.slice(-10).reverse()) {
      const muscles = [...new Set(w.exercises.map(e => e.muscleGroup))].join(', ');
      entries.push({
        id: w.id,
        type: 'workout',
        title: `${w.exercises.length} exercises`,
        subtitle: muscles,
        date: w.date,
        color: colors.workout,
      });
    }
    for (const n of nutrition.slice(-10).reverse()) {
      entries.push({
        id: n.id,
        type: 'nutrition',
        title: `${n.calories} cal`,
        subtitle: `P: ${n.protein}g  C: ${n.carbs}g  F: ${n.fats}g`,
        date: n.date,
        color: colors.nutrition,
      });
    }
    for (const b of bodyMetrics.slice(-10).reverse()) {
      const parts: string[] = [];
      if (b.weight) parts.push(`${b.weight} lbs`);
      if (b.bodyFat) parts.push(`${b.bodyFat}% BF`);
      entries.push({
        id: b.id,
        type: 'body',
        title: parts.join(' / ') || 'Measurements',
        subtitle: format(parseISO(b.date), 'MMM d'),
        date: b.date,
        color: colors.body,
      });
    }

    return entries.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
  }, [workouts, nutrition, bodyMetrics, colors]);

  const handleAction = (route: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(route as any);
  };

  const typeIcon: Record<string, keyof typeof Ionicons.glyphMap> = {
    workout: 'barbell',
    nutrition: 'nutrition',
    body: 'body',
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === 'web' ? 84 : 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingTop: topInset + 12 }}>
          <Text style={[styles.title, { color: colors.text }]}>Track</Text>
        </View>

        <View style={styles.actionsGrid}>
          {actions.map((action) => (
            <Pressable
              key={action.label}
              onPress={() => handleAction(action.route)}
              style={({ pressed }) => [
                styles.actionCard,
                { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
              ]}
            >
              <View style={[styles.actionIcon, { backgroundColor: action.bg }]}>
                <Ionicons name={action.icon} size={24} color={action.color} />
              </View>
              <Text style={[styles.actionLabel, { color: colors.text }]}>{action.label}</Text>
            </Pressable>
          ))}
        </View>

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
            {seedProgress ? (
              <Text style={[styles.seedProgressText, { color: colors.textSecondary }]}>{seedProgress}</Text>
            ) : (
              <Text style={[styles.seedProgressText, { color: colors.textTertiary }]}>Import 5000+ days of fitness data</Text>
            )}
          </View>
        </Pressable>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Entries</Text>

        {recentEntries.length === 0 ? (
          <EmptyState
            icon="add-circle-outline"
            title="No entries yet"
            message="Start tracking your workouts, nutrition, and body metrics to see your data here."
          />
        ) : (
          recentEntries.map((entry) => (
            <View key={entry.id} style={[styles.entryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.entryDot, { backgroundColor: entry.color }]} />
              <View style={styles.entryContent}>
                <View style={styles.entryTop}>
                  <Ionicons name={typeIcon[entry.type] || 'ellipse'} size={14} color={entry.color} />
                  <Text style={[styles.entryTitle, { color: colors.text }]}>{entry.title}</Text>
                </View>
                <Text style={[styles.entrySubtitle, { color: colors.textSecondary }]} numberOfLines={1}>{entry.subtitle}</Text>
              </View>
              <Text style={[styles.entryDate, { color: colors.textTertiary }]}>
                {format(parseISO(entry.date), 'MMM d')}
              </Text>
            </View>
          ))
        )}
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
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionCard: {
    width: '48%',
    flexGrow: 1,
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: 'Outfit_600SemiBold',
    marginTop: 12,
    marginBottom: 4,
  },
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  entryDot: {
    width: 4,
    height: 32,
    borderRadius: 2,
  },
  entryContent: {
    flex: 1,
    gap: 2,
  },
  entryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  entryTitle: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
  },
  entrySubtitle: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
    marginLeft: 20,
  },
  entryDate: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
  },
  seedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    marginTop: 4,
  },
  seedButtonText: {
    fontSize: 15,
    fontFamily: 'Outfit_600SemiBold',
  },
  seedProgressText: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
    marginTop: 2,
  },
});
