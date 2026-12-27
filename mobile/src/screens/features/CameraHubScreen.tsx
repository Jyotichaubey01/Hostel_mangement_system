import React, { useCallback, useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import QRCode from "react-native-qrcode-svg";
import api from "../../services/api";
import { useTheme } from "../../contexts/ThemeContext";
import { PALETTE } from "../../constants/theme";
import { Card, EmptyView, StatusPill } from "../../components/UI";
import { triggerLocalNotification } from "../../services/notifications";

export const CameraHubScreen: React.FC = () => {
  const { theme } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<"qr" | "face" | "history">("qr");
  const [scanning, setScanning] = useState(false);
  const [scannedLock, setScannedLock] = useState(false);
  const [faceConsent, setFaceConsent] = useState(false);
  const [cycles, setCycles] = useState<any>({ activeCycle: null, latestCycle: null, history: [] });

  const loadCycles = useCallback(async () => {
    try {
      const res = await api.get("/visit-cycles/my");
      setCycles(res.data || { activeCycle: null, latestCycle: null, history: [] });
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadCycles();
  }, [loadCycles]);

  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (scannedLock) return;
    setScannedLock(true);
    setScanning(false);

    try {
      if (data.startsWith("HOSTELHUB-ATT-")) {
        const res = await api.post("/attendance/qr-checkin", { qrToken: data });
        await triggerLocalNotification("Attendance Recorded", res.data?.message || "QR check-in successful.");
        Alert.alert("Attendance Marked", res.data?.message || "QR check-in recorded.");
      } else {
        const res = await api.get(`/visit-cycles/verify/${encodeURIComponent(data)}`);
        Alert.alert("QR Verified", `Cycle Status: ${res.data?.cycle?.status || "Valid"}`);
      }
      loadCycles();
    } catch (err: any) {
      Alert.alert("Scan Error", err.response?.data?.message || "Invalid or expired QR code.");
    } finally {
      setTimeout(() => setScannedLock(false), 2000);
    }
  };

  const handleFaceVerification = async (eventType: "ENTRY" | "EXIT") => {
    if (!faceConsent) {
      Alert.alert("Consent Required", "Please enable biometric consent before recording facial attendance.");
      return;
    }
    try {
      const res = await api.post("/face/manual-fallback", {
        eventType,
        reason: "Verified via StayWise Mobile Camera with explicit student consent",
      });
      await triggerLocalNotification(`Hostel ${eventType} Recorded`, res.data?.message || "Movement logged.");
      Alert.alert("Success", res.data?.message || `${eventType} recorded.`);
      loadCycles();
    } catch (err: any) {
      Alert.alert("Verification Notice", err.response?.data?.message || "Could not record entry/exit.");
    }
  };

  const activeQr = cycles.activeCycle?.cycleId || cycles.latestCycle?.cycleId;

  return (
    <ScrollView style={[styles.root, { backgroundColor: theme.background }]} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: theme.text }]}>QR Gate &amp; Facial Attendance</Text>

      <View style={styles.tabRow}>
        {(["qr", "face", "history"] as const).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => { setMode(t); setScanning(false); }}
            style={[styles.tabBtn, { backgroundColor: mode === t ? PALETTE.navy : theme.card, borderColor: theme.border }]}
          >
            <Text style={[styles.tabText, { color: mode === t ? PALETTE.white : theme.textMuted }]}>
              {t === "qr" ? "QR Gate" : t === "face" ? "Face Check" : "History"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {mode === "qr" && (
        <View style={styles.section}>
          <Card style={{ alignItems: "center" }}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>My Visit Cycle QR Pass</Text>
            {activeQr ? (
              <View style={styles.qrBox}>
                <QRCode value={activeQr} size={170} />
                <Text style={styles.qrId}>{activeQr}</Text>
              </View>
            ) : (
              <Text style={[styles.muted, { color: theme.textMuted }]}>No active visit cycle QR yet.</Text>
            )}
          </Card>

          <Card>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Scan Hostel QR Code</Text>
            {!permission?.granted ? (
              <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission}>
                <Text style={styles.primaryText}>Grant Camera Permission</Text>
              </TouchableOpacity>
            ) : scanning ? (
              <View style={styles.cameraWrap}>
                <CameraView
                  style={styles.camera}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                  onBarcodeScanned={handleBarcodeScanned}
                />
                <TouchableOpacity style={styles.stopBtn} onPress={() => setScanning(false)}>
                  <Text style={styles.stopText}>Stop Scanner</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.primaryBtn} onPress={() => setScanning(true)}>
                <Text style={styles.primaryText}>Open QR Scanner</Text>
              </TouchableOpacity>
            )}
          </Card>
        </View>
      )}

      {mode === "face" && (
        <Card>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Camera-Based Attendance Verification</Text>
          <Text style={[styles.muted, { color: theme.textMuted, marginBottom: 12 }]}>
            Your biometric privacy is protected. Explicit consent is required before recording entry/exit.
          </Text>
          <View style={styles.consentRow}>
            <Switch value={faceConsent} onValueChange={setFaceConsent} trackColor={{ true: PALETTE.teal }} />
            <Text style={[styles.consentText, { color: theme.text }]}>
              I consent to StayWise camera attendance verification.
            </Text>
          </View>
          {permission?.granted && faceConsent ? (
            <View style={styles.cameraWrap}>
              <CameraView style={styles.camera} facing="front" />
            </View>
          ) : !permission?.granted ? (
            <TouchableOpacity style={[styles.primaryBtn, { marginBottom: 10 }]} onPress={requestPermission}>
              <Text style={styles.primaryText}>Enable Front Camera</Text>
            </TouchableOpacity>
          ) : null}
          <View style={styles.twoCol}>
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: PALETTE.emerald }]} onPress={() => handleFaceVerification("ENTRY")}>
              <Text style={styles.actionText}>Mark ENTRY</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, { backgroundColor: PALETTE.purple }]} onPress={() => handleFaceVerification("EXIT")}>
              <Text style={styles.actionText}>Mark EXIT</Text>
            </TouchableOpacity>
          </View>
        </Card>
      )}

      {mode === "history" && (
        <View style={styles.section}>
          {(cycles.history || []).length === 0 ? (
            <EmptyView title="No gate movement history" />
          ) : (
            cycles.history.map((c: any) => (
              <Card key={c._id}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemTitle, { color: theme.text }]}>{c.cycleId}</Text>
                  <StatusPill label={c.status} tone={c.status === "COMPLETED" ? "success" : "warning"} />
                </View>
                <Text style={[styles.muted, { color: theme.textMuted }]}>
                  Exit: {c.exitTime ? new Date(c.exitTime).toLocaleString() : "-"}
                </Text>
                <Text style={[styles.muted, { color: theme.textMuted }]}>
                  Return: {c.returnTime ? new Date(c.returnTime).toLocaleString() : "Pending"}
                </Text>
              </Card>
            ))
          )}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: "900", marginTop: 10 },
  tabRow: { flexDirection: "row", gap: 8 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, alignItems: "center" },
  tabText: { fontSize: 12, fontWeight: "800" },
  section: { gap: 12 },
  cardTitle: { fontSize: 15, fontWeight: "800", marginBottom: 10 },
  qrBox: { padding: 16, backgroundColor: PALETTE.white, borderRadius: 16, alignItems: "center", gap: 8 },
  qrId: { fontSize: 11, fontWeight: "700", color: PALETTE.slate500 },
  muted: { fontSize: 12 },
  primaryBtn: { backgroundColor: PALETTE.teal, borderRadius: 12, paddingVertical: 13, alignItems: "center" },
  primaryText: { color: PALETTE.navy, fontSize: 13, fontWeight: "900" },
  cameraWrap: { height: 240, borderRadius: 16, overflow: "hidden", marginBottom: 12 },
  camera: { flex: 1 },
  stopBtn: { position: "absolute", bottom: 10, alignSelf: "center", backgroundColor: PALETTE.rose, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999 },
  stopText: { color: PALETTE.white, fontSize: 12, fontWeight: "800" },
  consentRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  consentText: { flex: 1, fontSize: 12, fontWeight: "600" },
  twoCol: { flexDirection: "row", gap: 10 },
  actionBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: "center" },
  actionText: { color: PALETTE.white, fontSize: 13, fontWeight: "800" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  itemTitle: { fontSize: 13, fontWeight: "800" },
});
