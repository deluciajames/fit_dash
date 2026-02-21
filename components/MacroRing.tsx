import { View, Text, StyleSheet, useColorScheme } from 'react-native';
import { useThemeColors } from '@/constants/colors';
import Svg, { Circle } from 'react-native-svg';

interface MacroRingProps {
  protein: number;
  carbs: number;
  fats: number;
  calories: number;
  size?: number;
}

export function MacroRing({ protein, carbs, fats, calories, size = 120 }: MacroRingProps) {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);

  const total = protein * 4 + carbs * 4 + fats * 9;
  const proteinPct = total > 0 ? (protein * 4) / total : 0;
  const carbsPct = total > 0 ? (carbs * 4) / total : 0;
  const fatsPct = total > 0 ? (fats * 9) / total : 0;

  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  const proteinDash = circumference * proteinPct;
  const carbsDash = circumference * carbsPct;
  const fatsDash = circumference * fatsPct;

  const proteinOffset = 0;
  const carbsOffset = -proteinDash;
  const fatsOffset = -(proteinDash + carbsDash);

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={colors.surfaceElevated}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {total > 0 ? (
          <>
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={colors.protein}
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={`${proteinDash} ${circumference - proteinDash}`}
              strokeDashoffset={proteinOffset}
              strokeLinecap="round"
              rotation="-90"
              origin={`${center},${center}`}
            />
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={colors.carbs}
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={`${carbsDash} ${circumference - carbsDash}`}
              strokeDashoffset={carbsOffset}
              strokeLinecap="round"
              rotation="-90"
              origin={`${center},${center}`}
            />
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={colors.fats}
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={`${fatsDash} ${circumference - fatsDash}`}
              strokeDashoffset={fatsOffset}
              strokeLinecap="round"
              rotation="-90"
              origin={`${center},${center}`}
            />
          </>
        ) : null}
      </Svg>
      <View style={[styles.center, { width: size, height: size }]}>
        <Text style={[styles.calories, { color: colors.text }]}>{calories}</Text>
        <Text style={[styles.calLabel, { color: colors.textTertiary }]}>cal</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calories: {
    fontSize: 22,
    fontFamily: 'Outfit_700Bold',
  },
  calLabel: {
    fontSize: 11,
    fontFamily: 'Outfit_400Regular',
    marginTop: -2,
  },
});
