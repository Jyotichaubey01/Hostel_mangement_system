import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import api, { BACKEND_ORIGIN } from "../utils/api";
import { useTheme } from "../context/ThemeContext";
import { InstallAppButton } from "../context/PwaInstallContext";
import StayWiseLogo from "./StayWiseLogo";

function AppShell({
    title = "StayWise",
    subtitle = "Smart Living. Smarter Hostel Management.",
    user = null,
    navItems = [],
    activeTab,
    onSelectTab,
    children,
    onSosTriggered
}) {
    const navigate = useNavigate();
    const { theme, toggleTheme } = useTheme();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Global Search
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState(null);
    const [searching, setSearching] = useState(false);
    const searchRef = useRef(null);

    // Notification Center
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifMenu, setShowNotifMenu] = useState(false);
    const notifRef = useRef(null);

    // SOS
    const [showSosDialog, setShowSosDialog] = useState(false);
    const [sosMessage, setSosMessage] = useState("Immediate medical/security assistance needed.");
    const [sosSending, setSosSending] = useState(false);
    const [liveSosBanner, setLiveSosBanner] = useState(null);

    const isStaff = ["admin", "warden", "director"].includes(user?.role);

    const fetchNotifications = async () => {
        try {
            const res = await api.get("/notifications");
            setNotifications(res.data?.notifications || []);
            setUnreadCount(res.data?.unreadCount || 0);
        } catch {
            // silent fail if unauthenticated
        }
    };

    useEffect(() => {
        fetchNotifications();
        const token = localStorage.getItem("token");
        if (!token) return;

        const socket = io(BACKEND_ORIGIN, {
            auth: { token },
            transports: ["websocket", "polling"]
        });

        socket.on("sos_alert", (payload) => {
            if (isStaff) {
                setLiveSosBanner(payload);
                fetchNotifications();
            }
        });

        socket.on("notification", () => {
            fetchNotifications();
        });

        return () => socket.disconnect();
    }, [isStaff]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (searchRef.current && !searchRef.current.contains(e.target)) {
                setSearchResults(null);
            }
            if (notifRef.current && !notifRef.current.contains(e.target)) {
                setShowNotifMenu(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (!searchQuery.trim() || searchQuery.trim().length < 2) {
            setSearchResults(null);
            return;
        }
        const timer = setTimeout(async () => {
            setSearching(true);
            try {
                const res = await api.get(`/extras/search?q=${encodeURIComponent(searchQuery.trim())}`);
                setSearchResults(res.data?.results || null);
            } catch {
                setSearchResults(null);
            } finally {
                setSearching(false);
            }
        }, 280);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const handleMarkAllRead = async () => {
        try {
            await api.put("/notifications/read-all");
            setUnreadCount(0);
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        } catch {
            // ignore
        }
    };

    const handleMarkRead = async (id) => {
        try {
            await api.put(`/notifications/${id}/read`);
            setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
            setUnreadCount((c) => Math.max(0, c - 1));
        } catch {
            // ignore
        }
    };

    const handleSendSos = async () => {
        setSosSending(true);
        try {
            const res = await api.post("/extras/sos", { message: sosMessage });
            setShowSosDialog(false);
            if (onSosTriggered) onSosTriggered(res.data?.message || "Emergency SOS sent to hostel staff!");
        } catch (err) {
            if (onSosTriggered) onSosTriggered(err.response?.data?.message || "Failed to send SOS alert.");
        } finally {
            setSosSending(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
            {/* Mobile Backdrop */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
                    sidebarOpen ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
                    <div className="min-w-0">
                        <StayWiseLogo size="sm" showWordmark={true} />
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 truncate pl-10 -mt-1">
                            {subtitle}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        className="lg:hidden text-slate-400 hover:text-slate-700 dark:hover:text-white text-lg"
                        aria-label="Close sidebar"
                    >
                        ✕
                    </button>
                </div>

                {/* User Card */}
                <div className="p-4 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                        <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                            {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{user?.name || "User"}</p>
                            <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
                                {user?.role || "member"}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
                    {navItems.map((item) => {
                        const isActive = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                    if (item.path) {
                                        navigate(item.path);
                                    } else if (onSelectTab) {
                                        onSelectTab(item.id);
                                    }
                                    setSidebarOpen(false);
                                }}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                                    isActive
                                        ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25"
                                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                                }`}
                            >
                                <span className="flex items-center gap-2.5 truncate">
                                    <span className="text-sm">{item.icon}</span>
                                    <span className="truncate">{item.label}</span>
                                </span>
                                {item.badge > 0 && (
                                    <span
                                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                                            isActive
                                                ? "bg-white/20 text-white"
                                                : "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                                        }`}
                                    >
                                        {item.badge}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </nav>

                {/* Footer Actions */}
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <InstallAppButton className="w-full justify-center py-2.5" />
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full py-2 px-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold transition flex items-center justify-center gap-2"
                    >
                        <span>🚪</span> Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content Column */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Top Bar */}
                <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                            aria-label="Open menu"
                        >
                            ☰
                        </button>

                        {/* Global Search */}
                        <div ref={searchRef} className="relative flex-1 max-w-md">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search rooms, notices, events, students..."
                                aria-label="Global search"
                                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-indigo-400 focus:bg-white dark:focus:bg-slate-950 text-xs text-slate-800 dark:text-slate-100 focus:outline-none transition"
                            />
                            {searchResults && (
                                <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-3 max-h-80 overflow-y-auto z-50 space-y-2 text-xs">
                                    {searching && <p className="text-slate-400 p-2">Searching...</p>}
                                    {!searching &&
                                        searchResults.rooms.length === 0 &&
                                        searchResults.students.length === 0 &&
                                        searchResults.notices.length === 0 &&
                                        searchResults.events.length === 0 &&
                                        searchResults.complaints.length === 0 && (
                                            <p className="text-slate-400 p-2">No matching records found.</p>
                                        )}

                                    {searchResults.rooms.length > 0 && (
                                        <div>
                                            <p className="text-[10px] font-bold uppercase text-slate-400 px-2">Rooms</p>
                                            {searchResults.rooms.map((r) => (
                                                <button
                                                    key={r._id}
                                                    type="button"
                                                    onClick={() => {
                                                        setSearchResults(null);
                                                        navigate("/girls-hostel");
                                                    }}
                                                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between"
                                                >
                                                    <span className="font-bold">Room {r.roomNumber} ({r.block})</span>
                                                    <span className="text-slate-500">{r.occupiedBeds}/{r.capacity}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {searchResults.students.length > 0 && (
                                        <div>
                                            <p className="text-[10px] font-bold uppercase text-slate-400 px-2">Students</p>
                                            {searchResults.students.map((s) => (
                                                <div key={s._id} className="px-2 py-1.5 rounded-lg flex justify-between">
                                                    <span className="font-bold">{s.name}</span>
                                                    <span className="text-slate-500">{s.studentId || s.roomNumber || s.email}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {searchResults.notices.length > 0 && (
                                        <div>
                                            <p className="text-[10px] font-bold uppercase text-slate-400 px-2">Notices</p>
                                            {searchResults.notices.map((n) => (
                                                <div key={n._id} className="px-2 py-1.5 rounded-lg">
                                                    <span className="font-semibold">{n.title}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {searchResults.events.length > 0 && (
                                        <div>
                                            <p className="text-[10px] font-bold uppercase text-slate-400 px-2">Events</p>
                                            {searchResults.events.map((ev) => (
                                                <div key={ev._id} className="px-2 py-1.5 rounded-lg flex justify-between">
                                                    <span className="font-semibold">{ev.title}</span>
                                                    <span className="text-slate-500">{ev.venue}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Controls */}
                    <div className="flex items-center gap-2 shrink-0">
                        <InstallAppButton className="hidden sm:inline-flex" />
                        {user?.role === "student" && (
                            <button
                                type="button"
                                onClick={() => setShowSosDialog(true)}
                                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-sm animate-pulse transition"
                            >
                                🚨 SOS
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={toggleTheme}
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm transition"
                            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                            aria-label="Toggle theme"
                        >
                            {theme === "dark" ? "☀️" : "🌙"}
                        </button>

                        {/* Notification Center */}
                        <div ref={notifRef} className="relative">
                            <button
                                type="button"
                                onClick={() => setShowNotifMenu((s) => !s)}
                                className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm transition"
                                aria-label="Notifications"
                            >
                                🔔
                                {unreadCount > 0 && (
                                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                                        {unreadCount > 9 ? "9+" : unreadCount}
                                    </span>
                                )}
                            </button>

                            {showNotifMenu && (
                                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50">
                                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                                        <span className="text-xs font-extrabold">Notification Center</span>
                                        <button
                                            type="button"
                                            onClick={handleMarkAllRead}
                                            className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                                        >
                                            Mark all read
                                        </button>
                                    </div>
                                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                                        {notifications.length === 0 ? (
                                            <p className="p-6 text-center text-xs text-slate-400">No notifications yet.</p>
                                        ) : (
                                            notifications.slice(0, 12).map((n) => (
                                                <button
                                                    key={n._id}
                                                    type="button"
                                                    onClick={() => handleMarkRead(n._id)}
                                                    className={`w-full text-left p-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition ${
                                                        !n.isRead ? "bg-indigo-50/60 dark:bg-indigo-950/30" : ""
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <p className="text-xs font-bold truncate">{n.title}</p>
                                                        <span className="text-[10px] text-slate-400 shrink-0">{n.category}</span>
                                                    </div>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                                                        {n.message}
                                                    </p>
                                                </button>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {/* Live Staff SOS Banner */}
                {liveSosBanner && isStaff && (
                    <div className="bg-rose-600 text-white px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
                        <div className="text-xs font-bold">
                            🚨 EMERGENCY SOS: {liveSosBanner.studentName} ({liveSosBanner.studentId || "Resident"}) • Room{" "}
                            {liveSosBanner.roomNumber} ({liveSosBanner.block}) — {liveSosBanner.message}
                        </div>
                        <button
                            type="button"
                            onClick={() => setLiveSosBanner(null)}
                            className="px-3 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-bold"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {/* Page Content */}
                <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8 max-w-[1600px] w-full mx-auto animate-fade-up">{children}</main>
            </div>

            {/* Mobile Bottom Navigation Bar */}
            {navItems.length > 0 && (
                <nav
                    aria-label="Mobile Bottom Navigation"
                    className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-1 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-lg"
                >
                    {navItems.slice(0, 4).map((item) => {
                        const isActive = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                    if (item.path) navigate(item.path);
                                    else if (onSelectTab) onSelectTab(item.id);
                                }}
                                className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] px-2 py-1 rounded-xl text-[10px] font-bold transition ${
                                    isActive
                                        ? "text-emerald-600 dark:text-emerald-400 bg-emerald-50/80 dark:bg-emerald-500/10"
                                        : "text-slate-500 dark:text-slate-400"
                                }`}
                            >
                                <span className="text-base leading-none mb-0.5">{item.icon}</span>
                                <span className="truncate max-w-[68px]">{item.label.split(" ")[0]}</span>
                            </button>
                        );
                    })}
                    <button
                        type="button"
                        onClick={() => setSidebarOpen(true)}
                        className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] px-2 py-1 rounded-xl text-[10px] font-bold text-slate-500 dark:text-slate-400"
                    >
                        <span className="text-base leading-none mb-0.5">☰</span>
                        <span>More</span>
                    </button>
                </nav>
            )}

            {/* Emergency SOS Dialog */}
            {showSosDialog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                        <h3 className="text-base font-extrabold text-rose-600">🚨 Trigger Emergency SOS</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                            This immediately alerts the Warden, Director, and Admin with your registered identity and room details.
                        </p>
                        <textarea
                            rows={3}
                            value={sosMessage}
                            onChange={(e) => setSosMessage(e.target.value)}
                            className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                            placeholder="Describe the emergency..."
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setShowSosDialog(false)}
                                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={sosSending}
                                onClick={handleSendSos}
                                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                            >
                                {sosSending ? "Dispatching..." : "Send SOS Alert"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AppShell;
