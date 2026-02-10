import React, { useState, useMemo, useRef } from 'react';
import { 
  StyleSheet, Text, View, ScrollView, Pressable, TextInput, 
  Modal, Platform, Alert, KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, Flashcard, Storage } from '@/lib/storage';

export default function DeckDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { decks, flashcards, saveFlashcard, deleteFlashcard } = useApp();
  
  const [showAdd, setShowAdd] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  const questionInputRef = useRef<TextInput>(null);

  const deck = decks.find(d => d.id === id);
  const deckCards = useMemo(() => flashcards.filter(c => c.deckId === id), [flashcards, id]);
  
  const filteredCards = useMemo(() => {
    return deckCards.filter(c => 
      c.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
      c.answer.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [deckCards, searchQuery]);

  const dueCards = useMemo(() => Storage.getDueFlashcards(deckCards), [deckCards]);

  if (!deck) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.errorText}>Deck not found</Text>
        <Pressable onPress={() => router.back()} style={styles.backBtn}><Text>Go Back</Text></Pressable>
      </View>
    );
  }

  const handleAdd = async (keepOpen = true) => {
    if (!question.trim() || !answer.trim()) return;
    
    const c: Flashcard = { 
      id: generateId(), 
      deckId: id!, 
      question: question.trim(), 
      answer: answer.trim(), 
      easeFactor: 2.5, 
      interval: 0, 
      nextReviewDate: new Date().toISOString(), 
      reviewCount: 0, 
      lastReviewed: null 
    };

    await saveFlashcard(c);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    setQuestion('');
    setAnswer('');
    
    if (keepOpen) {
      questionInputRef.current?.focus();
    } else {
      setShowAdd(false);
    }
  };

  const handleDeleteCard = (cardId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Delete Card', 'This card will be removed from your deck.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteFlashcard(cardId) }
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>{deck.name}</Text>
          <Text style={styles.headerSub}>{deckCards.length} cards in collection</Text>
        </View>
        <Pressable onPress={() => setShowAdd(true)} style={styles.headerAdd}>
          <Ionicons name="add" size={26} color={Colors.primary} />
        </Pressable>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Statistics Card */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: Colors.primary }]}>
              {deckCards.length}
            </Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>

          <View style={[styles.statBox, { borderLeftWidth: 1, borderRightWidth: 1, borderColor: Colors.border }]}>
            <Text style={[styles.statNum, { color: Colors.accent }]}>
              {dueCards.length}
            </Text>
            <Text style={styles.statLabel}>Due Now</Text>
          </View>

          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: '#10B981' }]}>
              {deckCards.length - dueCards.length}
            </Text>
            <Text style={styles.statLabel}>Mastered</Text>
          </View>
        </View>
        {/* Action Button */}
        {dueCards.length > 0 && (
          <Pressable style={styles.reviewBtn} onPress={() => router.push(`/review/${id}`)}>
            <LinearGradient colors={[Colors.primary, '#4F46E5']} style={styles.reviewBtnGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Ionicons name="play-circle" size={22} color="#fff" />
              <Text style={styles.reviewBtnText}>Start Reviewing {dueCards.length} Cards</Text>
            </LinearGradient>
          </Pressable>
        )}

        {/* Local Search */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.textTertiary} />
          <TextInput 
            placeholder="Search cards..." 
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={Colors.textTertiary}
          />
        </View>

        {filteredCards.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Ionicons name="copy-outline" size={40} color={Colors.textTertiary} /></View>
            <Text style={styles.emptyTitle}>No cards found</Text>
            <Text style={styles.emptyText}>Add some questions to start learning</Text>
          </View>
        ) : (
          filteredCards.map((c, i) => {
            const isDue = c.nextReviewDate <= new Date().toISOString();
            return (
              <Animated.View key={c.id} entering={FadeInDown.delay(i * 30)} layout={Layout.springify()}>
                <Pressable style={styles.cardItem} onLongPress={() => handleDeleteCard(c.id)}>
                  <View style={styles.cardTop}>
                    <View style={styles.qIndicator}><Text style={styles.qText}>Q</Text></View>
                    <Text style={styles.cardQText}>{c.question}</Text>
                  </View>
                  <View style={styles.divider} />
                  <Text style={styles.cardAText}>{c.answer}</Text>
                  
                  <View style={styles.cardFooter}>
                    <View style={styles.metaRow}>
                      <Ionicons name="stats-chart-outline" size={12} color={Colors.textTertiary} />
                      <Text style={styles.cardMetaText}>Reviews: {c.reviewCount}</Text>
                    </View>
                    {isDue && (
                      <View style={styles.dueBadge}>
                        <View style={styles.dueDot} />
                        <Text style={styles.dueBadgeText}>READY</Text>
                      </View>
                    )}
                  </View>
                </Pressable>
              </Animated.View>
            );
          })
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* FIXED MODAL SECTION */}
      <Modal 
        visible={showAdd} 
        animationType="slide" 
        transparent 
        onRequestClose={() => setShowAdd(false)}
        statusBarTranslucent // Android पर स्टेटस बार के नीचे रेंडर होने के लिए
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
          style={{ flex: 1 }}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalOverlay}>
              <View style={[styles.modalContent, { maxHeight: '90%' }]}>
                <View style={styles.modalHandle} />
                
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Add Flashcard</Text>
                  <Pressable onPress={() => setShowAdd(false)}>
                    <Ionicons name="close-circle" size={28} color={Colors.textTertiary} />
                  </Pressable>
                </View>

                {/* ScrollView is KEY for Android keyboard fixes */}
                <ScrollView 
                  bounces={false} 
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>Question</Text>
                    <TextInput 
                      ref={questionInputRef}
                      style={styles.input} 
                      placeholder="Type the question..." 
                      placeholderTextColor={Colors.textTertiary} 
                      value={question} 
                      onChangeText={setQuestion} 
                      multiline 
                      blurOnSubmit={false}
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>Answer</Text>
                    <TextInput 
                      style={styles.input} 
                      placeholder="Type the answer..." 
                      placeholderTextColor={Colors.textTertiary} 
                      value={answer} 
                      onChangeText={setAnswer} 
                      multiline 
                    />
                  </View>

                  <View style={[styles.addActions, { paddingBottom: insets.bottom + 20 }]}>
                    <Pressable 
                      style={[styles.addMoreBtn, (!question.trim() || !answer.trim()) && { opacity: 0.5 }]} 
                      onPress={() => handleAdd(true)} 
                      disabled={!question.trim() || !answer.trim()}
                    >
                      <Text style={styles.addMoreText}>Add & Next</Text>
                    </Pressable>
                    
                    <Pressable 
                      style={[styles.createBtn, (!question.trim() || !answer.trim()) && { opacity: 0.5 }]} 
                      onPress={() => handleAdd(false)} 
                      disabled={!question.trim() || !answer.trim()}
                    >
                      <LinearGradient colors={[Colors.primary, '#4F46E5']} style={styles.createBtnGradient}>
                        <Text style={styles.createBtnText}>Add & Close</Text>
                      </LinearGradient>
                    </Pressable>
                  </View>
                </ScrollView>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', color: Colors.text },
  headerSub: { fontSize: 13, color: Colors.textSecondary },
  headerAdd: { width: 44, height: 44, borderRadius: 14, backgroundColor: Colors.primary + '15', alignItems: 'center', justifyContent: 'center' },
  
  statsRow: { flexDirection: 'row', backgroundColor: Colors.surface, marginHorizontal: 16, borderRadius: 20, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: Colors.border },
  statBox: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 11, color: Colors.textTertiary, marginTop: 2, textTransform: 'uppercase', letterSpacing: 0.5 },

  reviewBtn: { marginHorizontal: 16, borderRadius: 18, overflow: 'hidden', marginBottom: 20, elevation: 4, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
  reviewBtnGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16 },
  reviewBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#fff' },

  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, marginHorizontal: 16, paddingHorizontal: 12, height: 44, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: Colors.text },

  scrollContent: { paddingHorizontal: 16 },
  cardItem: { backgroundColor: Colors.surface, borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: Colors.border },
  cardTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  qIndicator: { width: 24, height: 24, borderRadius: 6, backgroundColor: Colors.primary + '15', alignItems: 'center', justifyContent: 'center' },
  qText: { color: Colors.primary, fontSize: 12, fontWeight: '800' },
  cardQText: { fontSize: 16, fontFamily: 'Inter_600SemiBold', color: Colors.text, flex: 1, lineHeight: 22 },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 12 },
  cardAText: { fontSize: 15, color: Colors.textSecondary, lineHeight: 20 },
  
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardMetaText: { fontSize: 12, color: Colors.textTertiary },
  dueBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.accent + '15', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  dueDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.accent },
  dueBadgeText: { fontSize: 10, fontFamily: 'Inter_800ExtraBold', color: Colors.accent },

  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontFamily: 'Inter_600SemiBold', color: Colors.text },
  emptyText: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.backgroundCard, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 0 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.surfaceTertiary, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: Colors.text },
  
  inputContainer: { marginBottom: 16 },
  inputLabel: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.textSecondary, marginBottom: 8, marginLeft: 4 },
  input: { backgroundColor: Colors.surfaceSecondary, borderRadius: 16, padding: 16, fontSize: 16, color: Colors.text, minHeight: 80, textAlignVertical: 'top', borderWidth: 1, borderColor: Colors.border },
  
  addActions: { flexDirection: 'row', gap: 12, marginTop: 10 },
  addMoreBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Colors.primary, borderRadius: 18, padding: 16 },
  addMoreText: { fontSize: 15, fontFamily: 'Inter_700Bold', color: Colors.primary },
  createBtn: { flex: 1.2, borderRadius: 18, overflow: 'hidden' },
  createBtnGradient: { paddingVertical: 18, alignItems: 'center' },
  createBtnText: { fontSize: 15, fontFamily: 'Inter_700Bold', color: '#fff' },
  errorText: { fontSize: 16, color: Colors.textSecondary },
});