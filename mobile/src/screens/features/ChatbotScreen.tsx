import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import api from "../../services/api";
import { useTheme } from "../../contexts/ThemeContext";
import { PALETTE } from "../../constants/theme";
import { ChatAction, ChatMessage } from "../../types";

export const ChatbotScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation<any>();
  const scrollRef = useRef<any>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [suggested, setSuggested] = useState<string[]>([]);
  const [welcome, setWelcome] = useState("Hello! Welcome to StayWise Assistant. How can I help you today?");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.get("/chatbot/history")
      .then((res) => {
        setMessages(res.data?.messages || []);
        setSuggested(res.data?.suggestedQuestions || []);
        if (res.data?.welcomeMessage) setWelcome(res.data.welcomeMessage);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages, sending]);

  const sendMessage = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || sending) return;
    setInput("");
    setMessages((prev) => [
      ...prev,
      { _id: `u-${Date.now()}`, role: "user", text, createdAt: new Date().toISOString() },
    ]);
    setSending(true);
    try {
      const res = await api.post("/chatbot/message", { message: text });
      setMessages((prev) => [
        ...prev,
        {
          _id: res.data?.messageId || `b-${Date.now()}`,
          role: "assistant",
          text: res.data?.reply || "Unable to process.",
          mode: res.data?.mode || "fallback",
          actions: res.data?.actions || [],
          createdAt: res.data?.timestamp || new Date().toISOString(),
        },
      ]);
    } catch {
      Alert.alert("Error", "StayWise Assistant could not respond right now.");
    } finally {
      setSending(false);
    }
  };

  const handleAction = (action: ChatAction) => {
    if (action.actionType === "escalate") {
      Alert.alert("Escalate to Warden?", "Forward your query to the Hostel Warden desk?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          onPress: async () => {
            await api.post("/chatbot/escalate", { note: "Mobile escalation request" });
            Alert.alert("Sent", "Warden has been notified.");
          },
        },
      ]);
      return;
    }
    if (action.path.includes("room") || action.path.includes("girls-hostel")) navigation.navigate("FloorMap");
    else if (action.path.includes("attendance")) navigation.navigate("CameraHub");
    else navigation.navigate("Services");
  };

  const clearChat = async () => {
    await api.delete("/chatbot/history").catch(() => {});
    setMessages([]);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={[styles.header, { backgroundColor: PALETTE.navy }]}>
        <View>
          <Text style={styles.headerTitle}>StayWise Assistant</Text>
          <Text style={styles.headerSub}>Your Hostel, Your Assistant!</Text>
        </View>
        <TouchableOpacity onPress={clearChat} style={styles.clearBtn}>
          <Ionicons name="trash-outline" size={18} color={PALETTE.teal} />
        </TouchableOpacity>
      </View>

      <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={styles.chatBody}>
        <View style={[styles.botBubble, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.bubbleText, { color: theme.text }]}>{welcome}</Text>
        </View>

        {messages.length === 0 && suggested.length > 0 && (
          <View style={styles.chipsWrap}>
            {suggested.map((q) => (
              <TouchableOpacity
                key={q}
                onPress={() => sendMessage(q)}
                style={[styles.chip, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <Text style={[styles.chipText, { color: theme.text }]}>{q}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {messages.map((m) => {
          const isUser = m.role === "user";
          return (
            <View key={m._id} style={{ alignItems: isUser ? "flex-end" : "flex-start" }}>
              <View
                style={[
                  isUser ? styles.userBubble : styles.botBubble,
                  !isUser && { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.bubbleText, { color: isUser ? PALETTE.white : theme.text }]}>{m.text}</Text>
              </View>
              {!isUser && m.actions && m.actions.length > 0 && (
                <View style={styles.actionRow}>
                  {m.actions.map((a, idx) => (
                    <TouchableOpacity key={idx} onPress={() => handleAction(a)} style={styles.actionChip}>
                      <Text style={styles.actionChipText}>{a.label} →</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          );
        })}

        {sending && (
          <View style={[styles.botBubble, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <ActivityIndicator size="small" color={PALETTE.teal} />
          </View>
        )}
      </ScrollView>

      <View style={[styles.inputBar, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
        <TextInput
          style={[styles.input, { backgroundColor: theme.cardAlt, color: theme.text }]}
          placeholder="Ask in English or Hindi..."
          placeholderTextColor={theme.textMuted}
          value={input}
          onChangeText={setInput}
        />
        <TouchableOpacity onPress={() => sendMessage()} style={styles.sendBtn} disabled={sending}>
          <Ionicons name="send" size={18} color={PALETTE.white} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingTop: 48, paddingBottom: 14, paddingHorizontal: 18, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: { color: PALETTE.white, fontSize: 17, fontWeight: "900" },
  headerSub: { color: PALETTE.teal, fontSize: 11, fontWeight: "700" },
  clearBtn: { padding: 8 },
  chatBody: { padding: 14, gap: 10 },
  botBubble: { maxWidth: "86%", borderRadius: 16, borderWidth: 1, padding: 12 },
  userBubble: { maxWidth: "86%", borderRadius: 16, backgroundColor: PALETTE.navy, padding: 12 },
  bubbleText: { fontSize: 13, lineHeight: 19 },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7 },
  chipText: { fontSize: 11, fontWeight: "700" },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  actionChip: { backgroundColor: "#CCFBF1", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
  actionChipText: { color: "#0F766E", fontSize: 11, fontWeight: "800" },
  inputBar: { flexDirection: "row", padding: 10, gap: 8, borderTopWidth: 1, alignItems: "center" },
  input: { flex: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 13 },
  sendBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: PALETTE.tealDark, alignItems: "center", justifyContent: "center" },
});
