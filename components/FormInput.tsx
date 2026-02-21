import { View, Text, TextInput, StyleSheet, useColorScheme, Pressable } from 'react-native';
import { useThemeColors } from '@/constants/colors';

interface FormInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad';
  suffix?: string;
}

export function FormInput({ label, value, onChangeText, placeholder, keyboardType = 'default', suffix }: FormInputProps) {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <View style={[styles.inputWrap, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
        <TextInput
          style={[styles.input, { color: colors.text }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          keyboardType={keyboardType}
        />
        {suffix ? <Text style={[styles.suffix, { color: colors.textTertiary }]}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

interface SegmentedControlProps {
  options: string[];
  selected: string;
  onSelect: (option: string) => void;
}

export function SegmentedControl({ options, selected, onSelect }: SegmentedControlProps) {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);

  return (
    <View style={[styles.segmentContainer, { backgroundColor: colors.surfaceElevated }]}>
      {options.map(option => {
        const isSelected = option === selected;
        return (
          <Pressable
            key={option}
            onPress={() => onSelect(option)}
            style={[
              styles.segment,
              isSelected && { backgroundColor: colors.primary },
            ]}
          >
            <Text style={[
              styles.segmentText,
              { color: isSelected ? '#fff' : colors.textSecondary },
            ]}>
              {option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontFamily: 'Outfit_500Medium',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Outfit_500Medium',
    paddingVertical: 12,
  },
  suffix: {
    fontSize: 14,
    fontFamily: 'Outfit_400Regular',
    marginLeft: 4,
  },
  segmentContainer: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
  },
  segment: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 13,
    fontFamily: 'Outfit_600SemiBold',
  },
});
