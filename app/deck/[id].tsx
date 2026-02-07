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
import { generateId, Flashcard } from '@/lib/storage';
import { Storage } from '@/lib/storage';

export default function DeckDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { decks, flashcards, saveFlashcard, deleteFlashcard } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');

  const deck = decks.find(d => d.id === id);
  const deckCards = useMemo(() => flashcards.filter(c => c.deckId === id), [flashcards, id]);
  const dueCards = useMemo(() => Storage.getDueFlashcards(deckCards), [deckCards]);

  if (!deck) return <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}><Text style={styles.errorText}>Deck not found</Text></View>;

  const handleAdd = async () => {
    if (!question.trim() || !answer.trim()) return;
    const c: Flashcard = { id: generateId(), deckId: id!, question: question.trim(), answer: answer.trim(), easeFactor: 2.5, interval: 0, nextReviewDate: new Date().toISOString(), reviewCount: 0, lastReviewed: null };
    await saveFlashcard(c); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); setQuestion(''); setAnswer('');
  };

  const handleDeleteCard = (cardId: string) => {
    if (Platform.OS === 'web') { if (confirm('Delete this card?')) deleteFlashcard(cardId); }
    else { Alert.alert('Delete Card', 'Delete this card?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => deleteFlashcard(cardId) }]); }
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={Colors.text} /></Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>{deck.name}</Text>
          <Text style={styles.headerSub}>{deckCards.length} cards</Text>
        </View>
        <Pressable onPress={() => setShowAdd(true)} style={styles.headerAdd}><Ionicons name="add" size={24} color={Colors.primary} /></Pressable>
      </View>

      {dueCards.length > 0 && (
        <Pressable style={styles.reviewBtn} onPress={() => router.push(`/review/${id}`)}>
          <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={styles.reviewBtnGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Ionicons name="play-circle" size={22} color="#fff" />
            <Text style={styles.reviewBtnText}>Review {dueCards.length} due card{dueCards.length !== 1 ? 's' : ''}</Text>
          </LinearGradient>
        </Pressable>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {deckCards.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Ionicons name="copy-outline" size={40} color={Colors.textTertiary} /></View>
            <Text style={styles.emptyTitle}>No cards yet</Text>
            <Text style={styles.emptyText}>Tap + to add your first flashcard</Text>
          </View>
        ) : (
          deckCards.map((c, i) => {
            const isDue = c.nextReviewDate <= new Date().toISOString();
            return (
              <Animated.View key={c.id} entering={FadeInDown.delay(i * 40).springify()}>
                <Pressable style={styles.cardItem} onLongPress={() => handleDeleteCard(c.id)}>
                  <View style={styles.cardQ}><Ionicons name="help-circle-outline" size={16} color={Colors.primary} /><Text style={styles.cardQText} numberOfLines={2}>{c.question}</Text></View>
                  <Text style={styles.cardAText} numberOfLines={2}>{c.answer}</Text>
                  <View style={styles.cardMeta}>
                    <Text style={styles.cardMetaText}>Reviewed {c.reviewCount}x</Text>
                    {isDue && <View style={styles.dueTag}><Text style={styles.dueTagText}>Due</Text></View>}
                  </View>
                </Pressable>
              </Animated.View>
            );
          })
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal visible={showAdd} animationType="slide" transparent>
        <Animated.View entering={FadeIn} style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 16 }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Card</Text>
              <Pressable onPress={() => setShowAdd(false)}><Ionicons name="close" size={24} color={Colors.text} /></Pressable>
            </View>
            <TextInput style={[styles.input, { minHeight: 60 }]} placeholder="Question" placeholderTextColor={Colors.textTertiary} value={question} onChangeText={setQuestion} multiline />
            <TextInput style={[styles.input, { minHeight: 60 }]} placeholder="Answer" placeholderTextColor={Colors.textTertiary} value={answer} onChangeText={setAnswer} multiline />
            <View style={styles.addActions}>
              <Pressable style={[styles.addMoreBtn, (!question.trim() || !answer.trim()) && { opacity: 0.5 }]} onPress={handleAdd} disabled={!question.trim() || !answer.trim()}>
                <Ionicons name="add" size={20} color={Colors.primary} /><Text style={styles.addMoreText}>Add & Continue</Text>
              </Pressable>
              <Pressable style={[styles.createBtn, (!question.trim() || !answer.trim()) && { opacity: 0.5 }]} onPress={async () => { await handleAdd(); setShowAdd(false); }} disabled={!question.trim() || !answer.trim()}>
                <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={styles.createBtnGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <Text style={styles.createBtnText}>Add & Done</Text>
                </LinearGradient>
              </Pressable>
            </View>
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
  reviewBtn: { marginHorizontal: 16, borderRadius: 16, overflow: 'hidden', marginBottom: 12 },
  reviewBtnGradient: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 16 },
  reviewBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#fff' },
  scrollContent: { paddingHorizontal: 16 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
  cardItem: { backgroundColor: Colors.surface, borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: Colors.border },
  cardQ: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  cardQText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.text, flex: 1 },
  cardAText: { fontSize: 14, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, marginBottom: 8 },
  cardMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardMetaText: { fontSize: 12, fontFamily: 'Inter_400Regular', color: Colors.textTertiary },
  dueTag: { backgroundColor: Colors.accent + '20', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  dueTagText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: Colors.accent },
  errorText: { fontSize: 16, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, textAlign: 'center', paddingTop: 100 },
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.backgroundCard, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.surfaceTertiary, alignSelf: 'center', marginBottom: 16 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: Colors.text },
  input: { backgroundColor: Colors.surfaceSecondary, borderRadius: 14, padding: 14, fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.text, marginBottom: 12, textAlignVertical: 'top', borderWidth: 1, borderColor: Colors.border },
  addActions: { flexDirection: 'row', gap: 12 },
  addMoreBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderColor: Colors.primary, borderRadius: 14, padding: 14 },
  addMoreText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: Colors.primary },
  createBtn: { flex: 1, borderRadius: 14, overflow: 'hidden' },
  createBtnGradient: { padding: 14, alignItems: 'center', borderRadius: 14 },
  createBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold', color: '#fff' },
});
