import React, { useState, useMemo } from 'react';
import {
  StyleSheet, Text, View, ScrollView, Pressable, TextInput,
  Modal, Platform, Alert, KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { generateId, FlashcardDeck, Storage } from '@/lib/storage';
import { SYLLABUS_COLORS } from '@/lib/helpers';

export default function CardsScreen() {

  const insets = useSafeAreaInsets();
  const { decks, flashcards, saveDeck, deleteDeck } = useApp();

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedColor, setSelectedColor] = useState(SYLLABUS_COLORS[3]);

  const filteredDecks = useMemo(() => {
    return decks.filter(d =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [decks, searchQuery]);

  const totalDue = useMemo(
    () => Storage.getDueFlashcards(flashcards).length,
    [flashcards]
  );

  const handleCreate = async () => {
    if (!name.trim()) return;

    const d: FlashcardDeck = {
      id: generateId(),
      topicId: null,
      syllabusId: null,
      name: name.trim(),
      createdDate: new Date().toISOString(),
      color: selectedColor,
    };

    await saveDeck(d);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    setName('');
    setShowModal(false);
  };

  const handleDelete = (id: string, deckName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Delete Deck', `Everything inside "${deckName}" will be deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteDeck(id) },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Flashcards</Text>
          <Text style={styles.subtitle}>{decks.length} Decks</Text>
        </View>

        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowModal(true);
          }}
          style={styles.addBtn}
        >
          <Ionicons name="add" size={28} color={Colors.primary} />
        </Pressable>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color={Colors.textTertiary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search decks..."
          placeholderTextColor={Colors.textTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        {searchQuery !== '' && (
          <Pressable onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
          </Pressable>
        )}
      </View>

      {/* Due Banner */}
      {totalDue > 0 && (
        <Animated.View entering={FadeInDown.duration(400)}>
          <LinearGradient
            colors={[Colors.accent + '20', Colors.accent + '05']}
            style={styles.dueBanner}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          >
            <View style={styles.dueContent}>
              <View style={styles.dueBadgeIcon}>
                <Ionicons name="time" size={16} color="#FFF" />
              </View>
              <Text style={styles.dueText}>{totalDue} cards due for review</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.accent} />
          </LinearGradient>
        </Animated.View>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {filteredDecks.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="albums-outline" size={60} color={Colors.border} />
            <Text style={styles.emptyTitle}>No decks found</Text>
          </View>
        ) : filteredDecks.map((d, i) => {

          const deckCards = flashcards.filter(c => c.deckId === d.id);
          const dueCount = Storage.getDueFlashcards(deckCards).length;

          return (
            <Animated.View
              key={d.id}
              entering={FadeInDown.delay(i * 50)}
              layout={Layout}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.card,
                  pressed && { opacity: 0.85 }
                ]}
                onPress={() => router.push(`/deck/${d.id}`)}
                onLongPress={() => handleDelete(d.id, d.name)}
              >

                <View style={[styles.cardIcon, { backgroundColor: d.color + '15' }]}>
                  <Ionicons name="copy" size={22} color={d.color} />
                </View>

                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>{d.name}</Text>
                  <Text style={styles.cardCount}>{deckCards.length} cards</Text>
                </View>

                {dueCount > 0 && (
                  <View style={styles.miniDueBadge}>
                    <Text style={styles.miniDueText}>{dueCount}</Text>
                  </View>
                )}

                <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
              </Pressable>
            </Animated.View>
          );
        })}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* MODAL — ANDROID KEYBOARD SAFE */}
      <Modal visible={showModal} animationType="fade" transparent statusBarTranslucent>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalOverlay}>

              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ justifyContent: 'flex-end', flex: 1 }}
              >
                <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>

                  <View style={styles.modalHandle} />

                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Create New Deck</Text>
                    <Pressable onPress={() => setShowModal(false)}>
                      <Ionicons name="close" size={24} color={Colors.text} />
                    </Pressable>
                  </View>

                  <TextInput
                    style={styles.input}
                    placeholder="Deck Name (e.g., Biology Chapter 1)"
                    placeholderTextColor={Colors.textTertiary}
                    value={name}
                    onChangeText={setName}
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={handleCreate}
                  />

                  <Text style={styles.colorLabel}>Choose Theme</Text>

                  <View style={styles.colorRow}>
                    {SYLLABUS_COLORS.map(c => (
                      <Pressable
                        key={c}
                        onPress={() => setSelectedColor(c)}
                        style={[
                          styles.colorDot,
                          { backgroundColor: c },
                          selectedColor === c && styles.colorDotSelected
                        ]}
                      />
                    ))}
                  </View>

                  <Pressable
                    style={[styles.createBtn, !name.trim() && { opacity: 0.5 }]}
                    onPress={handleCreate}
                    disabled={!name.trim()}
                  >
                    <LinearGradient colors={[Colors.primary, '#4F46E5']} style={styles.createBtnGradient}>
                      <Text style={styles.createBtnText}>Create Deck</Text>
                    </LinearGradient>
                  </Pressable>

                </View>
              </ScrollView>

            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 16 },
  title: { fontSize: 32, fontFamily: 'Inter_700Bold', color: Colors.text },
  subtitle: { fontSize: 14, color: Colors.textSecondary },

  addBtn: { width: 48, height: 48, borderRadius: 16, backgroundColor: Colors.primary + '15', alignItems: 'center', justifyContent: 'center' },

  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, marginHorizontal: 20, paddingHorizontal: 16, borderRadius: 16, marginBottom: 16, borderWidth: 1, borderColor: Colors.border },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, height: 46, fontSize: 15, color: Colors.text },

  dueBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 20, borderRadius: 16, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: Colors.accent + '30' },
  dueContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dueBadgeIcon: { backgroundColor: Colors.accent, padding: 4, borderRadius: 6 },
  dueText: { fontSize: 14, fontFamily: 'Inter_600SemiBold', color: Colors.accent },

  scrollContent: { paddingHorizontal: 20 },

  card: { backgroundColor: Colors.surface, borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 14, borderWidth: 1, borderColor: Colors.border },
  cardIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cardInfo: { flex: 1 },

  cardName: { fontSize: 17, fontFamily: 'Inter_600SemiBold', color: Colors.text },
  cardCount: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },

  miniDueBadge: { backgroundColor: Colors.accent, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, marginRight: 4 },
  miniDueText: { color: '#FFF', fontSize: 11, fontWeight: '800' },

  empty: { alignItems: 'center', justifyContent: 'center', marginTop: 80 },
  emptyTitle: { fontSize: 16, color: Colors.textTertiary, marginTop: 12 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.backgroundCard, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24 },

  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', color: Colors.text },

  input: { backgroundColor: Colors.surfaceSecondary, borderRadius: 16, padding: 18, fontSize: 16, color: Colors.text, marginBottom: 20, borderWidth: 1, borderColor: Colors.border },

  colorLabel: { fontSize: 15, fontWeight: '700', marginBottom: 12, color: '#FFFFFF' },
  colorRow: { flexDirection: 'row', gap: 12, marginBottom: 30 },

  colorDot: { width: 36, height: 36, borderRadius: 18 },
  colorDotSelected: { borderWidth: 3, borderColor: Colors.text },

  createBtn: { borderRadius: 18, overflow: 'hidden' },
  createBtnGradient: { paddingVertical: 18, alignItems: 'center' },
  createBtnText: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#fff' },
});
