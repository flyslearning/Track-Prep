import React, { useState, useMemo } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, Pressable, TextInput, 
  Modal, Platform, Alert, KeyboardAvoidingView, TouchableWithoutFeedback 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, Topic } from '@/lib/storage';

const LEVEL_LABELS = ['Chapter', 'Topic', 'Sub-topic', 'Point'];

const calculateProgress = (itemId: string, allTopics: Topic[]): number => {
  const children = allTopics.filter(t => t.parentTopicId === itemId);
  if (children.length === 0) {
    const item = allTopics.find(t => t.id === itemId);
    return item?.status === 'completed' ? 100 : item?.status === 'in_progress' ? 50 : 0;
  }
  const totalProgress = children.reduce((acc, child) => {
    return acc + calculateProgress(child.id, allTopics);
  }, 0);
  return Math.round(totalProgress / children.length);
};

function TopicItem({ topic, allTopics, level, onToggle, onDelete, onAddChild }: {
  topic: Topic; allTopics: Topic[]; level: number;
  onToggle: (t: Topic) => void; onDelete: (id: string) => void; onAddChild: (parentId: string, level: number) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const children = allTopics.filter(t => t.parentTopicId === topic.id).sort((a, b) => a.order - b.order);
  const itemProgress = useMemo(() => calculateProgress(topic.id, allTopics), [allTopics, topic.id]);
  
  const getStatusUI = () => {
    if (itemProgress === 100) return { icon: 'checkmark-circle', color: Colors.success };
    if (itemProgress > 0) return { icon: 'pie-chart', color: Colors.warning };
    return { icon: 'ellipse-outline', color: Colors.textTertiary };
  };

  const ui = getStatusUI();

  return (
    <Animated.View layout={Layout.springify()} style={{ marginLeft: level > 0 ? 12 : 0 }}>
      <Pressable
        style={[
          styles.topicRow, 
          itemProgress === 100 && { borderColor: Colors.success + '40', backgroundColor: Colors.success + '05' }
        ]}
        onPress={() => onToggle(topic)}
        onLongPress={() => onDelete(topic.id)}
      >
        <View style={styles.rowLeft}>
            {children.length > 0 ? (
                <Pressable onPress={() => setExpanded(!expanded)} hitSlop={12}>
                    <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={16} color={Colors.textSecondary} />
                </Pressable>
            ) : <View style={{width: 16}} />}
            <Ionicons name={ui.icon as any} size={22} color={ui.color} />
        </View>
        
        <View style={styles.topicTextContainer}>
          <Text style={styles.levelLabel}>{LEVEL_LABELS[level] || 'Detail'} • {itemProgress}%</Text>
          <Text style={[styles.topicTitle, itemProgress === 100 && styles.topicCompleted]} numberOfLines={2}>
            {topic.title}
          </Text>
        </View>

        <Pressable onPress={() => onAddChild(topic.id, level + 1)} hitSlop={8} style={styles.addChildBtn}>
          <Ionicons name="add-circle-outline" size={22} color={Colors.primary} />
        </Pressable>
      </Pressable>

      {expanded && children.map(c => (
        <TopicItem 
          key={c.id} 
          topic={c} 
          allTopics={allTopics} 
          level={level + 1} 
          onToggle={onToggle} 
          onDelete={onDelete} 
          onAddChild={onAddChild} 
        />
      ))}
    </Animated.View>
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

  const totalProgress = useMemo(() => {
    if (rootTopics.length === 0) return 0;
    const sum = rootTopics.reduce((acc, root) => acc + calculateProgress(root.id, syllabusTopics), 0);
    return Math.round(sum / rootTopics.length);
  }, [rootTopics, syllabusTopics]);

  if (!syllabus) return <View style={styles.container}><Text style={styles.errorText}>Subject not found</Text></View>;

  const toggleStatus = async (t: Topic) => {
    const hasChildren = topics.some(child => child.parentTopicId === t.id);
    if (hasChildren) {
        Alert.alert("Auto-calculated", "This item's progress depends on its sub-topics.");
        return;
    }
    const nextStatus = t.status === 'completed' ? 'not_started' : 'completed';
    await saveTopic({ ...t, status: nextStatus });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleDelete = (topicId: string) => {
    const msg = "Deleting this will also remove all nested sub-items.";
    if (Platform.OS === 'web') {
       if (confirm(msg)) deleteTopic(topicId);
    } else {
      Alert.alert('Delete', msg, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteTopic(topicId) }
      ]);
    }
  };

  const openAddChild = (parentId: string | null, level: number) => {
    setAddParentId(parentId);
    setAddLevel(level);
    setNewTitle('');
    setShowAdd(true);
  };

  const handleAddTopic = async () => {
    if (!newTitle.trim()) return;
    const t: Topic = {
      id: generateId(),
      syllabusId: id!,
      parentTopicId: addParentId,
      level: addLevel,
      title: newTitle.trim(),
      status: 'not_started',
      estimatedMinutes: 0,
      notes: '',
      order: syllabusTopics.length
    };
    await saveTopic(t);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setNewTitle('');
    setShowAdd(false);
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 20 : insets.top }]}>
      <Animated.View entering={FadeInDown.duration(400)}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </Pressable>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>{syllabus.name}</Text>
            <Text style={styles.headerSub}>{syllabusTopics.length} total items</Text>
          </View>
          <Pressable onPress={() => openAddChild(null, 0)} style={styles.headerAdd}>
            <Ionicons name="add" size={26} color={Colors.primary} />
          </Pressable>
        </View>

        <View style={styles.progressSection}>
          <View style={styles.progressTextRow}>
             <Text style={styles.progressPct}>{totalProgress}%</Text>
             <Text style={styles.progressStatus}>Mastery</Text>
          </View>
          <View style={styles.progressBarBg}>
            <LinearGradient 
              colors={[syllabus.color, syllabus.color + '99']} 
              style={[styles.progressBarFill, { width: `${totalProgress}%` }]} 
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} 
            />
          </View>
        </View>
      </Animated.View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {rootTopics.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="book-outline" size={64} color={Colors.border} />
            <Text style={styles.emptyTitle}>No Chapters Yet</Text>
            <Text style={styles.emptyText}>Structure your syllabus to track progress</Text>
          </View>
        ) : (
          rootTopics.map(t => (
            <TopicItem 
              key={t.id} 
              topic={t} 
              allTopics={syllabusTopics} 
              level={0} 
              onToggle={toggleStatus} 
              onDelete={handleDelete} 
              onAddChild={openAddChild} 
            />
          ))
        )}
        <View style={{ height: 120 }} />
      </ScrollView>

      {/* FIXED MODAL FOR ANDROID KEYBOARD */}
      <Modal 
        visible={showAdd} 
        animationType="slide" 
        transparent 
        onRequestClose={() => setShowAdd(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
          style={styles.modalOverlay}
        >
          <TouchableWithoutFeedback onPress={() => setShowAdd(false)}>
            <View style={styles.modalBackgroundFiller} />
          </TouchableWithoutFeedback>
          
          <Animated.View 
            entering={FadeInDown} 
            style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom, 20) }]}
          >
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add {LEVEL_LABELS[addLevel] || 'Item'}</Text>
              <Pressable onPress={() => setShowAdd(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={Colors.textSecondary} />
              </Pressable>
            </View>

            <TextInput 
              style={styles.input} 
              placeholder={`${LEVEL_LABELS[addLevel]} title...`}
              placeholderTextColor={Colors.textTertiary} 
              value={newTitle} 
              onChangeText={setNewTitle} 
              autoFocus 
              onSubmitEditing={handleAddTopic}
            />

            <Pressable 
              style={[styles.createBtn, !newTitle.trim() && { opacity: 0.5 }]} 
              onPress={handleAddTopic} 
              disabled={!newTitle.trim()}
            >
              <LinearGradient colors={[Colors.primary, Colors.primary + 'CC']} style={styles.createBtnGradient}>
                <Text style={styles.createBtnText}>Add to Syllabus</Text>
              </LinearGradient>
            </Pressable>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, gap: 15 },
  backBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: Colors.text },
  headerSub: { fontSize: 13, color: Colors.textSecondary },
  headerAdd: { width: 42, height: 42, borderRadius: 14, backgroundColor: Colors.primary + '15', alignItems: 'center', justifyContent: 'center' },
  
  progressSection: { paddingHorizontal: 20, marginBottom: 25 },
  progressTextRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 8 },
  progressPct: { fontSize: 28, fontFamily: 'Inter_800ExtraBold', color: Colors.text },
  progressStatus: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.textSecondary },
  progressBarBg: { height: 10, backgroundColor: Colors.surfaceTertiary, borderRadius: 5, overflow: 'hidden' },
  progressBarFill: { height: 10, borderRadius: 5 },

  scrollContent: { paddingHorizontal: 16 },
  topicRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 16, 
    borderRadius: 20, 
    marginBottom: 10, 
    backgroundColor: Colors.surface, 
    borderWidth: 1, 
    borderColor: Colors.border,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, marginRight: 10 },
  topicTextContainer: { flex: 1 },
  levelLabel: { fontSize: 10, fontFamily: 'Inter_700Bold', color: Colors.textTertiary, textTransform: 'uppercase', marginBottom: 2 },
  topicTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: Colors.text },
  topicCompleted: { color: Colors.textTertiary, textDecorationLine: 'line-through' },
  addChildBtn: { padding: 4 },

  empty: { alignItems: 'center', justifyContent: 'center', marginTop: 80, gap: 15 },
  emptyTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.textSecondary },
  emptyText: { fontSize: 15, color: Colors.textTertiary, textAlign: 'center', paddingHorizontal: 40 },
  errorText: { textAlign: 'center', marginTop: 50, color: 'red' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalBackgroundFiller: { ...StyleSheet.absoluteFillObject },
  modalContent: { backgroundColor: Colors.background, borderTopLeftRadius: 35, borderTopRightRadius: 35, padding: 25 },
  modalHandle: { width: 50, height: 6, borderRadius: 3, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 25 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  modalTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', color: Colors.text },
  closeBtn: { padding: 5 },
  input: { backgroundColor: Colors.surface, borderRadius: 18, padding: 20, fontSize: 17, color: Colors.text, marginBottom: 20, borderWidth: 1, borderColor: Colors.border },
  createBtn: { borderRadius: 20, overflow: 'hidden', elevation: 5, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
  createBtnGradient: { padding: 20, alignItems: 'center' },
  createBtnText: { fontSize: 17, fontFamily: 'Inter_700Bold', color: '#fff' },
});