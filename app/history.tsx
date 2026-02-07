import React, { useMemo } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { formatMinutes, formatSessionTime } from '@/lib/helpers';

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { sessions, streaks } = useApp();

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

  const totalStats = useMemo(() => {
    const study = sessions.filter(s => s.sessionType === 'study');
    const totalMinutes = study.reduce((sum, s) => sum + s.durationMinutes, 0);
    const totalSessions = study.length;
    const bestDay = streaks.reduce((best, s) => Math.max(best, s.minutesStudied), 0);
    return { totalMinutes, totalSessions, bestDay };
  }, [sessions, streaks]);

  const formatGroupDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (dateStr === today) return 'Today';
    if (dateStr === yesterday) return 'Yesterday';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Session History</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Animated.View entering={FadeInDown.delay(0).springify()} style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <LinearGradient colors={[Colors.gradient1 + '25', Colors.gradient1 + '08']} style={styles.summaryIconBg}>
              <Ionicons name="time" size={20} color={Colors.primary} />
            </LinearGradient>
            <Text style={styles.summaryValue}>{formatMinutes(totalStats.totalMinutes)}</Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>
          <View style={styles.summaryItem}>
            <LinearGradient colors={[Colors.success + '25', Colors.success + '08']} style={styles.summaryIconBg}>
              <Ionicons name="flash" size={20} color={Colors.success} />
            </LinearGradient>
            <Text style={styles.summaryValue}>{totalStats.totalSessions}</Text>
            <Text style={styles.summaryLabel}>Sessions</Text>
          </View>
          <View style={styles.summaryItem}>
            <LinearGradient colors={[Colors.accent + '25', Colors.accent + '08']} style={styles.summaryIconBg}>
              <Ionicons name="trophy" size={20} color={Colors.accent} />
            </LinearGradient>
            <Text style={styles.summaryValue}>{formatMinutes(totalStats.bestDay)}</Text>
            <Text style={styles.summaryLabel}>Best Day</Text>
          </View>
        </Animated.View>

        {groupedSessions.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Ionicons name="time-outline" size={40} color={Colors.textTertiary} /></View>
            <Text style={styles.emptyTitle}>No sessions yet</Text>
            <Text style={styles.emptyText}>Start a focus session to see your history here</Text>
          </View>
        ) : (
          groupedSessions.map(([date, sessionsGroup], gi) => {
            const dayTotal = sessionsGroup.reduce((sum, s) => sum + s.durationMinutes, 0);
            return (
              <Animated.View key={date} entering={FadeInDown.delay(100 + gi * 60).springify()}>
                <View style={styles.dayHeader}>
                  <Text style={styles.dayDate}>{formatGroupDate(date)}</Text>
                  <Text style={styles.dayTotal}>{formatMinutes(dayTotal)}</Text>
                </View>
                {sessionsGroup.map((s, si) => (
                  <View key={s.id} style={[styles.sessionRow, si === sessionsGroup.length - 1 && { borderBottomWidth: 0 }]}>
                    <View style={styles.sessionTimeline}>
                      <View style={[styles.sessionDot, { backgroundColor: Colors.primary }]} />
                      {si < sessionsGroup.length - 1 && <View style={styles.sessionLine} />}
                    </View>
                    <View style={styles.sessionContent}>
                      <Text style={styles.sessionDuration}>{formatMinutes(s.durationMinutes)} study session</Text>
                      <Text style={styles.sessionTime}>{formatSessionTime(s.startTime)}</Text>
                    </View>
                  </View>
                ))}
              </Animated.View>
            );
          })
        )}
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
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginBottom: 28 },
  summaryItem: { flex: 1, alignItems: 'center', backgroundColor: Colors.surface, borderRadius: 18, paddingVertical: 18, borderWidth: 1, borderColor: Colors.border },
  summaryIconBg: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  summaryValue: { fontSize: 18, fontFamily: 'Inter_700Bold', color: Colors.text },
  summaryLabel: { fontSize: 11, fontFamily: 'Inter_400Regular', color: Colors.textTertiary, marginTop: 2 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, textAlign: 'center' },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, marginTop: 8 },
  dayDate: { fontSize: 16, fontFamily: 'Inter_700Bold', color: Colors.text },
  dayTotal: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
  sessionRow: { flexDirection: 'row', paddingBottom: 12, marginBottom: 4 },
  sessionTimeline: { alignItems: 'center', width: 20, marginRight: 12 },
  sessionDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  sessionLine: { width: 2, flex: 1, backgroundColor: Colors.border, marginTop: 4 },
  sessionContent: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.surface, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 1, borderColor: Colors.border },
  sessionDuration: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.text },
  sessionTime: { fontSize: 12, fontFamily: 'Inter_400Regular', color: Colors.textTertiary },
});
