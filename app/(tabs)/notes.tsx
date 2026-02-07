import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, TextInput, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
      n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.tags.some(t => t.toLowerCase().includes(q))
    );
  }, [notes, search]);

  const createNote = async () => {
    const n: Note = {
      id: generateId(), topicId: null, syllabusId: null, title: '', content: '',
      tags: [], pinned: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), checklist: [],
    };
    await saveNote(n);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/note/${n.id}`);
  };

  const handleDelete = (id: string) => {
    if (Platform.OS === 'web') { if (confirm('Delete this note?')) deleteNote(id); }
    else { Alert.alert('Delete Note', 'Delete this note?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => deleteNote(id) }]); }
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
        <TextInput style={styles.searchInput} placeholder="Search notes..." placeholderTextColor={Colors.textTertiary} value={search} onChangeText={setSearch} />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color={Colors.textTertiary} /></Pressable>
        )}
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {filteredNotes.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Ionicons name="document-text-outline" size={40} color={Colors.textTertiary} /></View>
            <Text style={styles.emptyTitle}>{search ? 'No results' : 'No notes yet'}</Text>
            <Text style={styles.emptyText}>{search ? 'Try a different search' : 'Tap + to create your first note'}</Text>
          </View>
        ) : (
          filteredNotes.map((n, i) => (
            <Animated.View key={n.id} entering={FadeInDown.delay(i * 50).springify()}>
              <Pressable
                style={({ pressed }) => [styles.noteCard, pressed && { transform: [{ scale: 0.97 }] }]}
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
                        <View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>
                      ))}
                    </View>
                  )}
                </View>
                {n.checklist.length > 0 && (
                  <View style={styles.checkInfo}>
                    <Ionicons name="checkbox" size={14} color={Colors.primary} />
                    <Text style={styles.checkText}>{n.checklist.filter(c => c.checked).length}/{n.checklist.length}</Text>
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
  addBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.primary + '20', alignItems: 'center', justifyContent: 'center' },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, backgroundColor: Colors.surface, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 12, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.text },
  scrollContent: { paddingHorizontal: 20 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, textAlign: 'center' },
  noteCard: { backgroundColor: Colors.surface, borderRadius: 18, padding: 18, marginBottom: 12, borderWidth: 1, borderColor: Colors.border },
  noteTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  noteTitle: { fontSize: 16, fontFamily: 'Inter_700Bold', color: Colors.text, flex: 1, marginRight: 8 },
  noteContent: { fontSize: 13, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, lineHeight: 20, marginBottom: 10 },
  noteBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  noteDate: { fontSize: 12, fontFamily: 'Inter_400Regular', color: Colors.textTertiary },
  tagRow: { flexDirection: 'row', gap: 6 },
  tag: { backgroundColor: Colors.primary + '20', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  tagText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
  checkInfo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.border },
  checkText: { fontSize: 12, fontFamily: 'Inter_500Medium', color: Colors.textSecondary },
});
