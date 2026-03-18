import React, { useMemo, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, Platform, Dimensions, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, {
  FadeInDown, FadeInRight, FadeInUp,
  useAnimatedStyle, useSharedValue, withTiming, withDelay, Easing,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { formatMinutes, getWeekDates, getDayLabel, getTodayStr, getGreeting, getDailyQuote, formatSessionTime } from '@/lib/helpers';
import { Storage } from '@/lib/storage';
import { generateHeatmapData } from '@/lib/helpers';
import { exportHeatmapPDF } from "@/utils/pdf/heatmapReport";
import { shareHeatmapImage } from "@/utils/share/heatmapReport";
import ViewShot from "react-native-view-shot";
import FocusEnvironment from "@/components/FocusMode/FocusEnvironment";

const { width: SCREEN_W } = Dimensions.get('window');
const RING_SIZE = 160;
const RING_STROKE = 10;

/* =============================================================================
   SUB-COMPONENT: PROGRESS RING
   ============================================================================= */
function AnimatedGoalRing({ progress, minutesToday, goalMinutes }: { progress: number; minutesToday: number; goalMinutes: number }) {
  const animatedProgress = useSharedValue(0);
  useEffect(() => {
    animatedProgress.value = withDelay(400, withTiming(Math.min(progress, 1), { duration: 1200, easing: Easing.out(Easing.cubic) }));
  }, [progress]);

  const glowOpacity = useSharedValue(0);
  useEffect(() => {
    glowOpacity.value = withDelay(600, withTiming(progress >= 1 ? 1 : 0.5, { duration: 800 }));
  }, [progress]);

  return (
    <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.ringContainer}>
      <Animated.View style={[styles.ringGlow, { opacity: glowOpacity.value }]} />
      <View style={styles.ringWrap}>
        <View style={styles.svgContainer}>
          <View style={styles.ringBg} />
          <View style={styles.ringProgressOverlay}>
             <View style={[styles.ringProgressInner, { transform: [{ rotate: '-90deg' }] }]} />
          </View>
        </View>
        <View style={styles.ringCenter}>
          <Text style={styles.ringPercent}>{Math.min(Math.round(progress * 100), 100)}%</Text>
          <Text style={styles.ringLabel}>{formatMinutes(minutesToday)}</Text>
          <Text style={styles.ringGoal}>Target: {formatMinutes(goalMinutes)}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

/* =============================================================================
   SUB-COMPONENT: QUICK ACTION & PILLS
   ============================================================================= */
function QuickActionButton({ icon, label, color, onPress, delay }: { icon: string; label: string; color: string; onPress: () => void; delay: number }) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).springify()}>
      <Pressable
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
        style={({ pressed }) => [styles.quickAction, pressed && { transform: [{ scale: 0.93 }], opacity: 0.8 }]}
      >
        <LinearGradient colors={[color + '30', color + '10']} style={styles.quickActionGradient}>
          <Ionicons name={icon as any} size={22} color={color} />
        </LinearGradient>
        <Text style={styles.quickActionLabel}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

function StatPill({ icon, value, label, color, delay }: { icon: string; value: string; label: string; color: string; delay: number }) {
  return (
    <Animated.View entering={FadeInRight.delay(delay).springify()} style={[styles.statPill, { borderColor: color + '20' }]}>
      <View style={[styles.statPillIcon, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon as any} size={16} color={color} />
      </View>
      <View>
        <Text style={styles.statPillValue}>{value}</Text>
        <Text style={styles.statPillLabel}>{label}</Text>
      </View>
    </Animated.View>
  );
}

/* =============================================================================
   MAIN SCREEN
   ============================================================================= */
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
    const heatmapRef = useRef(null);
  const [selectedDay, setSelectedDay] = React.useState<any>(null);
  const { syllabi, topics, sessions, flashcards, notes, streaks, currentStreak, settings } = useApp();
  const quote = getDailyQuote();
  const heatmapData = useMemo(() => {
  return generateHeatmapData(streaks);
  }, [streaks]);
  // Optimized Data Selectors - HEAVILY FIXED FOR DATE MATCHING
  const dashData = useMemo(() => {
    // Current local date components for comparison
    const now = new Date();
    const todayDay = now.getDate();
    const todayMonth = now.getMonth();
    const todayYear = now.getFullYear();
    
    const todaySessions = (sessions || []).filter(s => {
      if (!s.startTime) return false;
      const sessionDate = new Date(s.startTime);
      // Strict Check: Day, Month, and Year must match local time
      return (
        sessionDate.getDate() === todayDay &&
        sessionDate.getMonth() === todayMonth &&
        sessionDate.getFullYear() === todayYear &&
        s.sessionType === 'study'
      );
    });

    const minutesToday = todaySessions.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0);
    const dueCards = Storage.getDueFlashcards(flashcards).slice(0, 5);
    const completedTopics = topics.filter(t => t.status === 'completed').length;
    const totalMinutes = (sessions || []).reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0);
    
    const weekDates = getWeekDates();
    const maxMins = Math.max(30, ...weekDates.map(d => streaks.find(s => s.date === d)?.minutesStudied || 0));

    return { 
      minutesToday, 
      sessionsToday: todaySessions.length, 
      dueCards, 
      dueCount: Storage.getDueFlashcards(flashcards).length,
      completedTopics, 
      totalMinutes,
      weekDates,
      maxMins
    };
  }, [sessions, flashcards, topics, streaks]);

  const goalProgress = settings.dailyGoalMinutes > 0 ? dashData.minutesToday / settings.dailyGoalMinutes : 0;

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 20 : insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        <Animated.View entering={FadeInDown.duration(800)} style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()},</Text>
            <Text style={styles.appName}>Future Achiever ✨</Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.streakChip}>
              <Ionicons name="flame" size={18} color="#FF9F43" />
              <Text style={styles.streakNum}>{currentStreak}</Text>
            </View>
            <Pressable onPress={() => router.push('/settings')} style={styles.settingsBtn}>
              <Ionicons name="person-circle-outline" size={28} color={Colors.textSecondary} />
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(100)} style={styles.chartCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.chartTitle}>Weekly Activity</Text>
              <Text style={styles.cardSub}>Consistency last 7 days</Text>
            </View>
            <Pressable onPress={() => router.push('/history')}>
              <Text style={styles.seeAllText}>See All</Text>
            </Pressable>
          </View>

          <View style={styles.weekChart}>
            {dashData.weekDates.map((date) => {
              const mins = streaks.find(s => s.date === date)?.minutesStudied || 0;
              const heightPercent = Math.max(10, (mins / dashData.maxMins) * 100) + "%";
              const isToday = date === getTodayStr();
              
              return (
                <View key={date} style={styles.weekDay}>
                  <View style={styles.barContainer}>
                    <LinearGradient
                      colors={isToday ? [Colors.primary, '#6C5CE7'] : [Colors.surfaceTertiary, Colors.surfaceTertiary]}
                      style={[styles.bar, { height: heightPercent }]}
                    />
                  </View>
                  <Text style={[styles.dayLabel, isToday && { color: Colors.primary, fontWeight: '700' }]}>
                    {getDayLabel(date)}
                  </Text>
                </View>
              );
            })}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(200)} style={styles.insightCard}>
          <LinearGradient colors={[Colors.primary + '20', 'transparent']} style={styles.insightGradient} start={{x:0, y:0}} end={{x:1, y:0}}>
            <MaterialCommunityIcons name="brain" size={20} color={Colors.primary} />
            <Text style={styles.insightText}>
              {dashData.minutesToday > 0 
                ? `You've completed ${Math.round(goalProgress * 100)}% of your goal. Keep it up!`
                : "Your brain is most active in the morning. Start a session now!"}
            </Text>
          </LinearGradient>
        </Animated.View>
        

        <AnimatedGoalRing progress={goalProgress} minutesToday={dashData.minutesToday} goalMinutes={settings.dailyGoalMinutes} />

        <View style={styles.statsRow}>
          <StatPill icon="time-outline" value={`${dashData.minutesToday}m`} label="Today" color={Colors.primary} delay={400} />
          <StatPill icon="checkbox-outline" value={`${dashData.completedTopics}`} label="Topics" color={Colors.success} delay={500} />
          <StatPill icon="repeat-outline" value={`${dashData.dueCount}`} label="Due" color={Colors.accent} delay={600} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lifetime Stats</Text>
          <View style={styles.lifetimeRow}>
            <View style={styles.lifetimeItem}>
              <Text style={styles.lifetimeValue}>{Math.floor(dashData.totalMinutes / 60)}h</Text>
              <Text style={styles.lifetimeLabel}>Total Study</Text>
            </View>
            <View style={styles.lifetimeItem}>
              <Text style={styles.lifetimeValue}>{notes.length}</Text>
              <Text style={styles.lifetimeLabel}>Notes</Text>
            </View>
            <View style={styles.lifetimeItem}>
              <Text style={styles.lifetimeValue}>{sessions.length}</Text>
              <Text style={styles.lifetimeLabel}>Sessions</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Launchpad</Text>
          <View style={styles.quickActionsRow}>
            <QuickActionButton icon="rocket-outline" label="Focus" color={Colors.primary} onPress={() => router.push('/focus')} delay={700} />
            <QuickActionButton icon="hourglass-outline" label="Timer" color={Colors.accent} onPress={() => router.push('/(tabs)/timer')} delay={800} />
            <QuickActionButton icon="create-outline" label="Notes" color={Colors.secondary} onPress={() => router.push('/(tabs)/notes')} delay={900} />
            <QuickActionButton icon="layers-outline" label="Flash" color="#FDCB6E" onPress={() => router.push('/(tabs)/cards')} delay={1000} />
          </View>
        </View>
        

        {/* Study Heatmap Section */}
      <ViewShot
        ref={heatmapRef}
        options={{
          format: "png",
          quality: 1,
          result: "tmpfile"
        }}
      >
      <View style={styles.heatmapCard}>
        <View style={styles.cardHeaderRow}>
          <View>
            <Text style={styles.chartTitle}>Study Heatmap</Text>
            <Text style={styles.cardSub}>Consistency over time</Text>
          </View>
          <View style={{flexDirection:"row", gap:10}}>

        <Pressable
          onPress={() =>
    shareHeatmapImage(heatmapRef, {
      title: "My Study Heatmap",
      message: "Consistency is key 🔥",
      debug: true
                })
              }
            >
          <Ionicons name="share-social-outline" size={18} color={Colors.textSecondary}/>
        </Pressable>
        <Pressable onPress={() => exportHeatmapPDF(heatmapData, formatMinutes)}>
          <Ionicons name="document-text-outline" size={18} color={Colors.textSecondary}/>
        </Pressable>
        </View>
        </View> 
        <View style={styles.heatmapGrid}>
          {heatmapData.map((day) => {
            let color = '#ebedf0'; // Default empty color
            if (day.level === 1) color = '#9be9a8';
            if (day.level === 2) color = '#40c463';
            if (day.level === 3) color = '#30a14e';
            if (day.level === 4) color = '#216e39';

            return (
              <TouchableOpacity
              key={day.date}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedDay(day);
              }}
              activeOpacity={0.6}
              style={[
                styles.heatmapSquare,
                { backgroundColor: color }
              ]}
            />
            );
          })}
        </View>
      </View>
      </ViewShot>
      {selectedDay && (
  <Animated.View
    entering={FadeInUp.springify()}
    style={styles.dayStatsCard}
  >
    <View style={styles.dayStatsHeader}>
      <View style={styles.dayStatsDateRow}>
        <Ionicons name="calendar-outline" size={18} color={Colors.primary} />
        <Text style={styles.dayStatsTitle}>{selectedDay.date}</Text>
      </View>

      <Pressable onPress={() => setSelectedDay(null)}>
        <Ionicons name="close-circle" size={22} color={Colors.textTertiary} />
      </Pressable>
    </View>

    <View style={styles.dayStatsDivider} />

    <View style={styles.dayStatsGrid}>

      <View style={styles.dayStatBox}>
        <View style={[styles.dayStatIcon,{backgroundColor:Colors.primary+'15'}]}>
          <Ionicons name="time-outline" size={18} color={Colors.primary} />
        </View>

        <Text style={styles.dayStatValue}>
          {formatMinutes(selectedDay.mins)}
        </Text>

        <Text style={styles.dayStatLabel}>
          Study Time
        </Text>
      </View>


      <View style={styles.dayStatBox}>
        <View style={[styles.dayStatIcon,{backgroundColor:Colors.accent+'15'}]}>
          <Ionicons name="layers-outline" size={18} color={Colors.accent} />
        </View>

        <Text style={styles.dayStatValue}>
          {selectedDay.count}
        </Text>

        <Text style={styles.dayStatLabel}>
          Sessions
        </Text>
      </View>

    </View>
  </Animated.View>
)}
        {dashData.dueCards.length > 0 && (
          <View style={styles.section}>
             <View style={styles.sectionHeader}>
               <Text style={styles.sectionTitle}>Due for Review</Text>
             </View>
             <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
                {dashData.dueCards.map((card) => (
                  <Pressable key={card.id} style={styles.miniCard} onPress={() => router.push('/(tabs)/cards')}>
                    <Text style={styles.miniCardText} numberOfLines={2}>{card.front}</Text>
                    <Ionicons name="chevron-forward-circle" size={20} color={Colors.accent} />
                  </Pressable>
                ))}
             </ScrollView>
          </View>
        )}

        {syllabi.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Subject Mastery</Text>
              <Pressable onPress={() => router.push('/(tabs)/syllabus')}>
                <Text style={styles.seeAll}>See All</Text>
              </Pressable>
            </View>
            {syllabi.slice(0, 3).map((s, idx) => {
              const subTopics = topics.filter(t => t.syllabusId === s.id);
              const progress = Storage.getSyllabusProgress(subTopics);
              const pending = subTopics.filter(t => t.status !== 'completed').length;
              return (
                <Animated.View key={s.id} entering={FadeInDown.delay(1100 + idx * 100)}>
                  <Pressable style={styles.subjectCard} onPress={() => router.push(`/syllabus/${s.id}`)}>
                    <View style={[styles.subjectColorTab, { backgroundColor: s.color }]} />
                    <View style={styles.subjectContent}>
                      <View style={styles.subjectHeaderRow}>
                        <Text style={styles.subjectName}>{s.name}</Text>
                        <Text style={[styles.pendingText, { color: s.color }]}>{pending} left</Text>
                      </View>
                      <View style={styles.progressContainer}>
                        <View style={styles.progressTrack}>
                          <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: s.color }]} />
                        </View>
                        <Text style={styles.progressPercentText}>{Math.round(progress)}%</Text>
                      </View>
                    </View>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        )}

        {sessions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Sessions</Text>
            <View style={styles.sessionBox}>
              {sessions.slice(-3).reverse().map((sess, i) => (
                <View key={sess.id} style={[styles.sessionRow, i === 2 && { borderBottomWidth: 0 }]}>
                  <View style={styles.sessionIcon}>
                    <Feather name="clock" size={14} color={Colors.textSecondary} />
                  </View>
                  <Text style={styles.sessionText}>{formatMinutes(sess.durationMinutes)} focus session</Text>
                  <Text style={styles.sessionTime}>{formatSessionTime(sess.startTime)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <Animated.View entering={FadeInUp.delay(1400)} style={styles.quoteBox}>
          <Ionicons name="quote" size={24} color={Colors.primary + '40'} />
          <Text style={styles.quoteText}>{quote.text}</Text>
          <Text style={styles.quoteAuthor}>— {quote.author}</Text>
        </Animated.View>

        <View style={{ height: 110 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 20 },
  greeting: { fontSize: 16, color: Colors.textSecondary, fontFamily: 'Inter_400Regular' },
  appName: { fontSize: 22, color: Colors.text, fontFamily: 'Inter_700Bold' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  streakChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FF9F4320', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  streakNum: { color: '#FF9F43', fontWeight: '800', fontSize: 14 },
  settingsBtn: { opacity: 0.8 },
  chartCard: { backgroundColor: Colors.surface, borderRadius: 20, padding: 16, marginBottom: 15, borderWidth: 1, borderColor: Colors.border },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  chartTitle: { fontSize: 15, color: Colors.text, fontFamily: 'Inter_700Bold' },
  cardSub: { fontSize: 11, color: Colors.textTertiary, marginTop: 2 },
  seeAllText: { fontSize: 12, color: Colors.primary, fontFamily: 'Inter_600SemiBold' },
  weekChart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 60 },
  weekDay: { alignItems: 'center', flex: 1 },
  barContainer: { width: 10, height: 50, backgroundColor: Colors.surfaceTertiary + '30', borderRadius: 5, justifyContent: 'flex-end', overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 5 },
  dayLabel: { fontSize: 9, color: Colors.textTertiary, marginTop: 8, fontFamily: 'Inter_600SemiBold' },
  insightCard: { backgroundColor: Colors.surface, borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: Colors.primary + '15', marginBottom: 12 },
  insightGradient: { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 10 },
  insightText: { flex: 1, color: Colors.textSecondary, fontSize: 12, lineHeight: 16, fontFamily: 'Inter_500Medium' },
  ringContainer: { alignItems: 'center', marginVertical: 20 },
  ringGlow: { position: 'absolute', width: RING_SIZE + 40, height: RING_SIZE + 40, borderRadius: (RING_SIZE + 40) / 2, backgroundColor: Colors.primary + '10' },
  ringWrap: { width: RING_SIZE, height: RING_SIZE, justifyContent: 'center', alignItems: 'center' },
  svgContainer: { position: 'absolute', width: RING_SIZE, height: RING_SIZE },
  ringBg: { width: RING_SIZE, height: RING_SIZE, borderRadius: RING_SIZE / 2, borderWidth: RING_STROKE, borderColor: Colors.surfaceTertiary, opacity: 0.3 },
  ringProgressOverlay: { position: 'absolute', width: RING_SIZE, height: RING_SIZE, alignItems: 'center', justifyContent: 'center' },
  ringProgressInner: { width: RING_SIZE, height: RING_SIZE, borderRadius: RING_SIZE / 2, borderWidth: RING_STROKE, borderColor: Colors.primary, borderLeftColor: 'transparent', borderBottomColor: 'transparent' },
  ringCenter: { alignItems: 'center' },
  ringPercent: { fontSize: 42, color: Colors.text, fontFamily: 'Inter_800ExtraBold' },
  ringLabel: { fontSize: 16, color: Colors.primary, fontFamily: 'Inter_700Bold' },
  ringGoal: { fontSize: 12, color: Colors.textTertiary, marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 30 },
  statPill: { flex: 1, backgroundColor: Colors.surface, borderRadius: 20, padding: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  statPillIcon: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  statPillValue: { fontSize: 16, color: Colors.text, fontWeight: '700' },
  statPillLabel: { fontSize: 10, color: Colors.textTertiary },
  lifetimeRow: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  lifetimeItem: { flex: 1, backgroundColor: Colors.surface, padding: 15, borderRadius: 16, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  lifetimeValue: { fontSize: 18, color: Colors.text, fontFamily: 'Inter_700Bold' },
  lifetimeLabel: { fontSize: 10, color: Colors.textTertiary, marginTop: 2 },
  section: { marginBottom: 25 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionTitle: { fontSize: 16, color: Colors.text, fontFamily: 'Inter_700Bold', marginBottom: 12 },
  seeAll: { color: Colors.primary, fontWeight: '600', fontSize: 13 },
  quickActionsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  quickAction: { alignItems: 'center', gap: 8 },
  quickActionGradient: { width: 64, height: 64, borderRadius: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  quickActionLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  horizontalScroll: { marginHorizontal: -20, paddingHorizontal: 20 },
  miniCard: { width: 150, backgroundColor: Colors.surface, padding: 15, borderRadius: 16, marginRight: 12, borderWidth: 1, borderColor: Colors.accent + '30', flexDirection: 'row', alignItems: 'center', gap: 10 },
  miniCardText: { flex: 1, fontSize: 12, color: Colors.textSecondary, lineHeight: 16 },
  subjectCard: { backgroundColor: Colors.surface, borderRadius: 18, marginBottom: 12, flexDirection: 'row', overflow: 'hidden', borderWidth: 1, borderColor: Colors.border },
  subjectColorTab: { width: 6 },
  subjectContent: { flex: 1, padding: 16 },
  subjectHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  subjectName: { fontSize: 15, color: Colors.text, fontFamily: 'Inter_600SemiBold' },
  pendingText: { fontSize: 11, fontWeight: '600' },
  progressContainer: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressTrack: { flex: 1, height: 6, backgroundColor: Colors.surfaceTertiary, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  progressPercentText: { fontSize: 12, color: Colors.textTertiary, width: 35, textAlign: 'right' },
  sessionBox: { backgroundColor: Colors.surface, borderRadius: 20, padding: 10, borderWidth: 1, borderColor: Colors.border },
  sessionRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: Colors.border },
  sessionIcon: { width: 28, height: 28, borderRadius: 8, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  sessionText: { flex: 1, fontSize: 13, color: Colors.textSecondary },
  sessionTime: { fontSize: 11, color: Colors.textTertiary },
  quoteBox: { backgroundColor: Colors.surface, padding: 25, borderRadius: 24, alignItems: 'center', borderWidth: 1, borderColor: Colors.border, marginTop: 10 },
  quoteText: { color: Colors.textSecondary, fontSize: 15, textAlign: 'center', fontStyle: 'italic', lineHeight: 24, marginVertical: 10 },
  quoteAuthor: { color: Colors.primary, fontWeight: '700', fontSize: 13 },
  heatmapCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 16,
    marginTop: 20,
    borderWidth: 1,
    marginBottom: 25,
    borderColor: Colors.border,
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10, // Squares ke beech ki space
    justifyContent: 'center',
  },
  heatmapSquare: {
    width: 19, // Thoda bada size for better clicking
    height: 19,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
  },
 dayStatsCard:{
  padding:18,
  borderRadius:18,
  backgroundColor:Colors.surface,
  borderWidth:1,
  borderColor:Colors.border,
  marginBottom: 25
},

dayStatsHeader:{
  flexDirection:'row',
  justifyContent:'space-between',
  alignItems:'center'
},

dayStatsDateRow:{
  flexDirection:'row',
  alignItems:'center',
  gap:6
},

dayStatsTitle:{
  fontSize:14,
  fontFamily:'Inter_700Bold',
  color:Colors.text
},

dayStatsDivider:{
  height:1,
  backgroundColor:Colors.border,
  marginVertical:14
  
},

dayStatsGrid:{
  flexDirection:'row',
  justifyContent:'space-between'
},

dayStatBox:{
  flex:1,
  alignItems:'center'
},

dayStatIcon:{
  width:38,
  height:38,
  borderRadius:10,
  justifyContent:'center',
  alignItems:'center',
  marginBottom:6
},

dayStatValue:{
  fontSize:18,
  fontFamily:'Inter_700Bold',
  color:Colors.text
},

dayStatLabel:{
  fontSize:11,
  color:Colors.textTertiary,
  marginTop:2
},
});