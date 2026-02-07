import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, TextInput, Modal, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, Syllabus } from '@/lib/storage';
import { SYLLABUS_COLORS, formatDeadline } from '@/lib/helpers';
import { Storage } from '@/lib/storage';

export default function SyllabusScreen() {
  const insets = useSafeAreaInsets();
  const { syllabi, topics, saveSyllabus, deleteSyllabus } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [selectedColor, setSelectedColor] = useState(SYLLABUS_COLORS[0]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    const s: Syllabus = {
      id: generateId(), name: name.trim(), description: description.trim(),
      createdDate: new Date().toISOString(), deadline: deadline.trim() || null, color: selectedColor,
    };
    await saveSyllabus(s);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setName(''); setDescription(''); setDeadline(''); setShowModal(false);
  };

  const handleDelete = (id: string, itemName: string) => {
    if (Platform.OS === 'web') {
      if (confirm(`Delete "${itemName}" and all its topics?`)) deleteSyllabus(id);
    } else {
      Alert.alert('Delete Subject', `Delete "${itemName}" and all its topics?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteSyllabus(id) },
      ]);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Syllabus</Text>
        <Pressable onPress={() => setShowModal(true)} style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.7 }]}>
          <Ionicons name="add" size={24} color={Colors.primary} />
        </Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {syllabi.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Ionicons name="book-outline" size={40} color={Colors.textTertiary} /></View>
            <Text style={styles.emptyTitle}>No subjects yet</Text>
            <Text style={styles.emptyText}>Add your first subject to start tracking progress</Text>
            <Pressable onPress={() => setShowModal(true)} style={styles.emptyBtn}>
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={styles.emptyBtnText}>Create Subject</Text>
            </Pressable>
          </View>
        ) : (
          syllabi.map((s, i) => {
            const subTopics = topics.filter(t => t.syllabusId === s.id);
            const progress = Storage.getSyllabusProgress(subTopics);
            const deadlineText = formatDeadline(s.deadline);
            return (
              <Animated.View key={s.id} entering={FadeInDown.delay(i * 80).springify()}>
                <Pressable
                  style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.97 }] }]}
                  onPress={() => router.push(`/syllabus/${s.id}`)}
                  onLongPress={() => handleDelete(s.id, s.name)}
                >
                  <View style={styles.cardTop}>
                    <View style={[styles.cardIconBg, { backgroundColor: s.color + '20' }]}>
                      <Ionicons name="book" size={20} color={s.color} />
                    </View>
                    {deadlineText ? (
                      <View style={[styles.deadlineBadge, deadlineText === 'Overdue' && { backgroundColor: Colors.dangerLight, borderColor: Colors.danger + '30' }]}>
                        <Text style={[styles.deadlineText, deadlineText === 'Overdue' && { color: Colors.danger }]}>{deadlineText}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.cardTitle} numberOfLines={1}>{s.name}</Text>
                  {s.description ? <Text style={styles.cardDesc} numberOfLines={1}>{s.description}</Text> : null}
                  <View style={styles.cardBottom}>
                    <Text style={styles.topicText}>{subTopics.length} topics</Text>
                    <View style={styles.progressWrap}>
                      <View style={styles.progressBg}>
                        <LinearGradient colors={[s.color, s.color + 'AA']} style={[styles.progressFill, { width: `${progress}%` }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
                      </View>
                      <Text style={[styles.progressNum, { color: s.color }]}>{progress}%</Text>
                    </View>
                  </View>
                </Pressable>
              </Animated.View>
            );
          })
        )}
        <View style={{ height: 120 }} />
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <Animated.View entering={FadeIn} style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 16 }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Subject</Text>
              <Pressable onPress={() => setShowModal(false)}><Ionicons name="close" size={24} color={Colors.text} /></Pressable>
            </View>
            <TextInput style={styles.input} placeholder="Subject name" placeholderTextColor={Colors.textTertiary} value={name} onChangeText={setName} />
            <TextInput style={styles.input} placeholder="Description (optional)" placeholderTextColor={Colors.textTertiary} value={description} onChangeText={setDescription} />
            <TextInput style={styles.input} placeholder="Deadline (YYYY-MM-DD)" placeholderTextColor={Colors.textTertiary} value={deadline} onChangeText={setDeadline} />
            <Text style={styles.colorLabel}>Color</Text>
            <View style={styles.colorRow}>
              {SYLLABUS_COLORS.map(c => (
                <Pressable key={c} onPress={() => setSelectedColor(c)} style={[styles.colorDot, { backgroundColor: c }, selectedColor === c && styles.colorDotSelected]} />
              ))}
            </View>
            <Pressable style={[styles.createBtn, !name.trim() && { opacity: 0.4 }]} onPress={handleCreate} disabled={!name.trim()}>
              <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={styles.createBtnGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={styles.createBtnText}>Create Subject</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </Animated.View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.text },
  addBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.primary + '20', alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingHorizontal: 20 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, textAlign: 'center', maxWidth: 250 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12, marginTop: 16 },
  emptyBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  card: { backgroundColor: Colors.surface, borderRadius: 20, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: Colors.border },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardIconBg: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  deadlineBadge: { backgroundColor: Colors.warningLight, borderWidth: 1, borderColor: Colors.warning + '30', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  deadlineText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: Colors.warning },
  cardTitle: { fontSize: 17, fontFamily: 'Inter_700Bold', color: Colors.text, marginBottom: 4 },
  cardDesc: { fontSize: 13, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, marginBottom: 10 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  topicText: { fontSize: 12, fontFamily: 'Inter_500Medium', color: Colors.textTertiary },
  progressWrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressBg: { width: 80, height: 5, backgroundColor: Colors.surfaceTertiary, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 5, borderRadius: 3 },
  progressNum: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.backgroundCard, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.surfaceTertiary, alignSelf: 'center', marginBottom: 16 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', color: Colors.text },
  input: { backgroundColor: Colors.surfaceSecondary, borderRadius: 14, padding: 16, fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.text, marginBottom: 12, borderWidth: 1, borderColor: Colors.border },
  colorLabel: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.text, marginBottom: 12, marginTop: 4 },
  colorRow: { flexDirection: 'row', gap: 10, marginBottom: 24, flexWrap: 'wrap' },
  colorDot: { width: 34, height: 34, borderRadius: 17 },
  colorDotSelected: { borderWidth: 3, borderColor: '#fff' },
  createBtn: { borderRadius: 16, overflow: 'hidden' },
  createBtnGradient: { paddingVertical: 16, alignItems: 'center', borderRadius: 16 },
  createBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#fff' },
});
