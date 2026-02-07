import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, TextInput, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, ChecklistItem } from '@/lib/storage';

export default function NoteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { notes, saveNote } = useApp();

  const note = notes.find(n => n.id === id);
  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const [tags, setTags] = useState(note?.tags.join(', ') || '');
  const [checklist, setChecklist] = useState<ChecklistItem[]>(note?.checklist || []);
  const [newCheckItem, setNewCheckItem] = useState('');
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setTags(note.tags.join(', '));
      setChecklist(note.checklist);
    }
  }, [id]);

  const handleSave = async () => {
    if (!note) return;
    await saveNote({
      ...note,
      title: title.trim(),
      content: content.trim(),
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      checklist,
      updatedAt: new Date().toISOString(),
    });
    setHasChanges(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const togglePin = async () => {
    if (!note) return;
    await saveNote({ ...note, pinned: !note.pinned, updatedAt: new Date().toISOString() });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const toggleCheck = (itemId: string) => {
    setChecklist(prev => prev.map(c => c.id === itemId ? { ...c, checked: !c.checked } : c));
    setHasChanges(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const addCheckItem = () => {
    if (!newCheckItem.trim()) return;
    setChecklist(prev => [...prev, { id: generateId(), text: newCheckItem.trim(), checked: false }]);
    setNewCheckItem('');
    setHasChanges(true);
  };

  const removeCheckItem = (itemId: string) => {
    setChecklist(prev => prev.filter(c => c.id !== itemId));
    setHasChanges(true);
  };

  if (!note) return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <Text style={styles.errorText}>Note not found</Text>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => { if (hasChanges) handleSave(); router.back(); }} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <View style={styles.headerActions}>
          <Pressable onPress={togglePin} style={styles.headerBtn}>
            <Ionicons name={note.pinned ? 'pin' : 'pin-outline'} size={20} color={note.pinned ? Colors.accent : Colors.textSecondary} />
          </Pressable>
          {hasChanges && (
            <Pressable onPress={handleSave} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>Save</Text>
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <TextInput
          style={styles.titleInput}
          placeholder="Note title"
          placeholderTextColor={Colors.textTertiary}
          value={title}
          onChangeText={v => { setTitle(v); setHasChanges(true); }}
        />
        <TextInput
          style={styles.tagsInput}
          placeholder="Tags (comma separated)"
          placeholderTextColor={Colors.textTertiary}
          value={tags}
          onChangeText={v => { setTags(v); setHasChanges(true); }}
        />
        <TextInput
          style={styles.contentInput}
          placeholder="Start writing..."
          placeholderTextColor={Colors.textTertiary}
          value={content}
          onChangeText={v => { setContent(v); setHasChanges(true); }}
          multiline
          textAlignVertical="top"
        />

        <View style={styles.checkSection}>
          <Text style={styles.checkSectionTitle}>Checklist</Text>
          {checklist.map(item => (
            <View key={item.id} style={styles.checkRow}>
              <Pressable onPress={() => toggleCheck(item.id)} style={styles.checkBox}>
                <Ionicons
                  name={item.checked ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={item.checked ? Colors.primary : Colors.textTertiary}
                />
              </Pressable>
              <Text style={[styles.checkText, item.checked && styles.checkTextDone]}>{item.text}</Text>
              <Pressable onPress={() => removeCheckItem(item.id)} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
              </Pressable>
            </View>
          ))}
          <View style={styles.addCheckRow}>
            <TextInput
              style={styles.addCheckInput}
              placeholder="Add item..."
              placeholderTextColor={Colors.textTertiary}
              value={newCheckItem}
              onChangeText={setNewCheckItem}
              onSubmitEditing={addCheckItem}
              returnKeyType="done"
            />
            <Pressable onPress={addCheckItem} disabled={!newCheckItem.trim()}>
              <Ionicons name="add-circle" size={24} color={newCheckItem.trim() ? Colors.primary : Colors.textTertiary} />
            </Pressable>
          </View>
        </View>
        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surfaceSecondary, alignItems: 'center', justifyContent: 'center' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8 },
  saveBtnText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  scrollContent: { paddingHorizontal: 20 },
  titleInput: { fontSize: 24, fontFamily: 'Inter_700Bold', color: Colors.text, marginBottom: 8, paddingVertical: 4 },
  tagsInput: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, marginBottom: 16, paddingVertical: 4 },
  contentInput: { fontSize: 16, fontFamily: 'Inter_400Regular', color: Colors.text, lineHeight: 24, minHeight: 200 },
  checkSection: { marginTop: 24, backgroundColor: Colors.surface, borderRadius: 16, padding: 16 },
  checkSectionTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.text, marginBottom: 12 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  checkBox: { width: 24 },
  checkText: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.text },
  checkTextDone: { textDecorationLine: 'line-through', color: Colors.textTertiary },
  addCheckRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: Colors.borderLight, marginTop: 8 },
  addCheckInput: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.text, paddingVertical: 6 },
  errorText: { fontSize: 16, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, textAlign: 'center', paddingTop: 100 },
});
