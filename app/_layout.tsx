import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, Redirect } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { queryClient } from "@/lib/query-client";
import { FitnessProvider } from "@/context/FitnessContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { useFonts, Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold } from "@expo-google-fonts/outfit";
import { View, ActivityIndicator, useColorScheme } from "react-native";
import { useThemeColors } from "@/constants/colors";

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const scheme = useColorScheme();
  const colors = useThemeColors(scheme);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="log-workout" options={{ presentation: 'modal' }} />
      <Stack.Screen name="log-nutrition" options={{ presentation: 'modal' }} />
      <Stack.Screen name="log-body" options={{ presentation: 'modal' }} />
      <Stack.Screen name="import-data" options={{ presentation: 'modal' }} />
      <Stack.Screen name="exercise-detail" options={{ presentation: 'card' }} />
      <Stack.Screen name="supplement-plan" options={{ presentation: 'modal' }} />
      <Stack.Screen name="goals" options={{ presentation: 'modal' }} />
      <Stack.Screen name="body-goals" options={{ presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView>
          <KeyboardProvider>
            <AuthProvider>
              <FitnessProvider>
                <RootLayoutNav />
              </FitnessProvider>
            </AuthProvider>
          </KeyboardProvider>
        </GestureHandlerRootView>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
