import { View, Text, StyleSheet, useColorScheme, TextInput, Pressable, FlatList, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useThemeColors } from '@/constants/colors';
import { useFitness } from '@/context/FitnessContext';

export default function SupplementPlanScreen() {
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);
  const insets = useSafeAreaInsets();
  const { supplementPlans, addSupplementPlan, deleteSupplementPlan } = useFitness();
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');

  const handleAdd = async () => {
    if (!name.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await addSupplementPlan({
      id: Crypto.randomUUID(),
      userId: '',
      name: name.trim(),
      dosage: dosage.trim() || null,
      active: true,
    });
    setName('');
    setDosage('');
  };

  const handleDelete = async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await deleteSupplementPlan(id);
  };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={28} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Supplement Plan</Text>
        <View style={{ width: 28 }} />
      </View>

      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Define the supplements you take regularly. They'll appear as quick check-offs on your Today page.
      </Text>

      <FlatList
        data={supplementPlans}
        keyExtractor={(item) => item.id}
        scrollEnabled={!!supplementPlans.length}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={[styles.planItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.planInfo}>
              <Ionicons name="medical" size={20} color={colors.primary} />
              <View style={styles.planText}>
                <Text style={[styles.planName, { color: colors.text }]}>{item.name}</Text>
                {item.dosage ? (
                  <Text style={[styles.planDosage, { color: colors.textSecondary }]}>{item.dosage}</Text>
                ) : null}
              </View>
            </View>
            <Pressable onPress={() => handleDelete(item.id)} hitSlop={8}>
              <Ionicons name="trash-outline" size={20} color={colors.danger} />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="medical-outline" size={40} color={colors.textTertiary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No supplements yet</Text>
          </View>
        }
      />

      <View style={[styles.addSection, { backgroundColor: colors.surface, borderColor: colors.border, paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 12 }]}>
        <View style={styles.inputRow}>
          <TextInput
            style={[styles.input, styles.inputName, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
            placeholder="Supplement name"
            placeholderTextColor={colors.textTertiary}
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={[styles.input, styles.inputDosage, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
            placeholder="Dosage"
            placeholderTextColor={colors.textTertiary}
            value={dosage}
            onChangeText={setDosage}
          />
        </View>
        <Pressable
          style={[styles.addBtn, { backgroundColor: name.trim() ? colors.primary : colors.border }]}
          onPress={handleAdd}
          disabled={!name.trim()}
        >
          <Ionicons name="add" size={20} color={name.trim() ? '#fff' : colors.textTertiary} />
          <Text style={[styles.addBtnText, { color: name.trim() ? '#fff' : colors.textTertiary }]}>Add Supplement</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 20, fontFamily: 'Outfit_700Bold' },
  subtitle: { fontSize: 14, fontFamily: 'Outfit_400Regular', paddingHorizontal: 20, marginBottom: 16, lineHeight: 20 },
  list: { paddingHorizontal: 20 },
  planItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 8 },
  planInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  planText: { marginLeft: 12, flex: 1 },
  planName: { fontSize: 16, fontFamily: 'Outfit_600SemiBold' },
  planDosage: { fontSize: 13, fontFamily: 'Outfit_400Regular', marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 15, fontFamily: 'Outfit_500Medium', marginTop: 12 },
  addSection: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 16 },
  inputRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: 'Outfit_400Regular' },
  inputName: { flex: 2 },
  inputDosage: { flex: 1 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 10, paddingVertical: 14, gap: 6 },
  addBtnText: { fontSize: 15, fontFamily: 'Outfit_600SemiBold' },
});
