import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StyleSheet, Text, View, Pressable, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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
  }, [totalTime, saveSession, updateStreak]);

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
    if (completed) return;
    if (!isRunning && !startTimeRef.current) {
      startTimeRef.current = new Date().toISOString();
    }
    setIsRunning(!isRunning);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={[styles.topBar, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={22} color={Colors.textSecondary} />
        </Pressable>
      </View>

      {completed ? (
        <Animated.View entering={FadeInDown.springify()} style={styles.completeWrap}>
          <Ionicons name="checkmark-circle" size={72} color={Colors.success} />
          <Text style={styles.completeTitle}>Focus Complete</Text>
          <Text style={styles.completeText}>{settings.studyDuration} minutes of focused work</Text>
          <Pressable style={styles.doneBtn} onPress={() => router.back()}>
            <Text style={styles.doneBtnText}>Done</Text>
          </Pressable>
        </Animated.View>
      ) : (
        <Animated.View entering={FadeIn} style={styles.timerWrap}>
          <Text style={styles.focusLabel}>FOCUS MODE</Text>
          <View style={styles.timeDisplay}>
            <View style={styles.digitBox}>
              <Text style={styles.digit}>{String(minutes).padStart(2, '0').charAt(0)}</Text>
            </View>
            <View style={styles.digitBox}>
              <Text style={styles.digit}>{String(minutes).padStart(2, '0').charAt(1)}</Text>
            </View>
            <Text style={styles.colon}>:</Text>
            <View style={styles.digitBox}>
              <Text style={styles.digit}>{String(seconds).padStart(2, '0').charAt(0)}</Text>
            </View>
            <View style={styles.digitBox}>
              <Text style={styles.digit}>{String(seconds).padStart(2, '0').charAt(1)}</Text>
            </View>
          </View>

          <View style={styles.progressBarBg}>
            <Animated.View style={[styles.progressBarFill, progressStyle]} />
          </View>

          <Pressable onPress={toggleTimer} style={styles.bigPlayBtn}>
            <Ionicons name={isRunning ? 'pause' : 'play'} size={36} color={Colors.primary} />
          </Pressable>

          <Text style={styles.hint}>{isRunning ? 'Stay focused...' : 'Tap to start'}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FEFEFE' },
  topBar: { paddingHorizontal: 16, paddingBottom: 8 },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surfaceSecondary, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end' },
  timerWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  focusLabel: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: Colors.textTertiary, letterSpacing: 3, marginBottom: 32 },
  timeDisplay: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 40 },
  digitBox: { width: 60, height: 80, borderRadius: 12, backgroundColor: Colors.surfaceSecondary, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 44, fontFamily: 'Inter_700Bold', color: Colors.text },
  colon: { fontSize: 40, fontFamily: 'Inter_700Bold', color: Colors.textTertiary, marginHorizontal: 4 },
  progressBarBg: { width: '60%', height: 4, backgroundColor: Colors.borderLight, borderRadius: 2, marginBottom: 48, overflow: 'hidden' },
  progressBarFill: { height: 4, backgroundColor: Colors.primary, borderRadius: 2 },
  bigPlayBtn: { width: 80, height: 80, borderRadius: 40, borderWidth: 2, borderColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  hint: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textTertiary },
  completeWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 80 },
  completeTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: Colors.text },
  completeText: { fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
  doneBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingHorizontal: 40, paddingVertical: 14, marginTop: 20 },
  doneBtnText: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#fff' },
});
