import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../contexts/AuthContext";
import { PALETTE } from "../../constants/theme";
import { StayWiseBrandLogo } from "../../components/StayWiseBrandLogo";
import { UserRole } from "../../types";
import api from "../../services/api";

const ROLES: { id: UserRole; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: "student", label: "Student", icon: "school-outline" },
  { id: "warden", label: "Warden", icon: "shield-checkmark-outline" },
  { id: "director", label: "Director", icon: "business-outline" },
];

export const LoginScreen: React.FC = () => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<UserRole>("student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [studentId, setStudentId] = useState("");
  const [phone, setPhone] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Forgot / Reset Password Modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetEmail, setResetEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password, role);
      } else {
        if (!name.trim()) {
          setError("Full name is required for registration.");
          setSubmitting(false);
          return;
        }
        await register({ name: name.trim(), email: email.trim(), password, role: "student", studentId, phone });
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Authentication failed. Check your credentials and backend connection.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async () => {
    if (!resetEmail.trim()) return;
    setResetBusy(true);
    try {
      const res = await api.post("/auth/forgot-password", { email: resetEmail.trim() });
      Alert.alert("Reset Requested", res.data?.message || "Check your email or reset token.");
      if (res.data?.resetToken) setResetToken(res.data.resetToken);
      setResetStep(2);
    } catch (err: any) {
      Alert.alert("Error", err.response?.data?.message || "Could not request password reset.");
    } finally {
      setResetBusy(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!resetToken.trim() || !newPassword) return;
    setResetBusy(true);
    try {
      const res = await api.post("/auth/reset-password", { token: resetToken.trim(), newPassword });
      Alert.alert("Password Reset", res.data?.message || "Password updated. You can now log in.");
      setForgotOpen(false);
      setResetStep(1);
    } catch (err: any) {
      Alert.alert("Error", err.response?.data?.message || "Invalid or expired reset token.");
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <StayWiseBrandLogo size={46} showWordmark={true} showTagline={true} lightText={true} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{mode === "login" ? "Welcome Back" : "Create Student Account"}</Text>
          <Text style={styles.cardSub}>
            {mode === "login" ? "Sign in to access your StayWise portal" : "Register with your institute details"}
          </Text>

          {mode === "login" && (
            <View style={styles.roleRow}>
              {ROLES.map((r) => {
                const active = role === r.id;
                return (
                  <TouchableOpacity
                    key={r.id}
                    onPress={() => setRole(r.id)}
                    style={[styles.roleChip, active && styles.roleChipActive]}
                  >
                    <Ionicons name={r.icon} size={16} color={active ? PALETTE.white : PALETTE.slate500} />
                    <Text style={[styles.roleText, active && styles.roleTextActive]}>{r.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {mode === "register" && (
            <>
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor="#94A3B8"
                value={name}
                onChangeText={setName}
              />
              <View style={styles.twoCol}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Student ID"
                  placeholderTextColor="#94A3B8"
                  value={studentId}
                  onChangeText={setStudentId}
                />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Phone"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                />
              </View>
            </>
          )}

          <TextInput
            style={styles.input}
            placeholder="Email Address"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />

          <View style={styles.passWrap}>
            <TextInput
              style={styles.passInput}
              placeholder="Password"
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showPass}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
              <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={20} color={PALETTE.slate500} />
            </TouchableOpacity>
          </View>

          {mode === "login" && (
            <TouchableOpacity onPress={() => setForgotOpen(true)} style={styles.forgotBtn}>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={submitting} activeOpacity={0.85}>
            {submitting ? (
              <ActivityIndicator color={PALETTE.white} />
            ) : (
              <Text style={styles.submitText}>{mode === "login" ? `Sign In as ${role}` : "Register Account"}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
            }}
            style={styles.switchBtn}
          >
            <Text style={styles.switchText}>
              {mode === "login" ? "New student? Create an account" : "Already registered? Sign In"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Forgot / Reset Password Modal */}
      <Modal visible={forgotOpen} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {resetStep === 1 ? "Reset Your Password" : "Enter Reset Token"}
            </Text>
            {resetStep === 1 ? (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Registered Email"
                  autoCapitalize="none"
                  value={resetEmail}
                  onChangeText={setResetEmail}
                />
                <TouchableOpacity style={styles.submitBtn} onPress={handleRequestReset} disabled={resetBusy}>
                  <Text style={styles.submitText}>{resetBusy ? "Sending..." : "Request Reset Token"}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Reset Token"
                  value={resetToken}
                  onChangeText={setResetToken}
                />
                <TextInput
                  style={styles.input}
                  placeholder="New Password"
                  secureTextEntry
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
                <TouchableOpacity style={styles.submitBtn} onPress={handleConfirmReset} disabled={resetBusy}>
                  <Text style={styles.submitText}>{resetBusy ? "Updating..." : "Update Password"}</Text>
                </TouchableOpacity>
              </>
            )}
            <TouchableOpacity onPress={() => setForgotOpen(false)} style={styles.switchBtn}>
              <Text style={styles.switchText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PALETTE.navy },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 20 },
  header: { alignItems: "center", marginBottom: 24, marginTop: 20 },
  card: {
    backgroundColor: PALETTE.white,
    borderRadius: 24,
    padding: 22,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 6,
  },
  cardTitle: { fontSize: 22, fontWeight: "900", color: PALETTE.navy },
  cardSub: { fontSize: 13, color: PALETTE.slate500, marginTop: 4, marginBottom: 16 },
  roleRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  roleChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.slate200,
    backgroundColor: PALETTE.slate50,
  },
  roleChipActive: { backgroundColor: PALETTE.navy, borderColor: PALETTE.navy },
  roleText: { fontSize: 12, fontWeight: "700", color: PALETTE.slate500 },
  roleTextActive: { color: PALETTE.white },
  twoCol: { flexDirection: "row", gap: 8 },
  input: {
    borderWidth: 1,
    borderColor: PALETTE.slate200,
    backgroundColor: PALETTE.slate50,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: PALETTE.navy,
    marginBottom: 12,
  },
  passWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: PALETTE.slate200,
    backgroundColor: PALETTE.slate50,
    borderRadius: 12,
    marginBottom: 10,
  },
  passInput: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: PALETTE.navy },
  eyeBtn: { paddingHorizontal: 12 },
  forgotBtn: { alignSelf: "flex-end", marginBottom: 14 },
  forgotText: { fontSize: 12, fontWeight: "700", color: PALETTE.purple },
  submitBtn: {
    backgroundColor: PALETTE.teal,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  submitText: { color: PALETTE.navy, fontSize: 14, fontWeight: "900", textTransform: "capitalize" },
  switchBtn: { marginTop: 14, alignItems: "center" },
  switchText: { fontSize: 13, fontWeight: "700", color: PALETTE.purple },
  errorBox: { backgroundColor: "#FFE4E6", borderRadius: 10, padding: 10, marginBottom: 12 },
  errorText: { color: "#9F1239", fontSize: 12, fontWeight: "700" },
  modalBg: { flex: 1, backgroundColor: "rgba(15,23,42,0.7)", justifyContent: "center", padding: 20 },
  modalCard: { backgroundColor: PALETTE.white, borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: "900", color: PALETTE.navy, marginBottom: 14 },
});
