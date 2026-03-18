import React, { useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Animated, 
  SafeAreaView,
  Platform,
  Pressable,
  useWindowDimensions,
  Image
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from 'expo-linear-gradient';

export default function TrackPrepWelcome() {
  const { width, height } = useWindowDimensions();
  
  // Animation Refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const logoScale = useRef(new Animated.Value(0)).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current; // New Pulse Animation
  
  // Button Animation Refs
  const scaleBtn1 = useRef(new Animated.Value(1)).current;
  const scaleBtn2 = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Entrance Animation Sequence
    Animated.stagger(150, [
      Animated.spring(logoScale, { toValue: 1, tension: 15, friction: 6, useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 20, friction: 8, useNativeDriver: true }),
      ])
    ]).start();

    // Constant rotation for background "Focus Ring"
    Animated.loop(
      Animated.timing(rotation, { toValue: 1, duration: 30000, useNativeDriver: true })
    ).start();

    // Soft Pulse animation for the logo
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 2000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg']
  });

  const handlePressIn = (scaleVar: Animated.Value) => {
    Animated.spring(scaleVar, { toValue: 0.94, useNativeDriver: true }).start();
  };
  const handlePressOut = (scaleVar: Animated.Value) => {
    Animated.spring(scaleVar, { toValue: 1, friction: 4, tension: 40, useNativeDriver: true }).start();
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      
      {/* Background Decor - Focus Rings */}
      <Animated.View style={[styles.focusRing, { transform: [{ rotate: spin }] }]}>
        <Ionicons name="ellipse-outline" size={width * 1.2} color="#10B98110" />
      </Animated.View>
      <View style={[styles.blob, { top: -50, right: -50, backgroundColor: '#10B98115' }]} />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          
          {/* Brand Identity with App Icon */}
          <Animated.View style={[
            styles.logoSection, 
            { transform: [{ scale: logoScale }, { scale: pulseAnim }] }
          ]}>
            <LinearGradient
              colors={['#ecf0ef', '#ecf0ef']}
              style={styles.iconBox}
            >
              {/* Image component for your App Icon */}
              <Image 
                source={require('../assets/images/logo-icon.png')} 
                style={styles.appIconStyle}
                resizeMode="contain"
              />
            </LinearGradient>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>OFFLINE MODE</Text>
            </View>
          </Animated.View>

          {/* Tagline */}
          <Animated.View style={[styles.textGroup, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <Text style={styles.brandTitle}>Track<Text style={{color: '#4F46E5'}}>Prep</Text></Text>
            <Text style={styles.subtitle}>
              Master your syllabus and focus better with the ultimate{'\n'}
              <Text style={styles.highlight}>Study & Pomodoro Tracker.</Text>
            </Text>
          </Animated.View>

        </View>

        {/* Actions */}
        <Animated.View style={[styles.actionSection, { opacity: fadeAnim }]}>
          
          {/* Primary Action */}
          <Animated.View style={{ transform: [{ scale: scaleBtn1 }] }}>
            <Pressable
              onPressIn={() => handlePressIn(scaleBtn1)}
              onPressOut={() => handlePressOut(scaleBtn1)}
              onPress={() => router.push("/auth/login")}
            >
              <LinearGradient
                colors={['#1E293B', '#0F172A']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={styles.mainButton}
              >
                <View style={styles.btnContent}>
                  <Ionicons name="rocket-outline" size={22} color="#10B981" />
                  <Text style={styles.mainButtonText}>Start Studying</Text>
                </View>
                <Ionicons name="arrow-forward" size={20} color="#FFF" />
              </LinearGradient>
            </Pressable>
          </Animated.View>

          {/* Secondary Action */}
          <Animated.View style={{ transform: [{ scale: scaleBtn2 }] }}>
            <Pressable
              onPressIn={() => handlePressIn(scaleBtn2)}
              onPressOut={() => handlePressOut(scaleBtn2)}
              onPress={() => router.replace("/(tabs)")}
              style={styles.guestButton}
            >
              <Ionicons name="timer-outline" size={20} color="#475569" />
              <Text style={styles.guestButtonText}>Continue as guest</Text>
            </Pressable>
          </Animated.View>

          <Text style={styles.footerNote}>Syllabus • Pomodoro • Flashcards</Text>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  focusRing: {
    position: 'absolute',
    top: -50,
    left: -100,
    opacity: 0.5,
  },
  blob: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconBox: {
    width: 110,
    height: 110,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden', // Ensures logo stays inside
    ...Platform.select({
      ios: { shadowColor: '#10B981', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.3, shadowRadius: 15 },
      android: { elevation: 12 },
    }),
  },
  appIconStyle: {
    width: '70%',
    height: '70%',
  },
  badge: {
    backgroundColor: '#FFF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    marginTop: -15,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
  },
  textGroup: {
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: '#1E293B',
    letterSpacing: -1.5,
  },
  subtitle: {
    fontSize: 17,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 15,
    lineHeight: 26,
  },
  highlight: {
    color: '#4F46E5',
    fontWeight: '700',
  },
  actionSection: {
    paddingHorizontal: 30,
    paddingBottom: 40,
    gap: 14,
  },
  mainButton: {
    height: 72,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 25,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mainButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
  },
  guestButton: {
    height: 72,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: 'rgba(255,255,255,0.7)',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  guestButtonText: {
    fontSize: 17,
    color: '#475569',
    fontWeight: '600',
  },
  footerNote: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginTop: 8,
  }
});