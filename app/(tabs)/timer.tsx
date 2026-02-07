import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StyleSheet, Text, View, Pressable, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, FadeInDown } from 'react-native-reanimated';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, StudySession } from '@/lib/storage';

type TimerMode = 'study' | 'short_break' | 'long_break';

export default function TimerScreen() {
  const insets = useSafeAreaInsets();
  const { settings, saveSession, updateStreak } = useApp();
  const [mode, setMode] = useState<TimerMode>('study');
  const [timeLeft, setTimeLeft] = useState(settings.studyDuration * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [cycle, setCycle] = useState(1);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<string | null>(null);
  const progress = useSharedValue(0);

  const totalTime = mode === 'study' ? settings.studyDuration * 60 :
    mode === 'short_break' ? settings.shortBreakDuration * 60 : settings.longBreakDuration * 60;

  useEffect(() => {
    if (!isRunning) {
      const t = mode === 'study' ? settings.studyDuration * 60 :
        mode === 'short_break' ? settings.shortBreakDuration * 60 : settings.longBreakDuration * 60;
      setTimeLeft(t);
      progress.value = 0;
    }
  }, [settings, mode]);

  const completeSession = useCallback(async () => {
    if (mode === 'study' && startTimeRef.current) {
      const durationMins = Math.round(totalTime / 60);
      const session: StudySession = {
        id: generateId(),
        topicId: null,
        syllabusId: null,
        startTime: startTimeRef.current,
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
      } else {
        setMode('short_break');
      }
    } else {
      if (mode === 'short_break') setCycle(c => c + 1);
      setMode('study');
    }
    setIsRunning(false);
    startTimeRef.current = null;
  }, [mode, cycle, settings, totalTime, saveSession, updateStreak]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current!);
            completeSession();
            return 0;
          }
          const newVal = prev - 1;
          progress.value = withTiming(1 - newVal / totalTime, { duration: 900 });
          return newVal;
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, totalTime, completeSession]);

  const toggleTimer = () => {
    if (!isRunning) {
      if (!startTimeRef.current) startTimeRef.current = new Date().toISOString();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    startTimeRef.current = null;
    setTimeLeft(totalTime);
    progress.value = withTiming(0, { duration: 300 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const switchMode = (m: TimerMode) => {
    if (isRunning) return;
    setMode(m);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 360}deg` }],
  }));

  const modeColor = mode === 'study' ? Colors.primary : mode === 'short_break' ? Colors.success : Colors.accent;

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <Animated.View entering={FadeInDown.springify()} style={styles.content}>
        <Text style={styles.title}>Focus Timer</Text>

        <View style={styles.modeRow}>
          {(['study', 'short_break', 'long_break'] as TimerMode[]).map(m => (
            <Pressable
              key={m}
              onPress={() => switchMode(m)}
              style={[styles.modeBtn, mode === m && { backgroundColor: modeColor + '15' }]}
            >
              <Text style={[styles.modeBtnText, mode === m && { color: modeColor, fontFamily: 'Inter_600SemiBold' }]}>
                {m === 'study' ? 'Study' : m === 'short_break' ? 'Break' : 'Long Break'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.timerWrap}>
          <View style={[styles.timerRing, { borderColor: modeColor + '20' }]}>
            <Animated.View style={[styles.timerIndicator, ringStyle]}>
              <View style={[styles.indicatorDot, { backgroundColor: modeColor }]} />
            </Animated.View>
            <View style={styles.timerInner}>
              <Text style={[styles.timerText, { color: modeColor }]}>
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </Text>
              <Text style={styles.timerLabel}>
                {mode === 'study' ? `Session ${cycle}/${settings.cyclesBeforeLongBreak}` : mode === 'short_break' ? 'Short Break' : 'Long Break'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.controls}>
          <Pressable onPress={resetTimer} style={[styles.controlBtn, { backgroundColor: Colors.surfaceSecondary }]}>
            <Ionicons name="refresh" size={24} color={Colors.textSecondary} />
          </Pressable>
          <Pressable onPress={toggleTimer} style={[styles.playBtn, { backgroundColor: modeColor }]}>
            <Ionicons name={isRunning ? 'pause' : 'play'} size={32} color="#fff" />
          </Pressable>
          <Pressable onPress={() => { if (isRunning) completeSession(); }} style={[styles.controlBtn, { backgroundColor: Colors.surfaceSecondary }]}>
            <Ionicons name="play-skip-forward" size={24} color={Colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.settingsRow}>
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Study</Text>
            <Text style={styles.settingValue}>{settings.studyDuration}m</Text>
          </View>
          <View style={styles.settingDivider} />
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Break</Text>
            <Text style={styles.settingValue}>{settings.shortBreakDuration}m</Text>
          </View>
          <View style={styles.settingDivider} />
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Long</Text>
            <Text style={styles.settingValue}>{settings.longBreakDuration}m</Text>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { flex: 1, alignItems: 'center', paddingHorizontal: 20 },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.text, alignSelf: 'flex-start', marginTop: 12, marginBottom: 24 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 40 },
  modeBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  modeBtnText: { fontSize: 14, fontFamily: 'Inter_500Medium', color: Colors.textSecondary },
  timerWrap: { alignItems: 'center', justifyContent: 'center', marginBottom: 48 },
  timerRing: { width: 240, height: 240, borderRadius: 120, borderWidth: 6, alignItems: 'center', justifyContent: 'center' },
  timerIndicator: { position: 'absolute', width: 240, height: 240, alignItems: 'center' },
  indicatorDot: { width: 14, height: 14, borderRadius: 7, marginTop: -4 },
  timerInner: { alignItems: 'center' },
  timerText: { fontSize: 48, fontFamily: 'Inter_700Bold' },
  timerLabel: { fontSize: 13, fontFamily: 'Inter_500Medium', color: Colors.textSecondary, marginTop: 4 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 24, marginBottom: 48 },
  controlBtn: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  playBtn: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  settingsRow: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: 16, padding: 16, alignItems: 'center' },
  settingItem: { flex: 1, alignItems: 'center' },
  settingLabel: { fontSize: 12, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
  settingValue: { fontSize: 18, fontFamily: 'Inter_700Bold', color: Colors.text, marginTop: 2 },
  settingDivider: { width: 1, height: 30, backgroundColor: Colors.borderLight },
});
