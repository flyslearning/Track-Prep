import React, { useState, useEffect, useMemo } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, Pressable, TextInput, 
  Modal, Platform, Alert, KeyboardAvoidingView 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import DateTimePicker from '@react-native-community/datetimepicker';

import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, Syllabus, Storage } from '@/lib/storage';
import { SYLLABUS_COLORS } from '@/lib/helpers';

// Configure Notification Behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function SyllabusScreen() {
  const insets = useSafeAreaInsets();
  const { syllabi, topics, saveSyllabus, deleteSyllabus } = useApp();

  // Form States
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [selectedColor, setSelectedColor] = useState(SYLLABUS_COLORS[0]);

  // New Features
  const [searchQuery, setSearchQuery] = useState('');
  const [sortByDeadline, setSortByDeadline] = useState(true); // true = deadline, false = alphabetical

  // Detect Expo Go
  const isExpoGo = Constants.appOwnership === 'expo';

  // Request Permissions & Set Android Channel
  useEffect(() => {
    (async () => {
      if (!isExpoGo) {
        const { status } = await Notifications.requestPermissionsAsync();
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
          });
        }
      }
    })();
  }, []);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  };

  const getUrgency = (dateStr: string | null) => {
    if (!dateStr) return null;
    const target = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diff < 0) return { label: 'Overdue', color: Colors.danger };
    if (diff === 0) return { label: 'Today', color: '#F59E0B' };
    if (diff <= 3) return { label: `${diff}d left`, color: '#6366F1' };
    return { label: formatDate(target), color: Colors.textSecondary };
  };

  const handleCreate = async () => {
    if (!name.trim()) return;

    const sId = generateId();

    if (!isExpoGo) {
      try {
        const triggerDate = new Date(selectedDate);
        triggerDate.setDate(triggerDate.getDate() - 2);
        triggerDate.setHours(9, 0, 0, 0);

        if (triggerDate > new Date()) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `Upcoming Deadline: ${name.trim()} 📚`,
              body: `Your exam/deadline is in 2 days. Keep studying!`,
              sound: 'default',
            },
            trigger: {
              date: triggerDate,
            } as Notifications.DateTriggerInput,
          });
        }
      } catch (err) {
        console.warn("Notification error:", err);
      }
    }

    const s: Syllabus = {
      id: sId,
      name: name.trim(),
      description: description.trim(),
      createdDate: new Date().toISOString(),
      deadline: selectedDate.toISOString(),
      color: selectedColor,
    };

    await saveSyllabus(s);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    setName('');
    setDescription('');
    setSelectedDate(new Date());
    setShowModal(false);
  };

  const handleDeleteSyllabus = (id: string, itemName: string) => {
    Alert.alert('Delete Subject', `Delete "${itemName}" and all its topics?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteSyllabus(id) },
    ]);
  };

  // FILTERED + SORTED SYLLABI
  const filteredSyllabi = useMemo(() => {
    const filtered = syllabi.filter(s => 
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
    if (sortByDeadline) {
      return filtered.sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
    } else {
      return filtered.sort((a, b) => a.name.localeCompare(b.name));
    }
  }, [syllabi, searchQuery, sortByDeadline]);

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Syllabus</Text>
          <Text style={styles.headerSub}>{syllabi.length} subjects active</Text>
        </View>
        <Pressable 
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowModal(true);
          }} 
          style={styles.addBtn}
        >
          <Ionicons name="add" size={28} color={Colors.primary} />
        </Pressable>
      </View>

      {/* SEARCH BAR + SORT */}
      <View style={styles.searchRow}>
        <TextInput 
          style={styles.searchInput}
          placeholder="Search subjects..."
          placeholderTextColor={Colors.textTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <Pressable style={styles.sortBtn} onPress={() => setSortByDeadline(!sortByDeadline)}>
          <Ionicons name={sortByDeadline ? "calendar-outline" : "swap-vertical-outline"} size={22} color={Colors.primary} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {filteredSyllabi.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="book-outline" size={40} color={Colors.textTertiary} />
            </View>
            <Text style={styles.emptyTitle}>{searchQuery ? "No matching subjects" : "No subjects yet"}</Text>
            <Text style={styles.emptyText}>
              {searchQuery ? "Try a different keyword." : "Add your first subject to start tracking progress"}
            </Text>
          </View>
        ) : (
          filteredSyllabi.map((s, i) => {
            const subTopics = topics.filter(t => t.syllabusId === s.id);
            const progress = Storage.getSyllabusProgress(subTopics);
            const urgency = getUrgency(s.deadline);
            const isCompleted = progress === 100 && subTopics.length > 0;

            return (
              <Animated.View 
                key={s.id} 
                entering={FadeInDown.delay(i * 80)} 
                layout={Layout.springify()}
              >
                <Pressable
                  style={({ pressed }) => [
                    styles.card, 
                    pressed && { transform: [{ scale: 0.98 }] },
                    isCompleted && { borderColor: s.color + '50' }
                  ]}
                  onPress={() => router.push(`/syllabus/${s.id}`)}
                  onLongPress={() => handleDeleteSyllabus(s.id, s.name)}
                >
                  <View style={styles.cardTop}>
                    <View style={[styles.cardIconBg, { backgroundColor: s.color + '20' }]}>
                      <Ionicons name={isCompleted ? "checkmark-circle" : "book"} size={22} color={s.color} />
                    </View>
                    {urgency && (
                      <View style={[styles.deadlineBadge, { backgroundColor: urgency.color + '10', borderColor: urgency.color + '30' }]}>
                        <Text style={[styles.deadlineText, { color: urgency.color }]}>{urgency.label}</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.cardTitle} numberOfLines={1}>{s.name}</Text>
                  <Text style={styles.cardDesc} numberOfLines={1}>{s.description || 'No notes added'}</Text>

                  <View style={styles.cardBottom}>
                    <Text style={styles.topicText}>{subTopics.length} Topics</Text>
                    <View style={styles.progressWrap}>
                      <View style={styles.progressBg}>
                        <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: s.color }]} />
                      </View>
                      <Text style={[styles.progressNum, { color: s.color }]}>{progress}%</Text>
                    </View>
                  </View>
                </Pressable>
              </Animated.View>
            );
          })
        )}
      </ScrollView>

      {/* Creation Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHandle} />
            
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Subject</Text>
              <Pressable onPress={() => setShowModal(false)}><Ionicons name="close" size={26} color={Colors.text} /></Pressable>
            </View>

            <ScrollView bounceless showsVerticalScrollIndicator={false}>
              <TextInput 
                style={styles.input} 
                placeholder="Subject name (e.g. Physics)" 
                placeholderTextColor={Colors.textTertiary} 
                value={name} 
                onChangeText={setName} 
              />
              <TextInput 
                style={[styles.input, { height: 80, textAlignVertical: 'top' }]} 
                placeholder="Notes (Optional)" 
                placeholderTextColor={Colors.textTertiary} 
                multiline
                value={description} 
                onChangeText={setDescription} 
              />

              <Pressable onPress={() => setShowPicker(true)} style={styles.dateSelector}>
                <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
                <Text style={styles.dateSelectorText}>Deadline: {formatDate(selectedDate)}</Text>
                <View style={styles.reminderFlag}><Text style={styles.reminderText}>-2d Alert</Text></View>
              </Pressable>

              {showPicker && (
                <DateTimePicker
                  value={selectedDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  minimumDate={new Date()}
                  onChange={(e, date) => {
                    setShowPicker(Platform.OS === 'ios');
                    if (date) setSelectedDate(date);
                  }}
                />
              )}

              <Text style={styles.colorLabel}>Theme Color</Text>
              <View style={styles.colorRow}>
                {SYLLABUS_COLORS.map(c => (
                  <Pressable 
                    key={c} 
                    onPress={() => setSelectedColor(c)} 
                    style={[styles.colorDot, { backgroundColor: c }, selectedColor === c && styles.colorDotSelected]} 
                  />
                ))}
              </View>

              <Pressable style={styles.createBtn} onPress={handleCreate}>
                <LinearGradient 
                  colors={[Colors.primary, '#4F46E5']} 
                  style={styles.createBtnGradient} 
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                >
                  <Text style={styles.createBtnText}>Create Subject & Notify</Text>
                </LinearGradient>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
  title: { fontSize: 32, fontFamily: 'Inter_700Bold', color: Colors.text },
  headerSub: { fontSize: 14, color: Colors.textSecondary, marginTop: -2 },
  addBtn: { width: 48, height: 48, borderRadius: 16, backgroundColor: Colors.primary + '15', alignItems: 'center', justifyContent: 'center' },
  
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100 },

  searchRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 12, gap: 12 },
  searchInput: { flex: 1, backgroundColor: Colors.surfaceSecondary, borderRadius: 16, padding: 12, fontSize: 16, color: Colors.text },
  sortBtn: { padding: 12, backgroundColor: Colors.surfaceSecondary, borderRadius: 16 },

  card: { backgroundColor: Colors.surface, borderRadius: 24, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: Colors.border, elevation: 2 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  cardIconBg: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  deadlineBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1 },
  deadlineText: { fontSize: 11, fontFamily: 'Inter_700Bold' },
  cardTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  cardDesc: { fontSize: 14, color: Colors.textSecondary, marginTop: 4, marginBottom: 16 },
  
  cardBottom: { marginTop: 4 },
  topicText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: Colors.textTertiary, marginBottom: 8 },
  progressWrap: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  progressBg: { flex: 1, height: 8, backgroundColor: Colors.surfaceTertiary, borderRadius: 10, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 10 },
  progressNum: { fontSize: 14, fontFamily: 'Inter_800ExtraBold', width: 40, textAlign: 'right' },

  empty: { alignItems: 'center', marginTop: 100 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', paddingHorizontal: 40, marginTop: 8 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.backgroundCard, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, maxHeight: '90%' },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.surfaceTertiary, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: Colors.text },
  
  input: { backgroundColor: Colors.surfaceSecondary, borderRadius: 16, padding: 18, fontSize: 16, color: Colors.text, marginBottom: 16, borderWidth: 1, borderColor: Colors.border },
  dateSelector: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F9FF', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#BAE6FD', marginBottom: 20 },
  dateSelectorText: { flex: 1, marginLeft: 12, fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#0369A1' },
  reminderFlag: { backgroundColor: '#0EA5E9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  reminderText: { color: '#FFF', fontSize: 10, fontWeight: '800' },

  colorLabel: { fontSize: 16, fontFamily: 'Inter_700Bold', color: Colors.text, marginBottom: 12 },
  colorRow: { flexDirection: 'row', gap: 12, marginBottom: 30, flexWrap: 'wrap' },
  colorDot: { width: 40, height: 40, borderRadius: 20 },
  colorDotSelected: { borderWidth: 3, borderColor: Colors.text, transform: [{ scale: 1.1 }] },
  
  createBtn: { borderRadius: 18, overflow: 'hidden' },
  createBtnGradient: { paddingVertical: 18, alignItems: 'center' },
  createBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#fff' },
});
