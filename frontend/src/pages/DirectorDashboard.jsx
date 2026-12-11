import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from "recharts";
import { jsPDF } from "jspdf";
import * as XLSX from "xlsx";
import api from "../utils/api";

const CHART_COLORS = ["#f59e0b", "#3b82f6", "#10b981", "#ef4444", "#8b5cf6", "#ec4899"];

function DirectorDashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState("overview");
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionMessage, setActionMessage] = useState("");

    const [range, setRange] = useState("all");
    const [customFrom, setCustomFrom] = useState("");
    const [customTo, setCustomTo] = useState("");

    const [stats, setStats] = useState(null);
    const [wardens, setWardens] = useState([]);
    const [students, setStudents] = useState([]);
    const [attendanceSummary, setAttendanceSummary] = useState([]);
    const [fees, setFees] = useState([]);
    const [feeFilter, setFeeFilter] = useState("all");
    const [complaints, setComplaints] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [faceAnalytics, setFaceAnalytics] = useState(null);
    const [cycleAnalytics, setCycleAnalytics] = useState(null);
    const [hostelInfo, setHostelInfo] = useState({
        hostelName: "",
        institutionName: "",
        address: "",
        academicSession: "2026-2027",
        totalCapacity: 200,
        feeConfig: { hostelFee: 25000, messFee: 18000, maintenanceFee: 2500 },
        blocks: "",
        curfewTime: "",
        messTimings: "",
        helplinePhone: "",
        helplineEmail: "",
        rules: ""
    });

    const [showUserModal, setShowUserModal] = useState(false);
    const [modalRole, setModalRole] = useState("warden");
    const [editingUser, setEditingUser] = useState(null);
    const [userForm, setUserForm] = useState({
        name: "", email: "", password: "", phone: "", department: "", block: "Block A", studentId: "", year: "1st Year"
    });

    const notify = (msg) => {
        setActionMessage(msg);
        setTimeout(() => setActionMessage(""), 4000);
    };

    const fetchAllData = async (selectedRange = range) => {
        setLoading(true);
        setError("");
        try {
            const query = selectedRange === "custom" && customFrom
                ? `?range=custom&from=${customFrom}&to=${customTo}`
                : `?range=${selectedRange}`;

            const [
                statsRes,
                wardensRes,
                studentsRes,
                attRes,
                feesRes,
                compRes,
                hostelRes,
                auditRes,
                faceRes,
                cycleRes
            ] = await Promise.all([
                api.get(`/stats/dashboard${query}`),
                api.get("/auth/users?role=warden"),
                api.get("/auth/users?role=student"),
                api.get("/attendance/summary"),
                api.get("/fees"),
                api.get("/complaints"),
                api.get("/hostel"),
                api.get("/audit"),
                api.get("/face/director-analytics"),
                api.get("/visit-cycles/analytics")
            ]);

            setStats(statsRes.data);
            setWardens(wardensRes.data?.users || []);
            setStudents(studentsRes.data?.users || []);
            setAttendanceSummary(attRes.data?.summary || []);
            setFees(feesRes.data?.fees || []);
            setComplaints(compRes.data?.complaints || []);
            setAuditLogs(auditRes.data?.logs || []);
            setFaceAnalytics(faceRes.data || null);
            setCycleAnalytics(cycleRes.data || null);

            if (hostelRes.data?.hostelInfo) {
                const h = hostelRes.data.hostelInfo;
                setHostelInfo({
                    hostelName: h.hostelName || "",
                    institutionName: h.institutionName || "",
                    address: h.address || "",
                    academicSession: h.academicSession || "2026-2027",
                    totalCapacity: h.totalCapacity || 200,
                    feeConfig: h.feeConfig || { hostelFee: 25000, messFee: 18000, maintenanceFee: 2500 },
                    blocks: (h.blocks || []).join(", "),
                    curfewTime: h.curfewTime || "",
                    messTimings: h.messTimings || "",
                    helplinePhone: h.helplinePhone || "",
                    helplineEmail: h.helplineEmail || "",
                    rules: (h.rules || []).join("\n")
                });
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load Director dashboard data. Ensure backend and MongoDB Atlas are connected."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            try { setUser(JSON.parse(storedUser)); } catch (e) { console.error(e); }
        }
        fetchAllData();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    const exportReportPDF = () => {
        if (!stats) return;
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.text("HostelHub - Executive Analytics Report", 16, 20);
        doc.setFontSize(11);
        doc.text(`Generated: ${new Date().toLocaleString()} | Filter: ${range.toUpperCase()}`, 16, 30);
        doc.text(`Total Students: ${stats.users.totalStudents} (Active: ${stats.users.activeStudents})`, 16, 44);
        doc.text(`Total Wardens: ${stats.users.totalWardens}`, 16, 52);
        doc.text(`Rooms: ${stats.rooms.totalRooms} | Occupancy: ${stats.rooms.occupancyRate}% (${stats.rooms.totalOccupiedBeds}/${stats.rooms.totalCapacity} beds)`, 16, 60);
        doc.text(`Fee Collection: INR ${stats.fees.collectedAmount} / INR ${stats.fees.totalAmount} (${stats.fees.collectionRate}%)`, 16, 68);
        doc.text(`Pending Fees: INR ${stats.fees.pendingAmount}`, 16, 76);
        doc.text(`Attendance Rate: ${stats.attendance?.attendanceRate || 0}%`, 16, 84);
        doc.text(`Complaints: Total ${stats.complaints.total} | Resolved ${stats.complaints.resolved} | Avg Resolution ${stats.complaints.avgResolutionHours || 0}h`, 16, 92);
        doc.text(`Mess Rating: ${stats.mess?.avgRating || 0} / 5 | Mess Expense: INR ${stats.mess?.totalExpense || 0}`, 16, 100);
        doc.save(`HostelHub-Report-${range}.pdf`);
    };

    const exportReportSpreadsheet = (format) => {
        const rows = students.map(s => ({
            Name: s.name,
            StudentID: s.studentId,
            Email: s.email,
            Room: s.roomNumber || "Unassigned",
            Block: s.block || "-",
            Course: s.course || "-",
            Year: s.year || "-",
            Status: s.status || "active"
        }));
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "HostelStudents");
        XLSX.writeFile(wb, `HostelHub-Report-${range}.${format}`);
    };

    const openCreateUser = (role) => {
        setModalRole(role);
        setEditingUser(null);
        setUserForm({
            name: "", email: "", password: "", phone: "", department: role === "warden" ? "Hostel Administration" : "Computer Science", block: "Block A", studentId: "", year: "1st Year"
        });
        setShowUserModal(true);
    };

    const openEditUser = (u, role) => {
        setModalRole(role);
        setEditingUser(u);
        setUserForm({
            name: u.name || "", email: u.email || "", password: "", phone: u.phone || "",
            department: u.department || "", block: u.block || "Block A", studentId: u.studentId || "", year: u.year || ""
        });
        setShowUserModal(true);
    };

    const handleSaveUser = async (e) => {
        e.preventDefault();
        setError("");
        try {
            if (editingUser) {
                await api.put(`/auth/users/${editingUser._id}`, userForm);
                notify(`${modalRole === "warden" ? "Warden" : "Student"} record updated.`);
            } else {
                await api.post("/auth/users", { ...userForm, role: modalRole });
                notify(`New ${modalRole} created successfully.`);
            }
            setShowUserModal(false);
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to save user record.");
        }
    };

    const handleDeleteUser = async (id, roleLabel) => {
        setError("");
        try {
            await api.delete(`/auth/users/${id}`);
            notify(`${roleLabel} removed.`);
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to remove user.");
        }
    };

    const handleSaveHostelInfo = async (e) => {
        e.preventDefault();
        setError("");
        try {
            await api.put("/hostel", hostelInfo);
            notify("Hostel settings updated in MongoDB.");
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update hostel settings.");
        }
    };

    const filteredFees = fees.filter(f => feeFilter === "all" ? true : f.status === feeFilter);
    const complaintChartData = stats ? Object.entries(stats.complaints.byCategory || {}).map(([name, value]) => ({ name, value })) : [];

    const navTabs = [
        { id: "overview", label: "Analytics & Charts", icon: "📈" },
        { id: "entryExit", label: "Face Entry/Exit Stats", icon: "🤖" },
        { id: "wardens", label: "Manage Wardens", icon: "👨‍💼", badge: wardens.length },
        { id: "students", label: "Manage Students", icon: "🎓", badge: students.length },
        { id: "attendance", label: "Attendance Reports", icon: "📅" },
        { id: "finance", label: "Fees & Defaulters", icon: "💰", badge: fees.filter(f => f.status === "pending").length },
        { id: "grievances", label: "Complaints", icon: "⚖️", badge: complaints.filter(c => c.status !== "resolved").length },
        { id: "audit", label: "Security & Audit Logs", icon: "🛡️" },
        { id: "hostel", label: "Hostel Settings", icon: "🏛️" }
    ];

    return (
        <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col md:flex-row">
            {/* Sidebar */}
            <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-950 text-white flex flex-col transition-transform transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 md:static border-r border-slate-800`}>
                <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-amber-500 rounded-xl flex items-center justify-center text-lg text-slate-950 font-black">🏛️</div>
                        <div>
                            <h2 className="font-bold text-sm tracking-wide">HostelHub</h2>
                            <p className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">Directorate</p>
                        </div>
                    </div>
                    <button onClick={() => setSidebarOpen(false)} className="md:hidden text-slate-400 text-lg">✕</button>
                </div>

                <div className="p-4 border-b border-slate-800/60 bg-slate-900/50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center text-slate-950 font-black text-base">
                            {user?.name ? user.name.charAt(0).toUpperCase() : "D"}
                        </div>
                        <div className="overflow-hidden">
                            <h4 className="text-xs font-bold text-white truncate">{user?.name || "Director"}</h4>
                            <p className="text-[10px] text-amber-400">Director of Residences</p>
                        </div>
                    </div>
                </div>

                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    {navTabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => { setActiveTab(tab.id); setSidebarOpen(false); }}
                            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                                activeTab === tab.id ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20" : "text-slate-400 hover:bg-slate-900 hover:text-white"
                            }`}
                        >
                            <div className="flex items-center gap-3"><span className="text-base">{tab.icon}</span><span>{tab.label}</span></div>
                            {tab.badge > 0 && <span className="bg-slate-800 text-amber-300 text-[10px] px-2 py-0.5 rounded-full font-bold">{tab.badge}</span>}
                        </button>
                    ))}
                </nav>

                <div className="p-4 border-t border-slate-800">
                    <button onClick={handleLogout} className="w-full py-2.5 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold transition flex items-center justify-center gap-2">
                        <span>🚪</span> Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-16 bg-slate-950/80 backdrop-blur border-b border-slate-800 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 rounded-lg bg-slate-800 text-slate-200">☰</button>
                        <h1 className="text-lg font-bold text-white">{navTabs.find(t => t.id === activeTab)?.label}</h1>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={exportReportPDF} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-lg text-xs font-bold">PDF</button>
                        <button onClick={() => exportReportSpreadsheet("xlsx")} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-lg text-xs font-bold">Excel</button>
                        <button onClick={() => exportReportSpreadsheet("csv")} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-blue-400 rounded-lg text-xs font-bold">CSV</button>
                        <button onClick={() => fetchAllData()} className="text-xs font-bold text-white bg-amber-500 text-slate-950 px-3 py-1.5 rounded-lg">↻</button>
                    </div>
                </header>

                <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
                    {error && (
                        <div className="p-4 bg-rose-950/70 border border-rose-700 text-rose-200 rounded-xl text-sm font-medium flex items-center justify-between">
                            <span>⚠️ {error}</span>
                            <button onClick={() => fetchAllData()} className="text-xs font-bold underline ml-4">Retry</button>
                        </div>
                    )}
                    {actionMessage && <div className="p-4 bg-emerald-950/70 border border-emerald-700 text-emerald-200 rounded-xl text-sm font-semibold">✅ {actionMessage}</div>}

                    {loading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {[1, 2, 3, 4].map(i => <div key={i} className="h-28 bg-slate-800/50 rounded-2xl border border-slate-800 animate-pulse" />)}
                        </div>
                    ) : (
                        <>
                            {/* FACE ENTRY / EXIT ANALYTICS */}
                            {activeTab === "entryExit" && faceAnalytics && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                                        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800"><p className="text-xs text-slate-400 uppercase font-bold">Total Students</p><h3 className="text-2xl font-black text-white mt-1">{faceAnalytics.totalRegisteredStudents}</h3></div>
                                        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800"><p className="text-xs text-slate-400 uppercase font-bold">Face Registered</p><h3 className="text-2xl font-black text-blue-400 mt-1">{faceAnalytics.faceRegisteredCount}</h3></div>
                                        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800"><p className="text-xs text-slate-400 uppercase font-bold">Inside Hostel</p><h3 className="text-2xl font-black text-emerald-400 mt-1">{faceAnalytics.insideCount}</h3></div>
                                        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800"><p className="text-xs text-slate-400 uppercase font-bold">Outside Hostel</p><h3 className="text-2xl font-black text-amber-400 mt-1">{faceAnalytics.outsideCount}</h3></div>
                                        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800"><p className="text-xs text-slate-400 uppercase font-bold">Today In / Out</p><h3 className="text-2xl font-black text-white mt-1">{faceAnalytics.todayEntries} / {faceAnalytics.todayExits}</h3></div>
                                    </div>
                                    {cycleAnalytics && (
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800"><p className="text-xs text-slate-400 uppercase font-bold">Active Visit Cycles</p><h3 className="text-2xl font-black text-amber-400 mt-1">{cycleAnalytics.activeCycles}</h3></div>
                                            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800"><p className="text-xs text-slate-400 uppercase font-bold">Completed Cycles</p><h3 className="text-2xl font-black text-emerald-400 mt-1">{cycleAnalytics.completedCycles}</h3></div>
                                            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800"><p className="text-xs text-slate-400 uppercase font-bold">Overdue Cycles</p><h3 className="text-2xl font-black text-rose-400 mt-1">{cycleAnalytics.overdueCycles}</h3></div>
                                            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800"><p className="text-xs text-slate-400 uppercase font-bold">Outside Students</p><h3 className="text-2xl font-black text-blue-400 mt-1">{cycleAnalytics.outsideStudents}</h3></div>
                                        </div>
                                    )}
                                    <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6">
                                        <h3 className="font-bold text-white mb-4">📊 Monthly Hostel Entry / Exit Statistics</h3>
                                        <div className="h-64">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={faceAnalytics.monthlyTrends || []}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                                                    <YAxis stroke="#94a3b8" fontSize={12} />
                                                    <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }} />
                                                    <Legend />
                                                    <Bar dataKey="entries" name="Entries" fill="#10b981" radius={[4, 4, 0, 0]} />
                                                    <Bar dataKey="exits" name="Exits" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* OVERVIEW & RECHARTS */}
                            {activeTab === "overview" && stats && (
                                <div className="space-y-6">
                                    {/* Filter Bar */}
                                    <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-wrap items-center gap-3">
                                        <span className="text-xs font-bold text-slate-400 uppercase">Date Filter:</span>
                                        {["all", "daily", "weekly", "monthly", "yearly", "custom"].map(r => (
                                            <button key={r} onClick={() => { setRange(r); if (r !== "custom") fetchAllData(r); }} className={`px-3 py-1 rounded-lg text-xs font-bold capitalize ${range === r ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300"}`}>
                                                {r}
                                            </button>
                                        ))}
                                        {range === "custom" && (
                                            <div className="flex items-center gap-2">
                                                <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} className="px-2 py-1 bg-slate-900 border border-slate-700 rounded text-xs" />
                                                <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)} className="px-2 py-1 bg-slate-900 border border-slate-700 rounded text-xs" />
                                                <button onClick={() => fetchAllData("custom")} className="px-3 py-1 bg-amber-500 text-slate-950 rounded text-xs font-bold">Apply</button>
                                            </div>
                                        )}
                                    </div>

                                    {/* KPIs */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                        <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800"><p className="text-xs font-bold text-slate-400 uppercase">Total Students</p><h3 className="text-3xl font-black text-white mt-1">{stats.users.totalStudents}</h3><p className="text-xs text-slate-400 mt-1">{stats.users.totalWardens} wardens</p></div>
                                        <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800"><p className="text-xs font-bold text-slate-400 uppercase">Room Occupancy</p><h3 className="text-3xl font-black text-amber-400 mt-1">{stats.rooms.occupancyRate}%</h3><p className="text-xs text-slate-400 mt-1">{stats.rooms.totalOccupiedBeds}/{stats.rooms.totalCapacity} beds</p></div>
                                        <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800"><p className="text-xs font-bold text-slate-400 uppercase">Fee Collection</p><h3 className="text-3xl font-black text-emerald-400 mt-1">{stats.fees.collectionRate}%</h3><p className="text-xs text-slate-400 mt-1">₹{stats.fees.collectedAmount.toLocaleString()} / ₹{stats.fees.totalAmount.toLocaleString()}</p></div>
                                        <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800"><p className="text-xs font-bold text-slate-400 uppercase">Attendance & Mess</p><h3 className="text-3xl font-black text-blue-400 mt-1">{stats.attendance?.attendanceRate || 0}%</h3><p className="text-xs text-slate-400 mt-1">Mess Rating: {stats.mess?.avgRating || 0}★</p></div>
                                    </div>

                                    {/* Recharts Grid */}
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                        <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6">
                                            <h3 className="font-bold text-white mb-4">📊 Block-Wise Occupancy</h3>
                                            <div className="h-64">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart data={stats.rooms.blockBreakdown || []}>
                                                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                                        <XAxis dataKey="block" stroke="#94a3b8" fontSize={12} />
                                                        <YAxis stroke="#94a3b8" fontSize={12} />
                                                        <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }} />
                                                        <Legend />
                                                        <Bar dataKey="occupied" name="Occupied Beds" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                                                        <Bar dataKey="capacity" name="Total Capacity" fill="#334155" radius={[4, 4, 0, 0]} />
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>

                                        <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6">
                                            <h3 className="font-bold text-white mb-4">💰 Monthly Fee Collection vs Pending</h3>
                                            <div className="h-64">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart data={stats.fees.monthlyFeeCollection || []}>
                                                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                                        <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                                                        <YAxis stroke="#94a3b8" fontSize={12} />
                                                        <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }} />
                                                        <Legend />
                                                        <Bar dataKey="collected" name="Collected (₹)" fill="#10b981" radius={[4, 4, 0, 0]} />
                                                        <Bar dataKey="pending" name="Pending (₹)" fill="#ef4444" radius={[4, 4, 0, 0]} />
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>

                                        <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6">
                                            <h3 className="font-bold text-white mb-4">📅 Attendance Trend</h3>
                                            <div className="h-64">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <LineChart data={stats.attendance?.trends || []}>
                                                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                                        <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                                                        <YAxis stroke="#94a3b8" fontSize={12} />
                                                        <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }} />
                                                        <Legend />
                                                        <Line type="monotone" dataKey="present" name="Present" stroke="#10b981" strokeWidth={2} />
                                                        <Line type="monotone" dataKey="absent" name="Absent" stroke="#ef4444" strokeWidth={2} />
                                                    </LineChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>

                                        <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6">
                                            <h3 className="font-bold text-white mb-4">⚖️ Complaints by Category</h3>
                                            <div className="h-64">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <PieChart>
                                                        <Pie data={complaintChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                                            {complaintChartData.map((_, idx) => <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />)}
                                                        </Pie>
                                                        <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }} />
                                                        <Legend />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* MANAGE WARDENS */}
                            {activeTab === "wardens" && (
                                <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h3 className="font-bold text-white">👨‍💼 Hostel Wardens ({wardens.length})</h3>
                                        <button onClick={() => openCreateUser("warden")} className="px-4 py-2 bg-amber-500 text-slate-950 rounded-xl text-xs font-bold hover:bg-amber-400">+ Add Warden</button>
                                    </div>
                                    {wardens.length === 0 ? <p className="text-sm text-slate-400 py-8 text-center">No wardens found.</p> : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-slate-900 text-xs uppercase text-slate-400"><tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Block</th><th className="p-3">Phone</th><th className="p-3">Actions</th></tr></thead>
                                                <tbody className="divide-y divide-slate-800">
                                                    {wardens.map(w => (
                                                        <tr key={w._id}>
                                                            <td className="p-3 font-bold">{w.name}</td><td className="p-3 text-slate-400">{w.email}</td><td className="p-3">{w.block || "-"}</td><td className="p-3 text-slate-400">{w.phone || "-"}</td>
                                                            <td className="p-3 flex gap-2">
                                                                <button onClick={() => openEditUser(w, "warden")} className="px-2.5 py-1 bg-slate-800 rounded-lg text-xs font-bold">Edit</button>
                                                                <button onClick={() => handleDeleteUser(w._id, "Warden")} className="px-2.5 py-1 bg-rose-900/60 text-rose-300 rounded-lg text-xs font-bold">Remove</button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* MANAGE STUDENTS */}
                            {activeTab === "students" && (
                                <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h3 className="font-bold text-white">🎓 Hostel Students ({students.length})</h3>
                                        <button onClick={() => openCreateUser("student")} className="px-4 py-2 bg-amber-500 text-slate-950 rounded-xl text-xs font-bold hover:bg-amber-400">+ Add Student</button>
                                    </div>
                                    {students.length === 0 ? <p className="text-sm text-slate-400 py-8 text-center">No students found.</p> : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-slate-900 text-xs uppercase text-slate-400"><tr><th className="p-3">Student</th><th className="p-3">ID</th><th className="p-3">Room</th><th className="p-3">Department</th><th className="p-3">Actions</th></tr></thead>
                                                <tbody className="divide-y divide-slate-800">
                                                    {students.map(s => (
                                                        <tr key={s._id}>
                                                            <td className="p-3"><div className="font-bold">{s.name}</div><div className="text-xs text-slate-400">{s.email}</div></td>
                                                            <td className="p-3 text-xs">{s.studentId || "-"}</td><td className="p-3 text-xs">{s.roomNumber ? `Room ${s.roomNumber} (${s.block})` : "Unassigned"}</td><td className="p-3 text-xs">{s.department || "-"}</td>
                                                            <td className="p-3 flex gap-2">
                                                                <button onClick={() => openEditUser(s, "student")} className="px-2.5 py-1 bg-slate-800 rounded-lg text-xs font-bold">Edit</button>
                                                                <button onClick={() => handleDeleteUser(s._id, "Student")} className="px-2.5 py-1 bg-rose-900/60 text-rose-300 rounded-lg text-xs font-bold">Remove</button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ATTENDANCE REPORTS */}
                            {activeTab === "attendance" && (
                                <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6 space-y-4">
                                    <h3 className="font-bold text-white">📅 Student Attendance Reports</h3>
                                    {attendanceSummary.length === 0 ? <p className="text-sm text-slate-400 py-8 text-center">No attendance data.</p> : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-slate-900 text-xs uppercase text-slate-400"><tr><th className="p-3">Student</th><th className="p-3">Room</th><th className="p-3">Present</th><th className="p-3">Absent</th><th className="p-3">On Leave</th><th className="p-3">Rate</th></tr></thead>
                                                <tbody className="divide-y divide-slate-800">
                                                    {attendanceSummary.map(a => (
                                                        <tr key={a.studentId}>
                                                            <td className="p-3 font-semibold">{a.name}</td><td className="p-3 text-xs text-slate-400">{a.roomNumber}</td>
                                                            <td className="p-3 text-emerald-400">{a.presentDays}</td><td className="p-3 text-rose-400">{a.absentDays}</td><td className="p-3 text-amber-400">{a.leaveDays}</td>
                                                            <td className={`p-3 font-bold ${a.lowAttendance ? "text-rose-400" : ""}`}>{a.totalDays > 0 ? `${a.percentage}%` : "No records"}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* FINANCE & DEFAULTERS */}
                            {activeTab === "finance" && (
                                <div className="space-y-6">
                                    <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6 space-y-4">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <h3 className="font-bold text-white">💰 Fee Collection & Pending Payments</h3>
                                            <div className="flex gap-2">
                                                {["all", "pending", "paid"].map(f => (
                                                    <button key={f} onClick={() => setFeeFilter(f)} className={`px-3 py-1 rounded-lg text-xs font-bold capitalize ${feeFilter === f ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300"}`}>{f}</button>
                                                ))}
                                            </div>
                                        </div>
                                        {filteredFees.length === 0 ? <p className="text-sm text-slate-400 py-6 text-center">No fee records match this filter.</p> : (
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-sm">
                                                    <thead className="bg-slate-900 text-xs uppercase text-slate-400"><tr><th className="p-3">Student</th><th className="p-3">Type</th><th className="p-3">Amount</th><th className="p-3">Due Date</th><th className="p-3">Status</th></tr></thead>
                                                    <tbody className="divide-y divide-slate-800">
                                                        {filteredFees.map(f => (
                                                            <tr key={f._id}>
                                                                <td className="p-3 font-semibold">{f.student?.name || "Unknown"}</td><td className="p-3 capitalize">{f.feeType}</td><td className="p-3 font-bold">₹{f.amount.toLocaleString()}</td>
                                                                <td className="p-3 text-xs text-slate-400">{new Date(f.dueDate).toLocaleDateString()}</td>
                                                                <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase ${f.status === "paid" ? "bg-emerald-900/60 text-emerald-300" : "bg-amber-900/60 text-amber-300"}`}>{f.status}</span></td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* COMPLAINTS */}
                            {activeTab === "grievances" && (
                                <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6 space-y-4">
                                    <h3 className="font-bold text-white">⚖️ All Hostel Complaints ({complaints.length})</h3>
                                    {complaints.length === 0 ? <p className="text-sm text-slate-400 py-8 text-center">No complaints registered.</p> : complaints.map(c => (
                                        <div key={c._id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <div><h4 className="font-bold text-white">{c.trackingId ? `[${c.trackingId}] ` : ""}{c.title}</h4><p className="text-xs text-slate-400">{c.student?.name} • {c.category} • Priority: {c.priority}</p><p className="text-xs text-slate-300 mt-1">{c.description}</p></div>
                                            <span className={`self-start px-3 py-1 rounded-full text-xs font-bold uppercase ${c.status === "resolved" ? "bg-emerald-900/60 text-emerald-300" : c.status === "in-progress" ? "bg-blue-900/60 text-blue-300" : "bg-amber-900/60 text-amber-300"}`}>{c.status}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* AUDIT LOGS */}
                            {activeTab === "audit" && (
                                <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6 space-y-4">
                                    <h3 className="font-bold text-white">🛡️ Security & Admin Audit Logs ({auditLogs.length})</h3>
                                    {auditLogs.length === 0 ? <p className="text-sm text-slate-400 py-8 text-center">No audit logs recorded yet.</p> : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-xs">
                                                <thead className="bg-slate-900 uppercase text-slate-400"><tr><th className="p-3">Timestamp</th><th className="p-3">Category</th><th className="p-3">Action</th><th className="p-3">Role</th><th className="p-3">Details</th></tr></thead>
                                                <tbody className="divide-y divide-slate-800">
                                                    {auditLogs.map(log => (
                                                        <tr key={log._id}>
                                                            <td className="p-3 text-slate-400">{new Date(log.createdAt).toLocaleString()}</td>
                                                            <td className="p-3"><span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-bold">{log.category}</span></td>
                                                            <td className="p-3 font-bold text-white">{log.action}</td>
                                                            <td className="p-3 capitalize text-slate-300">{log.actorRole}</td>
                                                            <td className="p-3 text-slate-400">{log.details}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* HOSTEL SETTINGS */}
                            {activeTab === "hostel" && (
                                <form onSubmit={handleSaveHostelInfo} className="bg-slate-950 rounded-2xl border border-slate-800 p-6 space-y-4">
                                    <h3 className="font-bold text-white">🏛️ Hostel Administration & Settings</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div><label className="text-xs text-slate-400 block mb-1">Hostel Name</label><input type="text" value={hostelInfo.hostelName} onChange={e => setHostelInfo({ ...hostelInfo, hostelName: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                        <div><label className="text-xs text-slate-400 block mb-1">Institution Name</label><input type="text" value={hostelInfo.institutionName} onChange={e => setHostelInfo({ ...hostelInfo, institutionName: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                        <div><label className="text-xs text-slate-400 block mb-1">Academic Session</label><input type="text" value={hostelInfo.academicSession} onChange={e => setHostelInfo({ ...hostelInfo, academicSession: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                        <div><label className="text-xs text-slate-400 block mb-1">Total Bed Capacity</label><input type="number" value={hostelInfo.totalCapacity} onChange={e => setHostelInfo({ ...hostelInfo, totalCapacity: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                        <div><label className="text-xs text-slate-400 block mb-1">Address</label><input type="text" value={hostelInfo.address} onChange={e => setHostelInfo({ ...hostelInfo, address: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                        <div><label className="text-xs text-slate-400 block mb-1">Blocks (comma-separated)</label><input type="text" value={hostelInfo.blocks} onChange={e => setHostelInfo({ ...hostelInfo, blocks: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                        <div><label className="text-xs text-slate-400 block mb-1">Curfew Time</label><input type="text" value={hostelInfo.curfewTime} onChange={e => setHostelInfo({ ...hostelInfo, curfewTime: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                        <div><label className="text-xs text-slate-400 block mb-1">Helpline Phone</label><input type="text" value={hostelInfo.helplinePhone} onChange={e => setHostelInfo({ ...hostelInfo, helplinePhone: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div><label className="text-xs text-slate-400 block mb-1">Hostel Fee (₹)</label><input type="number" value={hostelInfo.feeConfig.hostelFee} onChange={e => setHostelInfo({ ...hostelInfo, feeConfig: { ...hostelInfo.feeConfig, hostelFee: Number(e.target.value) } })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                        <div><label className="text-xs text-slate-400 block mb-1">Mess Fee (₹)</label><input type="number" value={hostelInfo.feeConfig.messFee} onChange={e => setHostelInfo({ ...hostelInfo, feeConfig: { ...hostelInfo.feeConfig, messFee: Number(e.target.value) } })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                        <div><label className="text-xs text-slate-400 block mb-1">Maintenance Fee (₹)</label><input type="number" value={hostelInfo.feeConfig.maintenanceFee} onChange={e => setHostelInfo({ ...hostelInfo, feeConfig: { ...hostelInfo.feeConfig, maintenanceFee: Number(e.target.value) } })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                    </div>
                                    <div><label className="text-xs text-slate-400 block mb-1">Mess Timings</label><input type="text" value={hostelInfo.messTimings} onChange={e => setHostelInfo({ ...hostelInfo, messTimings: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                    <div><label className="text-xs text-slate-400 block mb-1">Hostel Rules (one per line)</label><textarea rows="4" value={hostelInfo.rules} onChange={e => setHostelInfo({ ...hostelInfo, rules: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" /></div>
                                    <button type="submit" className="px-6 py-2.5 bg-amber-500 text-slate-950 rounded-xl text-xs font-bold hover:bg-amber-400">Save Hostel Settings</button>
                                </form>
                            )}
                        </>
                    )}
                </main>
            </div>

            {/* User Create/Edit Modal */}
            {showUserModal && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-white">{editingUser ? `Edit ${modalRole}` : `Add New ${modalRole}`}</h3>
                            <button onClick={() => setShowUserModal(false)} className="text-slate-400">✕</button>
                        </div>
                        <form onSubmit={handleSaveUser} className="space-y-3">
                            <input type="text" required placeholder="Full Name" value={userForm.name} onChange={e => setUserForm({ ...userForm, name: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" />
                            {!editingUser && (
                                <>
                                    <input type="email" required placeholder="Email Address" value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" />
                                    <input type="password" placeholder="Password (min 6 chars)" value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" />
                                </>
                            )}
                            <div className="grid grid-cols-2 gap-3">
                                <input type="text" placeholder="Phone" value={userForm.phone} onChange={e => setUserForm({ ...userForm, phone: e.target.value })} className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" />
                                <input type="text" placeholder="Block" value={userForm.block} onChange={e => setUserForm({ ...userForm, block: e.target.value })} className="px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" />
                            </div>
                            <input type="text" placeholder="Department" value={userForm.department} onChange={e => setUserForm({ ...userForm, department: e.target.value })} className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white" />
                            <button type="submit" className="w-full py-2.5 bg-amber-500 text-slate-950 rounded-xl text-xs font-bold hover:bg-amber-400">{editingUser ? "Save Changes" : `Create ${modalRole}`}</button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DirectorDashboard;
