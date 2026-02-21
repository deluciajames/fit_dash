import { View, Text, Pressable, StyleSheet, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '@/constants/colors';
import { format, parseISO } from 'date-fns';
import type { TimelineEvent } from '@/lib/types';
import { SOURCE_LABELS } from '@/lib/types';
import * as Haptics from 'expo-haptics';

const TYPE_CONFIG = {
  workout: { icon: 'barbell' as const, label: 'Workout' },
  nutrition: { icon: 'nutrition' as const, label: 'Nutrition' },
  body: { icon: 'body' as const, label: 'Body' },
  subjective: { icon: 'happy' as const, label: 'Check-in' },
};

interface TimelineItemProps {
  event: TimelineEvent;
  onPress?: () => void;
  onLongPress?: () => void;
}

export function TimelineItem({ event, onPress, onLongPress }: TimelineItemProps) {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const config = TYPE_CONFIG[event.type];

  const typeColor = event.type === 'workout' ? colors.workout
    : event.type === 'nutrition' ? colors.nutrition
    : event.type === 'body' ? colors.body
    : colors.info;

  const typeBg = event.type === 'workout' ? colors.workoutMuted
    : event.type === 'nutrition' ? colors.nutritionMuted
    : event.type === 'body' ? colors.bodyMuted
    : colors.infoMuted;

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onLongPress?.();
  };

  return (
    <Pressable
      onPress={onPress}
      onLongPress={handleLongPress}
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: typeBg }]}>
        <Ionicons name={config.icon} size={18} color={typeColor} />
      </View>
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={[styles.type, { color: typeColor }]}>{config.label}</Text>
          <Text style={[styles.date, { color: colors.textTertiary }]}>
            {format(parseISO(event.date), 'MMM d')}
          </Text>
        </View>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{event.title}</Text>
        <View style={styles.bottomRow}>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>{event.subtitle}</Text>
          {event.source !== 'manual' ? (
            <View style={[styles.sourceBadge, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={[styles.sourceText, { color: colors.textTertiary }]}>{SOURCE_LABELS[event.source]}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 14,
    marginHorizontal: 20,
    marginBottom: 8,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    alignItems: 'flex-start',
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  content: {
    flex: 1,
    gap: 3,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  type: {
    fontSize: 11,
    fontFamily: 'Outfit_600SemiBold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  date: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
  },
  title: {
    fontSize: 15,
    fontFamily: 'Outfit_600SemiBold',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'Outfit_400Regular',
    flex: 1,
  },
  sourceBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  sourceText: {
    fontSize: 10,
    fontFamily: 'Outfit_500Medium',
  },
});
