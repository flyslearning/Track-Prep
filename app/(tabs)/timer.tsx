import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StyleSheet, Text, View, Pressable, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, FadeInDown, Easing } from 'react-native-reanimated';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, StudySession } from '@/lib/storage';

type TimerMode = 'study' | 'short_break' | 'long_break';

const END_KEY = 'timer_end_ts';

/* ✅ REQUIRED — prevents runtime notification errors */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function TimerScreen() {
  const insets = useSafeAreaInsets();
  const { settings, saveSession, updateStreak } = useApp();

  const [mode, setMode] = useState<TimerMode>('study');
  const [timeLeft, setTimeLeft] = useState(settings.studyDuration * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [cycle, setCycle] = useState(1);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const progress = useSharedValue(0);

  const totalTime =
    mode === 'study'
      ? settings.studyDuration * 60
      : mode === 'short_break'
      ? settings.shortBreakDuration * 60
      : settings.longBreakDuration * 60;

  useEffect(() => {
    Notifications.requestPermissionsAsync();
  }, []);

  useEffect(() => {
    if (!isRunning && startTimeRef.current === null) {
      const t =
        mode === 'study'
          ? settings.studyDuration * 60
          : mode === 'short_break'
          ? settings.shortBreakDuration * 60
          : settings.longBreakDuration * 60;
      setTimeLeft(t);
      progress.value = 0;
    }
  }, [settings, mode]);

  const completeSession = useCallback(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await AsyncStorage.removeItem(END_KEY);

    if (mode === 'study' && startTimeRef.current) {
      const durationMins = Math.round(totalTime / 60);
      const session: StudySession = {
        id: generateId(),
        topicId: null,
        syllabusId: null,
        startTime: new Date(startTimeRef.current).toISOString(),
        endTime: new Date().toISOString(),
        durationMinutes: durationMins,
        sessionType: 'study',
      };
      await saveSession(session);
      await updateStreak({ minutesStudied: durationMins, sessionsCompleted: 1 });
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    if (mode === 'study') {
      if (cycle >= settings.cyclesBeforeLongBreak) {
        setMode('long_break');
        setCycle(1);
      } else setMode('short_break');
    } else {
      if (mode === 'short_break') setCycle(c => c + 1);
      setMode('study');
    }

    setIsRunning(false);
    startTimeRef.current = null;
  }, [mode, cycle, settings, totalTime, saveSession, updateStreak]);

  /* restore after reopen */
  useEffect(() => {
    (async () => {
      const savedEnd = await AsyncStorage.getItem(END_KEY);
      if (!savedEnd) return;

      const remaining = Math.floor((Number(savedEnd) - Date.now()) / 1000);

      if (remaining <= 0) {
        completeSession();
      } else {
        startTimeRef.current = Date.now() - (totalTime - remaining) * 1000;
        setTimeLeft(remaining);
        setIsRunning(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!isRunning) return;

    intervalRef.current = setInterval(() => {
      if (!startTimeRef.current) return;

      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      const remaining = Math.max(totalTime - elapsed, 0);

      setTimeLeft(remaining);

      progress.value = withTiming(1 - remaining / totalTime, {
        duration: 500,
        easing: Easing.linear,
      });

      if (remaining <= 0) {
        clearInterval(intervalRef.current!);
        completeSession();
      }
    }, 1000);

    return () => intervalRef.current && clearInterval(intervalRef.current);
  }, [isRunning, totalTime, completeSession]);

  const toggleTimer = async () => {
    if (!isRunning && startTimeRef.current === null) {
      startTimeRef.current = Date.now();

      const end = Date.now() + totalTime * 1000;
      await AsyncStorage.setItem(END_KEY, String(end));

      /* ✅ FIXED trigger format */
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Focus Timer Done',
          body: 'Session completed',
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: totalTime,
        },
      });
    }

    setIsRunning(v => !v);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const resetTimer = async () => {
    setIsRunning(false);
    startTimeRef.current = null;
    setTimeLeft(totalTime);
    progress.value = withTiming(0, { duration: 300 });
    await Notifications.cancelAllScheduledNotificationsAsync();
    await AsyncStorage.removeItem(END_KEY);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const switchMode = (m: TimerMode) => {
    if (!isRunning) setMode(m);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  const modeColors: Record<TimerMode, string[]> = {
    study: [Colors.gradient1, Colors.gradient2],
    short_break: [Colors.secondary, Colors.gradient5],
    long_break: [Colors.accent, '#FF9F43'],
  };

  const activeColor =
    mode === 'study'
      ? Colors.primary
      : mode === 'short_break'
      ? Colors.secondary
      : Colors.accent;

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <Animated.View entering={FadeInDown.springify()} style={styles.content}>
        <Text style={styles.title}>Focus Timer</Text>

        <View style={styles.modeRow}>
          {(['study', 'short_break', 'long_break'] as TimerMode[]).map(m => (
            <Pressable key={m} onPress={() => switchMode(m)} style={[styles.modeBtn, mode === m && { backgroundColor: activeColor + '20' }]}>
              <Text style={[styles.modeBtnText, mode === m && { color: activeColor, fontFamily: 'Inter_600SemiBold' }]}>
                {m === 'study' ? 'Study' : m === 'short_break' ? 'Break' : 'Long Break'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.timerWrap}>
          <View style={styles.timerOuter}>
            <LinearGradient colors={modeColors[mode]} style={styles.timerGlow} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
            <View style={styles.timerInnerBg}>
              <Text style={styles.timerText}>
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </Text>
              <Text style={styles.timerLabel}>
                {mode === 'study'
                  ? `Session ${cycle}/${settings.cyclesBeforeLongBreak}`
                  : mode === 'short_break'
                  ? 'Short Break'
                  : 'Long Break'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.progressBarWrap}>
          <View style={styles.progressBarBg}>
            <Animated.View style={[styles.progressBarFillWrap, progressStyle]}>
              <LinearGradient colors={modeColors[mode]} style={styles.progressBarFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
            </Animated.View>
          </View>
        </View>

        <View style={styles.controls}>
          <Pressable onPress={resetTimer} style={({ pressed }) => [styles.controlBtn, pressed && { opacity: 0.6 }]}>
            <Ionicons name="refresh" size={24} color={Colors.textSecondary} />
          </Pressable>

          <Pressable onPress={toggleTimer} style={({ pressed }) => [pressed && { transform: [{ scale: 0.93 }] }]}>
            <LinearGradient colors={modeColors[mode]} style={styles.playBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <Ionicons name={isRunning ? 'pause' : 'play'} size={32} color="#fff" />
            </LinearGradient>
          </Pressable>

          <Pressable onPress={() => { if (isRunning) completeSession(); }} style={({ pressed }) => [styles.controlBtn, pressed && { opacity: 0.6 }]}>
            <Ionicons name="play-skip-forward" size={24} color={Colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.settingsRow}>
          {[
            { label: 'Study', value: `${settings.studyDuration}m` },
            { label: 'Break', value: `${settings.shortBreakDuration}m` },
            { label: 'Long', value: `${settings.longBreakDuration}m` },
            { label: 'Cycles', value: `${settings.cyclesBeforeLongBreak}` },
          ].map((item, idx) => (
            <React.Fragment key={item.label}>
              {idx > 0 && <View style={styles.settingDivider} />}
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>{item.label}</Text>
                <Text style={styles.settingValue}>{item.value}</Text>
              </View>
            </React.Fragment>
          ))}
        </View>

      </Animated.View>
    </View>
  );
}

/* ✅ styles unchanged */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: 20 },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.text, alignSelf: 'flex-start', marginTop: 12, marginBottom: 24 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 40, backgroundColor: Colors.surface, borderRadius: 16, padding: 4 },
  modeBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  modeBtnText: { fontSize: 13, fontFamily: 'Inter_500Medium', color: Colors.textTertiary },
  timerWrap: { alignItems: 'center', justifyContent: 'center', marginBottom: 32 },
  timerOuter: { width: 220, height: 220, borderRadius: 110, alignItems: 'center', justifyContent: 'center', padding: 6 },
  timerGlow: { position: 'absolute', width: 220, height: 220, borderRadius: 110, opacity: 0.15 },
  timerInnerBg: { width: 208, height: 208, borderRadius: 104, backgroundColor: Colors.backgroundCard, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.border },
  timerText: { fontSize: 48, fontFamily: 'Inter_700Bold', color: Colors.text },
  timerLabel: { fontSize: 13, fontFamily: 'Inter_500Medium', color: Colors.textSecondary, marginTop: 4 },
  progressBarWrap: { width: '80%', marginBottom: 40 },
  progressBarBg: { height: 5, backgroundColor: Colors.surfaceTertiary, borderRadius: 3, overflow: 'hidden' },
  progressBarFillWrap: { height: 5 },
  progressBarFill: { height: 5, borderRadius: 3, flex: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 28, marginBottom: 40 },
  controlBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  playBtn: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  settingsRow: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 18, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  settingItem: { flex: 1, alignItems: 'center' },
  settingLabel: { fontSize: 11, fontFamily: 'Inter_400Regular', color: Colors.textTertiary },
  settingValue: { fontSize: 17, fontFamily: 'Inter_700Bold', color: Colors.text, marginTop: 2 },
  settingDivider: { width: 1, height: 28, backgroundColor: Colors.border },
});
