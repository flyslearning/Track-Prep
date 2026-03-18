import React, { useRef, useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  useWindowDimensions,
  TouchableOpacity,
  Animated,
  SafeAreaView,
  Platform,
  Easing,
} from 'react-native';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

const slides = [
  {
    id: '1',
    title: 'Master Your\nCraft',
    description: 'Create digital flashcards and smart notes to keep your learning structured.',
    icon: 'rocket',
    color: '#6C63FF',
    bg: '#F8F7FF',
  },
  {
    id: '2',
    title: 'Track Every\nWin',
    description: 'Visualize your syllabus completion with real-time analytics and heatmaps.',
    icon: 'stats-chart',
    color: '#FF6584',
    bg: '#FFF5F7',
  },
  {
    id: '3',
    title: 'Deep Focus\nFlow',
    description: 'Built-in Pomodoro timers designed to keep your brain in the zone.',
    icon: 'timer',
    color: '#00D2B5',
    bg: '#F0FFFC',
  },
];

export default function UltimateOnboarding() {
  const { width, height } = useWindowDimensions();
  const scrollX = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<Animated.FlatList<any>>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const CARD_HEIGHT = height * 0.35;
  const CARD_WIDTH = width * 0.75;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
      ])
    ).start();
  }, []);

  const backgroundColor = scrollX.interpolate({
    inputRange: slides.map((_, i) => i * width),
    outputRange: slides.map((slide) => slide.bg),
  });

  // Skip Button Animation Logic
  const skipOpacity = scrollX.interpolate({
    inputRange: [0, width, width * 2],
    outputRange: [1, 0.5, 1], // Fades slightly during transition
  });

  const onDone = async () => {
    await AsyncStorage.setItem('onboarded', 'true');
    router.replace('/(tabs)');
  };

  const renderItem = ({ item, index }: any) => {
    const inputRange = [(index - 1) * width, index * width, (index + 1) * width];

    const scale = scrollX.interpolate({
      inputRange,
      outputRange: [0.8, 1, 0.8],
      extrapolate: 'clamp',
    });

    const rotate = scrollX.interpolate({
      inputRange,
      outputRange: ['-10deg', '0deg', '10deg'],
      extrapolate: 'clamp',
    });

    const translateY = floatAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, -15],
    });

    const opacity = scrollX.interpolate({
      inputRange,
      outputRange: [0, 1, 0],
    });

    return (
      <View style={[styles.slide, { width }]}>
        <View style={styles.centerSection}>
          <Animated.View
            style={[
              styles.imageCard,
              {
                width: CARD_WIDTH,
                height: CARD_HEIGHT,
                transform: [{ scale }, { rotate }, { translateY }],
                shadowColor: item.color,
                opacity,
              },
            ]}
          >
            <View style={[styles.orb, { backgroundColor: item.color, top: -15, right: -15, width: 70, height: 70 }]} />
            <View style={[styles.glassIconContainer, { backgroundColor: item.color + '15' }]}>
              <Ionicons name={item.icon as any} size={CARD_HEIGHT * 0.35} color={item.color} />
            </View>
            <View style={[styles.orb, { backgroundColor: item.color, bottom: -10, left: -10, width: 45, height: 45 }]} />
          </Animated.View>

          <Animated.View style={[styles.textWrapper, { opacity, transform: [{ scale }] }]}>
            <Text style={[styles.title, { color: item.color, fontSize: height * 0.045 }]}>
              {item.title}
            </Text>
            <Text style={[styles.description, { fontSize: height * 0.02 }]}>
              {item.description}
            </Text>
          </Animated.View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.outerWrapper}>
      <Animated.View style={[styles.container, { backgroundColor }]}>
        <StatusBar style="dark" />
        <SafeAreaView style={styles.safeArea}>
          
          {/* Animated Header Section */}
          <View style={styles.header}>
            <Animated.View style={{ opacity: skipOpacity }}>
              <TouchableOpacity onPress={onDone} style={styles.skipBtn}>
                <Text style={[styles.skipText, { color: slides[currentIndex].color }]}>Skip</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>

          {/* Middle Section */}
          <View style={{ flex: 6.5 }}>
            <Animated.FlatList
              ref={flatListRef}
              data={slides}
              renderItem={renderItem}
              horizontal
              pagingEnabled
              scrollEventThrottle={16}
              showsHorizontalScrollIndicator={false}
              onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
                useNativeDriver: false,
              })}
              onMomentumScrollEnd={(event) => {
                setCurrentIndex(Math.round(event.nativeEvent.contentOffset.x / width));
              }}
              keyExtractor={(item) => item.id}
            />
          </View>

          {/* Footer Section */}
          <View style={[styles.footer, { flex: 2.5 }]}>
            <View style={styles.pagination}>
              {slides.map((_, i) => {
                const dotWidth = scrollX.interpolate({
                  inputRange: [(i - 1) * width, i * width, (i + 1) * width],
                  outputRange: [8, 24, 8],
                  extrapolate: 'clamp',
                });
                return (
                  <Animated.View
                    key={i}
                    style={[
                      styles.dot,
                      { 
                        width: dotWidth, 
                        backgroundColor: slides[currentIndex].color, 
                        opacity: currentIndex === i ? 1 : 0.3 
                      }
                    ]}
                  />
                );
              })}
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.mainButton, { backgroundColor: slides[currentIndex].color }]}
              onPress={() => {
                if (currentIndex < slides.length - 1) {
                  flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
                } else {
                  onDone();
                }
              }}
            >
              <Text style={[styles.buttonText, { fontSize: height * 0.025 }]}>
                {currentIndex === slides.length - 1 ? "Start Journey" : "Next"}
              </Text>
              <View style={styles.iconCircle}>
                <Ionicons name="arrow-forward" size={24} color="white" />
              </View>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrapper: {
    flex: 1,
    backgroundColor: '#F8F7FF',
  },
  container: { 
    flex: 1,
  },
  safeArea: { 
    flex: 1,
  },
  header: {
    height: 50,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 25,
    marginTop: Platform.OS === 'android' ? 30 : 0,
  },
  skipBtn: { padding: 10 },
  skipText: { fontSize: 14, fontWeight: '700', letterSpacing: 1 },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centerSection: { flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%' },
  imageCard: {
    backgroundColor: '#fff',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: { 
        shadowOffset: { width: 0, height: 15 }, 
        shadowOpacity: 0.1, 
        shadowRadius: 20 
      },
      android: { elevation: 12 },
    }),
  },
  glassIconContainer: {
    width: '70%',
    aspectRatio: 1,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orb: { position: 'absolute', borderRadius: 100, opacity: 0.15, zIndex: -1 },
  textWrapper: {
    marginTop: 40,
    paddingHorizontal: 30,
    alignItems: 'center',
  },
  title: { fontWeight: '900', textAlign: 'center', letterSpacing: -1, marginBottom: 10 },
  description: { color: '#64748b', textAlign: 'center', lineHeight: 24, fontWeight: '500' },
  footer: { paddingHorizontal: 30, justifyContent: 'flex-start' },
  pagination: { flexDirection: 'row', justifyContent: 'center', marginBottom: 25 },
  dot: { height: 8, borderRadius: 4, marginHorizontal: 4 },
  mainButton: {
    flexDirection: 'row',
    height: 65,
    borderRadius: 25,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  buttonText: { color: '#fff', fontWeight: '800' },
  iconCircle: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    width: 44,
    height: 44,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
});