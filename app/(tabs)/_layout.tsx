import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Tabs } from "expo-router";
import { NativeTabs, Icon, Label } from "expo-router/unstable-native-tabs";
import { BlurView } from "expo-blur";
import { Platform, StyleSheet, View, Animated } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import React, { useRef, useEffect } from "react";
import Colors from "@/constants/colors";

// --- Animated Icon Component (Naya Addition) ---
const AnimatedTabIcon = ({ name, color, size, focused }) => {
  const scaleValue = useRef(new Animated.Value(focused ? 1.2 : 1)).current;

  useEffect(() => {
    Animated.spring(scaleValue, {
      toValue: focused ? 1.2 : 1,
      friction: 4, // Bounce control
      tension: 40,
      useNativeDriver: true,
    }).start();
  }, [focused]);

  return (
    <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
      <Ionicons name={name} size={size} color={color} />
    </Animated.View>
  );
};

function NativeTabLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <Icon sf={{ default: "house", selected: "house.fill" }} />
        <Label>Home</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="syllabus">
        <Icon sf={{ default: "book", selected: "book.fill" }} />
        <Label>Syllabus</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="timer">
        <Icon sf={{ default: "timer", selected: "timer" }} />
        <Label>Timer</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="cards">
        <Icon sf={{ default: "rectangle.on.rectangle", selected: "rectangle.on.rectangle.fill" }} />
        <Label>Cards</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="notes">
        <Icon sf={{ default: "note.text", selected: "note.text" }} />
        <Label>Notes</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

function ClassicTabLayout() {
  const isWeb = Platform.OS === "web";
  const isIOS = Platform.OS === "ios";
  const safeAreaInsets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary, 
        tabBarInactiveTintColor: Colors.navTextInactive, 
        tabBarLabelStyle: { 
          fontFamily: 'Inter_500Medium', 
          fontSize: 10,
          marginBottom: Platform.OS === 'android' ? 5 : 0 
        },
        tabBarStyle: {
          position: "absolute" as const,
          backgroundColor: isIOS ? "transparent" : Colors.backgroundCard, 
          borderTopWidth: 1, 
          borderTopColor: Colors.navBorder, 
          elevation: 10, 
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.05,
          shadowRadius: 10,
          paddingBottom: isWeb ? 0 : safeAreaInsets.bottom > 0 ? safeAreaInsets.bottom : 10,
          height: isWeb ? 84 : (60 + (safeAreaInsets.bottom > 0 ? safeAreaInsets.bottom : 10)),
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView intensity={90} tint="light" style={StyleSheet.absoluteFill} />
          ) : (
            <View style={[
              StyleSheet.absoluteFill, 
              { 
                backgroundColor: Colors.backgroundCard, 
                borderTopWidth: 1, 
                borderTopColor: Colors.navBorder 
              }
            ]} />
          ),
      }}
    >
      <Tabs.Screen 
        name="index" 
        options={{
          title: "Home",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name={focused ? "home" : "home-outline"} color={color} size={size} focused={focused} />
          ),
        }} 
      />
      <Tabs.Screen 
        name="syllabus" 
        options={{
          title: "Syllabus",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name={focused ? "book" : "book-outline"} color={color} size={size} focused={focused} />
          ),
        }} 
      />
      <Tabs.Screen 
        name="timer" 
        options={{
          title: "Timer",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name={focused ? "timer" : "timer-outline"} color={color} size={size} focused={focused} />
          ),
        }} 
      />
      <Tabs.Screen 
        name="cards" 
        options={{
          title: "Cards",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name={focused ? "copy" : "copy-outline"} color={color} size={size} focused={focused} />
          ),
        }} 
      />
      <Tabs.Screen 
        name="notes" 
        options={{
          title: "Notes",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name={focused ? "document-text" : "document-text-outline"} color={color} size={size} focused={focused} />
          ),
        }} 
      />
    </Tabs>
  );
}

export default function TabLayout() {
  if (isLiquidGlassAvailable()) {
    return <NativeTabLayout />;
  }
  return <ClassicTabLayout />;
}