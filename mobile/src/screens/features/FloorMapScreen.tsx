import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Modal, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import api from "../../services/api";
import { useTheme } from "../../contexts/ThemeContext";
import { PALETTE } from "../../constants/theme";
import { Card, LoadingView, StatusPill } from "../../components/UI";
import { Room } from "../../types";

const FLOORS = [
  { id: 0, label: "Ground", range: "106–113" },
  { id: 1, label: "First", range: "206–213" },
  { id: 2, label: "Second", range: "306–313" },
];

export const FloorMapScreen: React.FC = () => {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeFloor, setActiveFloor] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "available" | "occupied">("all");
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [canManage, setCanManage] = useState(false);

  const loadMap = useCallback(async () => {
    try {
      const res = await api.get("/rooms/girls-hostel");
      setRooms(res.data?.rooms || []);
      setCanManage(Boolean(res.data?.canManage));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMap();
  }, [loadMap]);

  const floorRooms = useMemo(() => {
    return rooms
      .filter((r) => Number(r.floor) === activeFloor)
      .filter((r) => (!search.trim() ? true : r.roomNumber.includes(search.trim())))
      .filter((r) => {
        if (filter === "available") return r.status === "available" && r.occupiedBeds < r.capacity;
        if (filter === "occupied") return r.occupiedBeds > 0 || r.status === "full";
        return true;
      })
      .sort((a, b) => Number(a.roomNumber) - Number(b.roomNumber));
  }, [rooms, activeFloor, search, filter]);

  const handleRequestRoom = async (room: Room) => {
    try {
      const res = await api.post("/rooms/request", { roomId: room._id, preferredSide: "Left Side" });
      Alert.alert("Request Sent", res.data?.message || `Requested Room ${room.roomNumber}`);
      setSelectedRoom(null);
    } catch (err: any) {
      Alert.alert("Notice", err.response?.data?.message || "Could not submit request.");
    }
  };

  if (loading) return <LoadingView message="Loading Mother Teresa Girls Hostel Map..." />;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadMap(); }} />}
    >
      <Text style={[styles.title, { color: theme.text }]}>Mother Teresa Girls Hostel</Text>
      <Text style={[styles.sub, { color: theme.textMuted }]}>Capacity: 138 Girls • KIT Campus • Architectural Floor Plan</Text>

      {/* Floor Selector */}
      <View style={styles.floorRow}>
        {FLOORS.map((f) => (
          <TouchableOpacity
            key={f.id}
            onPress={() => setActiveFloor(f.id)}
            style={[
              styles.floorTab,
              { backgroundColor: activeFloor === f.id ? PALETTE.navy : theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.floorTitle, { color: activeFloor === f.id ? PALETTE.white : theme.text }]}>{f.label}</Text>
            <Text style={[styles.floorRange, { color: activeFloor === f.id ? PALETTE.teal : theme.textMuted }]}>{f.range}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search & Filter */}
      <View style={styles.filterRow}>
        <TextInput
          style={[styles.searchInput, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
          placeholder="Search room (e.g. 106)"
          placeholderTextColor={theme.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {(["all", "available", "occupied"] as const).map((f) => (
          <TouchableOpacity
            key={f}
            onPress={() => setFilter(f)}
            style={[styles.filterChip, { backgroundColor: filter === f ? PALETTE.purple : theme.card, borderColor: theme.border }]}
          >
            <Text style={[styles.filterText, { color: filter === f ? PALETTE.white : theme.textMuted }]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Strict Physical Layout: LEFT SIDE = Rooms, RIGHT SIDE = Mess, Girls Common Area, Green Garden */}
      <Card>
        <View style={styles.dirBanner}>
          <Text style={[styles.dirText, { color: theme.text }]}>⬅ LEFT SIDE: ROOMS</Text>
          <Text style={[styles.dirText, { color: PALETTE.teal }]}>RIGHT SIDE: COMMON ➡</Text>
        </View>

        <View style={styles.blueprint}>
          <View style={styles.leftWing}>
            {floorRooms.map((room) => {
              const isFull = room.occupiedBeds >= room.capacity || room.status === "full";
              return (
                <TouchableOpacity
                  key={room._id}
                  onPress={() => setSelectedRoom(room)}
                  style={[
                    styles.roomCard,
                    {
                      borderColor: isFull ? PALETTE.rose : PALETTE.teal,
                      backgroundColor: theme.cardAlt,
                    },
                  ]}
                >
                  <Text style={[styles.roomNum, { color: theme.text }]}>{room.roomNumber}</Text>
                  <Text style={[styles.roomBeds, { color: theme.textMuted }]}>
                    {room.occupiedBeds}/{room.capacity} • {room.acType || "Non-AC"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.corridor}>
            <Text style={styles.corridorText}>CORRIDOR</Text>
          </View>

          <View style={styles.rightWing}>
            <View style={[styles.zoneBox, { backgroundColor: "#FEF3C7", borderColor: "#F59E0B" }]}>
              <Text style={styles.zoneTitle}>MESS</Text>
              <Text style={styles.zoneSub}>Dining Hall</Text>
            </View>
            <View style={[styles.zoneBox, { backgroundColor: "#FCE7F3", borderColor: "#EC4899" }]}>
              <Text style={styles.zoneTitle}>GIRLS COMMON AREA</Text>
              <Text style={styles.zoneSub}>TV, Induction &amp; Laundry</Text>
            </View>
            <View style={[styles.zoneBox, { backgroundColor: "#DCFCE7", borderColor: "#10B981" }]}>
              <Text style={styles.zoneTitle}>GREEN GARDEN</Text>
              <Text style={styles.zoneSub}>Recreational Courtyard</Text>
            </View>
          </View>
        </View>
      </Card>

      {/* Room Detail Modal */}
      <Modal visible={Boolean(selectedRoom)} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: theme.card }]}>
            {selectedRoom && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: theme.text }]}>Room {selectedRoom.roomNumber}</Text>
                  <StatusPill
                    label={selectedRoom.status}
                    tone={selectedRoom.status === "available" ? "success" : "danger"}
                  />
                </View>
                <Text style={[styles.sub, { color: theme.textMuted }]}>
                  {selectedRoom.acType || "Non-AC"} • Capacity: {selectedRoom.occupiedBeds}/{selectedRoom.capacity} Beds • Left Side Wing
                </Text>

                {selectedRoom.occupants && selectedRoom.occupants.length > 0 && (
                  <View style={styles.occList}>
                    <Text style={[styles.occHeading, { color: theme.text }]}>Allocated Residents</Text>
                    {selectedRoom.occupants.map((o) => (
                      <Text key={o._id} style={[styles.occItem, { color: theme.textMuted }]}>
                        • {o.name} ({o.studentId || o.email})
                      </Text>
                    ))}
                  </View>
                )}

                {!canManage && selectedRoom.occupiedBeds < selectedRoom.capacity && (
                  <TouchableOpacity style={styles.primaryBtn} onPress={() => handleRequestRoom(selectedRoom)}>
                    <Text style={styles.primaryText}>Request Room {selectedRoom.roomNumber}</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedRoom(null)}>
                  <Text style={styles.closeText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 20, fontWeight: "900", marginTop: 10 },
  sub: { fontSize: 12 },
  floorRow: { flexDirection: "row", gap: 8 },
  floorTab: { flex: 1, padding: 10, borderRadius: 12, borderWidth: 1, alignItems: "center" },
  floorTitle: { fontSize: 13, fontWeight: "800" },
  floorRange: { fontSize: 11, fontWeight: "700" },
  filterRow: { flexDirection: "row", gap: 6, alignItems: "center" },
  searchInput: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, fontSize: 12 },
  filterChip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  filterText: { fontSize: 11, fontWeight: "800", textTransform: "capitalize" },
  dirBanner: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  dirText: { fontSize: 10, fontWeight: "900" },
  blueprint: { flexDirection: "row", gap: 8 },
  leftWing: { flex: 1.2, gap: 6 },
  roomCard: { borderWidth: 1.5, borderRadius: 10, padding: 8 },
  roomNum: { fontSize: 14, fontWeight: "900" },
  roomBeds: { fontSize: 10, fontWeight: "700" },
  corridor: { width: 22, backgroundColor: "#E2E8F0", borderRadius: 8, alignItems: "center", justifyContent: "center" },
  corridorText: { fontSize: 8, fontWeight: "900", color: "#475569", transform: [{ rotate: "-90deg" }], width: 70, textAlign: "center" },
  rightWing: { flex: 1, gap: 8 },
  zoneBox: { flex: 1, borderWidth: 1.5, borderRadius: 12, padding: 10, justifyContent: "center" },
  zoneTitle: { fontSize: 11, fontWeight: "900", color: "#0F172A" },
  zoneSub: { fontSize: 10, color: "#334155", marginTop: 2 },
  modalBg: { flex: 1, backgroundColor: "rgba(15,23,42,0.65)", justifyContent: "flex-end" },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, gap: 12 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 20, fontWeight: "900" },
  occList: { gap: 4, marginTop: 6 },
  occHeading: { fontSize: 13, fontWeight: "800" },
  occItem: { fontSize: 12 },
  primaryBtn: { backgroundColor: PALETTE.teal, borderRadius: 12, paddingVertical: 13, alignItems: "center", marginTop: 6 },
  primaryText: { color: PALETTE.navy, fontSize: 13, fontWeight: "900" },
  closeBtn: { paddingVertical: 10, alignItems: "center" },
  closeText: { color: PALETTE.purple, fontSize: 13, fontWeight: "800" },
});
