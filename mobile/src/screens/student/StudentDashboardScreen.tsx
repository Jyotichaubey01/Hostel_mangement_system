import React, { useCallback, useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { PALETTE } from "../../constants/theme";
import { Card, LoadingView, StatTile, StatusPill } from "../../components/UI";
import { StayWiseBrandLogo } from "../../components/StayWiseBrandLogo";
import { ComplaintRecord, FeeRecord, LeaveRecord, MessDay, NotificationItem, Room } from "../../types";
import { triggerLocalNotification } from "../../services/notifications";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const StudentDashboardScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();
  const navigation = useNavigation<any>();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [room, setRoom] = useState<Room | null>(null);
  const [attendancePct, setAttendancePct] = useState(0);
  const [gateStatus, setGateStatus] = useState("INSIDE");
  const [pendingFee, setPendingFee] = useState(0);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [todayMess, setTodayMess] = useState<MessDay | null>(null);
  const [notices, setNotices] = useState<NotificationItem[]>([]);
  const [helpline, setHelpline] = useState("+91 98765 00000");

  const fetchAll = useCallback(async () => {
    try {
      const [roomRes, attRes, feeRes, leaveRes, compRes, messRes, notifRes, faceRes, hostelRes] = await Promise.all([
        api.get("/rooms/my").catch(() => ({ data: {} })),
        api.get("/attendance/my").catch(() => ({ data: {} })),
        api.get("/fees/my").catch(() => ({ data: {} })),
        api.get("/leaves/my").catch(() => ({ data: { leaves: [] } })),
        api.get("/complaints/my").catch(() => ({ data: { complaints: [] } })),
        api.get("/mess").catch(() => ({ data: { menu: [] } })),
        api.get("/notifications").catch(() => ({ data: { notifications: [] } })),
        api.get("/face/status").catch(() => ({ data: {} })),
        api.get("/hostel").catch(() => ({ data: {} })),
      ]);

      setRoom(roomRes.data?.room || null);
      setAttendancePct(attRes.data?.attendancePercentage || 0);
      setGateStatus(faceRes.data?.hostelStatus?.currentStatus || "INSIDE");

      const feeList: FeeRecord[] = feeRes.data?.fees || [];
      setPendingFee(feeList.filter((f) => f.status === "pending").reduce((s, f) => s + f.amount, 0));

      setLeaves(leaveRes.data?.leaves || []);
      setComplaints(compRes.data?.complaints || []);
      setNotices(notifRes.data?.notifications || []);
      if (hostelRes.data?.hostelInfo?.helplinePhone) {
        setHelpline(hostelRes.data.hostelInfo.helplinePhone);
      }

      const todayName = DAYS[new Date().getDay()];
      const menuList: MessDay[] = messRes.data?.menu || [];
      setTodayMess(menuList.find((m) => m.day === todayName) || menuList[0] || null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSOS = () => {
    Alert.alert("Trigger Emergency SOS?", "This immediately alerts the Warden and Hostel Staff with your room details.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Send SOS",
        style: "destructive",
        onPress: async () => {
          try {
            const res = await api.post("/extras/sos", { message: "Mobile Emergency SOS triggered!" });
            await triggerLocalNotification("StayWise SOS Dispatched", res.data?.message || "Help is on the way.");
            Alert.alert("SOS Sent", res.data?.message || "Hostel staff alerted.");
          } catch {
            Alert.alert("Error", "Could not dispatch SOS. Please call helpline directly.");
          }
        },
      },
    ]);
  };

  if (loading) return <LoadingView message="Loading your StayWise dashboard..." />;

  const latestLeave = leaves[0];
  const openComplaints = complaints.filter((c) => c.status !== "resolved").length;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAll(); }} />}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <StayWiseBrandLogo size={34} showWordmark={true} lightText={isDark} />
        <View style={styles.topActions}>
          <TouchableOpacity onPress={handleSOS} style={styles.sosBtn}>
            <Ionicons name="warning" size={14} color={PALETTE.white} />
            <Text style={styles.sosText}>SOS</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={toggleTheme} style={[styles.iconBtn, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <Ionicons name={isDark ? "sunny-outline" : "moon-outline"} size={18} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={logout} style={[styles.iconBtn, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <Ionicons name="log-out-outline" size={18} color={PALETTE.rose} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Welcome Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase() || "S"}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroGreeting}>Welcome to StayWise</Text>
            <Text style={styles.heroName}>{user?.name || "Student"}</Text>
            <Text style={styles.heroMeta}>
              {user?.studentId || "Resident"} • {user?.department || "KIT"}
            </Text>
          </View>
          <StatusPill label={gateStatus} tone={gateStatus === "INSIDE" ? "success" : "warning"} />
        </View>
      </View>

      {/* KPI Grid */}
      <View style={styles.grid}>
        <StatTile
          label="My Room"
          value={room ? `Room ${room.roomNumber}` : user?.roomNumber ? `Room ${user.roomNumber}` : "Unassigned"}
          subtitle={room ? `${room.block} • Floor ${room.floor}` : "Tap to view map"}
          icon="bed-outline"
          accentColor={PALETTE.teal}
          onPress={() => navigation.navigate("FloorMap")}
        />
        <StatTile
          label="Attendance"
          value={`${attendancePct}%`}
          subtitle="Overall presence"
          icon="calendar-outline"
          accentColor={PALETTE.purple}
          onPress={() => navigation.navigate("CameraHub")}
        />
        <StatTile
          label="Pending Fees"
          value={`₹${pendingFee.toLocaleString()}`}
          subtitle={pendingFee === 0 ? "All dues cleared" : "Pay via Institute ERP"}
          icon="card-outline"
          accentColor={pendingFee > 0 ? PALETTE.amber : PALETTE.emerald}
          onPress={() => navigation.navigate("Services")}
        />
        <StatTile
          label="Complaints"
          value={openComplaints}
          subtitle={`${complaints.length} total tickets`}
          icon="construct-outline"
          accentColor={PALETTE.rose}
          onPress={() => navigation.navigate("Services")}
        />
      </View>

      {/* Quick Actions */}
      <Card>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Actions</Text>
        <View style={styles.quickRow}>
          {[
            { label: "QR Gate", icon: "qr-code-outline", target: "CameraHub", color: PALETTE.teal },
            { label: "Floor Map", icon: "map-outline", target: "FloorMap", color: PALETTE.purple },
            { label: "Services", icon: "apps-outline", target: "Services", color: PALETTE.navy },
            { label: "AI Chat", icon: "chatbubbles-outline", target: "Assistant", color: PALETTE.emerald },
          ].map((q) => (
            <TouchableOpacity key={q.label} onPress={() => navigation.navigate(q.target)} style={styles.quickBtn}>
              <View style={[styles.quickIcon, { backgroundColor: `${q.color}18` }]}>
                <Ionicons name={q.icon as any} size={20} color={q.color} />
              </View>
              <Text style={[styles.quickLabel, { color: theme.text }]}>{q.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {/* Leave Status */}
      <Card>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Latest Leave Request</Text>
          <TouchableOpacity onPress={() => navigation.navigate("Services")}>
            <Text style={styles.linkText}>Apply / View</Text>
          </TouchableOpacity>
        </View>
        {latestLeave ? (
          <View style={styles.leaveRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.boldText, { color: theme.text }]}>{latestLeave.leaveType}</Text>
              <Text style={[styles.mutedText, { color: theme.textMuted }]}>
                {new Date(latestLeave.fromDate).toLocaleDateString()} – {new Date(latestLeave.toDate).toLocaleDateString()}
              </Text>
            </View>
            <StatusPill
              label={latestLeave.status}
              tone={latestLeave.status === "approved" ? "success" : latestLeave.status === "rejected" ? "danger" : "warning"}
            />
          </View>
        ) : (
          <Text style={[styles.mutedText, { color: theme.textMuted }]}>No leave applications submitted yet.</Text>
        )}
      </Card>

      {/* Today's Mess Menu */}
      {todayMess && (
        <Card>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Today's Mess Menu ({todayMess.day})</Text>
          <View style={styles.messList}>
            <Text style={[styles.messItem, { color: theme.text }]}>Breakfast: <Text style={{ color: theme.textMuted }}>{todayMess.breakfast}</Text></Text>
            <Text style={[styles.messItem, { color: theme.text }]}>Lunch: <Text style={{ color: theme.textMuted }}>{todayMess.lunch}</Text></Text>
            <Text style={[styles.messItem, { color: theme.text }]}>Snacks: <Text style={{ color: theme.textMuted }}>{todayMess.snacks}</Text></Text>
            <Text style={[styles.messItem, { color: theme.text }]}>Dinner: <Text style={{ color: theme.textMuted }}>{todayMess.dinner}</Text></Text>
          </View>
        </Card>
      )}

      {/* Notifications & Emergency Contacts */}
      <Card>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent Notifications</Text>
          <TouchableOpacity onPress={() => navigation.navigate("Notifications")}>
            <Text style={styles.linkText}>View All</Text>
          </TouchableOpacity>
        </View>
        {notices.slice(0, 3).map((n) => (
          <View key={n._id} style={[styles.noticeItem, { borderBottomColor: theme.border }]}>
            <Text style={[styles.boldText, { color: theme.text }]}>{n.title}</Text>
            <Text style={[styles.mutedText, { color: theme.textMuted }]} numberOfLines={2}>{n.message}</Text>
          </View>
        ))}
        <View style={styles.emergencyBox}>
          <Ionicons name="call-outline" size={16} color={PALETTE.rose} />
          <Text style={styles.emergencyText}>24/7 Hostel Helpline: {helpline}</Text>
        </View>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  topActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  sosBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: PALETTE.rose,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
  },
  sosText: { color: PALETTE.white, fontSize: 11, fontWeight: "900" },
  iconBtn: { width: 36, height: 36, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  heroCard: { backgroundColor: PALETTE.navy, borderRadius: 22, padding: 18 },
  heroRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: PALETTE.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: PALETTE.navy, fontSize: 20, fontWeight: "900" },
  heroGreeting: { color: PALETTE.teal, fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  heroName: { color: PALETTE.white, fontSize: 18, fontWeight: "900", marginTop: 2 },
  heroMeta: { color: "#CBD5E1", fontSize: 12, marginTop: 2 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "800", marginBottom: 10 },
  quickRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  quickBtn: { flex: 1, alignItems: "center", gap: 6 },
  quickIcon: { width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  quickLabel: { fontSize: 11, fontWeight: "700" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  linkText: { fontSize: 12, fontWeight: "800", color: PALETTE.purple },
  leaveRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  boldText: { fontSize: 13, fontWeight: "800" },
  mutedText: { fontSize: 12, marginTop: 2 },
  messList: { gap: 6 },
  messItem: { fontSize: 12, fontWeight: "700" },
  noticeItem: { paddingVertical: 8, borderBottomWidth: 1 },
  emergencyBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    padding: 10,
    borderRadius: 12,
    backgroundColor: "#FFE4E6",
  },
  emergencyText: { color: "#9F1239", fontSize: 12, fontWeight: "800" },
});
