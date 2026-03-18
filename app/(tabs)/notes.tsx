import React, { useState, useMemo } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, Pressable, TextInput, 
  Platform, Alert, Dimensions 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeIn, Layout } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, Note } from '@/lib/storage';
import { formatDate } from '@/lib/helpers';

const { width } = Dimensions.get('window');

type FilterType = 'all' | 'pinned' | 'checklists';

export default function NotesScreen() {
  const insets = useSafeAreaInsets();
  const { notes, saveNote, deleteNote } = useApp();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');

  // Enhanced Filter Logic
  const filteredNotes = useMemo(() => {
    let result = [...notes].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });

    if (activeFilter === 'pinned') result = result.filter(n => n.pinned);
    if (activeFilter === 'checklists') result = result.filter(n => n.checklist.length > 0);

    if (!search.trim()) return result;
    
    const q = search.toLowerCase();
    return result.filter(n =>
      n.title.toLowerCase().includes(q) || 
      n.content.toLowerCase().includes(q) || 
      n.tags.some(t => t.toLowerCase().includes(q))
    );
  }, [notes, search, activeFilter]);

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
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.push(`/note/${n.id}`);
  };

  const handleDelete = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (Platform.OS === 'web') { 
      if (confirm('Delete this note?')) deleteNote(id); 
    } else { 
      Alert.alert('Delete Note', 'Are you sure you want to remove this note?', [
        { text: 'Cancel', style: 'cancel' }, 
        { text: 'Delete', style: 'destructive', onPress: () => deleteNote(id) }
      ]); 
    }
  };

  const renderFilterTab = (label: string, type: FilterType, icon: string) => {
    const isActive = activeFilter === type;
    return (
      <Pressable 
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setActiveFilter(type);
        }}
        style={[styles.filterTab, isActive && styles.filterTabActive]}
      >
        <Ionicons 
          name={icon as any} 
          size={16} 
          color={isActive ? Colors.primary : Colors.textTertiary} 
        />
        <Text style={[styles.filterTabText, isActive && styles.filterTabTextActive]}>
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Notes</Text>
          <Text style={styles.subtitle}>{notes.length} Total Notes</Text>
        </View>
        <Pressable onPress={createNote} style={styles.addBtn}>
          <LinearGradient colors={[Colors.primary, '#6366f1']} style={styles.addBtnGradient}>
            <Ionicons name="add" size={28} color="#FFF" />
          </LinearGradient>
        </Pressable>
      </View>

      {/* Search Section */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={Colors.textTertiary} />
        <TextInput 
          style={styles.searchInput} 
          placeholder="Search notes, tags..." 
          placeholderTextColor={Colors.textTertiary} 
          value={search} 
          onChangeText={setSearch} 
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
          </Pressable>
        )}
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {renderFilterTab('All Notes', 'all', 'documents-outline')}
          {renderFilterTab('Pinned', 'pinned', 'pin-outline')}
          {renderFilterTab('Checklists', 'checklists', 'list-outline')}
        </ScrollView>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollContent}
      >
        {filteredNotes.length === 0 ? (
          <Animated.View entering={FadeIn} style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="document-text-outline" size={40} color={Colors.textTertiary} />
            </View>
            <Text style={styles.emptyTitle}>{search ? 'No matches found' : 'Start Writing'}</Text>
            <Text style={styles.emptyText}>
              {search ? 'Try adjusting your search or filters' : 'Ideas, tasks, or study notes—keep them all here.'}
            </Text>
          </Animated.View>
        ) : (
          <View style={styles.notesGrid}>
            {filteredNotes.map((n, i) => (
              <Animated.View 
                key={n.id} 
                entering={FadeInDown.delay(i * 50)}
                layout={Layout.springify()}
              >
                <Pressable
                  style={({ pressed }) => [
                    styles.noteCard, 
                    n.pinned && styles.pinnedCard,
                    pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 }
                  ]}
                  onPress={() => router.push(`/note/${n.id}`)}
                  onLongPress={() => handleDelete(n.id)}
                >
                  <View style={styles.noteTop}>
                    <Text style={styles.noteTitle} numberOfLines={1}>
                      {n.title || 'Untitled Note'}
                    </Text>
                    {n.pinned && <Ionicons name="pin" size={16} color={Colors.primary} />}
                  </View>
                  
                  {n.content ? (
                    <Text style={styles.noteContent} numberOfLines={3}>
                      {n.content}
                    </Text>
                  ) : (
                    <Text style={[styles.noteContent, { fontStyle: 'italic', opacity: 0.5 }]}>
                      No additional text...
                    </Text>
                  )}
                  
                  <View style={styles.noteFooter}>
                    <Text style={styles.noteDate}>{formatDate(n.updatedAt)}</Text>
                    
                    <View style={styles.footerIcons}>
                      {n.checklist.length > 0 && (
                        <View style={styles.miniBadge}>
                          <Ionicons name="checkbox-outline" size={12} color={Colors.primary} />
                          <Text style={styles.badgeText}>
                            {n.checklist.filter(c => c.checked).length}/{n.checklist.length}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {n.tags.length > 0 && (
                    <View style={styles.tagRow}>
                      {n.tags.slice(0, 3).map(t => (
                        <View key={t} style={styles.tag}>
                          <Text style={styles.tagText}>#{t}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </Pressable>
              </Animated.View>
            ))}
          </View>
        )}
        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 20, 
    paddingVertical: 16 
  },
  title: { fontSize: 32, fontFamily: 'Inter_700Bold', color: Colors.text },
  subtitle: { fontSize: 14, color: Colors.textTertiary, marginTop: -4 },
  addBtn: { borderRadius: 20, overflow: 'hidden', elevation: 4, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5 },
  addBtnGradient: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  
  searchWrap: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 10, 
    marginHorizontal: 20, 
    backgroundColor: Colors.surface, 
    borderRadius: 16, 
    paddingHorizontal: 16, 
    paddingVertical: 12, 
    marginBottom: 16, 
    borderWidth: 1, 
    borderColor: Colors.border 
  },
  searchInput: { flex: 1, fontSize: 16, color: Colors.text },
  
  filterContainer: { marginBottom: 16 },
  filterScroll: { paddingHorizontal: 20, gap: 10 },
  filterTab: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6, 
    paddingHorizontal: 14, 
    paddingVertical: 8, 
    borderRadius: 12, 
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border
  },
  filterTabActive: { backgroundColor: Colors.primary + '15', borderColor: Colors.primary },
  filterTabText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  filterTabTextActive: { color: Colors.primary },

  scrollContent: { paddingHorizontal: 20 },
  notesGrid: { gap: 12 },
  
  noteCard: { 
    backgroundColor: Colors.surface, 
    borderRadius: 24, 
    padding: 20, 
    borderWidth: 1, 
    borderColor: Colors.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10
  },
  pinnedCard: { borderColor: Colors.primary + '40', backgroundColor: Colors.primary + '05' },
  noteTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  noteTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', color: Colors.text, flex: 1, marginRight: 8 },
  noteContent: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22, marginBottom: 16 },
  
  noteFooter: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border + '50'
  },
  noteDate: { fontSize: 12, color: Colors.textTertiary, fontWeight: '500' },
  footerIcons: { flexDirection: 'row', gap: 8 },
  miniBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary + '10', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: '700', color: Colors.primary },

  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  tag: { backgroundColor: Colors.surfaceFourth, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  tagText: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary },

  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 60, paddingHorizontal: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', color: Colors.text, textAlign: 'center' },
  emptyText: { fontSize: 15, color: Colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 22 },
});