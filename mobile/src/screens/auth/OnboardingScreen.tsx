import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PALETTE } from "../../constants/theme";
import { StayWiseBrandLogo } from "../../components/StayWiseBrandLogo";

const SLIDES = [
  {
    icon: "map-outline" as const,
    title: "Live Hostel Floor Maps",
    desc: "Explore Mother Teresa Girls Hostel floors, check real-time bed availability, and view campus facilities.",
    accent: PALETTE.teal,
  },
  {
    icon: "qr-code-outline" as const,
    title: "QR Gate & Facial Attendance",
    desc: "Instant entry/exit verification, camera-based attendance with consent, and real-time warden alerts.",
    accent: PALETTE.purple,
  },
  {
    icon: "chatbubbles-outline" as const,
    title: "StayWise AI Assistant",
    desc: "Your Hostel, Your Assistant! Check room, mess menu, fees, and apply for leave in English or Hindi.",
    accent: PALETTE.emerald,
  },
];

export const OnboardingScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];

  const handleNext = () => {
    if (index < SLIDES.length - 1) {
      setIndex(index + 1);
    } else {
      onComplete();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <StayWiseBrandLogo size={36} showWordmark={true} lightText={true} />
        <TouchableOpacity onPress={onComplete}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <View style={[styles.iconCircle, { backgroundColor: `${slide.accent}22`, borderColor: slide.accent }]}>
          <Ionicons name={slide.icon} size={56} color={slide.accent} />
        </View>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.desc}>{slide.desc}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                { backgroundColor: idx === index ? PALETTE.teal : "#334155", width: idx === index ? 24 : 8 },
              ]}
            />
          ))}
        </View>

        <TouchableOpacity style={styles.btn} onPress={handleNext} activeOpacity={0.85}>
          <Text style={styles.btnText}>{index === SLIDES.length - 1 ? "Get Started" : "Continue"}</Text>
          <Ionicons name="arrow-forward" size={18} color={PALETTE.navy} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: PALETTE.navy, padding: 24, justifyContent: "space-between" },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 28 },
  skipText: { color: "#94A3B8", fontSize: 14, fontWeight: "700" },
  body: { alignItems: "center", paddingHorizontal: 12 },
  iconCircle: {
    width: 124,
    height: 124,
    borderRadius: 62,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
  },
  title: { color: PALETTE.white, fontSize: 26, fontWeight: "900", textAlign: "center" },
  desc: { color: "#CBD5E1", fontSize: 14, textAlign: "center", marginTop: 12, lineHeight: 22 },
  footer: { gap: 22, marginBottom: 16 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8 },
  dot: { height: 8, borderRadius: 4 },
  btn: {
    backgroundColor: PALETTE.teal,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnText: { color: PALETTE.navy, fontSize: 15, fontWeight: "900" },
});
