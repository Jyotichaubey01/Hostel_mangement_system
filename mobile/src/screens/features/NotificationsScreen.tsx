import React, { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import api from "../../services/api";
import { useTheme } from "../../contexts/ThemeContext";
import { PALETTE } from "../../constants/theme";
import { Card, EmptyView, LoadingView, StatusPill } from "../../components/UI";
import { NotificationItem } from "../../types";
import { registerForPushNotificationsAsync, triggerLocalNotification } from "../../services/notifications";

export const NotificationsScreen: React.FC = () => {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.get("/notifications");
      setItems(res.data?.notifications || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    registerForPushNotificationsAsync();
  }, [loadNotifications]);

  const markAllRead = async () => {
    await api.put("/notifications/read-all").catch(() => {});
    loadNotifications();
  };

  if (loading) return <LoadingView message="Loading notifications..." />;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadNotifications(); }} />}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: theme.text }]}>Notifications</Text>
        <View style={styles.btnGroup}>
          <TouchableOpacity
            onPress={() => triggerLocalNotification("StayWise Alert", "Push notifications are active on this device.")}
            style={[styles.smallBtn, { backgroundColor: PALETTE.purple }]}
          >
            <Text style={styles.smallText}>Test Push</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={markAllRead} style={[styles.smallBtn, { backgroundColor: PALETTE.teal }]}>
            <Text style={[styles.smallText, { color: PALETTE.navy }]}>Mark All Read</Text>
          </TouchableOpacity>
        </View>
      </View>

      {items.length === 0 ? (
        <EmptyView icon="notifications-off-outline" title="No notifications yet" />
      ) : (
        items.map((n) => (
          <Card key={n._id}>
            <View style={styles.rowBetween}>
              <Text style={[styles.itemTitle, { color: theme.text }]}>{n.title}</Text>
              <StatusPill label={n.priority || "Normal"} tone={n.priority === "Urgent" ? "danger" : "info"} />
            </View>
            <Text style={[styles.itemBody, { color: theme.textMuted }]}>{n.message}</Text>
            <Text style={[styles.itemDate, { color: theme.textMuted }]}>
              {n.category} • {new Date(n.createdAt).toLocaleString()}
            </Text>
          </Card>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 10, paddingBottom: 32 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  title: { fontSize: 22, fontWeight: "900" },
  btnGroup: { flexDirection: "row", gap: 6 },
  smallBtn: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
  smallText: { color: PALETTE.white, fontSize: 11, fontWeight: "800" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  itemTitle: { fontSize: 14, fontWeight: "800", flex: 1, marginRight: 8 },
  itemBody: { fontSize: 12, lineHeight: 18 },
  itemDate: { fontSize: 10, marginTop: 6 },
});
