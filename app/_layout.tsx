import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, router, useRootNavigationState } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { queryClient } from "@/lib/query-client";
import { AppProvider } from "@/lib/context";

import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";

// IMPORTANT: Notifications ko yahan top par import mat karo (Crash ka reason yahi hai)

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: "fade" }}>

  {/* Onboarding */}
  <Stack.Screen 
    name="onboarding"
    options={{ gestureEnabled: false }}
  />
    {/* Welcome Screen */}
  <Stack.Screen 
    name="welcome"
    options={{ gestureEnabled: false }}
  />

  {/* Auth */}
  <Stack.Screen name="auth/login" />
  <Stack.Screen name="auth/signup" />

  {/* Main App */}
  <Stack.Screen 
    name="(tabs)"
    options={{ gestureEnabled: false }}
  />

  {/* Other Screens */}
  <Stack.Screen name="syllabus/[id]" />
  <Stack.Screen name="deck/[id]" />
  <Stack.Screen name="note/[id]" />
  <Stack.Screen name="review/[id]" />

  <Stack.Screen
    name="focus"
    options={{ presentation: "fullScreenModal" }}
  />

  <Stack.Screen name="settings" />
  <Stack.Screen name="history" />

</Stack>
  );
}

export default function RootLayout() {
  const rootNavigationState = useRootNavigationState();
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    async function prepare() {
      // 1. Navigation aur Fonts ready hone ka wait karein
      const isNavReady = !!rootNavigationState?.key;
      
      if (fontsLoaded && isNavReady) {
        try {
          // 2. Notification setup (Only for Android for now, to avoid iOS crash)
          if (Platform.OS === 'android') {
            // Hum yahan dynamic import use kar sakte hain agar crash ho raha ho
            const Notifications = await import('expo-notifications');
            await Notifications.setNotificationChannelAsync('default', {
              name: 'default',
              importance: Notifications.AndroidImportance.MAX,
            });
          }

          // 3. Onboarding logic
          const onboarded = await AsyncStorage.getItem("onboarded");
          
          if (onboarded !== "true") {
            // Navigation stack ko settle hone ke liye halka sa delay
            setTimeout(() => {
              router.replace("/onboarding");
            }, 50);
          }
          
          setIsReady(true);
          await SplashScreen.hideAsync();
        } catch (e) {
          console.warn("Prepare error:", e);
          setIsReady(true); // Fail hone par bhi app dikhao
          await SplashScreen.hideAsync();
        }
      }
    }
    prepare();
  }, [fontsLoaded, rootNavigationState?.key]);

  // Loading state (Black screen se bachne ke liye)
  if (!fontsLoaded || !isReady) {
    return null;
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <KeyboardProvider>
            <SafeAreaProvider>
              <AppProvider>
                <RootLayoutNav />
              </AppProvider>
            </SafeAreaProvider>
          </KeyboardProvider>
        </GestureHandlerRootView>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}