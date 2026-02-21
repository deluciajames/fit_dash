import { View, Text, StyleSheet, useColorScheme, Platform, FlatList, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState, useCallback } from 'react';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';
import { TimelineItem } from '@/components/TimelineItem';
import { EmptyState } from '@/components/EmptyState';
import { SegmentedControl } from '@/components/FormInput';
import * as analysis from '@/lib/analysis';
import type { TimelineEvent, TimelineEventType } from '@/lib/types';
import { router } from 'expo-router';
import { format, parseISO } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';

export default function TimelineScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { workouts, nutrition, bodyMetrics, deleteWorkout, deleteNutrition, deleteBodyMetric } = useFitness();
  const [filter, setFilter] = useState('All');

  const topInset = Platform.OS === 'web' ? 67 : insets.top;

  const timeline = useMemo(
    () => analysis.buildTimeline(workouts, nutrition, bodyMetrics),
    [workouts, nutrition, bodyMetrics],
  );

  const filteredTimeline = useMemo(() => {
    if (filter === 'All') return timeline;
    const typeMap: Record<string, TimelineEventType> = {
      Workouts: 'workout',
      Nutrition: 'nutrition',
      Body: 'body',
    };
    return timeline.filter(e => e.type === typeMap[filter]);
  }, [timeline, filter]);

  const handleDelete = useCallback((event: TimelineEvent) => {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            if (event.type === 'workout') await deleteWorkout(event.id);
            else if (event.type === 'nutrition') await deleteNutrition(event.id);
            else if (event.type === 'body') await deleteBodyMetric(event.id);
          },
        },
      ],
    );
  }, [deleteWorkout, deleteNutrition, deleteBodyMetric]);

  const groupedByDate = useMemo(() => {
    const groups: { title: string; data: TimelineEvent[] }[] = [];
    let currentDate = '';

    for (const event of filteredTimeline) {
      if (event.date !== currentDate) {
        currentDate = event.date;
        groups.push({ title: event.date, data: [] });
      }
      groups[groups.length - 1].data.push(event);
    }

    return groups;
  }, [filteredTimeline]);

  const renderItem = useCallback(({ item }: { item: TimelineEvent }) => (
    <TimelineItem
      event={item}
      onLongPress={() => handleDelete(item)}
    />
  ), [handleDelete]);

  const keyExtractor = useCallback((item: TimelineEvent) => item.id, []);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topInset + 12 }]}>
        <Text style={[styles.title, { color: colors.text }]}>Timeline</Text>
        <Text style={[styles.count, { color: colors.textSecondary }]}>{filteredTimeline.length} entries</Text>
      </View>

      <View style={styles.filterWrap}>
        <SegmentedControl
          options={['All', 'Workouts', 'Nutrition', 'Body']}
          selected={filter}
          onSelect={setFilter}
        />
      </View>

      <FlatList
        data={filteredTimeline}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={[styles.listContent, { paddingBottom: Platform.OS === 'web' ? 84 : 100 }]}
        scrollEnabled={!!filteredTimeline.length}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="time-outline"
            title="No entries yet"
            message="Your fitness data will appear here as a unified timeline once you start logging."
            actionLabel="Start Tracking"
            onAction={() => router.push('/log-workout')}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Outfit_700Bold',
    letterSpacing: -0.5,
  },
  count: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
    marginBottom: 4,
  },
  filterWrap: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  listContent: {
    paddingTop: 4,
  },
});
