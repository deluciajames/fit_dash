import { View, Text, StyleSheet, useColorScheme, Platform, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';
import { MiniChart } from '@/components/MiniChart';
import * as analysis from '@/lib/analysis';
import { format, parseISO } from 'date-fns';

export default function ExerciseDetailScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { workouts } = useFitness();

  const topInset = Platform.OS === 'web' ? 67 : insets.top;

  const progression = useMemo(
    () => analysis.exerciseProgression(workouts, name || ''),
    [workouts, name],
  );

  const bestE1rm = progression.length > 0 ? Math.max(...progression.map(p => p.e1rm)) : 0;
  const bestWeight = progression.length > 0 ? Math.max(...progression.map(p => p.maxWeight)) : 0;
  const totalSessions = progression.length;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>{name}</Text>
        <View style={styles.headerBtn} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statsRow}>
          <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.statValue, { color: colors.text }]}>{totalSessions}</Text>
            <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Sessions</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.statValue, { color: colors.text }]}>{bestWeight}</Text>
            <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Best Weight</Text>
          </View>
          <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{bestE1rm}</Text>
            <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Est. 1RM</Text>
          </View>
        </View>

        {progression.length > 2 ? (
          <>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Weight Progression</Text>
              <View style={styles.chartWrap}>
                <MiniChart data={progression.map(p => p.maxWeight)} color={colors.workout} height={100} width={300} />
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Estimated 1RM</Text>
              <View style={styles.chartWrap}>
                <MiniChart data={progression.map(p => p.e1rm)} color={colors.primary} height={100} width={300} />
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Total Volume</Text>
              <View style={styles.chartWrap}>
                <MiniChart data={progression.map(p => p.totalVolume)} color={colors.accent} height={100} width={300} />
              </View>
            </View>
          </>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Session History</Text>
          {progression.slice().reverse().map((p, i) => (
            <View key={i} style={[styles.historyRow, { borderBottomColor: colors.border }]}>
              <Text style={[styles.historyDate, { color: colors.textSecondary }]}>
                {format(parseISO(p.date), 'MMM d, yyyy')}
              </Text>
              <View style={styles.historyValues}>
                <Text style={[styles.historyVal, { color: colors.text }]}>{p.maxWeight} x {p.maxReps}</Text>
                <Text style={[styles.historyE1rm, { color: colors.primary }]}>E1RM: {p.e1rm}</Text>
              </View>
            </View>
          ))}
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
    flex: 1,
    textAlign: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 22,
    fontFamily: 'Outfit_700Bold',
  },
  statLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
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
  chartWrap: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 0.5,
  },
  historyDate: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
  },
  historyValues: {
    alignItems: 'flex-end',
    gap: 2,
  },
  historyVal: {
    fontSize: 14,
    fontFamily: 'Outfit_600SemiBold',
  },
  historyE1rm: {
    fontSize: 12,
    fontFamily: 'Outfit_500Medium',
  },
});
