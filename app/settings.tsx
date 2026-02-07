import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, TextInput, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';

function SettingRow({ label, value, onIncrease, onDecrease }: { label: string; value: number; onIncrease: () => void; onDecrease: () => void }) {
  return (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      <View style={styles.settingControls}>
        <Pressable onPress={onDecrease} style={({ pressed }) => [styles.stepBtn, pressed && { opacity: 0.6 }]}>
          <Ionicons name="remove" size={18} color={Colors.text} />
        </Pressable>
        <Text style={styles.settingValue}>{value}</Text>
        <Pressable onPress={onIncrease} style={({ pressed }) => [styles.stepBtn, pressed && { opacity: 0.6 }]}>
          <Ionicons name="add" size={18} color={Colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { settings, saveSettings, refresh } = useApp();
  const [studyDuration, setStudyDuration] = useState(settings.studyDuration);
  const [shortBreak, setShortBreak] = useState(settings.shortBreakDuration);
  const [longBreak, setLongBreak] = useState(settings.longBreakDuration);
  const [cycles, setCycles] = useState(settings.cyclesBeforeLongBreak);
  const [dailyGoal, setDailyGoal] = useState(settings.dailyGoalMinutes);

  const handleSave = async () => {
    await saveSettings({
      studyDuration, shortBreakDuration: shortBreak, longBreakDuration: longBreak,
      cyclesBeforeLongBreak: cycles, dailyGoalMinutes: dailyGoal,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  const handleClearData = () => {
    const doClear = async () => {
      await AsyncStorage.clear();
      await refresh();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      router.back();
    };
    if (Platform.OS === 'web') {
      if (confirm('This will delete ALL your data. This action cannot be undone.')) doClear();
    } else {
      Alert.alert('Clear All Data', 'This will delete ALL your data. This cannot be undone.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear Everything', style: 'destructive', onPress: doClear },
      ]);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Animated.View entering={FadeInDown.delay(0).springify()}>
          <Text style={styles.sectionTitle}>Timer Settings</Text>
          <View style={styles.card}>
            <SettingRow label="Study Duration (min)" value={studyDuration} onIncrease={() => setStudyDuration(v => Math.min(120, v + 5))} onDecrease={() => setStudyDuration(v => Math.max(5, v - 5))} />
            <View style={styles.divider} />
            <SettingRow label="Short Break (min)" value={shortBreak} onIncrease={() => setShortBreak(v => Math.min(30, v + 1))} onDecrease={() => setShortBreak(v => Math.max(1, v - 1))} />
            <View style={styles.divider} />
            <SettingRow label="Long Break (min)" value={longBreak} onIncrease={() => setLongBreak(v => Math.min(60, v + 5))} onDecrease={() => setLongBreak(v => Math.max(5, v - 5))} />
            <View style={styles.divider} />
            <SettingRow label="Cycles before Long Break" value={cycles} onIncrease={() => setCycles(v => Math.min(10, v + 1))} onDecrease={() => setCycles(v => Math.max(1, v - 1))} />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <Text style={styles.sectionTitle}>Daily Goal</Text>
          <View style={styles.card}>
            <SettingRow label="Daily Goal (min)" value={dailyGoal} onIncrease={() => setDailyGoal(v => Math.min(480, v + 15))} onDecrease={() => setDailyGoal(v => Math.max(15, v - 15))} />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Pressable onPress={handleSave} style={{ borderRadius: 16, overflow: 'hidden', marginTop: 8 }}>
            <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={styles.saveBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Ionicons name="checkmark" size={20} color="#fff" />
              <Text style={styles.saveBtnText}>Save Settings</Text>
            </LinearGradient>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).springify()}>
          <Text style={styles.sectionTitle}>Data</Text>
          <Pressable onPress={handleClearData} style={({ pressed }) => [styles.dangerBtn, pressed && { opacity: 0.7 }]}>
            <Ionicons name="trash-outline" size={20} color={Colors.danger} />
            <Text style={styles.dangerBtnText}>Clear All Data</Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(400).springify()} style={styles.aboutSection}>
          <Text style={styles.aboutTitle}>TrackPrep</Text>
          <Text style={styles.aboutText}>Study Planner, Pomodoro & Syllabus Tracker</Text>
          <Text style={styles.aboutVersion}>v1.0.0</Text>
        </Animated.View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text, textAlign: 'center' },
  scrollContent: { paddingHorizontal: 20 },
  sectionTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.textSecondary, textTransform: 'uppercase' as const, letterSpacing: 1, marginBottom: 10, marginTop: 24 },
  card: { backgroundColor: Colors.surface, borderRadius: 18, padding: 4, borderWidth: 1, borderColor: Colors.border },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  settingLabel: { fontSize: 15, fontFamily: 'Inter_500Medium', color: Colors.text, flex: 1 },
  settingControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: Colors.surfaceTertiary, alignItems: 'center', justifyContent: 'center' },
  settingValue: { fontSize: 18, fontFamily: 'Inter_700Bold', color: Colors.primary, minWidth: 36, textAlign: 'center' },
  divider: { height: 1, backgroundColor: Colors.border, marginHorizontal: 16 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16, borderRadius: 16 },
  saveBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#fff' },
  dangerBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Colors.dangerLight, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.danger + '30' },
  dangerBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.danger },
  aboutSection: { alignItems: 'center', marginTop: 40 },
  aboutTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  aboutText: { fontSize: 13, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, marginTop: 4 },
  aboutVersion: { fontSize: 12, fontFamily: 'Inter_400Regular', color: Colors.textTertiary, marginTop: 4 },
});
