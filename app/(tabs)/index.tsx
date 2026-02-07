import React, { useMemo, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, Platform, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, {
  FadeInDown, FadeInRight, FadeInUp,
  useAnimatedStyle, useSharedValue, withTiming, withDelay, withSpring,
  interpolate, Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { formatMinutes, getWeekDates, getDayLabel, getTodayStr, getGreeting, getDailyQuote, formatSessionTime } from '@/lib/helpers';
import { Storage } from '@/lib/storage';

const { width: SCREEN_W } = Dimensions.get('window');
const RING_SIZE = 160;
const RING_STROKE = 10;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function AnimatedGoalRing({ progress, minutesToday, goalMinutes }: { progress: number; minutesToday: number; goalMinutes: number }) {
  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withDelay(400, withTiming(Math.min(progress, 1), { duration: 1200, easing: Easing.out(Easing.cubic) }));
  }, [progress]);

  const circleStyle = useAnimatedStyle(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - animatedProgress.value),
  }));

  const glowOpacity = useSharedValue(0);
  useEffect(() => {
    glowOpacity.value = withDelay(600, withTiming(progress >= 1 ? 1 : 0.5, { duration: 800 }));
  }, [progress]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  return (
    <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.ringContainer}>
      <Animated.View style={[styles.ringGlow, glowStyle]} />
      <View style={styles.ringWrap}>
        <View style={styles.svgContainer}>
          <View style={styles.ringBg} />
          <Animated.View style={[styles.ringProgress, circleStyle]}>
            <LinearGradient colors={[Colors.gradient1, Colors.gradient2, Colors.gradient3]} style={styles.ringGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <View style={styles.ringInner} />
            </LinearGradient>
          </Animated.View>
        </View>
        <View style={styles.ringCenter}>
          <Text style={styles.ringPercent}>{Math.min(Math.round(progress * 100), 100)}%</Text>
          <Text style={styles.ringLabel}>{formatMinutes(minutesToday)}</Text>
          <Text style={styles.ringGoal}>of {formatMinutes(goalMinutes)}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

function QuickActionButton({ icon, label, color, onPress, delay }: { icon: string; label: string; color: string; onPress: () => void; delay: number }) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).springify()}>
      <Pressable
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
        style={({ pressed }) => [styles.quickAction, pressed && { transform: [{ scale: 0.93 }], opacity: 0.8 }]}
      >
        <LinearGradient colors={[color + '30', color + '10']} style={styles.quickActionGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <Ionicons name={icon as any} size={22} color={color} />
        </LinearGradient>
        <Text style={styles.quickActionLabel}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

function StatPill({ icon, value, label, color, delay }: { icon: string; value: string; label: string; color: string; delay: number }) {
  return (
    <Animated.View entering={FadeInRight.delay(delay).springify()} style={[styles.statPill, { borderColor: color + '30' }]}>
      <View style={[styles.statPillIcon, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon as any} size={16} color={color} />
      </View>
      <View>
        <Text style={styles.statPillValue}>{value}</Text>
        <Text style={styles.statPillLabel}>{label}</Text>
      </View>
    </Animated.View>
  );
}

function WeekChart({ streaks }: { streaks: { date: string; minutesStudied: number }[] }) {
  const weekDates = getWeekDates();
  const maxMins = Math.max(30, ...weekDates.map(d => streaks.find(s => s.date === d)?.minutesStudied || 0));

  return (
    <View style={styles.weekChart}>
      {weekDates.map((date, i) => {
        const mins = streaks.find(s => s.date === date)?.minutesStudied || 0;
        const height = Math.max(6, (mins / maxMins) * 70);
        const isToday = date === getTodayStr();
        return (
          <View key={date} style={styles.weekDay}>
            <View style={styles.barContainer}>
              <Animated.View entering={FadeInDown.delay(600 + 80 * i).springify()}>
                {isToday ? (
                  <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={[styles.bar, { height }]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} />
                ) : (
                  <View style={[styles.bar, { height, backgroundColor: Colors.surfaceTertiary }]} />
                )}
              </Animated.View>
            </View>
            <Text style={[styles.dayLabel, isToday && styles.dayLabelActive]}>
              {getDayLabel(date)}
            </Text>
            {mins > 0 && <Text style={[styles.dayMins, isToday && { color: Colors.primary }]}>{mins}m</Text>}
          </View>
        );
      })}
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { syllabi, topics, sessions, flashcards, notes, decks, streaks, currentStreak, settings } = useApp();
  const quote = getDailyQuote();

  const todayStats = useMemo(() => {
    const today = getTodayStr();
    const todaySessions = sessions.filter(s => s.startTime.startsWith(today) && s.sessionType === 'study');
    const minutesToday = todaySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const dueCards = Storage.getDueFlashcards(flashcards).length;
    const completedTopics = topics.filter(t => t.status === 'completed').length;
    const totalTopics = topics.length;
    const totalSessions = sessions.filter(s => s.sessionType === 'study').length;
    const totalMinutes = sessions.filter(s => s.sessionType === 'study').reduce((sum, s) => sum + s.durationMinutes, 0);
    return { minutesToday, sessionsToday: todaySessions.length, dueCards, completedTopics, totalTopics, totalSessions, totalMinutes };
  }, [sessions, flashcards, topics]);

  const recentSessions = useMemo(() => {
    return [...sessions]
      .filter(s => s.sessionType === 'study')
      .sort((a, b) => b.startTime.localeCompare(a.startTime))
      .slice(0, 5);
  }, [sessions]);

  const goalProgress = settings.dailyGoalMinutes > 0 ? todayStats.minutesToday / settings.dailyGoalMinutes : 0;

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Animated.View entering={FadeInDown.delay(0).springify()} style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.appName}>TrackPrep</Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.streakChip}>
              <Ionicons name="flame" size={16} color="#FF9F43" />
              <Text style={styles.streakNum}>{currentStreak}</Text>
            </View>
            <Pressable onPress={() => router.push('/settings')} style={styles.settingsBtn}>
              <Ionicons name="settings-outline" size={22} color={Colors.textSecondary} />
            </Pressable>
          </View>
        </Animated.View>

        <AnimatedGoalRing progress={goalProgress} minutesToday={todayStats.minutesToday} goalMinutes={settings.dailyGoalMinutes} />

        <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.statsRow}>
          <StatPill icon="flash" value={`${todayStats.sessionsToday}`} label="Sessions" color={Colors.primary} delay={350} />
          <StatPill icon="checkmark-done" value={`${todayStats.completedTopics}`} label="Done" color={Colors.success} delay={400} />
          <StatPill icon="copy" value={`${todayStats.dueCards}`} label="Due" color={Colors.accent} delay={450} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(500).springify()} style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsRow}>
            <QuickActionButton icon="flash" label="Focus" color={Colors.primary} onPress={() => router.push('/focus')} delay={550} />
            <QuickActionButton icon="timer" label="Timer" color={Colors.accent} onPress={() => router.push('/(tabs)/timer')} delay={600} />
            <QuickActionButton icon="add-circle" label="Note" color={Colors.secondary} onPress={() => router.push('/(tabs)/notes')} delay={650} />
            <QuickActionButton icon="copy" label="Review" color="#FDCB6E" onPress={() => router.push('/(tabs)/cards')} delay={700} />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(700).springify()} style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Weekly Activity</Text>
            <Pressable onPress={() => router.push('/history')}>
              <Text style={styles.seeAll}>See All</Text>
            </Pressable>
          </View>
          <View style={styles.card}>
            <WeekChart streaks={streaks} />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(800).springify()} style={styles.section}>
          <LinearGradient colors={[Colors.primary + '15', Colors.gradient2 + '08']} style={styles.quoteCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <Ionicons name="chatbubble-ellipses" size={20} color={Colors.primary} style={{ marginBottom: 8 }} />
            <Text style={styles.quoteText}>{quote.text}</Text>
            <Text style={styles.quoteAuthor}>- {quote.author}</Text>
          </LinearGradient>
        </Animated.View>

        {syllabi.length > 0 && (
          <Animated.View entering={FadeInDown.delay(900).springify()} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Subjects</Text>
              <Pressable onPress={() => router.push('/(tabs)/syllabus')}>
                <Text style={styles.seeAll}>View All</Text>
              </Pressable>
            </View>
            {syllabi.slice(0, 3).map((s, idx) => {
              const subTopics = topics.filter(t => t.syllabusId === s.id);
              const progress = Storage.getSyllabusProgress(subTopics);
              return (
                <Animated.View key={s.id} entering={FadeInDown.delay(950 + idx * 60).springify()}>
                  <Pressable
                    style={({ pressed }) => [styles.subjectCard, pressed && { transform: [{ scale: 0.97 }] }]}
                    onPress={() => router.push(`/syllabus/${s.id}`)}
                  >
                    <View style={[styles.subjectDot, { backgroundColor: s.color }]} />
                    <View style={styles.subjectInfo}>
                      <Text style={styles.subjectName} numberOfLines={1}>{s.name}</Text>
                      <View style={styles.progressBar}>
                        <LinearGradient colors={[s.color, s.color + 'AA']} style={[styles.progressFill, { width: `${progress}%` }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
                      </View>
                    </View>
                    <Text style={[styles.progressText, { color: s.color }]}>{progress}%</Text>
                  </Pressable>
                </Animated.View>
              );
            })}
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(1000).springify()} style={styles.section}>
          <Text style={styles.sectionTitle}>Lifetime Stats</Text>
          <View style={styles.lifetimeRow}>
            <View style={styles.lifetimeItem}>
              <LinearGradient colors={[Colors.gradient1 + '25', Colors.gradient1 + '08']} style={styles.lifetimeIconBg}>
                <MaterialCommunityIcons name="clock-outline" size={20} color={Colors.primary} />
              </LinearGradient>
              <Text style={styles.lifetimeValue}>{formatMinutes(todayStats.totalMinutes)}</Text>
              <Text style={styles.lifetimeLabel}>Total Study</Text>
            </View>
            <View style={styles.lifetimeItem}>
              <LinearGradient colors={[Colors.success + '25', Colors.success + '08']} style={styles.lifetimeIconBg}>
                <Ionicons name="flash" size={20} color={Colors.success} />
              </LinearGradient>
              <Text style={styles.lifetimeValue}>{todayStats.totalSessions}</Text>
              <Text style={styles.lifetimeLabel}>Sessions</Text>
            </View>
            <View style={styles.lifetimeItem}>
              <LinearGradient colors={[Colors.accent + '25', Colors.accent + '08']} style={styles.lifetimeIconBg}>
                <Ionicons name="book" size={20} color={Colors.accent} />
              </LinearGradient>
              <Text style={styles.lifetimeValue}>{syllabi.length}</Text>
              <Text style={styles.lifetimeLabel}>Subjects</Text>
            </View>
            <View style={styles.lifetimeItem}>
              <LinearGradient colors={['#FDCB6E25', '#FDCB6E08']} style={styles.lifetimeIconBg}>
                <Ionicons name="document-text" size={20} color="#FDCB6E" />
              </LinearGradient>
              <Text style={styles.lifetimeValue}>{notes.length}</Text>
              <Text style={styles.lifetimeLabel}>Notes</Text>
            </View>
          </View>
        </Animated.View>

        {recentSessions.length > 0 && (
          <Animated.View entering={FadeInDown.delay(1100).springify()} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Sessions</Text>
              <Pressable onPress={() => router.push('/history')}>
                <Text style={styles.seeAll}>See All</Text>
              </Pressable>
            </View>
            {recentSessions.map((s, i) => (
              <View key={s.id} style={styles.sessionRow}>
                <View style={[styles.sessionDot, { backgroundColor: Colors.primary }]} />
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionDuration}>{formatMinutes(s.durationMinutes)} study session</Text>
                  <Text style={styles.sessionTime}>{formatSessionTime(s.startTime)}</Text>
                </View>
              </View>
            ))}
          </Animated.View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, marginTop: 12 },
  greeting: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
  appName: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.text, marginTop: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  streakChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FF9F4318', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  streakNum: { fontSize: 15, fontFamily: 'Inter_700Bold', color: '#FF9F43' },
  settingsBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  ringContainer: { alignItems: 'center', paddingVertical: 20 },
  ringGlow: { position: 'absolute', width: RING_SIZE + 40, height: RING_SIZE + 40, borderRadius: (RING_SIZE + 40) / 2, backgroundColor: Colors.primaryGlow },
  ringWrap: { width: RING_SIZE, height: RING_SIZE, alignItems: 'center', justifyContent: 'center' },
  svgContainer: { position: 'absolute', width: RING_SIZE, height: RING_SIZE },
  ringBg: { position: 'absolute', width: RING_SIZE, height: RING_SIZE, borderRadius: RING_SIZE / 2, borderWidth: RING_STROKE, borderColor: Colors.surfaceTertiary },
  ringProgress: { position: 'absolute', width: RING_SIZE, height: RING_SIZE, borderRadius: RING_SIZE / 2, overflow: 'hidden' },
  ringGradient: { width: RING_SIZE, height: RING_SIZE, borderRadius: RING_SIZE / 2, borderWidth: RING_STROKE, borderColor: 'transparent' },
  ringInner: { flex: 1, borderRadius: RING_SIZE / 2, backgroundColor: Colors.background },
  ringCenter: { alignItems: 'center' },
  ringPercent: { fontSize: 36, fontFamily: 'Inter_700Bold', color: Colors.text },
  ringLabel: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.primary, marginTop: -2 },
  ringGoal: { fontSize: 11, fontFamily: 'Inter_400Regular', color: Colors.textTertiary, marginTop: 2 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginBottom: 28 },
  statPill: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.surface, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 12, borderWidth: 1 },
  statPillIcon: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  statPillValue: { fontSize: 16, fontFamily: 'Inter_700Bold', color: Colors.text },
  statPillLabel: { fontSize: 10, fontFamily: 'Inter_400Regular', color: Colors.textTertiary },
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', color: Colors.text, marginBottom: 14 },
  seeAll: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: Colors.primary, marginBottom: 14 },
  quickActionsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  quickAction: { flex: 1, alignItems: 'center', gap: 8 },
  quickActionGradient: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  quickActionLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', color: Colors.textSecondary },
  card: { backgroundColor: Colors.surface, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: Colors.border },
  weekChart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 110 },
  weekDay: { alignItems: 'center', flex: 1 },
  barContainer: { height: 70, justifyContent: 'flex-end' },
  bar: { width: 22, borderRadius: 11, minHeight: 6 },
  dayLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', color: Colors.textTertiary, marginTop: 8 },
  dayLabelActive: { color: Colors.primary, fontFamily: 'Inter_700Bold' },
  dayMins: { fontSize: 9, fontFamily: 'Inter_500Medium', color: Colors.textTertiary, marginTop: 2 },
  quoteCard: { borderRadius: 20, padding: 20, borderWidth: 1, borderColor: Colors.primary + '20' },
  quoteText: { fontSize: 15, fontFamily: 'Inter_500Medium', color: Colors.text, lineHeight: 24, fontStyle: 'italic' as const },
  quoteAuthor: { fontSize: 12, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, marginTop: 8 },
  subjectCard: { backgroundColor: Colors.surface, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 14, borderWidth: 1, borderColor: Colors.border },
  subjectDot: { width: 12, height: 12, borderRadius: 6 },
  subjectInfo: { flex: 1 },
  subjectName: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.text, marginBottom: 8 },
  progressBar: { height: 5, backgroundColor: Colors.surfaceTertiary, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 5, borderRadius: 3 },
  progressText: { fontSize: 15, fontFamily: 'Inter_700Bold' },
  lifetimeRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  lifetimeItem: { flex: 1, alignItems: 'center', backgroundColor: Colors.surface, borderRadius: 16, paddingVertical: 16, paddingHorizontal: 4, borderWidth: 1, borderColor: Colors.border },
  lifetimeIconBg: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  lifetimeValue: { fontSize: 18, fontFamily: 'Inter_700Bold', color: Colors.text },
  lifetimeLabel: { fontSize: 10, fontFamily: 'Inter_400Regular', color: Colors.textTertiary, marginTop: 2 },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  sessionDot: { width: 8, height: 8, borderRadius: 4 },
  sessionInfo: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sessionDuration: { fontSize: 14, fontFamily: 'Inter_500Medium', color: Colors.text },
  sessionTime: { fontSize: 12, fontFamily: 'Inter_400Regular', color: Colors.textTertiary },
});
