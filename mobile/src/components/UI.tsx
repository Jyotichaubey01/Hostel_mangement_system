import React from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../contexts/ThemeContext";
import { PALETTE } from "../constants/theme";

export const Card: React.FC<{ children: React.ReactNode; style?: ViewStyle }> = ({ children, style }) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.border },
        style,
      ]}
    >
      {children}
    </View>
  );
};

export const StatTile: React.FC<{
  label: string;
  value: string | number;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  accentColor?: string;
  onPress?: () => void;
}> = ({ label, value, subtitle, icon, accentColor = PALETTE.teal, onPress }) => {
  const { theme } = useTheme();
  const Container: any = onPress ? TouchableOpacity : View;

  return (
    <Container
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.statTile, { backgroundColor: theme.card, borderColor: theme.border }]}
    >
      <View style={styles.statTop}>
        <Text style={[styles.statLabel, { color: theme.textMuted }]}>{label}</Text>
        <View style={[styles.iconBadge, { backgroundColor: `${accentColor}20` }]}>
          <Ionicons name={icon} size={18} color={accentColor} />
        </View>
      </View>
      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
      {subtitle ? <Text style={[styles.statSub, { color: theme.textMuted }]}>{subtitle}</Text> : null}
    </Container>
  );
};

export const StatusPill: React.FC<{ label: string; tone?: "success" | "warning" | "danger" | "info" }> = ({
  label,
  tone = "info",
}) => {
  const colors = {
    success: { bg: "#DCFCE7", fg: "#166534" },
    warning: { bg: "#FEF3C7", fg: "#92400E" },
    danger: { bg: "#FFE4E6", fg: "#9F1239" },
    info: { bg: "#EDE9FE", fg: "#5B21B6" },
  }[tone];

  return (
    <View style={[styles.pill, { backgroundColor: colors.bg }]}>
      <Text style={[styles.pillText, { color: colors.fg }]}>{label.toUpperCase()}</Text>
    </View>
  );
};

export const LoadingView: React.FC<{ message?: string }> = ({ message = "Loading StayWise data..." }) => {
  const { theme } = useTheme();
  return (
    <View style={[styles.centerBox, { backgroundColor: theme.background }]}>
      <ActivityIndicator size="large" color={PALETTE.teal} />
      <Text style={[styles.loadingText, { color: theme.textMuted }]}>{message}</Text>
    </View>
  );
};

export const EmptyView: React.FC<{ icon?: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string }> = ({
  icon = "file-tray-outline",
  title,
  subtitle,
}) => {
  const { theme } = useTheme();
  return (
    <View style={[styles.emptyBox, { borderColor: theme.border, backgroundColor: theme.card }]}>
      <Ionicons name={icon} size={32} color={theme.textMuted} />
      <Text style={[styles.emptyTitle, { color: theme.text }]}>{title}</Text>
      {subtitle ? <Text style={[styles.emptySub, { color: theme.textMuted }]}>{subtitle}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  statTile: {
    flex: 1,
    minWidth: "46%",
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    shadowColor: "#0F172A",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  statTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statLabel: { fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  iconBadge: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 22, fontWeight: "900", marginTop: 8 },
  statSub: { fontSize: 11, marginTop: 3 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, alignSelf: "flex-start" },
  pillText: { fontSize: 10, fontWeight: "800" },
  centerBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  loadingText: { marginTop: 12, fontSize: 13, fontWeight: "600" },
  emptyBox: { borderRadius: 16, borderWidth: 1, borderStyle: "dashed", padding: 24, alignItems: "center" },
  emptyTitle: { fontSize: 14, fontWeight: "800", marginTop: 10 },
  emptySub: { fontSize: 12, textAlign: "center", marginTop: 4 },
});
