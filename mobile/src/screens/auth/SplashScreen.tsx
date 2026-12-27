import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { StayWiseBrandLogo } from "../../components/StayWiseBrandLogo";
import { PALETTE } from "../../constants/theme";

export const SplashScreenView: React.FC = () => {
  const scale = useRef(new Animated.Value(0.85)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 6, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, [scale, opacity]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.center, { opacity, transform: [{ scale }] }]}>
        <StayWiseBrandLogo size={68} showWordmark={true} showTagline={true} lightText={true} />
        <Text style={styles.sub}>Connecting to StayWise Cloud...</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PALETTE.navy,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  center: { alignItems: "center" },
  sub: { marginTop: 22, color: PALETTE.teal, fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
});
