import React, { useMemo } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, Platform, Dimensions, Share } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp, ZoomIn, FadeInRight } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { formatMinutes, formatSessionTime, getWeekDates, getDayLabel,calculateWeeklyStats, calculateMonthlyStats } from '@/lib/helpers';


const { width } = Dimensions.get('window');

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { sessions, streaks } = useApp();

  // 1. Share content with Branding
      const onShare = async () => {
      try {

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        const report = `📊 My Study Report

        📅 Today
        ⏱ ${formatMinutes(totalStats.totalMinutes)}
        📚 ${totalStats.totalSessions} sessions

        📅 This Week
        ⏱ ${formatMinutes(weeklyStats.minutes)}
        📚 ${weeklyStats.sessions} sessions

        📅 This Month
        ⏱ ${formatMinutes(monthlyStats.minutes)}
        📚 ${monthlyStats.sessions} sessions

        🔥 Productivity Score: ${totalStats.score}%

        Can you beat my study streak? 😎

        TrackPrep 🚀
        By Flys Learning`;

        await Share.share({
          message: report
        });

      } catch (error: any) {
        console.log(error.message);
      }
    };

  // 2. Data Logic
  const groupedSessions = useMemo(() => {
    const study = sessions.filter(s => s.sessionType === 'study');
    const sorted = [...study].sort((a, b) => b.startTime.localeCompare(a.startTime));
    const groups: Record<string, typeof sorted> = {};
    sorted.forEach(s => {
      const date = s.startTime.split('T')[0];
      if (!groups[date]) groups[date] = [];
      groups[date].push(s);
    });
    return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
  }, [sessions]);

  const weeklyTrend = useMemo(() => {
    const dates = getWeekDates();
    return dates.map(date => {
      const dayData = streaks.find(s => s.date === date);
      return {
        label: getDayLabel(date),
        mins: dayData ? dayData.minutesStudied : 0,
        isToday: date === new Date().toISOString().split('T')[0]
      };
    });
  }, [streaks]);

  const totalStats = useMemo(() => {
  const study = sessions.filter(s => s.sessionType === 'study');
  const totalMinutes = study.reduce((sum, s) => sum + s.durationMinutes, 0);
  const bestDay = streaks.reduce((best, s) => Math.max(best, s.minutesStudied), 0);
  const score = Math.min(100, Math.round((totalMinutes / (study.length * 40 || 200)) * 100) || 0); 
  return { totalMinutes, totalSessions: study.length, bestDay, score };
    }, [sessions, streaks]);

    const weeklyStats = useMemo(() => {
      return calculateWeeklyStats(streaks);
    }, [streaks]);

    const monthlyStats = useMemo(() => {
      return calculateMonthlyStats(streaks);
    }, [streaks]);

  const formatGroupDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    const today = new Date().toISOString().split('T')[0];
    return dateStr === today ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header Section */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Study Insights</Text>
        <Pressable onPress={onShare} style={styles.shareBtn}>
          <Feather name="share-2" size={20} color="white" />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Productivity Score Highlight */}
        <Animated.View entering={ZoomIn.duration(600)} style={styles.scoreCard}>
          <LinearGradient colors={[Colors.primary, '#6C5CE7']} style={styles.scoreGradient} start={{x:0, y:0}} end={{x:1, y:1}}>
             <View>
                <Text style={styles.scoreLabel}>Productivity Score</Text>
                <View style={styles.scoreRow}>
                    <Text style={styles.scoreValue}>{totalStats.score}%</Text>
                    <View style={styles.scoreBadge}><Text style={styles.scoreBadgeText}>Elite</Text></View>
                </View>
             </View>
             <MaterialCommunityIcons name="lightning-bolt" size={50} color="rgba(255,255,255,0.3)" />
          </LinearGradient>
        </Animated.View>

        {/* Weekly Trend Card */}
        <Animated.View entering={FadeInUp.delay(100)} style={styles.trendCard}>
          <View style={styles.trendHeader}>
            <Text style={styles.cardTitle}>Activity Trend</Text>
            <View style={styles.todayIndicator}><View style={styles.dot} /><Text style={styles.dotText}>Today</Text></View>
          </View>
          <View style={styles.barChart}>
            {weeklyTrend.map((day, i) => (
              <View key={i} style={styles.barWrapper}>
                <View style={styles.barTrack}>
                  <LinearGradient 
                    colors={day.isToday ? [Colors.primary, '#A29BFE'] : [Colors.surfaceTertiary, Colors.surfaceTertiary]} 
                    style={[styles.barFill, { height: `${Math.max(12, (day.mins / (totalStats.bestDay || 60)) * 100)}%` }]} 
                  />
                </View>
                <Text style={[styles.barLabel, day.isToday && { color: Colors.primary, fontWeight: '800' }]}>{day.label}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          {[
            { label: 'Sessions', val: totalStats.totalSessions, icon: 'target' },
            { label: 'Total Time', val: formatMinutes(totalStats.totalMinutes), icon: 'clock' },
            { label: 'Best Day', val: formatMinutes(totalStats.bestDay), icon: 'award' }
          ].map((item, idx) => (
            <Animated.View key={idx} entering={FadeInDown.delay(200 + idx * 100)} style={styles.statBox}>
              <View style={styles.statIconWrapper}><Feather name={item.icon as any} size={14} color={Colors.primary} /></View>
              <Text style={styles.statVal}>{item.val}</Text>
              <Text style={styles.statLab}>{item.label}</Text>
            </Animated.View>
          ))}
        </View>

        {/* History List */}
        <Text style={styles.sectionTitle}>Session History</Text>
        {groupedSessions.length === 0 ? (
          <View style={styles.empty}><Text style={styles.emptyText}>No study records yet.</Text></View>
        ) : (
          groupedSessions.map(([date, sessionsGroup], gi) => (
            <View key={date} style={styles.dayGroup}>
              <View style={styles.dayHeader}>
                <Text style={styles.dayDate}>{formatGroupDate(date)}</Text>
                <Text style={styles.dayTotal}>{formatMinutes(sessionsGroup.reduce((a, b) => a + b.durationMinutes, 0))}</Text>
              </View>

              {sessionsGroup.map((s, si) => (
                <Animated.View key={s.id} entering={FadeInRight.delay(si * 50)} style={styles.sessionCard}>
                    <View style={[styles.sessionAccent, { backgroundColor: si % 2 === 0 ? Colors.primary : Colors.secondary }]} />
                    <View style={styles.sessionInfo}>
                        <Text style={styles.sessionTitleText}>Deep Focus Study</Text>
                        <Text style={styles.sessionSubText}>{formatSessionTime(s.startTime)} • {s.durationMinutes}m duration</Text>
                    </View>
                    <View style={styles.checkCircle}><Ionicons name="checkmark-done" size={16} color={Colors.success} /></View>
                </Animated.View>
              ))}
            </View>
          ))
        )}

        {/* BRANDING FOOTER */}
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
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, justifyContent: 'space-between' },
  backBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  shareBtn: { width: 42, height: 42, borderRadius: 12, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: Colors.primary, shadowOpacity: 0.3 },
  headerTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', color: Colors.text },
  scrollContent: { paddingHorizontal: 20 },

  // Score Card
  scoreCard: { borderRadius: 24, overflow: 'hidden', marginBottom: 20, elevation: 5, shadowColor: Colors.primary, shadowOpacity: 0.2 },
  scoreGradient: { padding: 25, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scoreLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontFamily: 'Inter_600SemiBold', textTransform: 'uppercase' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  scoreValue: { color: 'white', fontSize: 36, fontFamily: 'Inter_800ExtraBold' },
  scoreBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  scoreBadgeText: { color: 'white', fontSize: 10, fontWeight: '700' },

  // Trend Chart
  trendCard: { backgroundColor: Colors.surface, borderRadius: 24, padding: 20, marginBottom: 20, borderWidth: 1, borderColor: Colors.border },
  trendHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  cardTitle: { fontSize: 15, fontFamily: 'Inter_700Bold', color: Colors.text },
  todayIndicator: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primary },
  dotText: { fontSize: 10, color: Colors.textTertiary, fontFamily: 'Inter_600SemiBold' },
  barChart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 100 },
  barWrapper: { alignItems: 'center', flex: 1 },
  barTrack: { width: 10, height: 80, backgroundColor: Colors.surfaceTertiary + '50', borderRadius: 10, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 10 },
  barLabel: { fontSize: 10, color: Colors.textTertiary, marginTop: 10, fontFamily: 'Inter_600SemiBold' },

  // Stats Grid
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
  statBox: { width: (width - 60) / 3, paddingVertical: 18, backgroundColor: Colors.surface, borderRadius: 20, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  statIconWrapper: { width: 24, height: 24, borderRadius: 8, backgroundColor: Colors.primary + '15', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statVal: { fontSize: 15, fontFamily: 'Inter_700Bold', color: Colors.text },
  statLab: { fontSize: 10, color: Colors.textTertiary, marginTop: 2 },

  // Timeline
  sectionTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', color: Colors.text, marginBottom: 15 },
  dayGroup: { marginBottom: 20 },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingHorizontal: 5 },
  dayDate: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.textSecondary },
  dayTotal: { fontSize: 12, color: Colors.primary, fontFamily: 'Inter_700Bold' },
  sessionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, marginBottom: 10, borderRadius: 18, padding: 12, borderWidth: 1, borderColor: Colors.border },
  sessionAccent: { width: 4, height: 30, borderRadius: 10 },
  sessionInfo: { flex: 1, marginLeft: 15 },
  sessionTitleText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.text },
  sessionSubText: { fontSize: 12, color: Colors.textTertiary, marginTop: 2 },
  checkCircle: { width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.success + '15', alignItems: 'center', justifyContent: 'center' },

  // Branding Footer
  brandingFooter: { marginTop: 20, alignItems: 'center', paddingVertical: 20 },
  brandingLine: { width: 40, height: 3, backgroundColor: Colors.primary, borderRadius: 10, marginBottom: 10 },
  brandingMain: { fontSize: 18, fontFamily: 'Inter_900Black', color: Colors.text, letterSpacing: 1 },
  brandingSub: { fontSize: 10, fontFamily: 'Inter_700Bold', color: Colors.textTertiary, letterSpacing: 3, marginTop: 4, textTransform: 'uppercase' },

  empty: { padding: 40, alignItems: 'center' },
  emptyText: { color: Colors.textTertiary, fontSize: 14 }
});