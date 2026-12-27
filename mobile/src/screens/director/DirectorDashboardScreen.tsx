import React, { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { PALETTE } from "../../constants/theme";
import { Card, LoadingView, StatTile } from "../../components/UI";
import { StayWiseBrandLogo } from "../../components/StayWiseBrandLogo";

export const DirectorDashboardScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);

  const loadStats = useCallback(async () => {
    try {
      const res = await api.get("/stats/dashboard");
      setStats(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading) return <LoadingView message="Loading Executive Analytics..." />;

  const rooms = stats?.rooms || {};
  const users = stats?.users || {};
  const fees = stats?.fees || {};
  const att = stats?.attendance || {};
  const gate = stats?.gateStatus || {};

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadStats(); }} />}
    >
      <View style={styles.topBar}>
        <StayWiseBrandLogo size={34} showWordmark={true} lightText={isDark} />
        <View style={styles.topActions}>
          <TouchableOpacity onPress={toggleTheme} style={[styles.iconBtn, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <Ionicons name={isDark ? "sunny-outline" : "moon-outline"} size={18} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={logout} style={[styles.iconBtn, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <Ionicons name="log-out-outline" size={18} color={PALETTE.rose} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.hero}>
        <Text style={styles.heroTag}>DIRECTORATE &amp; ADMIN ANALYTICS</Text>
        <Text style={styles.heroTitle}>{user?.name || "Director"}</Text>
        <Text style={styles.heroSub}>
          Occupancy: {rooms.occupancyRate ?? 0}% • Attendance Rate: {att.attendanceRate ?? 0}%
        </Text>
      </View>

      <View style={styles.grid}>
        <StatTile label="Total Students" value={users.totalStudents ?? 0} subtitle={`${users.totalWardens ?? 0} wardens`} icon="school-outline" accentColor={PALETTE.teal} />
        <StatTile label="Rooms" value={`${rooms.occupiedRooms ?? 0}/${rooms.totalRooms ?? 0}`} subtitle={`${rooms.availableRooms ?? 0} available`} icon="bed-outline" accentColor={PALETTE.purple} />
        <StatTile label="Fees Collected" value={`₹${(fees.collectedAmount ?? 0).toLocaleString()}`} subtitle={`Pending: ₹${(fees.pendingAmount ?? 0).toLocaleString()}`} icon="cash-outline" accentColor={PALETTE.emerald} />
        <StatTile label="Gate Status" value={`${gate.insideCount ?? 0} In`} subtitle={`${gate.outsideCount ?? 0} currently outside`} icon="walk-outline" accentColor={PALETTE.amber} />
      </View>

      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Block &amp; Girls Hostel Breakdown</Text>
        {(rooms.blockBreakdown || []).map((b: any) => (
          <View key={b.block} style={[styles.rowItem, { borderBottomColor: theme.border }]}>
            <View>
              <Text style={[styles.itemTitle, { color: theme.text }]}>{b.block}</Text>
              <Text style={[styles.itemSub, { color: theme.textMuted }]}>{b.rooms} rooms • {b.occupied}/{b.capacity} beds</Text>
            </View>
            <Text style={[styles.rateBadge, { color: PALETTE.teal }]}>{b.rate}%</Text>
          </View>
        ))}
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Warden Directory</Text>
        {(users.wardenList || []).map((w: any) => (
          <View key={w.id} style={[styles.rowItem, { borderBottomColor: theme.border }]}>
            <View>
              <Text style={[styles.itemTitle, { color: theme.text }]}>{w.name}</Text>
              <Text style={[styles.itemSub, { color: theme.textMuted }]}>{w.assignedBlock} • {w.email}</Text>
            </View>
            <Text style={[styles.itemSub, { color: PALETTE.purple }]}>{w.phone}</Text>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  topActions: { flexDirection: "row", gap: 8 },
  iconBtn: { width: 36, height: 36, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  hero: { backgroundColor: PALETTE.navy, borderRadius: 20, padding: 18 },
  heroTag: { color: PALETTE.teal, fontSize: 11, fontWeight: "800" },
  heroTitle: { color: PALETTE.white, fontSize: 20, fontWeight: "900", marginTop: 2 },
  heroSub: { color: "#CBD5E1", fontSize: 12, marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "800", marginBottom: 8 },
  rowItem: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1 },
  itemTitle: { fontSize: 13, fontWeight: "800" },
  itemSub: { fontSize: 11, marginTop: 2 },
  rateBadge: { fontSize: 14, fontWeight: "900" },
});
