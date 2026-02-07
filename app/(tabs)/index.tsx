import React, { useMemo } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { formatMinutes, getWeekDates, getDayLabel, getTodayStr } from '@/lib/helpers';
import { Storage } from '@/lib/storage';

function StatCard({ icon, label, value, color, delay }: { icon: string; label: string; value: string; color: string; delay: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).springify()} style={styles.statCard}>
      <View style={[styles.statIconWrap, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Animated.View>
  );
}

function WeekChart({ streaks }: { streaks: { date: string; minutesStudied: number }[] }) {
  const weekDates = getWeekDates();
  const maxMins = Math.max(1, ...weekDates.map(d => streaks.find(s => s.date === d)?.minutesStudied || 0));

  return (
    <View style={styles.weekChart}>
      {weekDates.map((date, i) => {
        const mins = streaks.find(s => s.date === date)?.minutesStudied || 0;
        const height = Math.max(4, (mins / maxMins) * 60);
        const isToday = date === getTodayStr();
        return (
          <View key={date} style={styles.weekDay}>
            <View style={styles.barContainer}>
              <Animated.View
                entering={FadeInDown.delay(100 * i).springify()}
                style={[styles.bar, { height, backgroundColor: isToday ? Colors.primary : Colors.primary + '40' }]}
              />
            </View>
            <Text style={[styles.dayLabel, isToday && { color: Colors.primary, fontFamily: 'Inter_600SemiBold' }]}>
              {getDayLabel(date)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { syllabi, topics, sessions, flashcards, streaks, currentStreak, settings } = useApp();

  const todayStats = useMemo(() => {
    const today = getTodayStr();
    const todaySessions = sessions.filter(s => s.startTime.startsWith(today) && s.sessionType === 'study');
    const minutesToday = todaySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const dueCards = Storage.getDueFlashcards(flashcards).length;
    const completedTopics = topics.filter(t => t.status === 'completed').length;
    return { minutesToday, sessionsToday: todaySessions.length, dueCards, completedTopics };
  }, [sessions, flashcards, topics]);

  const goalProgress = Math.min(1, todayStats.minutesToday / settings.dailyGoalMinutes);

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Animated.View entering={FadeInDown.delay(0).springify()}>
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>TrackPrep</Text>
              <Text style={styles.subtitle}>Stay focused, stay ahead</Text>
            </View>
            <Pressable onPress={() => router.push('/focus')} style={styles.focusBtn}>
              <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={styles.focusGradient}>
                <Ionicons name="flash" size={18} color="#fff" />
              </LinearGradient>
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <LinearGradient colors={[Colors.primary, '#15A89A']} style={styles.goalCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            <View style={styles.goalTop}>
              <View>
                <Text style={styles.goalTitle}>Daily Goal</Text>
                <Text style={styles.goalTime}>{formatMinutes(todayStats.minutesToday)} / {formatMinutes(settings.dailyGoalMinutes)}</Text>
              </View>
              <View style={styles.streakBadge}>
                <Ionicons name="flame" size={16} color="#F59E0B" />
                <Text style={styles.streakText}>{currentStreak}</Text>
              </View>
            </View>
            <View style={styles.goalBarBg}>
              <View style={[styles.goalBarFill, { width: `${goalProgress * 100}%` }]} />
            </View>
          </LinearGradient>
        </Animated.View>

        <View style={styles.statsGrid}>
          <StatCard icon="time-outline" label="Study Time" value={formatMinutes(todayStats.minutesToday)} color={Colors.primary} delay={150} />
          <StatCard icon="checkmark-circle-outline" label="Completed" value={`${todayStats.completedTopics}`} color={Colors.success} delay={200} />
          <StatCard icon="albums-outline" label="Sessions" value={`${todayStats.sessionsToday}`} color={Colors.accent} delay={250} />
          <StatCard icon="copy-outline" label="Due Cards" value={`${todayStats.dueCards}`} color="#8B5CF6" delay={300} />
        </View>

        <Animated.View entering={FadeInDown.delay(350).springify()} style={styles.section}>
          <Text style={styles.sectionTitle}>This Week</Text>
          <View style={styles.card}>
            <WeekChart streaks={streaks} />
          </View>
        </Animated.View>

        {syllabi.length > 0 && (
          <Animated.View entering={FadeInDown.delay(400).springify()} style={styles.section}>
            <Text style={styles.sectionTitle}>Active Subjects</Text>
            {syllabi.slice(0, 3).map((s) => {
              const subTopics = topics.filter(t => t.syllabusId === s.id);
              const progress = Storage.getSyllabusProgress(subTopics);
              return (
                <Pressable key={s.id} style={styles.subjectCard} onPress={() => router.push(`/syllabus/${s.id}`)}>
                  <View style={[styles.subjectDot, { backgroundColor: s.color }]} />
                  <View style={styles.subjectInfo}>
                    <Text style={styles.subjectName} numberOfLines={1}>{s.name}</Text>
                    <View style={styles.progressBar}>
                      <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: s.color }]} />
                    </View>
                  </View>
                  <Text style={[styles.progressText, { color: s.color }]}>{progress}%</Text>
                </Pressable>
              );
            })}
          </Animated.View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 12 },
  greeting: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.text },
  subtitle: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, marginTop: 2 },
  focusBtn: { width: 44, height: 44, borderRadius: 22 },
  focusGradient: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  goalCard: { borderRadius: 20, padding: 20, marginBottom: 20 },
  goalTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  goalTitle: { fontSize: 13, fontFamily: 'Inter_500Medium', color: 'rgba(255,255,255,0.8)' },
  goalTime: { fontSize: 22, fontFamily: 'Inter_700Bold', color: '#fff', marginTop: 2 },
  streakBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, gap: 4 },
  streakText: { fontSize: 15, fontFamily: 'Inter_700Bold', color: '#fff' },
  goalBarBg: { height: 6, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 3 },
  goalBarFill: { height: 6, backgroundColor: '#fff', borderRadius: 3 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 },
  statCard: { width: '47%' as any, backgroundColor: Colors.surface, borderRadius: 16, padding: 16, flexGrow: 1 },
  statIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  statValue: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  statLabel: { fontSize: 12, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, marginTop: 2 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', color: Colors.text, marginBottom: 12 },
  card: { backgroundColor: Colors.surface, borderRadius: 16, padding: 20 },
  weekChart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 90 },
  weekDay: { alignItems: 'center', flex: 1 },
  barContainer: { height: 60, justifyContent: 'flex-end' },
  bar: { width: 18, borderRadius: 9, minHeight: 4 },
  dayLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', color: Colors.textTertiary, marginTop: 6 },
  subjectCard: { backgroundColor: Colors.surface, borderRadius: 14, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 12 },
  subjectDot: { width: 10, height: 10, borderRadius: 5 },
  subjectInfo: { flex: 1 },
  subjectName: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.text, marginBottom: 6 },
  progressBar: { height: 4, backgroundColor: Colors.borderLight, borderRadius: 2 },
  progressFill: { height: 4, borderRadius: 2 },
  progressText: { fontSize: 14, fontFamily: 'Inter_700Bold' },
});
