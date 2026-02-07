import React, { useState, useMemo } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, TextInput, Modal, Platform, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, FlashcardDeck } from '@/lib/storage';
import { Storage } from '@/lib/storage';
import { SYLLABUS_COLORS } from '@/lib/helpers';

export default function CardsScreen() {
  const insets = useSafeAreaInsets();
  const { decks, flashcards, saveDeck, deleteDeck } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState(SYLLABUS_COLORS[3]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    const d: FlashcardDeck = {
      id: generateId(), topicId: null, syllabusId: null,
      name: name.trim(), createdDate: new Date().toISOString(), color: selectedColor,
    };
    await saveDeck(d);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setName(''); setShowModal(false);
  };

  const handleDelete = (id: string, deckName: string) => {
    if (Platform.OS === 'web') {
      if (confirm(`Delete "${deckName}" and all its cards?`)) deleteDeck(id);
    } else {
      Alert.alert('Delete Deck', `Delete "${deckName}" and all its cards?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteDeck(id) },
      ]);
    }
  };

  const totalDue = useMemo(() => Storage.getDueFlashcards(flashcards).length, [flashcards]);

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Flashcards</Text>
        <Pressable onPress={() => setShowModal(true)} style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.7 }]}>
          <Ionicons name="add" size={24} color={Colors.primary} />
        </Pressable>
      </View>

      {totalDue > 0 && (
        <Animated.View entering={FadeInDown.springify()}>
          <LinearGradient colors={[Colors.accent + '18', Colors.accent + '08']} style={styles.dueBanner} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Ionicons name="time" size={20} color={Colors.accent} />
            <Text style={styles.dueText}>{totalDue} card{totalDue !== 1 ? 's' : ''} due for review</Text>
          </LinearGradient>
        </Animated.View>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {decks.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Ionicons name="copy-outline" size={40} color={Colors.textTertiary} /></View>
            <Text style={styles.emptyTitle}>No decks yet</Text>
            <Text style={styles.emptyText}>Create a deck to start adding flashcards</Text>
            <Pressable onPress={() => setShowModal(true)} style={styles.emptyBtn}>
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={styles.emptyBtnText}>Create Deck</Text>
            </Pressable>
          </View>
        ) : (
          decks.map((d, i) => {
            const deckCards = flashcards.filter(c => c.deckId === d.id);
            const dueCount = Storage.getDueFlashcards(deckCards).length;
            return (
              <Animated.View key={d.id} entering={FadeInDown.delay(i * 80).springify()}>
                <Pressable
                  style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.97 }] }]}
                  onPress={() => router.push(`/deck/${d.id}`)}
                  onLongPress={() => handleDelete(d.id, d.name)}
                >
                  <View style={[styles.cardIcon, { backgroundColor: d.color + '20' }]}>
                    <Ionicons name="copy" size={22} color={d.color} />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardName} numberOfLines={1}>{d.name}</Text>
                    <Text style={styles.cardCount}>{deckCards.length} card{deckCards.length !== 1 ? 's' : ''}</Text>
                  </View>
                  {dueCount > 0 && (
                    <LinearGradient colors={[Colors.accent, Colors.gradient3]} style={styles.dueBadge}>
                      <Text style={styles.dueBadgeText}>{dueCount}</Text>
                    </LinearGradient>
                  )}
                  <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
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
              <Text style={styles.modalTitle}>New Deck</Text>
              <Pressable onPress={() => setShowModal(false)}><Ionicons name="close" size={24} color={Colors.text} /></Pressable>
            </View>
            <TextInput style={styles.input} placeholder="Deck name" placeholderTextColor={Colors.textTertiary} value={name} onChangeText={setName} />
            <Text style={styles.colorLabel}>Color</Text>
            <View style={styles.colorRow}>
              {SYLLABUS_COLORS.map(c => (
                <Pressable key={c} onPress={() => setSelectedColor(c)} style={[styles.colorDot, { backgroundColor: c }, selectedColor === c && styles.colorDotSelected]} />
              ))}
            </View>
            <Pressable style={[styles.createBtn, !name.trim() && { opacity: 0.4 }]} onPress={handleCreate} disabled={!name.trim()}>
              <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={styles.createBtnGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Text style={styles.createBtnText}>Create Deck</Text>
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
  dueBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 20, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 10, borderWidth: 1, borderColor: Colors.accent + '20' },
  dueText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.accent },
  scrollContent: { paddingHorizontal: 20 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, textAlign: 'center' },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12, marginTop: 16 },
  emptyBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  card: { backgroundColor: Colors.surface, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 14, borderWidth: 1, borderColor: Colors.border },
  cardIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: Colors.text },
  cardCount: { fontSize: 13, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, marginTop: 2 },
  dueBadge: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginRight: 4 },
  dueBadgeText: { fontSize: 12, fontFamily: 'Inter_700Bold', color: '#fff' },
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
