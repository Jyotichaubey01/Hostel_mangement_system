import React, { useCallback, useEffect, useState } from "react";
import { Alert, Linking, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import api from "../../services/api";
import { useTheme } from "../../contexts/ThemeContext";
import { PALETTE } from "../../constants/theme";
import { Card, EmptyView, LoadingView, StatusPill } from "../../components/UI";
import { ComplaintRecord, FeeRecord, LeaveRecord, MessDay } from "../../types";

export const StudentServicesScreen: React.FC = () => {
  const { theme } = useTheme();
  const [tab, setTab] = useState<"leaves" | "complaints" | "fees" | "mess">("leaves");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [menu, setMenu] = useState<MessDay[]>([]);

  // Leave form
  const [leaveType, setLeaveType] = useState("Home Visit");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [destination, setDestination] = useState("");
  const [reason, setReason] = useState("");

  // Complaint form
  const [compTitle, setCompTitle] = useState("");
  const [compCategory, setCompCategory] = useState("Water");
  const [compDesc, setCompDesc] = useState("");

  // Mess feedback
  const [messRating, setMessRating] = useState("5");
  const [messComment, setMessComment] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [lRes, cRes, fRes, mRes] = await Promise.all([
        api.get("/leaves/my").catch(() => ({ data: { leaves: [] } })),
        api.get("/complaints/my").catch(() => ({ data: { complaints: [] } })),
        api.get("/fees/my").catch(() => ({ data: { fees: [] } })),
        api.get("/mess").catch(() => ({ data: { menu: [] } })),
      ]);
      setLeaves(lRes.data?.leaves || []);
      setComplaints(cRes.data?.complaints || []);
      setFees(fRes.data?.fees || []);
      setMenu(mRes.data?.menu || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const submitLeave = async () => {
    if (!fromDate || !toDate || !reason.trim()) {
      Alert.alert("Missing Fields", "Enter fromDate (YYYY-MM-DD), toDate, and reason.");
      return;
    }
    try {
      await api.post("/leaves", { leaveType, fromDate, toDate, destination, reason });
      setFromDate("");
      setToDate("");
      setDestination("");
      setReason("");
      Alert.alert("Success", "Leave application submitted to Warden.");
      loadData();
    } catch (err: any) {
      Alert.alert("Error", err.response?.data?.message || "Failed to submit leave.");
    }
  };

  const submitComplaint = async () => {
    if (!compTitle.trim() || !compDesc.trim()) {
      Alert.alert("Missing Fields", "Enter complaint title and description.");
      return;
    }
    try {
      await api.post("/complaints", { title: compTitle, category: compCategory, priority: "Medium", description: compDesc });
      setCompTitle("");
      setCompDesc("");
      Alert.alert("Submitted", "Complaint registered with Warden desk.");
      loadData();
    } catch (err: any) {
      Alert.alert("Error", err.response?.data?.message || "Failed to submit complaint.");
    }
  };

  const submitMessFeedback = async () => {
    try {
      await api.post("/mess/feedback", { mealType: "Lunch", rating: Number(messRating) || 5, comment: messComment });
      setMessComment("");
      Alert.alert("Thank You", "Mess feedback recorded.");
    } catch (err: any) {
      Alert.alert("Error", err.response?.data?.message || "Could not submit feedback.");
    }
  };

  if (loading) return <LoadingView message="Loading hostel services..." />;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} />}
    >
      <Text style={[styles.headerTitle, { color: theme.text }]}>Hostel Services</Text>

      <View style={styles.tabRow}>
        {(["leaves", "complaints", "fees", "mess"] as const).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[
              styles.tabBtn,
              { backgroundColor: tab === t ? PALETTE.navy : theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.tabText, { color: tab === t ? PALETTE.white : theme.textMuted }]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === "leaves" && (
        <View style={styles.section}>
          <Card>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Apply for Leave</Text>
            <TextInput style={[styles.input, { color: theme.text, borderColor: theme.border }]} placeholder="Leave Type (Home Visit / Medical)" placeholderTextColor={theme.textMuted} value={leaveType} onChangeText={setLeaveType} />
            <View style={styles.twoCol}>
              <TextInput style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.border }]} placeholder="From (YYYY-MM-DD)" placeholderTextColor={theme.textMuted} value={fromDate} onChangeText={setFromDate} />
              <TextInput style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.border }]} placeholder="To (YYYY-MM-DD)" placeholderTextColor={theme.textMuted} value={toDate} onChangeText={setToDate} />
            </View>
            <TextInput style={[styles.input, { color: theme.text, borderColor: theme.border }]} placeholder="Destination" placeholderTextColor={theme.textMuted} value={destination} onChangeText={setDestination} />
            <TextInput style={[styles.input, { color: theme.text, borderColor: theme.border }]} placeholder="Reason" placeholderTextColor={theme.textMuted} value={reason} onChangeText={setReason} />
            <TouchableOpacity style={styles.primaryBtn} onPress={submitLeave}>
              <Text style={styles.primaryBtnText}>Submit Leave Request</Text>
            </TouchableOpacity>
          </Card>

          {leaves.length === 0 ? (
            <EmptyView title="No leave records" />
          ) : (
            leaves.map((l) => (
              <Card key={l._id}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>{l.leaveType}</Text>
                  <StatusPill label={l.status} tone={l.status === "approved" ? "success" : l.status === "rejected" ? "danger" : "warning"} />
                </View>
                <Text style={[styles.itemSub, { color: theme.textMuted }]}>
                  {new Date(l.fromDate).toLocaleDateString()} → {new Date(l.toDate).toLocaleDateString()} • {l.destination || "N/A"}
                </Text>
              </Card>
            ))
          )}
        </View>
      )}

      {tab === "complaints" && (
        <View style={styles.section}>
          <Card>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Raise a Complaint</Text>
            <TextInput style={[styles.input, { color: theme.text, borderColor: theme.border }]} placeholder="Issue Title" placeholderTextColor={theme.textMuted} value={compTitle} onChangeText={setCompTitle} />
            <TextInput style={[styles.input, { color: theme.text, borderColor: theme.border }]} placeholder="Category (Water / Electricity / Wi-Fi / Cleaning)" placeholderTextColor={theme.textMuted} value={compCategory} onChangeText={setCompCategory} />
            <TextInput style={[styles.input, { color: theme.text, borderColor: theme.border }]} placeholder="Description" placeholderTextColor={theme.textMuted} value={compDesc} onChangeText={setCompDesc} />
            <TouchableOpacity style={styles.primaryBtn} onPress={submitComplaint}>
              <Text style={styles.primaryBtnText}>Submit Complaint</Text>
            </TouchableOpacity>
          </Card>

          {complaints.length === 0 ? (
            <EmptyView title="No complaints submitted" />
          ) : (
            complaints.map((c) => (
              <Card key={c._id}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>{c.title}</Text>
                  <StatusPill label={c.status} tone={c.status === "resolved" ? "success" : "warning"} />
                </View>
                <Text style={[styles.itemSub, { color: theme.textMuted }]}>{c.category} • {c.description}</Text>
              </Card>
            ))
          )}
        </View>
      )}

      {tab === "fees" && (
        <View style={styles.section}>
          <Card>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Institute ERP Fee Payment</Text>
            <Text style={[styles.itemSub, { color: theme.textMuted, marginBottom: 10 }]}>
              Non-AC: ₹73,000/year | AC: ₹90,000/year (including Mess). Complete payments through the official KIT ERP portal.
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => Linking.openURL("https://www.kit.ac.in/pay-fee/")}>
              <Text style={styles.primaryBtnText}>Pay Through Institute ERP ↗</Text>
            </TouchableOpacity>
          </Card>

          {fees.length === 0 ? (
            <EmptyView title="No fee records found" />
          ) : (
            fees.map((f) => (
              <Card key={f._id}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>{f.feeType.toUpperCase()} — ₹{f.amount.toLocaleString()}</Text>
                  <StatusPill label={f.status} tone={f.status === "paid" ? "success" : "warning"} />
                </View>
                <Text style={[styles.itemSub, { color: theme.textMuted }]}>
                  Due: {new Date(f.dueDate).toLocaleDateString()} {f.receiptNumber ? `• Receipt: ${f.receiptNumber}` : ""}
                </Text>
              </Card>
            ))
          )}
        </View>
      )}

      {tab === "mess" && (
        <View style={styles.section}>
          <Card>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Submit Mess Feedback</Text>
            <View style={styles.twoCol}>
              <TextInput style={[styles.input, { width: 90, color: theme.text, borderColor: theme.border }]} placeholder="Rating 1-5" keyboardType="numeric" value={messRating} onChangeText={setMessRating} />
              <TextInput style={[styles.input, { flex: 1, color: theme.text, borderColor: theme.border }]} placeholder="Comments on food quality..." placeholderTextColor={theme.textMuted} value={messComment} onChangeText={setMessComment} />
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={submitMessFeedback}>
              <Text style={styles.primaryBtnText}>Submit Rating</Text>
            </TouchableOpacity>
          </Card>

          {menu.map((m) => (
            <Card key={m.day}>
              <Text style={[styles.itemTitle, { color: theme.text }]}>{m.day}</Text>
              <Text style={[styles.itemSub, { color: theme.textMuted }]}>Breakfast: {m.breakfast}</Text>
              <Text style={[styles.itemSub, { color: theme.textMuted }]}>Lunch: {m.lunch}</Text>
              <Text style={[styles.itemSub, { color: theme.textMuted }]}>Snacks: {m.snacks}</Text>
              <Text style={[styles.itemSub, { color: theme.textMuted }]}>Dinner: {m.dinner}</Text>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  headerTitle: { fontSize: 22, fontWeight: "900", marginTop: 10 },
  tabRow: { flexDirection: "row", gap: 8 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, alignItems: "center" },
  tabText: { fontSize: 12, fontWeight: "800", textTransform: "capitalize" },
  section: { gap: 12 },
  cardTitle: { fontSize: 15, fontWeight: "800", marginBottom: 10 },
  twoCol: { flexDirection: "row", gap: 8 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, marginBottom: 10 },
  primaryBtn: { backgroundColor: PALETTE.teal, borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  primaryBtnText: { color: PALETTE.navy, fontSize: 13, fontWeight: "900" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  itemTitle: { fontSize: 14, fontWeight: "800" },
  itemSub: { fontSize: 12, marginTop: 2 },
});
