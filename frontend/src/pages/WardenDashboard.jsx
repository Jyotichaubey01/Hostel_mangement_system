import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { io } from "socket.io-client";
import { jsPDF } from "jspdf";
import * as XLSX from "xlsx";
import api from "../utils/api";

function WardenDashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState("overview");
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionMessage, setActionMessage] = useState("");

    const [stats, setStats] = useState(null);
    const [students, setStudents] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [allocationRequests, setAllocationRequests] = useState([]);
    const [complaints, setComplaints] = useState([]);
    const [leaves, setLeaves] = useState([]);
    const [fees, setFees] = useState([]);
    const [notices, setNotices] = useState([]);
    const [messReports, setMessReports] = useState({ avgRating: 0, feedbackCount: 0, totalExpense: 0, feedbacks: [], expenses: [] });
    const [attendanceSummary, setAttendanceSummary] = useState([]);
    const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split("T")[0]);
    const [attendanceMarks, setAttendanceMarks] = useState({});
    const [entryExitData, setEntryExitData] = useState(null);
    const [entryExitDateFilter, setEntryExitDateFilter] = useState("");
    const [entryExitStudentFilter, setEntryExitStudentFilter] = useState("");
    const [liveAlert, setLiveAlert] = useState("");
    const [visitCyclesData, setVisitCyclesData] = useState(null);
    const [cycleSearch, setCycleSearch] = useState("");
    const [cycleRoomFilter, setCycleRoomFilter] = useState("");
    const [cycleDateFilter, setCycleDateFilter] = useState("");
    const [cycleStatusFilter, setCycleStatusFilter] = useState("");

    const [searchStudent, setSearchStudent] = useState("");
    const [filterYear, setFilterYear] = useState("");
    const [filterStatus, setFilterStatus] = useState("");

    const [showStudentModal, setShowStudentModal] = useState(false);
    const [editingStudent, setEditingStudent] = useState(null);
    const [studentForm, setStudentForm] = useState({
        name: "", email: "", password: "", studentId: "", phone: "", course: "B.Tech", department: "Computer Science", year: "1st Year", block: "Block A", roomNumber: "", parentName: "", parentPhone: "", status: "active"
    });

    const [allocateForm, setAllocateForm] = useState({ studentId: "", roomId: "" });
    const [newRoomForm, setNewRoomForm] = useState({ roomNumber: "", block: "Block A", floor: 1, capacity: 2, type: "double" });
    const [noticeForm, setNoticeForm] = useState({ title: "", message: "", category: "General", priority: "Normal" });
    const [feeForm, setFeeForm] = useState({ student: "", amount: "", feeType: "hostel", dueDate: "" });
    const [expenseForm, setExpenseForm] = useState({ expenseTitle: "", expenseAmount: "" });
    const [responseDrafts, setResponseDrafts] = useState({});

    const notify = (msg) => {
        setActionMessage(msg);
        setTimeout(() => setActionMessage(""), 4000);
    };

    const fetchAllData = async () => {
        setLoading(true);
        setError("");
        try {
            const [
                statsRes,
                studentsRes,
                roomsRes,
                reqRes,
                compRes,
                leaveRes,
                feeRes,
                noticeRes,
                attRes,
                messRes,
                faceLogsRes,
                cyclesRes
            ] = await Promise.all([
                api.get("/stats/dashboard"),
                api.get("/auth/users?role=student"),
                api.get("/rooms"),
                api.get("/rooms/requests"),
                api.get("/complaints"),
                api.get("/leaves"),
                api.get("/fees"),
                api.get("/notifications"),
                api.get("/attendance/summary"),
                api.get("/mess/reports"),
                api.get(`/face/logs?date=${entryExitDateFilter}&studentId=${entryExitStudentFilter}`),
                api.get(`/visit-cycles?search=${cycleSearch}&roomNumber=${cycleRoomFilter}&date=${cycleDateFilter}&status=${cycleStatusFilter}`)
            ]);

            setStats(statsRes.data);
            const studentList = studentsRes.data?.users || [];
            setStudents(studentList);
            setRooms(roomsRes.data?.rooms || []);
            setAllocationRequests(reqRes.data?.requests || []);
            setComplaints(compRes.data?.complaints || []);
            setLeaves(leaveRes.data?.leaves || []);
            setFees(feeRes.data?.fees || []);
            setNotices(noticeRes.data?.notifications || []);
            setAttendanceSummary(attRes.data?.summary || []);
            if (messRes.data) setMessReports(messRes.data);
            if (faceLogsRes.data) setEntryExitData(faceLogsRes.data);
            if (cyclesRes.data) setVisitCyclesData(cyclesRes.data);

            const initialMarks = {};
            studentList.forEach(s => { initialMarks[s._id] = "Present"; });
            setAttendanceMarks(initialMarks);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Failed to load warden dashboard data. Ensure backend and MongoDB Atlas are connected."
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

        const token = localStorage.getItem("token");
        if (!token) return;
        const socket = io("http://localhost:5000", { auth: { token } });

        socket.on("entry_exit_event", (evt) => {
            setLiveAlert(`🔔 ${evt.message}`);
            fetchAllData();
            setTimeout(() => setLiveAlert(""), 8000);
        });

        socket.on("face_verification_failed", (evt) => {
            setLiveAlert(`⚠️ Failed face scan by ${evt.studentName} (Room ${evt.roomNumber})`);
            fetchAllData();
            setTimeout(() => setLiveAlert(""), 8000);
        });

        socket.on("manual_fallback_request", (evt) => {
            setLiveAlert(`📝 Manual fallback ${evt.eventType} requested by ${evt.studentName}`);
            fetchAllData();
            setTimeout(() => setLiveAlert(""), 8000);
        });

        return () => socket.disconnect();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    // Student CRUD
    const openCreateStudent = () => {
        setEditingStudent(null);
        setStudentForm({ name: "", email: "", password: "", studentId: "", phone: "", course: "B.Tech", department: "Computer Science", year: "1st Year", block: "Block A", roomNumber: "", parentName: "", parentPhone: "", status: "active" });
        setShowStudentModal(true);
    };

    const openEditStudent = (s) => {
        setEditingStudent(s);
        setStudentForm({
            name: s.name || "",
            email: s.email || "",
            password: "",
            studentId: s.studentId || "",
            phone: s.phone || "",
            course: s.course || "B.Tech",
            department: s.department || "",
            year: s.year || "",
            block: s.block || "Block A",
            roomNumber: s.roomNumber || "",
            parentName: s.parentName || "",
            parentPhone: s.parentPhone || "",
            status: s.status || "active"
        });
        setShowStudentModal(true);
    };

    const handleSaveStudent = async (e) => {
        e.preventDefault();
        setError("");
        try {
            if (editingStudent) {
                await api.put(`/auth/users/${editingStudent._id}`, studentForm);
                notify("Student record updated successfully.");
            } else {
                await api.post("/auth/users", { ...studentForm, role: "student" });
                notify("New student record created successfully.");
            }
            setShowStudentModal(false);
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to save student record.");
        }
    };

    const handleToggleStudentStatus = async (s) => {
        const nextStatus = s.status === "inactive" ? "active" : "inactive";
        try {
            await api.put(`/auth/users/${s._id}`, { status: nextStatus });
            notify(`Student marked ${nextStatus}.`);
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update student status.");
        }
    };

    // Room Allocation, Creation & Maintenance Status
    const handleDirectAllocate = async (e) => {
        e.preventDefault();
        setError("");
        try {
            await api.post("/rooms/allocate", allocateForm);
            notify("Room allocated to student successfully.");
            setAllocateForm({ studentId: "", roomId: "" });
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Room allocation failed.");
        }
    };

    const handleCreateRoom = async (e) => {
        e.preventDefault();
        setError("");
        try {
            await api.post("/rooms", { ...newRoomForm, floor: Number(newRoomForm.floor), capacity: Number(newRoomForm.capacity) });
            notify("Room added to inventory.");
            setNewRoomForm({ roomNumber: "", block: "Block A", floor: 1, capacity: 2, type: "double" });
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to create room.");
        }
    };

    const handleRoomMaintenanceToggle = async (room) => {
        const nextStatus = room.status === "maintenance" ? "available" : "maintenance";
        try {
            await api.put(`/rooms/${room._id}/status`, {
                status: nextStatus,
                inspectionRemarks: `Status set to ${nextStatus} by Warden`
            });
            notify(`Room ${room.roomNumber} marked ${nextStatus}.`);
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update room status.");
        }
    };

    const handleAllocationDecision = async (id, status) => {
        setError("");
        try {
            await api.put(`/rooms/requests/${id}`, { status });
            notify(`Room allocation request ${status}.`);
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update allocation request.");
        }
    };

    // Attendance Marking
    const handleMarkAttendance = async () => {
        setError("");
        try {
            const records = students.map(s => ({
                studentId: s._id,
                status: attendanceMarks[s._id] || "Present"
            }));
            await api.post("/attendance/mark", { date: attendanceDate, records });
            notify(`Attendance marked for ${records.length} students on ${attendanceDate}.`);
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to mark attendance.");
        }
    };

    // Complaints
    const handleComplaintUpdate = async (id, status) => {
        setError("");
        try {
            const adminResponse = responseDrafts[id] || "";
            await api.put(`/complaints/${id}`, { status, adminResponse });
            notify(`Complaint marked as ${status}.`);
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update complaint.");
        }
    };

    // Leaves & Gate Pass Verification
    const handleLeaveDecision = async (id, status) => {
        setError("");
        try {
            await api.put(`/leaves/${id}/status`, { status });
            notify(`Leave application ${status}.`);
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update leave status.");
        }
    };

    const handleGatePassAction = async (id, action) => {
        setError("");
        try {
            await api.put(`/leaves/${id}/gatepass`, { action });
            notify(`Gate pass ${action} recorded.`);
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update gate pass.");
        }
    };

    // Notices
    const handlePublishNotice = async (e) => {
        e.preventDefault();
        setError("");
        try {
            await api.post("/notifications", noticeForm);
            notify("Notice published to all hostel residents.");
            setNoticeForm({ title: "", message: "", category: "General", priority: "Normal" });
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to publish notice.");
        }
    };

    const handleDeleteNotice = async (id) => {
        setError("");
        try {
            await api.delete(`/notifications/${id}`);
            notify("Notice deleted.");
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to delete notice.");
        }
    };

    // Fees
    const handleCreateFee = async (e) => {
        e.preventDefault();
        setError("");
        try {
            await api.post("/fees", { ...feeForm, amount: Number(feeForm.amount) });
            notify("Fee invoice created.");
            setFeeForm({ student: "", amount: "", feeType: "hostel", dueDate: "" });
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to create fee.");
        }
    };

    const handleMarkFeePaid = async (id) => {
        setError("");
        try {
            await api.put(`/fees/${id}/pay`, {});
            notify("Fee marked as paid.");
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to mark fee as paid.");
        }
    };

    const handleAddMessExpense = async (e) => {
        e.preventDefault();
        setError("");
        try {
            await api.post("/mess/expense", expenseForm);
            notify("Mess expense recorded.");
            setExpenseForm({ expenseTitle: "", expenseAmount: "" });
            fetchAllData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to record mess expense.");
        }
    };

    const filteredStudents = students.filter(s => {
        const matchesSearch =
            s.name?.toLowerCase().includes(searchStudent.toLowerCase()) ||
            s.studentId?.toLowerCase().includes(searchStudent.toLowerCase()) ||
            s.email?.toLowerCase().includes(searchStudent.toLowerCase()) ||
            s.roomNumber?.toLowerCase().includes(searchStudent.toLowerCase());
        const matchesYear = !filterYear || s.year === filterYear;
        const matchesStatus = !filterStatus || (s.status || "active") === filterStatus;
        return matchesSearch && matchesYear && matchesStatus;
    });

    const todayQrToken = `HOSTELHUB-ATT-${new Date().toISOString().split("T")[0]}`;

    const exportEntryExitExcel = () => {
        const rows = (entryExitData?.logs || []).map(l => ({
            Student: l.student?.name || "Unknown",
            StudentID: l.student?.studentId || "-",
            Room: l.student?.roomNumber || "-",
            Event: l.eventType,
            Status: l.verificationStatus,
            Method: l.verificationMethod,
            Timestamp: new Date(l.timestamp).toLocaleString()
        }));
        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "EntryExitLogs");
        XLSX.writeFile(wb, "Hostel-Entry-Exit-Report.xlsx");
    };

    const exportEntryExitPDF = () => {
        const doc = new jsPDF();
        doc.setFontSize(16);
        doc.text("HostelHub - Entry/Exit Attendance Report", 14, 18);
        doc.setFontSize(10);
        const s = entryExitData?.summary || {};
        doc.text(`Inside: ${s.insideCount || 0} | Outside: ${s.outsideCount || 0} | Today Entries: ${s.todayEntries || 0} | Today Exits: ${s.todayExits || 0}`, 14, 28);
        let y = 38;
        (entryExitData?.logs || []).slice(0, 25).forEach((l, i) => {
            doc.text(`${i + 1}. ${l.student?.name || "Unknown"} (${l.eventType}) - ${l.verificationStatus} - ${new Date(l.timestamp).toLocaleString()}`, 14, y);
            y += 7;
        });
        doc.save("Hostel-Entry-Exit-Report.pdf");
    };

    const navTabs = [
        { id: "overview", label: "Dashboard Overview", icon: "📊" },
        { id: "entryExit", label: "Live Entry/Exit & Face", icon: "🤖", badge: entryExitData?.summary?.lateCount || 0 },
        { id: "visitCycles", label: "Hostel Visit Cycles", icon: "🔳", badge: visitCyclesData?.summary?.pendingReturn || 0 },
        { id: "students", label: "Student Records", icon: "👥", badge: students.length },
        { id: "rooms", label: "Rooms & Maintenance", icon: "🛏️", badge: allocationRequests.filter(r => r.status === "pending").length },
        { id: "attendance", label: "Attendance & QR", icon: "📅" },
        { id: "complaints", label: "Complaints", icon: "🛠️", badge: complaints.filter(c => c.status !== "resolved").length },
        { id: "leaves", label: "Leaves & Gate Pass", icon: "📝", badge: leaves.filter(l => l.status === "pending").length },
        { id: "fees", label: "Fee Status", icon: "💳" },
        { id: "mess", label: "Mess Reports", icon: "🍽️" },
        { id: "notices", label: "Announcements", icon: "📢" }
    ];

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
            {/* Sidebar */}
            <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transition-transform transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 md:static`}>
                <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-emerald-600 rounded-xl flex items-center justify-center text-lg">👨‍💼</div>
                        <div>
                            <h2 className="font-bold text-sm tracking-wide">HostelHub</h2>
                            <p className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">Warden Desk</p>
                        </div>
                    </div>
                    <button onClick={() => setSidebarOpen(false)} className="md:hidden text-slate-400 text-lg">✕</button>
                </div>

                <div className="p-4 border-b border-slate-800 bg-slate-800/40">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-base">
                            {user?.name ? user.name.charAt(0).toUpperCase() : "W"}
                        </div>
                        <div className="overflow-hidden">
                            <h4 className="text-xs font-bold text-white truncate">{user?.name || "Warden"}</h4>
                            <p className="text-[10px] text-emerald-400 truncate">{user?.block || "Hostel Warden"}</p>
                        </div>
                    </div>
                </div>

                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    {navTabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => { setActiveTab(tab.id); setSidebarOpen(false); }}
                            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                                activeTab === tab.id ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20" : "text-slate-400 hover:bg-slate-800 hover:text-white"
                            }`}
                        >
                            <div className="flex items-center gap-3"><span className="text-base">{tab.icon}</span><span>{tab.label}</span></div>
                            {tab.badge > 0 && <span className="bg-slate-700 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">{tab.badge}</span>}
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
                <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 rounded-lg bg-slate-100 text-slate-700">☰</button>
                        <h1 className="text-lg font-bold text-slate-900">{navTabs.find(t => t.id === activeTab)?.label}</h1>
                    </div>
                    <button onClick={fetchAllData} className="text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 px-3 py-1.5 rounded-lg">↻ Refresh</button>
                </header>

                <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
                    {error && (
                        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm font-medium flex items-center justify-between">
                            <span>⚠️ {error}</span>
                            <button onClick={fetchAllData} className="text-xs font-bold underline ml-4">Retry</button>
                        </div>
                    )}
                    {actionMessage && <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm font-semibold">✅ {actionMessage}</div>}
                    {liveAlert && <div className="p-4 bg-blue-50 border border-blue-200 text-blue-800 rounded-xl text-sm font-bold animate-pulse">{liveAlert}</div>}

                    {loading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {[1, 2, 3, 4].map(i => <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />)}
                        </div>
                    ) : (
                        <>
                            {/* HOSTEL VISIT CYCLE MANAGEMENT */}
                            {activeTab === "visitCycles" && visitCyclesData && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                        <div className="bg-white p-4 rounded-2xl border border-slate-200"><p className="text-xs font-bold text-slate-400 uppercase">Waiting for Return</p><h3 className="text-2xl font-black text-amber-600">{visitCyclesData.summary.pendingReturn}</h3></div>
                                        <div className="bg-white p-4 rounded-2xl border border-slate-200"><p className="text-xs font-bold text-slate-400 uppercase">Completed Cycles</p><h3 className="text-2xl font-black text-emerald-600">{visitCyclesData.summary.completed}</h3></div>
                                        <div className="bg-white p-4 rounded-2xl border border-slate-200"><p className="text-xs font-bold text-slate-400 uppercase">Overdue Cycles</p><h3 className="text-2xl font-black text-rose-600">{visitCyclesData.summary.overdue}</h3></div>
                                        <div className="bg-white p-4 rounded-2xl border border-slate-200"><p className="text-xs font-bold text-slate-400 uppercase">Currently Outside</p><h3 className="text-2xl font-black text-blue-600">{visitCyclesData.summary.outsideCount}</h3></div>
                                    </div>

                                    <div className="bg-white p-5 rounded-2xl border border-slate-200 flex flex-wrap gap-2 items-center">
                                        <input type="text" placeholder="Search student or Cycle ID..." value={cycleSearch} onChange={e => setCycleSearch(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs" />
                                        <input type="text" placeholder="Room No..." value={cycleRoomFilter} onChange={e => setCycleRoomFilter(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs w-28" />
                                        <input type="date" value={cycleDateFilter} onChange={e => setCycleDateFilter(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs" />
                                        <select value={cycleStatusFilter} onChange={e => setCycleStatusFilter(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs">
                                            <option value="">All Status</option>
                                            <option value="PENDING_RETURN">Pending Return</option>
                                            <option value="COMPLETED">Completed</option>
                                            <option value="OVERDUE">Overdue</option>
                                        </select>
                                        <button onClick={fetchAllData} className="px-4 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold">Apply Filters</button>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
                                        {visitCyclesData.cycles.length === 0 ? <p className="text-sm text-slate-500 text-center py-6">No visit cycles found.</p> : (
                                            <table className="w-full text-left text-xs">
                                                <thead className="bg-slate-50 uppercase text-slate-500"><tr><th className="p-3">Student</th><th className="p-3">Room</th><th className="p-3">Cycle ID / QR</th><th className="p-3">Exit Time</th><th className="p-3">Entry Time</th><th className="p-3">Status</th></tr></thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {visitCyclesData.cycles.map(c => (
                                                        <tr key={c._id}>
                                                            <td className="p-3 font-bold">{c.studentId?.name}</td>
                                                            <td className="p-3">{c.studentId?.roomNumber || "-"}</td>
                                                            <td className="p-3 font-mono font-bold text-blue-700">{c.cycleId}</td>
                                                            <td className="p-3">{new Date(c.exitTime).toLocaleString()}</td>
                                                            <td className="p-3">{c.entryTime ? new Date(c.entryTime).toLocaleString() : "-"}</td>
                                                            <td className="p-3"><span className={`px-2 py-0.5 rounded-full font-bold ${c.status === "COMPLETED" ? "bg-emerald-100 text-emerald-700" : c.status === "OVERDUE" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}`}>{c.status}</span></td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* ENTRY / EXIT & FACE LOGS */}
                            {activeTab === "entryExit" && entryExitData && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                                        <div className="bg-white p-4 rounded-2xl border border-slate-200"><p className="text-[11px] font-bold text-slate-400 uppercase">Currently Inside</p><h3 className="text-2xl font-black text-emerald-600">{entryExitData.summary.insideCount}</h3></div>
                                        <div className="bg-white p-4 rounded-2xl border border-slate-200"><p className="text-[11px] font-bold text-slate-400 uppercase">Currently Outside</p><h3 className="text-2xl font-black text-amber-600">{entryExitData.summary.outsideCount}</h3></div>
                                        <div className="bg-white p-4 rounded-2xl border border-slate-200"><p className="text-[11px] font-bold text-slate-400 uppercase">Today's Entries</p><h3 className="text-2xl font-black text-blue-600">{entryExitData.summary.todayEntries}</h3></div>
                                        <div className="bg-white p-4 rounded-2xl border border-slate-200"><p className="text-[11px] font-bold text-slate-400 uppercase">Today's Exits</p><h3 className="text-2xl font-black text-indigo-600">{entryExitData.summary.todayExits}</h3></div>
                                        <div className="bg-white p-4 rounded-2xl border border-slate-200"><p className="text-[11px] font-bold text-slate-400 uppercase">Failed Scans</p><h3 className="text-2xl font-black text-rose-600">{entryExitData.summary.failedCount}</h3></div>
                                        <div className="bg-white p-4 rounded-2xl border border-slate-200"><p className="text-[11px] font-bold text-slate-400 uppercase">Late Entries</p><h3 className="text-2xl font-black text-rose-700">{entryExitData.summary.lateCount}</h3></div>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex flex-wrap gap-2 items-center">
                                            <input type="date" value={entryExitDateFilter} onChange={e => setEntryExitDateFilter(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs" />
                                            <select value={entryExitStudentFilter} onChange={e => setEntryExitStudentFilter(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs">
                                                <option value="">All Students</option>
                                                {students.map(s => <option key={s._id} value={s._id}>{s.name} ({s.studentId})</option>)}
                                            </select>
                                            <button onClick={fetchAllData} className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold">Filter</button>
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={exportEntryExitExcel} className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold">Export Excel</button>
                                            <button onClick={exportEntryExitPDF} className="px-3 py-1.5 bg-rose-600 text-white rounded-xl text-xs font-bold">Export PDF</button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                                            <h3 className="font-bold text-slate-900 text-sm">🟢 Students Currently Inside ({entryExitData.insideStudents.length})</h3>
                                            <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
                                                {entryExitData.insideStudents.map(s => (
                                                    <div key={s._id} className="p-2 rounded-lg bg-emerald-50 flex justify-between">
                                                        <strong>{s.studentId?.name} (Room {s.studentId?.roomNumber || "N/A"})</strong>
                                                        <span>{s.lastEntryTime ? new Date(s.lastEntryTime).toLocaleTimeString() : "Inside"}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
                                            <h3 className="font-bold text-slate-900 text-sm">🟠 Students Currently Outside ({entryExitData.outsideStudents.length})</h3>
                                            <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
                                                {entryExitData.outsideStudents.length === 0 ? <p className="text-slate-400">All students are inside.</p> : entryExitData.outsideStudents.map(s => (
                                                    <div key={s._id} className="p-2 rounded-lg bg-amber-50 flex justify-between">
                                                        <strong>{s.studentId?.name} (Room {s.studentId?.roomNumber || "N/A"})</strong>
                                                        <span>Exited: {s.lastExitTime ? new Date(s.lastExitTime).toLocaleTimeString() : "-"}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 overflow-x-auto">
                                        <h3 className="font-bold text-slate-900 mb-3">Live Entry / Exit & Failed Verification Log</h3>
                                        {entryExitData.logs.length === 0 ? <p className="text-sm text-slate-500">No entry/exit logs recorded yet.</p> : (
                                            <table className="w-full text-left text-xs">
                                                <thead className="bg-slate-50 uppercase text-slate-500"><tr><th className="p-3">Student</th><th className="p-3">Room</th><th className="p-3">Event</th><th className="p-3">Method</th><th className="p-3">Verification</th><th className="p-3">Timestamp</th></tr></thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {entryExitData.logs.map(l => (
                                                        <tr key={l._id}>
                                                            <td className="p-3 font-bold">{l.student?.name || "Unknown"}</td>
                                                            <td className="p-3">{l.student?.roomNumber || "-"}</td>
                                                            <td className="p-3 font-bold">{l.eventType} {l.status === "Late" && <span className="text-rose-600">(LATE)</span>}</td>
                                                            <td className="p-3">{l.verificationMethod}</td>
                                                            <td className="p-3"><span className={`px-2 py-0.5 rounded-full font-bold ${l.verificationStatus === "SUCCESS" ? "bg-emerald-100 text-emerald-700" : l.verificationStatus === "FAILED" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}`}>{l.verificationStatus}</span></td>
                                                            <td className="p-3 text-slate-500">{new Date(l.timestamp).toLocaleString()}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* OVERVIEW */}
                            {activeTab === "overview" && stats && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm"><p className="text-xs font-bold text-slate-400 uppercase">Total Students</p><h3 className="text-2xl font-extrabold text-slate-900 mt-1">{stats.users.totalStudents}</h3><p className="text-xs text-slate-500 mt-1">{stats.users.activeStudents} active</p></div>
                                        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm"><p className="text-xs font-bold text-slate-400 uppercase">Room Occupancy</p><h3 className="text-2xl font-extrabold text-emerald-600 mt-1">{stats.rooms.occupancyRate}%</h3><p className="text-xs text-slate-500 mt-1">{stats.rooms.totalOccupiedBeds} / {stats.rooms.totalCapacity} beds</p></div>
                                        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm"><p className="text-xs font-bold text-slate-400 uppercase">Pending Complaints</p><h3 className="text-2xl font-extrabold text-amber-600 mt-1">{stats.complaints.pending + stats.complaints.inProgress}</h3><p className="text-xs text-slate-500 mt-1">Avg resolution: {stats.complaints.avgResolutionHours || 0}h</p></div>
                                        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm"><p className="text-xs font-bold text-slate-400 uppercase">Pending Leaves</p><h3 className="text-2xl font-extrabold text-blue-600 mt-1">{stats.leaves.pending}</h3><p className="text-xs text-rose-600 mt-1">{stats.leaves.overdueReturns || 0} overdue returns</p></div>
                                    </div>
                                </div>
                            )}

                            {/* STUDENTS */}
                            {activeTab === "students" && (
                                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex flex-wrap gap-2">
                                            <input type="text" placeholder="Search name, ID, room..." value={searchStudent} onChange={e => setSearchStudent(e.target.value)} className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm w-60" />
                                            <select value={filterYear} onChange={e => setFilterYear(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                                <option value="">All Years</option><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option>
                                            </select>
                                            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                                <option value="">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option>
                                            </select>
                                        </div>
                                        <button onClick={openCreateStudent} className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700">+ Add Student</button>
                                    </div>
                                    {filteredStudents.length === 0 ? (
                                        <p className="text-sm text-slate-500 py-8 text-center">No student records match your filters.</p>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                                    <tr><th className="p-3">Student</th><th className="p-3">ID</th><th className="p-3">Room</th><th className="p-3">Course / Year</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {filteredStudents.map(s => (
                                                        <tr key={s._id}>
                                                            <td className="p-3"><div className="font-bold text-slate-900">{s.name}</div><div className="text-xs text-slate-500">{s.email}</div></td>
                                                            <td className="p-3 text-xs font-semibold">{s.studentId || "-"}</td>
                                                            <td className="p-3">{s.roomNumber ? `Room ${s.roomNumber} (${s.block})` : "Unassigned"}</td>
                                                            <td className="p-3 text-xs">{s.course} • {s.year}</td>
                                                            <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase ${s.status === "inactive" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>{s.status || "active"}</span></td>
                                                            <td className="p-3 flex gap-2">
                                                                <button onClick={() => openEditStudent(s)} className="px-2.5 py-1 bg-slate-100 rounded-lg text-xs font-bold">Edit</button>
                                                                <button onClick={() => handleToggleStudentStatus(s)} className="px-2.5 py-1 bg-amber-50 text-amber-700 rounded-lg text-xs font-bold">{s.status === "inactive" ? "Activate" : "Discharge"}</button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ROOMS */}
                            {activeTab === "rooms" && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                        <form onSubmit={handleDirectAllocate} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                                            <h3 className="font-bold text-slate-900">🛏️ Allocate / Transfer Student Room</h3>
                                            <select required value={allocateForm.studentId} onChange={e => setAllocateForm({ ...allocateForm, studentId: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                                <option value="">Select Student</option>
                                                {students.map(s => <option key={s._id} value={s._id}>{s.name} ({s.studentId || s.email}) — Current: {s.roomNumber || "None"}</option>)}
                                            </select>
                                            <select required value={allocateForm.roomId} onChange={e => setAllocateForm({ ...allocateForm, roomId: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                                <option value="">Select Room</option>
                                                {rooms.map(r => (
                                                    <option key={r._id} value={r._id} disabled={r.status === "maintenance" || (r.occupants?.length || 0) >= r.capacity}>
                                                        Room {r.roomNumber} ({r.block}) — {r.occupants?.length || 0}/{r.capacity} beds ({r.status})
                                                    </option>
                                                ))}
                                            </select>
                                            <button type="submit" className="w-full py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700">Allocate Room</button>
                                        </form>

                                        <form onSubmit={handleCreateRoom} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                                            <h3 className="font-bold text-slate-900">➕ Add New Hostel Room</h3>
                                            <div className="grid grid-cols-2 gap-3">
                                                <input type="text" required placeholder="Room No" value={newRoomForm.roomNumber} onChange={e => setNewRoomForm({ ...newRoomForm, roomNumber: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                                <input type="text" required placeholder="Block" value={newRoomForm.block} onChange={e => setNewRoomForm({ ...newRoomForm, block: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                                <input type="number" required min="1" placeholder="Floor" value={newRoomForm.floor} onChange={e => setNewRoomForm({ ...newRoomForm, floor: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                                <input type="number" required min="1" placeholder="Capacity" value={newRoomForm.capacity} onChange={e => setNewRoomForm({ ...newRoomForm, capacity: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                            </div>
                                            <select value={newRoomForm.type} onChange={e => setNewRoomForm({ ...newRoomForm, type: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                                <option value="single">Single</option><option value="double">Double</option><option value="triple">Triple</option><option value="dormitory">Dormitory</option>
                                            </select>
                                            <button type="submit" className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800">Create Room</button>
                                        </form>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                                        <h3 className="font-bold text-slate-900">Room Inventory & Maintenance Status</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {rooms.map(r => (
                                                <div key={r._id} className="p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-2">
                                                    <div>
                                                        <div className="flex justify-between items-center">
                                                            <strong className="text-slate-900">Room {r.roomNumber} ({r.block})</strong>
                                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${r.status === "maintenance" ? "bg-rose-100 text-rose-700" : r.status === "full" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>{r.status}</span>
                                                        </div>
                                                        <p className="text-xs text-slate-500 mt-1">{r.occupants?.length || 0} / {r.capacity} beds • {r.type}</p>
                                                    </div>
                                                    <button onClick={() => handleRoomMaintenanceToggle(r)} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-bold">
                                                        {r.status === "maintenance" ? "Mark Available" : "Set Maintenance"}
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                                        <h3 className="font-bold text-slate-900 mb-3">Student Room Requests</h3>
                                        {allocationRequests.length === 0 ? <p className="text-sm text-slate-500">No room requests.</p> : allocationRequests.map(req => (
                                            <div key={req._id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 mb-2">
                                                <div><p className="text-sm font-bold text-slate-900">{req.student?.name} → Room {req.room?.roomNumber} ({req.room?.block})</p><p className="text-xs text-slate-500">Preferred: {req.preferredSide} • {req.preferredView}</p></div>
                                                {req.status === "pending" ? (
                                                    <div className="flex gap-2">
                                                        <button onClick={() => handleAllocationDecision(req._id, "approved")} className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold">Approve</button>
                                                        <button onClick={() => handleAllocationDecision(req._id, "rejected")} className="px-3 py-1 bg-rose-600 text-white rounded-lg text-xs font-bold">Reject</button>
                                                    </div>
                                                ) : <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">{req.status}</span>}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* ATTENDANCE & QR */}
                            {activeTab === "attendance" && (
                                <div className="space-y-6">
                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                                        <div>
                                            <h3 className="font-bold text-slate-900">📱 Today's QR Attendance Code</h3>
                                            <p className="text-xs text-slate-500 mt-1">Students can check in once per day using token: <code className="bg-slate-100 px-2 py-0.5 rounded font-bold">{todayQrToken}</code></p>
                                        </div>
                                        <QRCodeSVG value={todayQrToken} size={90} />
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <h3 className="font-bold text-slate-900">📅 Mark Daily Attendance</h3>
                                            <div className="flex items-center gap-3">
                                                <input type="date" value={attendanceDate} onChange={e => setAttendanceDate(e.target.value)} className="px-3 py-1.5 border border-slate-200 rounded-xl text-sm" />
                                                <button onClick={handleMarkAttendance} className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700">Save Attendance</button>
                                            </div>
                                        </div>
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                                    <tr><th className="p-3">Student</th><th className="p-3">Room</th><th className="p-3">Overall %</th><th className="p-3">Mark Status</th></tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {students.map(s => {
                                                        const sum = attendanceSummary.find(a => a.studentId === s._id);
                                                        return (
                                                            <tr key={s._id}>
                                                                <td className="p-3 font-semibold">{s.name} <span className="text-xs text-slate-400">({s.studentId})</span></td>
                                                                <td className="p-3 text-xs">{s.roomNumber || "Unassigned"}</td>
                                                                <td className={`p-3 text-xs font-bold ${sum?.lowAttendance ? "text-rose-600" : "text-blue-600"}`}>{sum && sum.totalDays > 0 ? `${sum.percentage}% (${sum.presentDays}/${sum.totalDays})` : "No data"}</td>
                                                                <td className="p-3">
                                                                    <select value={attendanceMarks[s._id] || "Present"} onChange={e => setAttendanceMarks({ ...attendanceMarks, [s._id]: e.target.value })} className="px-3 py-1 border border-slate-200 rounded-lg text-xs font-semibold">
                                                                        <option value="Present">Present</option><option value="Absent">Absent</option><option value="On Leave">On Leave</option><option value="Late">Late</option>
                                                                    </select>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* COMPLAINTS */}
                            {activeTab === "complaints" && (
                                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                                    <h3 className="font-bold text-slate-900">🛠️ Student Complaints</h3>
                                    {complaints.length === 0 ? <p className="text-sm text-slate-500 text-center py-8">No complaints.</p> : complaints.map(c => (
                                        <div key={c._id} className="p-4 rounded-xl border border-slate-200 space-y-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div><h4 className="font-bold text-slate-900">{c.trackingId ? `[${c.trackingId}] ` : ""}{c.title}</h4><p className="text-xs text-slate-500">{c.student?.name} • {c.category} • Priority: {c.priority}</p></div>
                                                <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-slate-100 text-slate-700">{c.status}</span>
                                            </div>
                                            <p className="text-xs text-slate-600">{c.description}</p>
                                            <div className="flex flex-col sm:flex-row gap-2">
                                                <input type="text" placeholder="Warden response..." value={responseDrafts[c._id] !== undefined ? responseDrafts[c._id] : (c.adminResponse || "")} onChange={e => setResponseDrafts({ ...responseDrafts, [c._id]: e.target.value })} className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs" />
                                                <button onClick={() => handleComplaintUpdate(c._id, "in-progress")} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold">In Progress</button>
                                                <button onClick={() => handleComplaintUpdate(c._id, "resolved")} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold">Resolve</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* LEAVES & GATE PASS */}
                            {activeTab === "leaves" && (
                                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                                    <h3 className="font-bold text-slate-900">📝 Leave Approvals & Gate Pass Verification</h3>
                                    {leaves.length === 0 ? <p className="text-sm text-slate-500 text-center py-8">No leave applications.</p> : leaves.map(l => (
                                        <div key={l._id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div>
                                                <h4 className="font-bold text-slate-900">{l.student?.name} — {l.leaveType}</h4>
                                                <p className="text-xs text-slate-500">{l.destination} • {new Date(l.fromDate).toLocaleDateString()} to {new Date(l.toDate).toLocaleDateString()}</p>
                                                <p className="text-xs text-slate-600 mt-1">{l.reason} (Parent: {l.parentContact || l.emergencyContact})</p>
                                                {l.gatePassId && <p className="text-xs font-bold text-blue-600 mt-1">Gate Pass: {l.gatePassId}</p>}
                                            </div>
                                            {l.status === "pending" ? (
                                                <div className="flex gap-2">
                                                    <button onClick={() => handleLeaveDecision(l._id, "approved")} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold">Approve</button>
                                                    <button onClick={() => handleLeaveDecision(l._id, "rejected")} className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-bold">Reject</button>
                                                </div>
                                            ) : l.status === "approved" ? (
                                                <div className="flex gap-2 items-center">
                                                    {!l.exitTime && <button onClick={() => handleGatePassAction(l._id, "exit")} className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold">Mark Exit</button>}
                                                    {l.exitTime && !l.returnConfirmed && <button onClick={() => handleGatePassAction(l._id, "return")} className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold">Confirm Return</button>}
                                                    {l.returnConfirmed && <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">Returned</span>}
                                                </div>
                                            ) : <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-rose-100 text-rose-700">{l.status}</span>}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* FEES */}
                            {activeTab === "fees" && (
                                <div className="space-y-6">
                                    <form onSubmit={handleCreateFee} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                                        <select required value={feeForm.student} onChange={e => setFeeForm({ ...feeForm, student: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                            <option value="">Select Student</option>
                                            {students.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                                        </select>
                                        <input type="number" required min="1" placeholder="Amount (₹)" value={feeForm.amount} onChange={e => setFeeForm({ ...feeForm, amount: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                        <select value={feeForm.feeType} onChange={e => setFeeForm({ ...feeForm, feeType: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                            <option value="hostel">Hostel Fee</option><option value="mess">Mess Fee</option><option value="maintenance">Maintenance</option><option value="other">Other</option>
                                        </select>
                                        <input type="date" required value={feeForm.dueDate} onChange={e => setFeeForm({ ...feeForm, dueDate: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                        <button type="submit" className="py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700">+ Create Invoice</button>
                                    </form>
                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm overflow-x-auto">
                                        {fees.length === 0 ? <p className="text-sm text-slate-500 text-center py-6">No fee records.</p> : (
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Student</th><th className="p-3">Type</th><th className="p-3">Amount</th><th className="p-3">Due Date</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {fees.map(f => (
                                                        <tr key={f._id}>
                                                            <td className="p-3 font-semibold">{f.student?.name || "Unknown"}</td>
                                                            <td className="p-3 capitalize">{f.feeType}</td>
                                                            <td className="p-3 font-bold">₹{f.amount.toLocaleString()}</td>
                                                            <td className="p-3 text-xs">{new Date(f.dueDate).toLocaleDateString()}</td>
                                                            <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase ${f.status === "paid" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{f.status}</span></td>
                                                            <td className="p-3">{f.status === "pending" ? <button onClick={() => handleMarkFeePaid(f._id)} className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold">Mark Paid</button> : <span className="text-xs text-slate-400">{f.receiptNumber || "Paid"}</span>}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* MESS REPORTS & EXPENSES */}
                            {activeTab === "mess" && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="bg-white p-5 rounded-2xl border border-slate-200"><p className="text-xs text-slate-400 uppercase font-bold">Average Mess Rating</p><h3 className="text-2xl font-extrabold text-amber-500 mt-1">{messReports.avgRating} ★</h3></div>
                                        <div className="bg-white p-5 rounded-2xl border border-slate-200"><p className="text-xs text-slate-400 uppercase font-bold">Feedback Entries</p><h3 className="text-2xl font-extrabold text-slate-900 mt-1">{messReports.feedbackCount}</h3></div>
                                        <div className="bg-white p-5 rounded-2xl border border-slate-200"><p className="text-xs text-slate-400 uppercase font-bold">Total Mess Expense</p><h3 className="text-2xl font-extrabold text-rose-600 mt-1">₹{(messReports.totalExpense || 0).toLocaleString()}</h3></div>
                                    </div>
                                    <form onSubmit={handleAddMessExpense} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row gap-3">
                                        <input type="text" required placeholder="Expense title (e.g. Monthly Groceries)" value={expenseForm.expenseTitle} onChange={e => setExpenseForm({ ...expenseForm, expenseTitle: e.target.value })} className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                        <input type="number" required min="1" placeholder="Amount (₹)" value={expenseForm.expenseAmount} onChange={e => setExpenseForm({ ...expenseForm, expenseAmount: e.target.value })} className="w-40 px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                        <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold">+ Record Expense</button>
                                    </form>
                                </div>
                            )}

                            {/* NOTICES */}
                            {activeTab === "notices" && (
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    <form onSubmit={handlePublishNotice} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                                        <h3 className="font-bold text-slate-900">📢 Publish Hostel Announcement</h3>
                                        <input type="text" required placeholder="Notice Title" value={noticeForm.title} onChange={e => setNoticeForm({ ...noticeForm, title: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                        <div className="grid grid-cols-2 gap-3">
                                            <select value={noticeForm.category} onChange={e => setNoticeForm({ ...noticeForm, category: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                                <option>General</option><option>Mess</option><option>Fee</option><option>Rules</option><option>Maintenance</option><option>Emergency</option>
                                            </select>
                                            <select value={noticeForm.priority} onChange={e => setNoticeForm({ ...noticeForm, priority: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                                <option>Normal</option><option>Important</option><option>Urgent</option>
                                            </select>
                                        </div>
                                        <textarea required rows="4" placeholder="Announcement message..." value={noticeForm.message} onChange={e => setNoticeForm({ ...noticeForm, message: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                        <button type="submit" className="w-full py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700">Publish Notice</button>
                                    </form>
                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                                        <h3 className="font-bold text-slate-900">Published Notices ({notices.length})</h3>
                                        {notices.length === 0 ? <p className="text-sm text-slate-500">No notices published.</p> : notices.map(n => (
                                            <div key={n._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                                                <div><h4 className="text-sm font-bold text-slate-900">{n.title}</h4><p className="text-xs text-slate-600 mt-0.5">{n.message}</p></div>
                                                <button onClick={() => handleDeleteNotice(n._id)} className="text-xs text-rose-600 font-bold">Delete</button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </main>
            </div>

            {/* Student Create/Edit Modal */}
            {showStudentModal && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-slate-900">{editingStudent ? "Update Student Record" : "Add New Student"}</h3>
                            <button onClick={() => setShowStudentModal(false)} className="text-slate-400">✕</button>
                        </div>
                        <form onSubmit={handleSaveStudent} className="space-y-3">
                            <input type="text" required placeholder="Full Name" value={studentForm.name} onChange={e => setStudentForm({ ...studentForm, name: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                            {!editingStudent && (
                                <>
                                    <input type="email" required placeholder="Email Address" value={studentForm.email} onChange={e => setStudentForm({ ...studentForm, email: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                    <input type="password" placeholder="Password (default: Student@123)" value={studentForm.password} onChange={e => setStudentForm({ ...studentForm, password: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                </>
                            )}
                            <div className="grid grid-cols-2 gap-3">
                                <input type="text" placeholder="Student ID" value={studentForm.studentId} onChange={e => setStudentForm({ ...studentForm, studentId: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                <input type="text" placeholder="Phone" value={studentForm.phone} onChange={e => setStudentForm({ ...studentForm, phone: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                <input type="text" placeholder="Course" value={studentForm.course} onChange={e => setStudentForm({ ...studentForm, course: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                <input type="text" placeholder="Year" value={studentForm.year} onChange={e => setStudentForm({ ...studentForm, year: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                <input type="text" placeholder="Parent Name" value={studentForm.parentName} onChange={e => setStudentForm({ ...studentForm, parentName: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                <input type="text" placeholder="Parent Phone" value={studentForm.parentPhone} onChange={e => setStudentForm({ ...studentForm, parentPhone: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                            </div>
                            <button type="submit" className="w-full py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700">
                                {editingStudent ? "Save Changes" : "Create Student"}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default WardenDashboard;
