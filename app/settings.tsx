import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, Platform, Alert, Share, Switch, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons, Feather } from '@expo/vector-icons';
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

  const [notifications, setNotifications] = useState(settings.notificationsEnabled ?? true);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled ?? true);
  const [hapticsEnabled, setHapticsEnabled] = useState(settings.hapticsEnabled ?? true);

  const handleSave = async () => {
    try {
      await saveSettings({
        studyDuration, 
        shortBreakDuration: shortBreak, 
        longBreakDuration: longBreak,
        cyclesBeforeLongBreak: cycles, 
        dailyGoalMinutes: dailyGoal,
        notificationsEnabled: notifications,
        soundEnabled: soundEnabled,
        hapticsEnabled: hapticsEnabled,
      });
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e) {
      Alert.alert("Error", "Failed to save settings");
    }
  };

  const handleFeedback = () => {
    const email = 'support@flyslearning.com';
    const subject = 'TrackPrep Feedback';
    const body = 'Hello Team,\n\nI have some feedback regarding TrackPrep:';
    Linking.openURL(`mailto:${email}?subject=${subject}&body=${body}`);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `I'm using TrackPrep to ace my exams! My daily goal is ${dailyGoal} minutes. Join me on TrackPrep By Flys Learning!`,
      });
    } catch (error) {
      console.log(error);
    }
  };

  const handleClearData = () => {
    const doClear = async () => {
      await AsyncStorage.clear();
      await refresh();
      if (hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      router.back();
    };
    if (Platform.OS === 'web') {
      if (confirm('This will delete ALL your data?')) doClear();
    } else {
      Alert.alert('Clear All Data', 'This will delete EVERYTHING. This cannot be undone.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear Everything', style: 'destructive', onPress: doClear },
      ]);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 20 : insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 42 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* General Preferences */}
        <Animated.View entering={FadeInDown.delay(50).springify()}>
          <Text style={styles.sectionTitle}>General Preferences</Text>
          <View style={styles.card}>
            <View style={styles.settingRow}>
               <Text style={styles.settingLabel}>App Notifications</Text>
               <Switch 
                value={notifications} 
                onValueChange={setNotifications}
                trackColor={{ false: Colors.border, true: Colors.primary + '80' }}
                thumbColor={notifications ? Colors.primary : '#f4f3f4'}
               />
            </View>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
               <Text style={styles.settingLabel}>Timer Sounds</Text>
               <Switch 
                value={soundEnabled} 
                onValueChange={setSoundEnabled}
                trackColor={{ false: Colors.border, true: Colors.primary + '80' }}
                thumbColor={soundEnabled ? Colors.primary : '#f4f3f4'}
               />
            </View>
            <View style={styles.divider} />
            <View style={styles.settingRow}>
               <Text style={styles.settingLabel}>Haptic Feedback</Text>
               <Switch 
                value={hapticsEnabled} 
                onValueChange={setHapticsEnabled}
                trackColor={{ false: Colors.border, true: Colors.primary + '80' }}
                thumbColor={hapticsEnabled ? Colors.primary : '#f4f3f4'}
               />
            </View>
          </View>
        </Animated.View>

        {/* Timer Configuration */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <Text style={styles.sectionTitle}>Timer Configuration</Text>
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

        {/* Daily Goal */}
        <Animated.View entering={FadeInDown.delay(150).springify()}>
          <Text style={styles.sectionTitle}>Daily Goal</Text>
          <View style={styles.card}>
            <SettingRow label="Goal Minutes" value={dailyGoal} onIncrease={() => setDailyGoal(v => Math.min(480, v + 15))} onDecrease={() => setDailyGoal(v => Math.max(15, v - 15))} />
          </View>
        </Animated.View>

        {/* Support Section */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Text style={styles.sectionTitle}>Support & Community</Text>
          <View style={styles.card}>
            <Pressable onPress={handleShare} style={styles.settingRow}>
               <Text style={styles.settingLabel}>Invite Friends</Text>
               <Ionicons name="share-outline" size={20} color={Colors.textTertiary} />
            </Pressable>
            <View style={styles.divider} />
            <Pressable onPress={handleFeedback} style={styles.settingRow}>
               <Text style={styles.settingLabel}>Contact Support</Text>
               <Ionicons name="mail-outline" size={20} color={Colors.textTertiary} />
            </Pressable>
          </View>
        </Animated.View>

        {/* Save Button */}
        <Animated.View entering={FadeInDown.delay(250).springify()}>
          <Pressable onPress={handleSave} style={styles.applyBtnContainer}>
            <LinearGradient colors={[Colors.primary, '#6C5CE7']} style={styles.saveBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Ionicons name="checkmark-circle" size={20} color="#fff" />
              <Text style={styles.saveBtnText}>Apply Settings</Text>
            </LinearGradient>
          </Pressable>
        </Animated.View>

        {/* Danger Zone */}
        <Animated.View entering={FadeInDown.delay(300).springify()}>
          <Text style={styles.sectionTitle}>Danger Zone</Text>
          <Pressable onPress={handleClearData} style={({ pressed }) => [styles.dangerBtn, pressed && { opacity: 0.7 }]}>
            <Ionicons name="trash-outline" size={20} color={Colors.danger} />
            <Text style={styles.dangerBtnText}>Reset All App Data</Text>
          </Pressable>
        </Animated.View>

        {/* --- BRANDING FOOTER (अन्दर आ गया) --- */}
        <View style={styles.brandingFooter}>
            <View style={styles.brandingLine} />
            <Text style={styles.brandingMain}>TrackPrep</Text>
            <Text style={styles.brandingSub}>BY FLYS LEARNING</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, justifyContent: 'space-between' },
  backBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  headerTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', color: Colors.text },
  scrollContent: { paddingHorizontal: 20 },
  sectionTitle: { fontSize: 12, fontFamily: 'Inter_700Bold', color: Colors.textTertiary, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 10, marginTop: 25, marginLeft: 4 },
  card: { backgroundColor: Colors.surface, borderRadius: 20, padding: 4, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  settingLabel: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.text, flex: 1 },
  settingControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.surfaceTertiary, alignItems: 'center', justifyContent: 'center' },
  settingValue: { fontSize: 17, fontFamily: 'Inter_700Bold', color: Colors.primary, minWidth: 35, textAlign: 'center' },
  divider: { height: 1, backgroundColor: Colors.border, marginHorizontal: 16 },
  applyBtnContainer: { borderRadius: 16, overflow: 'hidden', marginTop: 20 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16 },
  saveBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#fff' },
  dangerBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Colors.danger + '10', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: Colors.danger + '20' },
  dangerBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.danger },
  
  // Branding Footer Styles
  brandingFooter: { marginTop: 40, alignItems: 'center', paddingVertical: 20 },
  brandingLine: { width: 40, height: 3, backgroundColor: Colors.primary, borderRadius: 10, marginBottom: 10, opacity: 0.5 },
  brandingMain: { fontSize: 18, fontFamily: 'Inter_900Black', color: Colors.text, letterSpacing: 1 },
  brandingSub: { fontSize: 10, fontFamily: 'Inter_700Bold', color: Colors.textTertiary, letterSpacing: 3, marginTop: 4, textTransform: 'uppercase' },
});