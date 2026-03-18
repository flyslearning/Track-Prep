import React, { useState, useMemo, useCallback } from 'react';
import { StyleSheet, Text, View, Pressable, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, FadeInDown, interpolate } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { Storage } from '@/lib/storage';

export default function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { decks, flashcards, saveFlashcard, updateStreak } = useApp();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const flipProgress = useSharedValue(0);

  const deck = decks.find(d => d.id === id);
  const dueCards = useMemo(() => { const dc = flashcards.filter(c => c.deckId === id); return Storage.getDueFlashcards(dc); }, [flashcards, id]);
  const currentCard = dueCards[currentIndex];
  const isFinished = currentIndex >= dueCards.length;

  const flipCard = () => { setShowAnswer(!showAnswer); flipProgress.value = withTiming(showAnswer ? 0 : 1, { duration: 300 }); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); };
  const handleReview = useCallback(async (quality: number) => {
    if (!currentCard) return;
    const updated = Storage.reviewFlashcard(currentCard, quality);
    await saveFlashcard(updated); await updateStreak({ cardsReviewed: 1 });
    setReviewed(r => r + 1); setShowAnswer(false); flipProgress.value = withTiming(0, { duration: 200 }); setCurrentIndex(i => i + 1);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [currentCard, saveFlashcard, updateStreak]);

  const frontStyle = useAnimatedStyle(() => ({ opacity: interpolate(flipProgress.value, [0, 0.5, 1], [1, 0, 0]), transform: [{ rotateY: `${interpolate(flipProgress.value, [0, 1], [0, 180])}deg` }] }));
  const backStyle = useAnimatedStyle(() => ({ opacity: interpolate(flipProgress.value, [0, 0.5, 1], [0, 0, 1]), transform: [{ rotateY: `${interpolate(flipProgress.value, [0, 1], [180, 360])}deg` }] }));

  if (!deck) return <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}><Text style={styles.errorText}>Deck not found</Text></View>;

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}><Ionicons name="close" size={24} color={Colors.text} /></Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{deck.name}</Text>
          {!isFinished && <Text style={styles.headerSub}>{currentIndex + 1} / {dueCards.length}</Text>}
        </View>
        <View style={{ width: 40 }} />
      </View>
      {!isFinished && (
        <View style={styles.progressRow}>
          <View style={styles.progressBg}>
            <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={[styles.progressFill, { width: `${(currentIndex / dueCards.length) * 100}%` }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
          </View>
        </View>
      )}
      {isFinished ? (
        <Animated.View entering={FadeInDown.springify()} style={styles.finishWrap}>
          <LinearGradient colors={[Colors.success + '30', Colors.success + '08']} style={styles.finishIconBg}>
            <Ionicons name="checkmark-circle" size={64} color={Colors.success} />
          </LinearGradient>
          <Text style={styles.finishTitle}>Session Complete!</Text>
          <Text style={styles.finishText}>You reviewed {reviewed} card{reviewed !== 1 ? 's' : ''}</Text>
          <Pressable onPress={() => router.back()}>
            <LinearGradient colors={[Colors.gradient1, Colors.gradient2]} style={styles.doneBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Text style={styles.doneBtnText}>Done</Text>
            </LinearGradient>
          </Pressable>
        </Animated.View>
      ) : currentCard && (
        <View style={styles.cardArea}>
          <Pressable onPress={flipCard} style={styles.cardPressable}>
            <Animated.View style={[styles.card, frontStyle]}>
              <Text style={styles.cardLabel}>Question</Text>
              <Text style={styles.cardText}>{currentCard.question}</Text>
              <Text style={styles.tapHint}>Tap to reveal answer</Text>
            </Animated.View>
            <Animated.View style={[styles.card, styles.cardBack, backStyle]}>
              <Text style={styles.cardLabel}>Answer</Text>
              <Text style={[styles.cardText, { color: Colors.text }]}>{currentCard.answer}</Text>
            </Animated.View>
          </Pressable>
          {showAnswer && (
            <Animated.View entering={FadeInDown.springify()} style={styles.ratingRow}>
              {[
                { label: 'Again', quality: 1, color: Colors.danger },
                { label: 'Hard', quality: 2, color: Colors.warning },
                { label: 'Good', quality: 3, color: Colors.primary },
                { label: 'Easy', quality: 5, color: Colors.success },
              ].map(({ label, quality, color }) => (
                <Pressable key={label} style={[styles.ratingBtn, { borderColor: color + '60', backgroundColor: color + '15' }]} onPress={() => handleReview(quality)}>
                  <Text style={[styles.ratingText, { color }]}>{label}</Text>
                </Pressable>
              ))}
            </Animated.View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', color: Colors.text },
  headerSub: { fontSize: 13, fontFamily: 'Inter_400Regular', color: Colors.textSecondary },
  progressRow: { paddingHorizontal: 20, marginBottom: 20 },
  progressBg: { height: 5, backgroundColor: Colors.surfaceTertiary, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 5, borderRadius: 3 },
  cardArea: { flex: 1, paddingHorizontal: 20, justifyContent: 'center' },
  cardPressable: { height: 280, marginBottom: 32 },
  card: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: Colors.surface, borderRadius: 24, padding: 28, justifyContent: 'center', alignItems: 'center', backfaceVisibility: 'hidden', borderWidth: 1, borderColor: Colors.border },
  cardBack: { backgroundColor: Colors.backgroundElevated },
  cardLabel: { fontSize: 13, fontFamily: 'Inter_500Medium', color: Colors.textSecondary, marginBottom: 12, textTransform: 'uppercase' as const, letterSpacing: 1 },
  cardText: { fontSize: 20, fontFamily: 'Inter_600SemiBold', color: Colors.text, textAlign: 'center', lineHeight: 30 },
  tapHint: { position: 'absolute', bottom: 20, fontSize: 13, fontFamily: 'Inter_400Regular', color: Colors.textTertiary },
  ratingRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingBottom: 40 },
  ratingBtn: { borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12 },
  ratingText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  finishWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  finishIconBg: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  finishTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: Colors.text, marginBottom: 8 },
  finishText: { fontSize: 15, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, marginBottom: 32 },
  doneBtn: { borderRadius: 16, paddingHorizontal: 48, paddingVertical: 16 },
  doneBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#fff' },
  errorText: { fontSize: 16, fontFamily: 'Inter_400Regular', color: Colors.textSecondary, textAlign: 'center', paddingTop: 100 },
});
