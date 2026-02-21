import { View, Text, StyleSheet, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '@/constants/colors';

interface StatCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  subValue?: string;
  color: string;
  bgColor: string;
}

export function StatCard({ icon, label, value, subValue, color, bgColor }: StatCardProps) {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: bgColor }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={[styles.label, { color: colors.textSecondary }]} numberOfLines={1}>{label}</Text>
      <Text style={[styles.value, { color: colors.text }]} numberOfLines={1}>{value}</Text>
      {subValue ? <Text style={[styles.sub, { color: colors.textTertiary }]} numberOfLines={1}>{subValue}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
    minWidth: 100,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  label: {
    fontSize: 12,
    fontFamily: 'Outfit_400Regular',
  },
  value: {
    fontSize: 20,
    fontFamily: 'Outfit_700Bold',
    letterSpacing: -0.5,
  },
  sub: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
  },
});
