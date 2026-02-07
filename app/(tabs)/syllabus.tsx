import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, TextInput, Modal, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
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
      id: generateId(),
      name: name.trim(),
      description: description.trim(),
      createdDate: new Date().toISOString(),
      deadline: deadline.trim() || null,
      color: selectedColor,
    };
    await saveSyllabus(s);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setName(''); setDescription(''); setDeadline(''); setShowModal(false);
  };

  const handleDelete = (id: string, itemName: string) => {
    if (Platform.OS === 'web') {
      if (confirm(`Delete "${itemName}" and all its topics?`)) {
        deleteSyllabus(id);
      }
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
            <Ionicons name="book-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>No subjects yet</Text>
            <Text style={styles.emptyText}>Add your first subject to start tracking progress</Text>
          </View>
        ) : (
          syllabi.map((s, i) => {
            const subTopics = topics.filter(t => t.syllabusId === s.id);
            const progress = Storage.getSyllabusProgress(subTopics);
            const deadlineText = formatDeadline(s.deadline);
            return (
              <Animated.View key={s.id} entering={FadeInDown.delay(i * 60).springify()}>
                <Pressable
                  style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.98 }] }]}
                  onPress={() => router.push(`/syllabus/${s.id}`)}
                  onLongPress={() => handleDelete(s.id, s.name)}
                >
                  <View style={[styles.cardStripe, { backgroundColor: s.color }]} />
                  <View style={styles.cardContent}>
                    <View style={styles.cardTop}>
                      <Text style={styles.cardTitle} numberOfLines={1}>{s.name}</Text>
                      {deadlineText ? (
                        <View style={[styles.deadlineBadge, deadlineText === 'Overdue' && { backgroundColor: Colors.dangerLight }]}>
                          <Text style={[styles.deadlineText, deadlineText === 'Overdue' && { color: Colors.danger }]}>{deadlineText}</Text>
                        </View>
                      ) : null}
                    </View>
                    {s.description ? <Text style={styles.cardDesc} numberOfLines={1}>{s.description}</Text> : null}
                    <View style={styles.cardBottom}>
                      <View style={styles.topicCount}>
                        <Ionicons name="layers-outline" size={14} color={Colors.textSecondary} />
                        <Text style={styles.topicText}>{subTopics.length} topics</Text>
                      </View>
                      <View style={styles.progressWrap}>
                        <View style={styles.progressBg}>
                          <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: s.color }]} />
                        </View>
                        <Text style={[styles.progressNum, { color: s.color }]}>{progress}%</Text>
                      </View>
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
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Subject</Text>
              <Pressable onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Subject name"
              placeholderTextColor={Colors.textTertiary}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Description (optional)"
              placeholderTextColor={Colors.textTertiary}
              value={description}
              onChangeText={setDescription}
            />
            <TextInput
              style={styles.input}
              placeholder="Deadline (e.g., 2026-03-15)"
              placeholderTextColor={Colors.textTertiary}
              value={deadline}
              onChangeText={setDeadline}
            />
            <Text style={styles.colorLabel}>Color</Text>
            <View style={styles.colorRow}>
              {SYLLABUS_COLORS.map(c => (
                <Pressable
                  key={c}
                  onPress={() => setSelectedColor(c)}
                  style={[styles.colorDot, { backgroundColor: c }, selectedColor === c && styles.colorDotSelected]}
                />
              ))}
            </View>
            <Pressable
              style={[styles.createBtn, !name.trim() && { opacity: 0.5 }]}
              onPress={handleCreate}
              disabled={!name.trim()}
            >
              <Text style={styles.createBtnText}>Create Subject</Text>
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
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingHorizontal: 20 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 100, gap: 8 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold', color: Colors.text, marginTop: 8 },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, textAlign: 'center' },
  card: { backgroundColor: Colors.surface, borderRadius: 16, flexDirection: 'row', marginBottom: 12, overflow: 'hidden' },
  cardStripe: { width: 4 },
  cardContent: { flex: 1, padding: 16 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  cardTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: Colors.text, flex: 1, marginRight: 8 },
  deadlineBadge: { backgroundColor: Colors.warningLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  deadlineText: { fontSize: 11, fontFamily: 'Inter_500Medium', color: Colors.warning },
  cardDesc: { fontSize: 13, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, marginBottom: 8 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  topicCount: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  topicText: { fontSize: 12, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
  progressWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progressBg: { width: 60, height: 4, backgroundColor: Colors.borderLight, borderRadius: 2 },
  progressFill: { height: 4, borderRadius: 2 },
  progressNum: { fontSize: 13, fontFamily: 'Inter_700Bold' },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  input: { backgroundColor: Colors.surfaceSecondary, borderRadius: 12, padding: 14, fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.text, marginBottom: 12 },
  colorLabel: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.text, marginBottom: 10 },
  colorRow: { flexDirection: 'row', gap: 10, marginBottom: 20, flexWrap: 'wrap' },
  colorDot: { width: 32, height: 32, borderRadius: 16 },
  colorDotSelected: { borderWidth: 3, borderColor: Colors.text },
  createBtn: { backgroundColor: Colors.primary, borderRadius: 14, padding: 16, alignItems: 'center' },
  createBtnText: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#fff' },
});
