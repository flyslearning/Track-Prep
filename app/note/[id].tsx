import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, Pressable, TextInput, 
  Platform, KeyboardAvoidingView, Keyboard 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';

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

  const scrollRef = useRef<ScrollView>(null);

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
      updatedAt: new Date().toISOString() 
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
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const removeCheckItem = (itemId: string) => {
    setChecklist(prev => prev.filter(c => c.id !== itemId));
    setHasChanges(true);
  };

  if (!note) return (
    <View style={[styles.container, { paddingTop: insets.top, justifyContent: 'center' }]}>
      <Text style={styles.errorText}>Note not found</Text>
    </View>
  );

  const charCount = content.length;
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <View style={styles.container}>
      {/* Header - Fixed to top */}
      <View style={[styles.header, { paddingTop: Platform.OS === 'ios' ? insets.top : insets.top + 10 }]}>
        <Pressable 
          onPress={() => { if (hasChanges) handleSave(); router.back(); }} 
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </Pressable>
        
        <View style={styles.headerActions}>
          <Text style={styles.syncStatus}>{hasChanges ? 'Unsaved' : 'Saved'}</Text>
          <Pressable onPress={togglePin} style={styles.headerBtn}>
            <Ionicons 
              name={note.pinned ? 'pin' : 'pin-outline'} 
              size={22} 
              color={note.pinned ? Colors.primary : Colors.textTertiary} 
            />
          </Pressable>
          {hasChanges && (
            <Pressable onPress={handleSave} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>Save</Text>
            </Pressable>
          )}
        </View>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        style={{ flex: 1 }}
      >
        <ScrollView 
          ref={scrollRef}
          showsVerticalScrollIndicator={false} 
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + 150 } // Extra padding to ensure content is above keyboard
          ]}
        >
          <TextInput 
            style={styles.titleInput} 
            placeholder="Untitled Note" 
            placeholderTextColor={Colors.textTertiary} 
            value={title} 
            onChangeText={v => { setTitle(v); setHasChanges(true); }} 
            multiline
            blurOnSubmit={false}
          />

          <View style={styles.tagWrapper}>
            <Ionicons name="pricetag-outline" size={14} color={Colors.textTertiary} />
            <TextInput 
              style={styles.tagsInput} 
              placeholder="Add tags..." 
              placeholderTextColor={Colors.textTertiary} 
              value={tags} 
              onChangeText={v => { setTags(v); setHasChanges(true); }} 
            />
          </View>

          <TextInput 
            style={styles.contentInput} 
            placeholder="Start typing..." 
            placeholderTextColor={Colors.textTertiary} 
            value={content} 
            onChangeText={v => { setContent(v); setHasChanges(true); }} 
            multiline 
            scrollEnabled={false}
            textAlignVertical="top" 
          />

          {/* Checklist Section */}
          <Animated.View entering={FadeInDown.delay(200)} style={styles.checkSection}>
            <View style={styles.checkHeader}>
              <Ionicons name="list" size={18} color={Colors.text} />
              <Text style={styles.checkSectionTitle}>Checklist</Text>
            </View>

            {checklist.map(item => (
              <View key={item.id} style={styles.checkRow}>
                <Pressable onPress={() => toggleCheck(item.id)} style={styles.checkBox}>
                  <Ionicons 
                    name={item.checked ? 'checkbox' : 'square-outline'} 
                    size={22} 
                    color={item.checked ? Colors.primary : Colors.textTertiary} 
                  />
                </Pressable>
                <Text style={[styles.checkText, item.checked && styles.checkTextDone]}>
                  {item.text}
                </Text>
                <Pressable onPress={() => removeCheckItem(item.id)} hitSlop={10}>
                  <Ionicons name="trash-outline" size={18} color={Colors.textTertiary} />
                </Pressable>
              </View>
            ))}

            <View style={styles.addCheckRow}>
              <TextInput 
                style={styles.addCheckInput} 
                placeholder="Add a task..." 
                placeholderTextColor={Colors.textTertiary} 
                value={newCheckItem} 
                onChangeText={setNewCheckItem} 
                onSubmitEditing={addCheckItem} 
                blurOnSubmit={false}
              />
              <Pressable onPress={addCheckItem} style={styles.addCheckBtn}>
                <Ionicons name="add" size={20} color="#fff" />
              </Pressable>
            </View>
          </Animated.View>

          <View style={styles.footerStats}>
            <Text style={styles.statsText}>{wordCount} words  |  {charCount} characters</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 16, 
    paddingVertical: 12,
    backgroundColor: Colors.background,
  },
  backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  syncStatus: { fontSize: 11, color: Colors.textTertiary, textTransform: 'uppercase', letterSpacing: 1, fontWeight: '700' },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8 },
  saveBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 10 },
  
  titleInput: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.text, marginBottom: 12, paddingVertical: 4 },
  tagWrapper: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20, backgroundColor: Colors.surface, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, alignSelf: 'flex-start', borderWidth: 1, borderColor: Colors.border },
  tagsInput: { fontSize: 13, color: Colors.textSecondary, minWidth: 150 },
  
  contentInput: { fontSize: 17, color: Colors.text, lineHeight: 26, minHeight: 150, paddingBottom: 20 },
  
  checkSection: { marginTop: 20, backgroundColor: Colors.surface, borderRadius: 24, padding: 20, borderWidth: 1, borderColor: Colors.border },
  checkHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  checkSectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border + '50' },
  checkBox: { width: 24 },
  checkText: { flex: 1, fontSize: 15, color: Colors.text },
  checkTextDone: { textDecorationLine: 'line-through', color: Colors.textTertiary },
  
  addCheckRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  addCheckInput: { flex: 1, fontSize: 15, color: Colors.text, paddingVertical: 10 },
  addCheckBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  
  footerStats: { marginTop: 30, paddingTop: 20, borderTopWidth: 1, borderTopColor: Colors.border, alignItems: 'center' },
  statsText: { fontSize: 12, color: Colors.textTertiary, fontWeight: '500' },
  errorText: { fontSize: 16, color: Colors.textSecondary, textAlign: 'center' },
});