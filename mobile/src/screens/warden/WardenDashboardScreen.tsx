import React, { useCallback, useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { PALETTE } from "../../constants/theme";
import { Card, EmptyView, LoadingView, StatTile, StatusPill } from "../../components/UI";
import { StayWiseBrandLogo } from "../../components/StayWiseBrandLogo";
import { ComplaintRecord, LeaveRecord, User } from "../../types";

export const WardenDashboardScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<"overview" | "leaves" | "complaints" | "visitors" | "students">("overview");

  const [stats, setStats] = useState<any>(null);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [visitors, setVisitors] = useState<any[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [sRes, lRes, cRes, vRes, uRes] = await Promise.all([
        api.get("/stats/dashboard").catch(() => ({ data: null })),
        api.get("/leaves").catch(() => ({ data: { leaves: [] } })),
        api.get("/complaints").catch(() => ({ data: { complaints: [] } })),
        api.get("/visitors").catch(() => ({ data: { visitors: [] } })),
        api.get("/auth/users?role=student").catch(() => ({ data: { users: [] } })),
      ]);
      setStats(sRes.data);
      setLeaves(lRes.data?.leaves || []);
      setComplaints(cRes.data?.complaints || []);
      setVisitors(vRes.data?.visitors || []);
      setStudents(uRes.data?.users || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLeaveDecision = async (id: string, status: "approved" | "rejected") => {
    try {
      await api.put(`/leaves/${id}/status`, { status });
      Alert.alert("Updated", `Leave ${status}.`);
      loadData();
    } catch (err: any) {
      Alert.alert("Error", err.response?.data?.message || "Failed to update leave.");
    }
  };

  const handleResolveComplaint = async (id: string) => {
    try {
      await api.put(`/complaints/${id}`, { status: "resolved", adminResponse: "Resolved by Hostel Warden" });
      Alert.alert("Resolved", "Complaint marked resolved.");
      loadData();
    } catch {
      Alert.alert("Error", "Could not update complaint.");
    }
  };

  const handleCheckoutVisitor = async (id: string) => {
    try {
      await api.put(`/visitors/${id}/checkout`);
      Alert.alert("Checked Out", "Visitor checked out.");
      loadData();
    } catch {
      Alert.alert("Error", "Could not checkout visitor.");
    }
  };

  if (loading) return <LoadingView message="Loading Warden Desk..." />;

  const pendingLeaves = leaves.filter((l) => l.status === "pending");
  const openComplaints = complaints.filter((c) => c.status !== "resolved");
  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.studentId || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} />}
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
        <Text style={styles.heroTag}>WARDEN DESK</Text>
        <Text style={styles.heroTitle}>{user?.name || "Hostel Warden"}</Text>
        <Text style={styles.heroSub}>
          Inside: {stats?.gateStatus?.insideCount ?? 0} • Outside: {stats?.gateStatus?.outsideCount ?? 0} • Pending Leaves: {pendingLeaves.length}
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
        {(["overview", "leaves", "complaints", "visitors", "students"] as const).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[
              styles.tabPill,
              { backgroundColor: tab === t ? PALETTE.purple : theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.tabText, { color: tab === t ? PALETTE.white : theme.textMuted }]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {tab === "overview" && (
        <View style={styles.grid}>
          <StatTile label="Students" value={students.length} icon="people-outline" accentColor={PALETTE.teal} />
          <StatTile label="Pending Leaves" value={pendingLeaves.length} icon="document-text-outline" accentColor={PALETTE.amber} onPress={() => setTab("leaves")} />
          <StatTile label="Open Complaints" value={openComplaints.length} icon="construct-outline" accentColor={PALETTE.rose} onPress={() => setTab("complaints")} />
          <StatTile label="Visitors Inside" value={visitors.filter((v) => v.status === "Inside").length} icon="person-add-outline" accentColor={PALETTE.purple} onPress={() => setTab("visitors")} />
        </View>
      )}

      {tab === "leaves" && (
        <View style={styles.list}>
          {pendingLeaves.length === 0 ? (
            <EmptyView title="No pending leaves" />
          ) : (
            pendingLeaves.map((l) => (
              <Card key={l._id}>
                <Text style={[styles.itemTitle, { color: theme.text }]}>{l.student?.name || "Student"} — {l.leaveType}</Text>
                <Text style={[styles.itemSub, { color: theme.textMuted }]}>
                  {new Date(l.fromDate).toLocaleDateString()} → {new Date(l.toDate).toLocaleDateString()} • {l.reason}
                </Text>
                <View style={styles.actionRow}>
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: PALETTE.emerald }]} onPress={() => handleLeaveDecision(l._id, "approved")}>
                    <Text style={styles.actionText}>Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: PALETTE.rose }]} onPress={() => handleLeaveDecision(l._id, "rejected")}>
                    <Text style={styles.actionText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))
          )}
        </View>
      )}

      {tab === "complaints" && (
        <View style={styles.list}>
          {openComplaints.length === 0 ? (
            <EmptyView title="No open complaints" />
          ) : (
            openComplaints.map((c) => (
              <Card key={c._id}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>{c.title}</Text>
                  <StatusPill label={c.priority} tone={c.priority === "Urgent" ? "danger" : "warning"} />
                </View>
                <Text style={[styles.itemSub, { color: theme.textMuted }]}>{c.category} • {c.description}</Text>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: PALETTE.teal, marginTop: 10 }]} onPress={() => handleResolveComplaint(c._id)}>
                  <Text style={[styles.actionText, { color: PALETTE.navy }]}>Mark Resolved</Text>
                </TouchableOpacity>
              </Card>
            ))
          )}
        </View>
      )}

      {tab === "visitors" && (
        <View style={styles.list}>
          {visitors.length === 0 ? (
            <EmptyView title="No visitor records" />
          ) : (
            visitors.slice(0, 15).map((v) => (
              <Card key={v._id}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>{v.visitorName}</Text>
                  <StatusPill label={v.status || "Inside"} tone={v.status === "Inside" ? "warning" : "success"} />
                </View>
                <Text style={[styles.itemSub, { color: theme.textMuted }]}>Purpose: {v.purpose} • Student: {v.student?.name || "N/A"}</Text>
                {v.status === "Inside" && (
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: PALETTE.navy, marginTop: 10 }]} onPress={() => handleCheckoutVisitor(v._id)}>
                    <Text style={styles.actionText}>Check Out Visitor</Text>
                  </TouchableOpacity>
                )}
              </Card>
            ))
          )}
        </View>
      )}

      {tab === "students" && (
        <View style={styles.list}>
          <TextInput
            style={[styles.searchInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
            placeholder="Search student by name or ID..."
            placeholderTextColor={theme.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          {filteredStudents.slice(0, 20).map((s) => (
            <Card key={s._id}>
              <Text style={[styles.itemTitle, { color: theme.text }]}>{s.name}</Text>
              <Text style={[styles.itemSub, { color: theme.textMuted }]}>
                {s.studentId || s.email} • Room {s.roomNumber || "Unassigned"} ({s.block || "-"})
              </Text>
            </Card>
          ))}
        </View>
      )}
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
  tabScroll: { gap: 8, paddingVertical: 2 },
  tabPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  tabText: { fontSize: 12, fontWeight: "800", textTransform: "capitalize" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  list: { gap: 10 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  itemTitle: { fontSize: 14, fontWeight: "800" },
  itemSub: { fontSize: 12, marginTop: 4 },
  actionRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  actionBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  actionText: { color: PALETTE.white, fontSize: 12, fontWeight: "800" },
  searchInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 13 },
});
