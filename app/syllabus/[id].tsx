import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, TextInput, Modal, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, Topic } from '@/lib/storage';
import { Storage } from '@/lib/storage';

function TopicItem({ topic, allTopics, level, onToggle, onDelete, onAddChild }: {
  topic: Topic; allTopics: Topic[]; level: number;
  onToggle: (t: Topic) => void; onDelete: (id: string) => void; onAddChild: (parentId: string, level: number) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const children = allTopics.filter(t => t.parentTopicId === topic.id).sort((a, b) => a.order - b.order);
  const statusColor = topic.status === 'completed' ? Colors.success : topic.status === 'in_progress' ? Colors.warning : Colors.textTertiary;
  const statusIcon = topic.status === 'completed' ? 'checkmark-circle' : topic.status === 'in_progress' ? 'time' : 'ellipse-outline';

  return (
    <View style={{ marginLeft: level * 16 }}>
      <Pressable
        style={[styles.topicRow, topic.status === 'completed' && { borderColor: Colors.success + '30' }]}
        onPress={() => onToggle(topic)}
        onLongPress={() => onDelete(topic.id)}
      >
        {children.length > 0 && (
          <Pressable onPress={() => setExpanded(!expanded)} hitSlop={8}>
            <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={16} color={Colors.textSecondary} />
          </Pressable>
        )}
        <Ionicons name={statusIcon as any} size={20} color={statusColor} />
        <Text style={[styles.topicTitle, topic.status === 'completed' && styles.topicCompleted]} numberOfLines={1}>{topic.title}</Text>
        <Pressable onPress={() => onAddChild(topic.id, topic.level + 1)} hitSlop={8}>
          <Ionicons name="add-circle-outline" size={18} color={Colors.textTertiary} />
        </Pressable>
      </Pressable>
      {expanded && children.map(c => (
        <TopicItem key={c.id} topic={c} allTopics={allTopics} level={level + 1} onToggle={onToggle} onDelete={onDelete} onAddChild={onAddChild} />
      ))}
    </View>
  );
}

export default function SyllabusDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { syllabi, topics, saveTopic, deleteTopic } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [addParentId, setAddParentId] = useState<string | null>(null);
  const [addLevel, setAddLevel] = useState(0);

  const syllabus = syllabi.find(s => s.id === id);
  const syllabusTopics = useMemo(() => topics.filter(t => t.syllabusId === id), [topics, id]);
  const rootTopics = syllabusTopics.filter(t => !t.parentTopicId).sort((a, b) => a.order - b.order);
  const progress = Storage.getSyllabusProgress(syllabusTopics);

  if (!syllabus) return <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}><Text style={styles.errorText}>Subject not found</Text></View>;

  const toggleStatus = async (t: Topic) => {
    const nextStatus = t.status === 'not_started' ? 'in_progress' : t.status === 'in_progress' ? 'completed' : 'not_started';
    await saveTopic({ ...t, status: nextStatus }); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleDelete = (topicId: string) => {
    if (Platform.OS === 'web') { if (confirm('Delete this topic and its subtopics?')) deleteTopic(topicId); }
    else { Alert.alert('Delete Topic', 'Delete this topic and its subtopics?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => deleteTopic(topicId) }]); }
  };

  const openAddChild = (parentId: string | null, level: number) => { setAddParentId(parentId); setAddLevel(level); setNewTitle(''); setShowAdd(true); };
  const handleAddTopic = async () => {
    if (!newTitle.trim()) return;
    const t: Topic = { id: generateId(), syllabusId: id!, parentTopicId: addParentId, level: addLevel, title: newTitle.trim(), status: 'not_started', estimatedMinutes: 0, notes: '', order: syllabusTopics.length };
    await saveTopic(t); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); setNewTitle(''); setShowAdd(false);
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <Animated.View entering={FadeInDown.springify()}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={Colors.text} /></Pressable>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle} numberOfLines={1}>{syllabus.name}</Text>
            <Text style={styles.headerSub}>{syllabusTopics.length} topics</Text>
          </View>
          <Pressable onPress={() => openAddChild(null, 0)} style={styles.headerAdd}><Ionicons name="add" size={24} color={Colors.primary} /></Pressable>
        </View>
        <View style={styles.progressSection}>
          <View style={styles.progressBarBg}>
            <LinearGradient colors={[syllabus.color, syllabus.color + 'AA']} style={[styles.progressBarFill, { width: `${progress}%` }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
          </View>
          <Text style={[styles.progressLabel, { color: syllabus.color }]}>{progress}% complete</Text>
        </View>
      </Animated.View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {rootTopics.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Ionicons name="layers-outline" size={40} color={Colors.textTertiary} /></View>
            <Text style={styles.emptyTitle}>No topics yet</Text>
            <Text style={styles.emptyText}>Tap + to add your first topic</Text>
          </View>
        ) : (
          rootTopics.map(t => <TopicItem key={t.id} topic={t} allTopics={syllabusTopics} level={0} onToggle={toggleStatus} onDelete={handleDelete} onAddChild={openAddChild} />)
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
      <Modal visible={showAdd} animationType="slide" transparent>
        <Animated.View entering={FadeIn} style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 16 }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{addParentId ? 'Add Subtopic' : 'Add Topic'}</Text>
              <Pressable onPress={() => setShowAdd(false)}><Ionicons name="close" size={24} color={Colors.text} /></Pressable>
            </View>
            <TextInput style={styles.input} placeholder="Topic title" placeholderTextColor={Colors.textTertiary} value={newTitle} onChangeText={setNewTitle} autoFocus />
            <Pressable style={[styles.createBtn, !newTitle.trim() && { opacity: 0.5 }]} onPress={handleAddTopic} disabled={!newTitle.trim()}>
              <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={styles.createBtnGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={styles.createBtnText}>Add Topic</Text>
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
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  headerSub: { fontSize: 13, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
  headerAdd: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary + '20', alignItems: 'center', justifyContent: 'center' },
  progressSection: { paddingHorizontal: 20, marginBottom: 16 },
  progressBarBg: { height: 6, backgroundColor: Colors.surfaceTertiary, borderRadius: 3, marginBottom: 6, overflow: 'hidden' },
  progressBarFill: { height: 6, borderRadius: 3 },
  progressLabel: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  scrollContent: { paddingHorizontal: 16 },
  topicRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, marginBottom: 6, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  topicTitle: { flex: 1, fontSize: 15, fontFamily: 'Inter_500Medium', color: Colors.text },
  topicCompleted: { textDecorationLine: 'line-through', color: Colors.textSecondary },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
  errorText: { fontSize: 16, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, textAlign: 'center', paddingTop: 100 },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.backgroundCard, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.surfaceTertiary, alignSelf: 'center', marginBottom: 16 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  input: { backgroundColor: Colors.surfaceSecondary, borderRadius: 14, padding: 14, fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.text, marginBottom: 16, borderWidth: 1, borderColor: Colors.border },
  createBtn: { borderRadius: 16, overflow: 'hidden' },
  createBtnGradient: { padding: 16, alignItems: 'center', borderRadius: 16 },
  createBtnText: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: '#fff' },
});
