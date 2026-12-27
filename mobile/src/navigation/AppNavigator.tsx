import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { PALETTE } from "../constants/theme";

import { SplashScreenView } from "../screens/auth/SplashScreen";
import { OnboardingScreen } from "../screens/auth/OnboardingScreen";
import { LoginScreen } from "../screens/auth/LoginScreen";
import { StudentDashboardScreen } from "../screens/student/StudentDashboardScreen";
import { StudentServicesScreen } from "../screens/student/StudentServicesScreen";
import { WardenDashboardScreen } from "../screens/warden/WardenDashboardScreen";
import { DirectorDashboardScreen } from "../screens/director/DirectorDashboardScreen";
import { CameraHubScreen } from "../screens/features/CameraHubScreen";
import { FloorMapScreen } from "../screens/features/FloorMapScreen";
import { ChatbotScreen } from "../screens/features/ChatbotScreen";
import { NotificationsScreen } from "../screens/features/NotificationsScreen";

const Tab = createBottomTabNavigator();
const ONBOARDING_KEY = "staywise_onboarded_v1";

export const AppNavigator: React.FC = () => {
  const { user, loading } = useAuth();
  const { theme } = useTheme();
  const [onboarded, setOnboarded] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARDING_KEY).then((val) => setOnboarded(val === "true"));
  }, []);

  const finishOnboarding = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, "true");
    setOnboarded(true);
  };

  if (loading || onboarded === null) {
    return <SplashScreenView />;
  }

  if (!onboarded && !user) {
    return <OnboardingScreen onComplete={finishOnboarding} />;
  }

  if (!user) {
    return <LoginScreen />;
  }

  const HomeComponent =
    user.role === "warden"
      ? WardenDashboardScreen
      : user.role === "director" || user.role === "admin"
      ? DirectorDashboardScreen
      : StudentDashboardScreen;

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: PALETTE.teal,
          tabBarInactiveTintColor: theme.textMuted,
          tabBarStyle: {
            backgroundColor: theme.card,
            borderTopColor: theme.border,
            height: 62,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarIcon: ({ color, size }) => {
            const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
              Home: "home-outline",
              FloorMap: "map-outline",
              CameraHub: "qr-code-outline",
              Services: "apps-outline",
              Assistant: "chatbubbles-outline",
              Notifications: "notifications-outline",
            };
            return <Ionicons name={icons[route.name] || "ellipse-outline"} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Home" component={HomeComponent} options={{ title: "Dashboard" }} />
        <Tab.Screen name="FloorMap" component={FloorMapScreen} options={{ title: "Floor Map" }} />
        <Tab.Screen name="CameraHub" component={CameraHubScreen} options={{ title: "QR & Face" }} />
        {user.role === "student" && (
          <Tab.Screen name="Services" component={StudentServicesScreen} options={{ title: "Services" }} />
        )}
        <Tab.Screen name="Assistant" component={ChatbotScreen} options={{ title: "AI Chat" }} />
        <Tab.Screen name="Notifications" component={NotificationsScreen} options={{ title: "Alerts" }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
};
