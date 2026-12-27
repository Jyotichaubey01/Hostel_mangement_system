import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../utils/api";
import StayWiseLogo from "./StayWiseLogo";

const DEFAULT_WELCOME =
    "Hello! Welcome to StayWise Assistant.\n\nI'm here to help you with your hostel activities. You can ask me about your room, attendance, leave applications, mess menu, fees, complaints, and more.\n\nHow can I help you today?";

function StayWiseAssistant() {
    const location = useLocation();
    const navigate = useNavigate();

    const [isOpen, setIsOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [isMaximized, setIsMaximized] = useState(false);

    const [messages, setMessages] = useState([]);
    const [suggestedQuestions, setSuggestedQuestions] = useState([]);
    const [welcomeMessage, setWelcomeMessage] = useState(DEFAULT_WELCOME);
    const [input, setInput] = useState("");
    const [sending, setSending] = useState(false);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [error, setError] = useState("");
    const [pendingEscalation, setPendingEscalation] = useState(false);

    const messagesEndRef = useRef(null);

    const token = localStorage.getItem("token");
    const isPublicRoute = location.pathname === "/" || location.pathname === "/login";
    const isAuthenticated = Boolean(token) && !isPublicRoute;

    useEffect(() => {
        if (!isOpen || !isAuthenticated) return;
        let cancelled = false;
        const loadHistory = async () => {
            setLoadingHistory(true);
            setError("");
            try {
                const res = await api.get("/chatbot/history");
                if (cancelled) return;
                setMessages(res.data?.messages || []);
                if (res.data?.welcomeMessage) setWelcomeMessage(res.data.welcomeMessage);
                setSuggestedQuestions(res.data?.suggestedQuestions || []);
            } catch {
                if (!cancelled) setError("Unable to load chat history.");
            } finally {
                if (!cancelled) setLoadingHistory(false);
            }
        };
        loadHistory();
        return () => {
            cancelled = true;
        };
    }, [isOpen, isAuthenticated]);

    useEffect(() => {
        if (isOpen && !isMinimized) {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages, sending, isOpen, isMinimized]);

    if (!isAuthenticated) return null;

    const latestMode = messages.length > 0 ? messages[messages.length - 1]?.mode : "fallback";

    const handleSend = async (textOverride) => {
        const text = (textOverride !== undefined ? textOverride : input).trim();
        if (!text || sending) return;

        setInput("");
        setError("");
        const optimisticUserMsg = {
            _id: `temp-${Date.now()}`,
            role: "user",
            text,
            createdAt: new Date().toISOString()
        };
        setMessages((prev) => [...prev, optimisticUserMsg]);
        setSending(true);

        try {
            const res = await api.post("/chatbot/message", { message: text });
            const botMsg = {
                _id: res.data?.messageId || `bot-${Date.now()}`,
                role: "assistant",
                text: res.data?.reply || "I'm sorry, I couldn't process that.",
                mode: res.data?.mode || "fallback",
                actions: res.data?.actions || [],
                feedback: null,
                createdAt: res.data?.timestamp || new Date().toISOString()
            };
            setMessages((prev) => [...prev, botMsg]);
        } catch (err) {
            setError(err.response?.data?.message || "StayWise Assistant is temporarily unavailable.");
        } finally {
            setSending(false);
        }
    };

    const handleClearChat = async () => {
        try {
            await api.delete("/chatbot/history");
            setMessages([]);
            setError("");
        } catch {
            setError("Failed to clear chat history.");
        }
    };

    const handleFeedback = async (messageId, feedback) => {
        if (!messageId || String(messageId).startsWith("temp-") || String(messageId).startsWith("bot-")) return;
        try {
            await api.put(`/chatbot/feedback/${messageId}`, { feedback });
            setMessages((prev) => prev.map((m) => (m._id === messageId ? { ...m, feedback } : m)));
        } catch {
            // ignore
        }
    };

    const handleActionClick = (action) => {
        if (action.actionType === "escalate") {
            setPendingEscalation(true);
            return;
        }
        if (action.path) {
            navigate(action.path);
            if (window.innerWidth < 640) setIsMinimized(true);
        }
    };

    const confirmEscalation = async () => {
        setPendingEscalation(false);
        try {
            const lastUserMsg = [...messages].reverse().find((m) => m.role === "user")?.text || "Need assistance";
            const res = await api.post("/chatbot/escalate", { note: lastUserMsg });
            setMessages((prev) => [
                ...prev,
                {
                    _id: `esc-${Date.now()}`,
                    role: "assistant",
                    text: res.data?.message || "Your request has been forwarded to the Hostel Warden desk.",
                    mode: "fallback",
                    actions: [],
                    createdAt: new Date().toISOString()
                }
            ]);
        } catch {
            setError("Could not escalate to warden right now.");
        }
    };

    return (
        <div className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 flex flex-col items-end">
            {/* Chat Window */}
            {isOpen && (
                <div
                    className={`mb-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col transition-all duration-200 animate-fade-up ${
                        isMinimized
                            ? "w-72 h-14"
                            : isMaximized
                            ? "w-[calc(100vw-2rem)] sm:w-[540px] h-[80vh] sm:h-[640px]"
                            : "w-[calc(100vw-2rem)] sm:w-[400px] h-[75vh] sm:h-[540px]"
                    }`}
                >
                    {/* Header */}
                    <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <StayWiseLogo size="sm" showWordmark={false} />
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-xs font-extrabold tracking-tight truncate">StayWise Assistant</h3>
                                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold uppercase shrink-0">
                                        {latestMode === "ai" ? "AI" : "Smart Bot"}
                                    </span>
                                </div>
                                {!isMinimized && (
                                    <p className="text-[10px] text-slate-300 truncate">Your Hostel, Your Assistant!</p>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                            {!isMinimized && (
                                <>
                                    <button
                                        type="button"
                                        onClick={handleClearChat}
                                        title="Clear chat"
                                        aria-label="Clear chat"
                                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition"
                                    >
                                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M3 6h18M8 6V4h8v2m-9 0v14a2 2 0 002 2h6a2 2 0 002-2V6" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsMaximized((m) => !m)}
                                        title={isMaximized ? "Restore size" : "Maximize"}
                                        aria-label="Toggle size"
                                        className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition"
                                    >
                                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <rect x="4" y="4" width="16" height="16" rx="2" />
                                        </svg>
                                    </button>
                                </>
                            )}
                            <button
                                type="button"
                                onClick={() => setIsMinimized((m) => !m)}
                                title={isMinimized ? "Expand" : "Minimize"}
                                aria-label="Minimize"
                                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition"
                            >
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                    <path d="M5 12h14" strokeLinecap="round" />
                                </svg>
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                title="Close"
                                aria-label="Close"
                                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition"
                            >
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Body */}
                    {!isMinimized && (
                        <>
                            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/60">
                                {loadingHistory ? (
                                    <div className="space-y-3 animate-pulse">
                                        <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded-2xl w-4/5" />
                                        <div className="h-10 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl w-3/5 ml-auto" />
                                    </div>
                                ) : (
                                    <>
                                        {/* Welcome Bubble */}
                                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-tl-sm p-3.5 shadow-xs text-xs text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                                            {welcomeMessage}
                                        </div>

                                        {/* Suggested Questions */}
                                        {messages.length === 0 && suggestedQuestions.length > 0 && (
                                            <div className="space-y-1.5 pt-1">
                                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                                                    Suggested Questions
                                                </p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {suggestedQuestions.map((q) => (
                                                        <button
                                                            key={q}
                                                            type="button"
                                                            onClick={() => handleSend(q)}
                                                            className="text-left px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition shadow-2xs"
                                                        >
                                                            {q}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Conversation Messages */}
                                        {messages.map((msg) => {
                                            const isUser = msg.role === "user";
                                            return (
                                                <div key={msg._id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                                                    <div
                                                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line shadow-xs ${
                                                            isUser
                                                                ? "bg-slate-900 dark:bg-emerald-600 text-white rounded-tr-sm"
                                                                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-sm"
                                                        }`}
                                                    >
                                                        {msg.text}
                                                    </div>

                                                    {/* Smart Actions */}
                                                    {!isUser && msg.actions && msg.actions.length > 0 && (
                                                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                                                            {msg.actions.map((act, idx) => (
                                                                <button
                                                                    key={idx}
                                                                    type="button"
                                                                    onClick={() => handleActionClick(act)}
                                                                    className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold transition"
                                                                >
                                                                    {act.label} →
                                                                </button>
                                                            ))}
                                                        </div>
                                                    )}

                                                    {/* Timestamp + Feedback */}
                                                    <div className="flex items-center gap-2 mt-1 px-1 text-[10px] text-slate-400">
                                                        <span>
                                                            {msg.createdAt
                                                                ? new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                                                                : ""}
                                                        </span>
                                                        {!isUser && !String(msg._id).startsWith("esc-") && (
                                                            <div className="flex items-center gap-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleFeedback(msg._id, "helpful")}
                                                                    className={`hover:text-emerald-600 transition ${msg.feedback === "helpful" ? "text-emerald-600 font-bold" : ""}`}
                                                                    title="Helpful"
                                                                >
                                                                    👍
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleFeedback(msg._id, "unhelpful")}
                                                                    className={`hover:text-rose-600 transition ${msg.feedback === "unhelpful" ? "text-rose-600 font-bold" : ""}`}
                                                                    title="Not helpful"
                                                                >
                                                                    👎
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        {/* Typing Indicator */}
                                        {sending && (
                                            <div className="flex items-start">
                                                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: "300ms" }} />
                                                </div>
                                            </div>
                                        )}

                                        {error && (
                                            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                                                {error}
                                            </div>
                                        )}

                                        {/* Escalation Confirmation */}
                                        {pendingEscalation && (
                                            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs space-y-2">
                                                <p className="font-bold text-amber-900 dark:text-amber-200">
                                                    Send this request to the Hostel Warden?
                                                </p>
                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={confirmEscalation}
                                                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                                                    >
                                                        Confirm Escalation
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setPendingEscalation(false)}
                                                        className="px-3 py-1 rounded-lg border border-slate-300 text-[11px] font-bold"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        <div ref={messagesEndRef} />
                                    </>
                                )}
                            </div>

                            {/* Input Bar */}
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSend();
                                }}
                                className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
                            >
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder="Ask StayWise Assistant (English / Hindi)..."
                                    className="flex-1 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                                <button
                                    type="submit"
                                    disabled={sending || !input.trim()}
                                    aria-label="Send message"
                                    className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white transition shrink-0"
                                >
                                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                        <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </button>
                            </form>
                        </>
                    )}
                </div>
            )}

            {/* Floating Toggle Button */}
            <button
                type="button"
                onClick={() => {
                    setIsOpen((o) => !o);
                    setIsMinimized(false);
                }}
                aria-label="Toggle StayWise Assistant"
                className="group relative w-14 h-14 rounded-full bg-slate-900 hover:bg-slate-800 text-white shadow-xl border-2 border-emerald-500 flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
            >
                <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white animate-pulse" />
                {isOpen ? (
                    <svg className="w-6 h-6 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                    </svg>
                ) : (
                    <svg className="w-6 h-6 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" strokeLinecap="round" strokeLinejoin="round" />
                        <circle cx="9" cy="10" r="1" fill="currentColor" />
                        <circle cx="12" cy="10" r="1" fill="currentColor" />
                        <circle cx="15" cy="10" r="1" fill="currentColor" />
                    </svg>
                )}
            </button>
        </div>
    );
}

export default StayWiseAssistant;
