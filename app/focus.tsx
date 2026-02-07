import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StyleSheet, Text, View, Pressable, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, FadeIn, FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, StudySession } from '@/lib/storage';

export default function FocusScreen() {
  const insets = useSafeAreaInsets();
  const { settings, saveSession, updateStreak } = useApp();
  const [timeLeft, setTimeLeft] = useState(settings.studyDuration * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completed, setCompleted] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<string | null>(null);
  const totalTime = settings.studyDuration * 60;
  const progress = useSharedValue(0);

  const completeSession = useCallback(async () => {
    setIsRunning(false);
    setCompleted(true);
    if (startTimeRef.current) {
      const durationMins = Math.round(totalTime / 60);
      const session: StudySession = {
        id: generateId(), topicId: null, syllabusId: null,
        startTime: startTimeRef.current, endTime: new Date().toISOString(),
        durationMinutes: durationMins, sessionType: 'study',
      };
      await saveSession(session);
      await updateStreak({ minutesStudied: durationMins, sessionsCompleted: 1 });
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [totalTime, saveSession, updateStreak]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) { clearInterval(intervalRef.current!); completeSession(); return 0; }
          const newVal = prev - 1;
          progress.value = withTiming(1 - newVal / totalTime, { duration: 900 });
          return newVal;
        });
      }, 1000);
    } else if (intervalRef.current) { clearInterval(intervalRef.current); }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, totalTime, completeSession]);

  const toggleTimer = () => {
    if (completed) return;
    if (!isRunning && !startTimeRef.current) startTimeRef.current = new Date().toISOString();
    setIsRunning(!isRunning);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progressStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.topBar, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={22} color={Colors.textSecondary} />
        </Pressable>
      </View>

      {completed ? (
        <Animated.View entering={FadeInDown.springify()} style={styles.completeWrap}>
          <LinearGradient colors={[Colors.success + '30', Colors.success + '08']} style={styles.completeIconBg}>
            <Ionicons name="checkmark-circle" size={72} color={Colors.success} />
          </LinearGradient>
          <Text style={styles.completeTitle}>Focus Complete</Text>
          <Text style={styles.completeText}>{settings.studyDuration} minutes of focused work</Text>
          <Pressable onPress={() => router.back()}>
            <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={styles.doneBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={styles.doneBtnText}>Done</Text>
            </LinearGradient>
          </Pressable>
        </Animated.View>
      ) : (
        <Animated.View entering={FadeIn} style={styles.timerWrap}>
          <Text style={styles.focusLabel}>FOCUS MODE</Text>
          <View style={styles.timeDisplay}>
            <View style={styles.digitBox}><Text style={styles.digit}>{String(minutes).padStart(2, '0').charAt(0)}</Text></View>
            <View style={styles.digitBox}><Text style={styles.digit}>{String(minutes).padStart(2, '0').charAt(1)}</Text></View>
            <Text style={styles.colon}>:</Text>
            <View style={styles.digitBox}><Text style={styles.digit}>{String(seconds).padStart(2, '0').charAt(0)}</Text></View>
            <View style={styles.digitBox}><Text style={styles.digit}>{String(seconds).padStart(2, '0').charAt(1)}</Text></View>
          </View>

          <View style={styles.progressBarBg}>
            <Animated.View style={[styles.progressBarFillWrap, progressStyle]}>
              <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={styles.progressBarFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
            </Animated.View>
          </View>

          <Pressable onPress={toggleTimer} style={({ pressed }) => [pressed && { transform: [{ scale: 0.93 }] }]}>
            <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={styles.bigPlayBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <Ionicons name={isRunning ? 'pause' : 'play'} size={36} color="#fff" />
            </LinearGradient>
          </Pressable>
          <Text style={styles.hint}>{isRunning ? 'Stay focused...' : 'Tap to start'}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  topBar: { paddingHorizontal: 16, paddingBottom: 8 },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end' },
  timerWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  focusLabel: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: Colors.primary, letterSpacing: 3, marginBottom: 32 },
  timeDisplay: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 40 },
  digitBox: { width: 60, height: 80, borderRadius: 16, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  digit: { fontSize: 44, fontFamily: 'Inter_700Bold', color: Colors.text },
  colon: { fontSize: 40, fontFamily: 'Inter_700Bold', color: Colors.textTertiary, marginHorizontal: 4 },
  progressBarBg: { width: '60%', height: 5, backgroundColor: Colors.surfaceTertiary, borderRadius: 3, marginBottom: 48, overflow: 'hidden' },
  progressBarFillWrap: { height: 5 },
  progressBarFill: { height: 5, borderRadius: 3, flex: 1 },
  bigPlayBtn: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  hint: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textTertiary },
  completeWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 80 },
  completeIconBg: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  completeTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: Colors.text },
  completeText: { fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
  doneBtn: { borderRadius: 16, paddingHorizontal: 48, paddingVertical: 16, marginTop: 20 },
  doneBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#fff' },
});
