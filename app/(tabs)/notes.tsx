import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, TextInput, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, Note } from '@/lib/storage';
import { formatDate } from '@/lib/helpers';

export default function NotesScreen() {
  const insets = useSafeAreaInsets();
  const { notes, saveNote, deleteNote } = useApp();
  const [search, setSearch] = useState('');

  const filteredNotes = useMemo(() => {
    const sorted = [...notes].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
    if (!search.trim()) return sorted;
    const q = search.toLowerCase();
    return sorted.filter(n =>
      n.title.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q) ||
      n.tags.some(t => t.toLowerCase().includes(q))
    );
  }, [notes, search]);

  const createNote = async () => {
    const n: Note = {
      id: generateId(),
      topicId: null,
      syllabusId: null,
      title: '',
      content: '',
      tags: [],
      pinned: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      checklist: [],
    };
    await saveNote(n);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/note/${n.id}`);
  };

  const handleDelete = (id: string) => {
    if (Platform.OS === 'web') {
      if (confirm('Delete this note?')) deleteNote(id);
    } else {
      Alert.alert('Delete Note', 'Delete this note?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteNote(id) },
      ]);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Notes</Text>
        <Pressable onPress={createNote} style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.7 }]}>
          <Ionicons name="add" size={24} color={Colors.primary} />
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={Colors.textTertiary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search notes..."
          placeholderTextColor={Colors.textTertiary}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {filteredNotes.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="document-text-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>{search ? 'No results' : 'No notes yet'}</Text>
            <Text style={styles.emptyText}>{search ? 'Try a different search term' : 'Tap + to create your first note'}</Text>
          </View>
        ) : (
          filteredNotes.map((n, i) => (
            <Animated.View key={n.id} entering={FadeInDown.delay(i * 40).springify()}>
              <Pressable
                style={({ pressed }) => [styles.noteCard, pressed && { transform: [{ scale: 0.98 }] }]}
                onPress={() => router.push(`/note/${n.id}`)}
                onLongPress={() => handleDelete(n.id)}
              >
                <View style={styles.noteTop}>
                  <Text style={styles.noteTitle} numberOfLines={1}>{n.title || 'Untitled'}</Text>
                  {n.pinned && <Ionicons name="pin" size={14} color={Colors.accent} />}
                </View>
                {n.content ? <Text style={styles.noteContent} numberOfLines={2}>{n.content}</Text> : null}
                <View style={styles.noteBottom}>
                  <Text style={styles.noteDate}>{formatDate(n.updatedAt)}</Text>
                  {n.tags.length > 0 && (
                    <View style={styles.tagRow}>
                      {n.tags.slice(0, 2).map(t => (
                        <View key={t} style={styles.tag}>
                          <Text style={styles.tagText}>{t}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
                {n.checklist.length > 0 && (
                  <View style={styles.checkInfo}>
                    <Ionicons name="checkbox-outline" size={14} color={Colors.textSecondary} />
                    <Text style={styles.checkText}>
                      {n.checklist.filter(c => c.checked).length}/{n.checklist.length}
                    </Text>
                  </View>
                )}
              </Pressable>
            </Animated.View>
          ))
        )}
        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', color: Colors.text },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 20, backgroundColor: Colors.surfaceSecondary, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.text },
  scrollContent: { paddingHorizontal: 20 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold', color: Colors.text, marginTop: 8 },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, textAlign: 'center' },
  noteCard: { backgroundColor: Colors.surface, borderRadius: 16, padding: 16, marginBottom: 10 },
  noteTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  noteTitle: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: Colors.text, flex: 1, marginRight: 8 },
  noteContent: { fontSize: 13, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, lineHeight: 19, marginBottom: 8 },
  noteBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  noteDate: { fontSize: 12, fontFamily: 'Inter_400Regular', color: Colors.textTertiary },
  tagRow: { flexDirection: 'row', gap: 4 },
  tag: { backgroundColor: Colors.primaryLight, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  tagText: { fontSize: 11, fontFamily: 'Inter_500Medium', color: Colors.primary },
  checkInfo: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  checkText: { fontSize: 12, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
});
