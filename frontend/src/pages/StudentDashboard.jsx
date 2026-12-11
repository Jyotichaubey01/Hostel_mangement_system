import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { jsPDF } from "jspdf";
import { QRCodeSVG } from "qrcode.react";
import api from "../utils/api";

const BACKEND_ORIGIN = "http://localhost:5000";

function StudentDashboard() {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState("overview");
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionMessage, setActionMessage] = useState("");

    const [user, setUser] = useState(null);
    const [roomInfo, setRoomInfo] = useState({ allocated: false, room: null });
    const [attendance, setAttendance] = useState({ totalDays: 0, presentDays: 0, absentDays: 0, leaveDays: 0, attendancePercentage: 0, lowAttendanceAlert: false, records: [] });
    const [feesData, setFeesData] = useState({ totalFees: 0, paidFees: 0, pendingFees: 0, fees: [] });
    const [complaints, setComplaints] = useState([]);
    const [leaves, setLeaves] = useState([]);
    const [notices, setNotices] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [messMenu, setMessMenu] = useState([]);
    const [hostelInfo, setHostelInfo] = useState(null);
    const [faceStatus, setFaceStatus] = useState(null);
    const [visitCycles, setVisitCycles] = useState({ activeCycle: null, latestCycle: null, history: [] });

    const [showComplaintModal, setShowComplaintModal] = useState(false);
    const [showLeaveModal, setShowLeaveModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [qrTokenInput, setQrTokenInput] = useState("");
    const [complaintFile, setComplaintFile] = useState(null);
    const [complaintForm, setComplaintForm] = useState({
        title: "",
        category: "Water",
        priority: "Medium",
        roomNumber: "",
        description: ""
    });
    const [feedbackDrafts, setFeedbackDrafts] = useState({});

    const [leaveForm, setLeaveForm] = useState({
        leaveType: "Home Visit",
        fromDate: "",
        toDate: "",
        destination: "",
        reason: "",
        emergencyContact: "",
        parentContact: ""
    });

    const [messFeedbackForm, setMessFeedbackForm] = useState({ mealType: "Lunch", rating: 5, comment: "" });

    const fetchDashboardData = async () => {
        setLoading(true);
        setError("");
        try {
            const [
                profileRes,
                roomRes,
                attRes,
                feeRes,
                compRes,
                leaveRes,
                noticeRes,
                messRes,
                hostelRes,
                faceRes,
                cycleRes
            ] = await Promise.all([
                api.get("/auth/profile"),
                api.get("/rooms/my"),
                api.get("/attendance/my"),
                api.get("/fees/my"),
                api.get("/complaints/my"),
                api.get("/leaves/my"),
                api.get("/notifications"),
                api.get("/mess"),
                api.get("/hostel"),
                api.get("/face/status"),
                api.get("/visit-cycles/my")
            ]);

            if (profileRes.data?.user) {
                const u = profileRes.data.user;
                setUser(u);
                localStorage.setItem("user", JSON.stringify(u));
                setComplaintForm(f => ({ ...f, roomNumber: u.roomNumber || "" }));
                setLeaveForm(f => ({
                    ...f,
                    emergencyContact: u.emergencyContact || u.phone || "",
                    parentContact: u.parentPhone || u.emergencyContact || ""
                }));
            }
            if (roomRes.data) setRoomInfo(roomRes.data);
            if (attRes.data) setAttendance(attRes.data);
            if (feeRes.data) setFeesData(feeRes.data);
            if (compRes.data?.complaints) setComplaints(compRes.data.complaints);
            if (leaveRes.data?.leaves) setLeaves(leaveRes.data.leaves);
            if (noticeRes.data?.notifications) {
                setNotices(noticeRes.data.notifications);
                setUnreadCount(noticeRes.data.unreadCount || 0);
            }
            if (messRes.data?.menu) setMessMenu(messRes.data.menu);
            if (hostelRes.data?.hostelInfo) setHostelInfo(hostelRes.data.hostelInfo);
            if (faceRes.data) setFaceStatus(faceRes.data);
            if (cycleRes.data) setVisitCycles(cycleRes.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load student dashboard data. Please ensure the backend server and MongoDB Atlas are connected."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    const showBanner = (msg) => {
        setActionMessage(msg);
        setTimeout(() => setActionMessage(""), 4000);
    };

    const handlePhotoUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const formData = new FormData();
        formData.append("photo", file);
        setError("");
        try {
            const res = await api.post("/auth/profile-photo", formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            if (res.data?.user) {
                setUser(res.data.user);
                localStorage.setItem("user", JSON.stringify(res.data.user));
            }
            showBanner("Profile photo updated successfully!");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to upload profile photo.");
        }
    };

    const handleQuickComplaint = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        try {
            const formData = new FormData();
            Object.entries(complaintForm).forEach(([k, v]) => formData.append(k, v));
            if (complaintFile) formData.append("image", complaintFile);

            const res = await api.post("/complaints", formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            if (res.data?.complaint) {
                setComplaints(prev => [res.data.complaint, ...prev]);
            }
            setShowComplaintModal(false);
            setComplaintFile(null);
            setComplaintForm({ title: "", category: "Water", priority: "Medium", roomNumber: user?.roomNumber || "", description: "" });
            showBanner("Complaint submitted successfully to the Warden Desk.");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to submit complaint.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleComplaintFeedback = async (complaintId) => {
        const draft = feedbackDrafts[complaintId] || { rating: 5, comment: "" };
        try {
            const res = await api.put(`/complaints/${complaintId}/feedback`, draft);
            if (res.data?.complaint) {
                setComplaints(prev => prev.map(c => c._id === complaintId ? res.data.complaint : c));
            }
            showBanner("Feedback submitted. Thank you!");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to submit feedback.");
        }
    };

    const handleQuickLeave = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        try {
            const res = await api.post("/leaves", leaveForm);
            if (res.data?.leave) {
                setLeaves(prev => [res.data.leave, ...prev]);
            }
            setShowLeaveModal(false);
            setLeaveForm({
                leaveType: "Home Visit",
                fromDate: "",
                toDate: "",
                destination: "",
                reason: "",
                emergencyContact: user?.emergencyContact || user?.phone || "",
                parentContact: user?.parentPhone || ""
            });
            showBanner("Leave application submitted for Warden approval.");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to submit leave application.");
        } finally {
            setSubmitting(false);
        }
    };

    const handlePayFee = async (feeId) => {
        setError("");
        try {
            await api.put(`/fees/${feeId}/pay`, {});
            showBanner("Fee payment recorded successfully!");
            const feeRes = await api.get("/fees/my");
            if (feeRes.data) setFeesData(feeRes.data);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to process fee payment.");
        }
    };

    const downloadReceiptPDF = (fee) => {
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.text("HostelHub - Official Fee Receipt", 20, 22);
        doc.setFontSize(11);
        doc.text(`Receipt No: ${fee.receiptNumber || "N/A"}`, 20, 38);
        doc.text(`Transaction ID: ${fee.transactionId || "N/A"}`, 20, 46);
        doc.text(`Student Name: ${user?.name || ""}`, 20, 56);
        doc.text(`Student ID: ${user?.studentId || ""}`, 20, 64);
        doc.text(`Room / Block: ${user?.roomNumber || "N/A"} (${user?.block || "-"})`, 20, 72);
        doc.text(`Fee Type: ${String(fee.feeType || "").toUpperCase()}`, 20, 82);
        doc.text(`Amount Paid: INR ${fee.amount}`, 20, 90);
        doc.text(`Payment Date: ${fee.paymentDate ? new Date(fee.paymentDate).toLocaleDateString() : "-"}`, 20, 98);
        doc.text(`Status: ${String(fee.status).toUpperCase()}`, 20, 106);
        doc.save(`Receipt-${fee.receiptNumber || fee._id}.pdf`);
    };

    const handleQrCheckIn = async (e) => {
        e.preventDefault();
        setError("");
        try {
            await api.post("/attendance/qr-checkin", { qrToken: qrTokenInput.trim() });
            setQrTokenInput("");
            showBanner("QR Attendance recorded!");
            const attRes = await api.get("/attendance/my");
            if (attRes.data) setAttendance(attRes.data);
        } catch (err) {
            setError(err.response?.data?.message || "QR check-in failed.");
        }
    };

    const handleMarkNotificationRead = async (id) => {
        try {
            await api.put(`/notifications/${id}/read`);
            setNotices(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
            setUnreadCount(c => Math.max(0, c - 1));
        } catch (err) {
            console.error(err);
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await api.put("/notifications/read-all");
            setNotices(prev => prev.map(n => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch (err) {
            console.error(err);
        }
    };

    const handleMessFeedback = async (e) => {
        e.preventDefault();
        setError("");
        try {
            await api.post("/mess/feedback", messFeedbackForm);
            setMessFeedbackForm({ mealType: "Lunch", rating: 5, comment: "" });
            showBanner("Mess feedback submitted. Thank you!");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to submit mess feedback.");
        }
    };

    const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const todayName = daysOfWeek[new Date().getDay()];
    const todayMenu = messMenu.find(m => m.day === todayName) || messMenu[0] || null;

    const downloadVisitQR = (cycleId) => {
        const svg = document.getElementById(`visit-qr-${cycleId}`);
        if (!svg) return;
        const xml = new XMLSerializer().serializeToString(svg);
        const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `HostelVisitQR-${cycleId}.svg`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const navTabs = [
        { id: "overview", label: "Dashboard Overview", icon: "📊" },
        { id: "visitQr", label: "My Hostel Visit QR", icon: "🔳" },
        { id: "room", label: "Room & History", icon: "🛏️" },
        { id: "attendance", label: "Attendance & QR", icon: "📅" },
        { id: "fees", label: "Fees & Receipts", icon: "💳", badge: feesData.fees?.filter(f => f.status === "pending").length || 0 },
        { id: "complaints", label: "Complaints", icon: "🛠️", badge: complaints.filter(c => c.status !== "resolved").length },
        { id: "leaves", label: "Leaves & Gate Pass", icon: "📝", badge: leaves.filter(l => l.status === "pending").length },
        { id: "mess", label: "Mess & Feedback", icon: "🍽️" },
        { id: "notifications", label: "Notifications", icon: "🔔", badge: unreadCount },
        { id: "profile", label: "My Profile", icon: "👤" }
    ];

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
            {/* Sidebar */}
            <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transition-transform transform ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 md:static`}>
                <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-lg">🎓</div>
                        <div>
                            <h2 className="font-bold text-sm tracking-wide">HostelHub</h2>
                            <p className="text-[10px] text-blue-400 font-semibold uppercase tracking-wider">Student Portal</p>
                        </div>
                    </div>
                    <button onClick={() => setSidebarOpen(false)} className="md:hidden text-slate-400 text-lg">✕</button>
                </div>

                <div className="p-4 border-b border-slate-800 bg-slate-800/40">
                    <div className="flex items-center gap-3">
                        {user?.profilePhoto ? (
                            <img src={`${BACKEND_ORIGIN}${user.profilePhoto}`} alt="Profile" className="w-10 h-10 rounded-full object-cover border border-blue-400" />
                        ) : (
                            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-base">
                                {user?.name ? user.name.charAt(0).toUpperCase() : "S"}
                            </div>
                        )}
                        <div className="overflow-hidden">
                            <h4 className="text-xs font-bold text-white truncate">{user?.name || "Loading..."}</h4>
                            <p className="text-[10px] text-slate-400 truncate">{user?.studentId || user?.email || "Resident Student"}</p>
                        </div>
                    </div>
                </div>

                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    {navTabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => { setActiveTab(tab.id); setSidebarOpen(false); }}
                            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                                activeTab === tab.id ? "bg-blue-600 text-white shadow-md shadow-blue-600/20" : "text-slate-400 hover:bg-slate-800 hover:text-white"
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <span className="text-base">{tab.icon}</span>
                                <span>{tab.label}</span>
                            </div>
                            {tab.badge > 0 && (
                                <span className="bg-rose-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">{tab.badge}</span>
                            )}
                        </button>
                    ))}
                </nav>

                <div className="p-4 border-t border-slate-800 space-y-2">
                    <Link to="/student/id-card" className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition flex items-center justify-center gap-2">
                        <span>🪪</span> Digital ID Card
                    </Link>
                    <button onClick={handleLogout} className="w-full py-2.5 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold transition flex items-center justify-center gap-2">
                        <span>🚪</span> Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Area */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 rounded-lg bg-slate-100 text-slate-700">☰</button>
                        <h1 className="text-lg font-bold text-slate-900">{navTabs.find(t => t.id === activeTab)?.label}</h1>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-3">
                        <Link to="/student/face-attendance" className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition">
                            📷 Face Scan
                        </Link>
                        <button onClick={() => setShowComplaintModal(true)} className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-lg text-xs font-bold transition">
                            + Report Issue
                        </button>
                        <button onClick={() => setShowLeaveModal(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition">
                            + Apply Leave
                        </button>
                    </div>
                </header>

                <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
                    {error && (
                        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm font-medium flex items-center justify-between">
                            <span>⚠️ {error}</span>
                            <button onClick={fetchDashboardData} className="text-xs font-bold underline ml-4">Retry</button>
                        </div>
                    )}

                    {actionMessage && (
                        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm font-semibold">
                            ✅ {actionMessage}
                        </div>
                    )}

                    {attendance.lowAttendanceAlert && (
                        <div className="p-4 bg-amber-50 border border-amber-300 text-amber-800 rounded-xl text-sm font-semibold">
                            ⚠️ Low Attendance Alert: Your attendance is {attendance.attendancePercentage}% (below 75%).
                        </div>
                    )}

                    {loading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {[1, 2, 3, 4].map(i => (
                                <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 p-5 animate-pulse">
                                    <div className="h-3 w-24 bg-slate-200 rounded mb-3" />
                                    <div className="h-7 w-16 bg-slate-200 rounded" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <>
                            {/* MY HOSTEL VISIT QR TAB */}
                            {activeTab === "visitQr" && (
                                <div className="space-y-6">
                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                                        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                            <h3 className="font-bold text-slate-900">🔳 My Hostel Visit QR</h3>
                                            <Link to="/student/face-attendance" className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold">📷 Face Scan Entry / Exit</Link>
                                        </div>
                                        {!visitCycles.latestCycle ? (
                                            <p className="text-sm text-slate-500 py-8 text-center">No hostel visit QR cycles yet. A unique QR is generated automatically when you exit via Face Attendance.</p>
                                        ) : (
                                            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 p-5 rounded-2xl bg-slate-50 border border-slate-200">
                                                <div className="space-y-2">
                                                    <p className="text-xs font-bold text-slate-400 uppercase">Current / Latest Cycle</p>
                                                    <h4 className="text-xl font-black text-slate-900">{visitCycles.latestCycle.cycleId}</h4>
                                                    <p className="text-xs text-slate-600"><strong>Exit:</strong> {new Date(visitCycles.latestCycle.exitTime).toLocaleString()}</p>
                                                    <p className="text-xs text-slate-600"><strong>Return:</strong> {visitCycles.latestCycle.entryTime ? new Date(visitCycles.latestCycle.entryTime).toLocaleString() : "Waiting for Return"}</p>
                                                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${visitCycles.latestCycle.status === "COMPLETED" ? "bg-emerald-100 text-emerald-700" : visitCycles.latestCycle.status === "OVERDUE" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}`}>
                                                        {visitCycles.latestCycle.status === "COMPLETED" ? "Completed" : visitCycles.latestCycle.status === "OVERDUE" ? "Overdue" : "Waiting for Return"}
                                                    </span>
                                                    <div className="flex gap-2 pt-2">
                                                        <button onClick={() => downloadVisitQR(visitCycles.latestCycle.cycleId)} className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold">⬇ Download QR</button>
                                                        <button onClick={() => window.print()} className="px-3 py-1.5 bg-white border border-slate-300 text-slate-800 rounded-lg text-xs font-bold">🖨️ Print QR</button>
                                                    </div>
                                                </div>
                                                <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
                                                    <QRCodeSVG id={`visit-qr-${visitCycles.latestCycle.cycleId}`} value={visitCycles.latestCycle.qrPayload} size={140} />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                                        <h3 className="font-bold text-slate-900 mb-3">📜 Previous QR Cycle History</h3>
                                        {visitCycles.history.length === 0 ? <p className="text-sm text-slate-500">No previous visit cycles.</p> : (
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-xs">
                                                    <thead className="bg-slate-50 uppercase text-slate-500"><tr><th className="p-3">Cycle ID</th><th className="p-3">Exit Time</th><th className="p-3">Return Time</th><th className="p-3">Status</th></tr></thead>
                                                    <tbody className="divide-y divide-slate-100">
                                                        {visitCycles.history.map(c => (
                                                            <tr key={c._id}>
                                                                <td className="p-3 font-bold text-slate-900">{c.cycleId}</td>
                                                                <td className="p-3">{new Date(c.exitTime).toLocaleString()}</td>
                                                                <td className="p-3">{c.entryTime ? new Date(c.entryTime).toLocaleString() : "-"}</td>
                                                                <td className="p-3"><span className={`px-2 py-0.5 rounded-full font-bold ${c.status === "COMPLETED" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{c.status === "COMPLETED" ? "Completed" : c.status}</span></td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* OVERVIEW TAB */}
                            {activeTab === "overview" && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                                            <p className="text-xs font-bold text-slate-400 uppercase">Room Allocation</p>
                                            <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
                                                {roomInfo.allocated && roomInfo.room ? `Room ${roomInfo.room.roomNumber}` : (user?.roomNumber ? `Room ${user.roomNumber}` : "Not Allocated")}
                                            </h3>
                                            <p className="text-xs text-blue-600 font-semibold mt-1">
                                                {roomInfo.room ? `${roomInfo.room.block} • Floor ${roomInfo.room.floor}` : (user?.block || "Request a room")}
                                            </p>
                                        </div>

                                        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                                            <p className="text-xs font-bold text-slate-400 uppercase">Attendance</p>
                                            <h3 className={`text-2xl font-extrabold mt-1 ${attendance.lowAttendanceAlert ? "text-rose-600" : "text-emerald-600"}`}>
                                                {attendance.totalDays > 0 ? `${attendance.attendancePercentage}%` : "No Records"}
                                            </h3>
                                            <p className="text-xs text-slate-500 mt-1">{attendance.presentDays} present / {attendance.totalDays} days</p>
                                        </div>

                                        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                                            <p className="text-xs font-bold text-slate-400 uppercase">Fee Balance</p>
                                            <h3 className={`text-2xl font-extrabold mt-1 ${feesData.pendingFees > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                                                ₹{(feesData.pendingFees || 0).toLocaleString()}
                                            </h3>
                                            <p className="text-xs text-slate-500 mt-1">Paid: ₹{(feesData.paidFees || 0).toLocaleString()}</p>
                                        </div>

                                        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                                            <p className="text-xs font-bold text-slate-400 uppercase">Active Complaints</p>
                                            <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{complaints.filter(c => c.status !== "resolved").length}</h3>
                                            <p className="text-xs text-slate-500 mt-1">{complaints.length} total submitted</p>
                                        </div>
                                    </div>

                                    {/* Smart Face Entry/Exit Summary Card */}
                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <h3 className="font-bold text-slate-900">🤖 AI Face Attendance & Hostel Status</h3>
                                                <p className="text-xs text-slate-500">
                                                    Face Profile: <strong>{faceStatus?.registrationStatus || "NOT_REGISTERED"}</strong> •
                                                    Current Status: <strong className={faceStatus?.hostelStatus?.currentStatus === "OUTSIDE" ? "text-amber-600" : "text-emerald-600"}>{faceStatus?.hostelStatus?.currentStatus || "INSIDE"}</strong>
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                <Link to="/student/face-register" className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold">
                                                    {faceStatus?.registrationStatus === "REGISTERED" ? "Manage Face" : "Register Face"}
                                                </Link>
                                                <Link to="/student/face-attendance" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold">
                                                    📷 Face Scan Attendance
                                                </Link>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                            <div className="p-3 bg-slate-50 rounded-xl"><span className="text-slate-400 block">Last Entry Time</span><strong>{faceStatus?.hostelStatus?.lastEntryTime ? new Date(faceStatus.hostelStatus.lastEntryTime).toLocaleString() : "No entry recorded"}</strong></div>
                                            <div className="p-3 bg-slate-50 rounded-xl"><span className="text-slate-400 block">Last Exit Time</span><strong>{faceStatus?.hostelStatus?.lastExitTime ? new Date(faceStatus.hostelStatus.lastExitTime).toLocaleString() : "No exit recorded"}</strong></div>
                                            <div className="p-3 bg-slate-50 rounded-xl"><span className="text-slate-400 block">Today's Timeline Events</span><strong>{faceStatus?.todayTimeline?.length || 0} events today</strong></div>
                                        </div>
                                        {faceStatus?.history?.filter(h => h.verificationStatus === "FAILED").length > 0 && (
                                            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                                                <strong>Recent Verification Failure:</strong> {faceStatus.history.find(h => h.verificationStatus === "FAILED")?.failureReason}
                                            </div>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                                            <div className="flex items-center justify-between mb-4">
                                                <h3 className="font-bold text-slate-900">📢 Recent Announcements</h3>
                                                <button onClick={() => setActiveTab("notifications")} className="text-xs font-bold text-blue-600 hover:underline">View All ({unreadCount} unread)</button>
                                            </div>
                                            {notices.length === 0 ? (
                                                <p className="text-sm text-slate-500 py-6 text-center">No notices published yet.</p>
                                            ) : (
                                                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                                                    {notices.slice(0, 5).map(n => (
                                                        <div key={n._id} className={`p-3.5 rounded-xl border ${n.isRead ? "bg-slate-50 border-slate-200" : "bg-blue-50/60 border-blue-200"}`}>
                                                            <div className="flex items-center justify-between gap-2 mb-1">
                                                                <h4 className="text-sm font-bold text-slate-900">{n.title}</h4>
                                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                                    n.priority === "Urgent" ? "bg-rose-100 text-rose-700" :
                                                                    n.priority === "Important" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
                                                                }`}>{n.priority || "Normal"}</span>
                                                            </div>
                                                            <p className="text-xs text-slate-600">{n.message}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                                            <div className="flex items-center justify-between mb-4">
                                                <h3 className="font-bold text-slate-900">🍽️ Today's Mess Menu ({todayName})</h3>
                                                <button onClick={() => setActiveTab("mess")} className="text-xs font-bold text-blue-600 hover:underline">Full Week & Feedback →</button>
                                            </div>
                                            {!todayMenu ? (
                                                <p className="text-sm text-slate-500 py-6 text-center">Mess menu is not available.</p>
                                            ) : (
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-100"><p className="text-[11px] font-bold text-amber-800 uppercase">Breakfast</p><p className="text-xs text-slate-700 mt-1">{todayMenu.breakfast}</p></div>
                                                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100"><p className="text-[11px] font-bold text-emerald-800 uppercase">Lunch</p><p className="text-xs text-slate-700 mt-1">{todayMenu.lunch}</p></div>
                                                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-100"><p className="text-[11px] font-bold text-blue-800 uppercase">Snacks</p><p className="text-xs text-slate-700 mt-1">{todayMenu.snacks}</p></div>
                                                    <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100"><p className="text-[11px] font-bold text-indigo-800 uppercase">Dinner</p><p className="text-xs text-slate-700 mt-1">{todayMenu.dinner}</p></div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ROOM TAB */}
                            {activeTab === "room" && (
                                <div className="space-y-6">
                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                                        <div className="flex items-center justify-between">
                                            <h3 className="font-bold text-slate-900">🛏️ My Room Allocation</h3>
                                            <Link to="/student/room" className="text-xs font-bold text-blue-600 hover:underline">Request Transfer / Room →</Link>
                                        </div>
                                        {!roomInfo.allocated || !roomInfo.room ? (
                                            <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200">
                                                <p className="text-sm font-semibold text-slate-700">No room has been allocated to your account yet.</p>
                                                <Link to="/student/room" className="inline-block mt-3 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold">Request Room Allocation</Link>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div className="grid grid-cols-2 gap-3 text-sm">
                                                    <div className="p-3 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Room Number</span><strong>{roomInfo.room.roomNumber}</strong></div>
                                                    <div className="p-3 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Block & Floor</span><strong>{roomInfo.room.block} (Floor {roomInfo.room.floor})</strong></div>
                                                    <div className="p-3 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Type</span><strong className="capitalize">{roomInfo.room.type}</strong></div>
                                                    <div className="p-3 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Occupancy</span><strong>{roomInfo.room.occupants?.length || 0} / {roomInfo.room.capacity} Beds</strong></div>
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold text-slate-500 uppercase mb-2">Roommates</p>
                                                    <div className="space-y-2">
                                                        {(roomInfo.room.occupants || []).map(occ => (
                                                            <div key={occ._id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                                                                <div><p className="text-sm font-bold text-slate-900">{occ.name}</p><p className="text-xs text-slate-500">{occ.department} • {occ.studentId}</p></div>
                                                                <span className="text-xs text-slate-500">{occ.phone || "-"}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {user?.roomHistory?.length > 0 && (
                                        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                                            <h3 className="font-bold text-slate-900 mb-3">📜 Room Allocation History</h3>
                                            <div className="space-y-2">
                                                {user.roomHistory.map((h, i) => (
                                                    <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between text-xs">
                                                        <span><strong>Room {h.roomNumber}</strong> ({h.block})</span>
                                                        <span className="text-slate-500">Allocated: {new Date(h.allocatedAt).toLocaleDateString()} {h.vacatedAt ? `• Vacated: ${new Date(h.vacatedAt).toLocaleDateString()}` : "• Current"}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ATTENDANCE TAB */}
                            {activeTab === "attendance" && (
                                <div className="space-y-6">
                                    <form onSubmit={handleQrCheckIn} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
                                        <div>
                                            <h3 className="font-bold text-slate-900">📱 QR Attendance Self Check-In</h3>
                                            <p className="text-xs text-slate-500">Enter today's Warden QR code token (e.g. HOSTELHUB-ATT-YYYY-MM-DD)</p>
                                        </div>
                                        <div className="flex gap-2 w-full sm:w-auto">
                                            <input type="text" required placeholder="Enter today's QR token" value={qrTokenInput} onChange={e => setQrTokenInput(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-xl text-sm flex-1" />
                                            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700">Check In</button>
                                        </div>
                                    </form>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                            <div className="p-4 bg-slate-50 rounded-xl"><p className="text-xs text-slate-500">Attendance %</p><p className="text-2xl font-bold text-blue-600">{attendance.totalDays > 0 ? `${attendance.attendancePercentage}%` : "0%"}</p></div>
                                            <div className="p-4 bg-emerald-50 rounded-xl"><p className="text-xs text-emerald-700">Present Days</p><p className="text-2xl font-bold text-emerald-700">{attendance.presentDays}</p></div>
                                            <div className="p-4 bg-rose-50 rounded-xl"><p className="text-xs text-rose-700">Absent Days</p><p className="text-2xl font-bold text-rose-700">{attendance.absentDays}</p></div>
                                            <div className="p-4 bg-amber-50 rounded-xl"><p className="text-xs text-amber-700">On Leave</p><p className="text-2xl font-bold text-amber-700">{attendance.leaveDays}</p></div>
                                        </div>
                                        {attendance.records?.length === 0 ? (
                                            <p className="text-sm text-slate-500 py-8 text-center">No attendance records marked yet.</p>
                                        ) : (
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-sm">
                                                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                                        <tr><th className="p-3">Date</th><th className="p-3">Status</th><th className="p-3">Check-In</th><th className="p-3">Remarks</th></tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100">
                                                        {attendance.records.map(r => (
                                                            <tr key={r._id}>
                                                                <td className="p-3">{new Date(r.date).toLocaleDateString()}</td>
                                                                <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs font-bold ${r.status === "Present" ? "bg-emerald-100 text-emerald-700" : r.status === "Absent" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}`}>{r.status}</span></td>
                                                                <td className="p-3 text-slate-500">{r.checkInTime || "-"}</td>
                                                                <td className="p-3 text-slate-500">{r.remarks || "-"}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* FEES TAB */}
                            {activeTab === "fees" && (
                                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="p-4 bg-slate-50 rounded-xl"><p className="text-xs text-slate-500">Total Billed</p><p className="text-2xl font-bold text-slate-900">₹{(feesData.totalFees || 0).toLocaleString()}</p></div>
                                        <div className="p-4 bg-emerald-50 rounded-xl"><p className="text-xs text-emerald-700">Total Paid</p><p className="text-2xl font-bold text-emerald-700">₹{(feesData.paidFees || 0).toLocaleString()}</p></div>
                                        <div className="p-4 bg-amber-50 rounded-xl"><p className="text-xs text-amber-700">Pending Dues</p><p className="text-2xl font-bold text-amber-700">₹{(feesData.pendingFees || 0).toLocaleString()}</p></div>
                                    </div>
                                    {feesData.fees?.length === 0 ? (
                                        <p className="text-sm text-slate-500 py-8 text-center">No fee invoices found for your account.</p>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm">
                                                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                                    <tr><th className="p-3">Fee Type</th><th className="p-3">Amount</th><th className="p-3">Due Date</th><th className="p-3">Status</th><th className="p-3">Action / Receipt</th></tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {feesData.fees.map(f => (
                                                        <tr key={f._id}>
                                                            <td className="p-3 capitalize font-semibold">{f.feeType}</td>
                                                            <td className="p-3 font-bold">₹{f.amount.toLocaleString()}</td>
                                                            <td className="p-3 text-slate-500">{new Date(f.dueDate).toLocaleDateString()}</td>
                                                            <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase ${f.status === "paid" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{f.status}</span></td>
                                                            <td className="p-3 flex gap-2 items-center">
                                                                {f.status === "pending" ? (
                                                                    <button onClick={() => handlePayFee(f._id)} className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700">Record Payment</button>
                                                                ) : (
                                                                    <button onClick={() => downloadReceiptPDF(f)} className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold hover:bg-emerald-100">
                                                                        ⬇ PDF Receipt
                                                                    </button>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* COMPLAINTS TAB */}
                            {activeTab === "complaints" && (
                                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h3 className="font-bold text-slate-900">🛠️ My Complaints</h3>
                                        <button onClick={() => setShowComplaintModal(true)} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold">+ New Complaint</button>
                                    </div>
                                    {complaints.length === 0 ? (
                                        <p className="text-sm text-slate-500 py-8 text-center">You have not submitted any complaints.</p>
                                    ) : (
                                        <div className="space-y-4">
                                            {complaints.map(c => (
                                                <div key={c._id} className="p-4 rounded-xl border border-slate-200 space-y-2">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700">{c.trackingId || "CMP"}</span>
                                                            <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">{c.category}</span>
                                                            <span className="text-xs text-slate-400">Priority: {c.priority}</span>
                                                        </div>
                                                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                                                            c.status === "resolved" ? "bg-emerald-100 text-emerald-700" :
                                                            c.status === "in-progress" ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"
                                                        }`}>{c.status}</span>
                                                    </div>
                                                    <h4 className="font-bold text-slate-900">{c.title}</h4>
                                                    <p className="text-xs text-slate-600">{c.description}</p>
                                                    {c.imageUrl && (
                                                        <img src={`${BACKEND_ORIGIN}${c.imageUrl}`} alt="Complaint attachment" className="h-28 rounded-lg object-cover border border-slate-200" />
                                                    )}
                                                    {c.adminResponse && (
                                                        <p className="text-xs text-blue-700 bg-blue-50 px-2.5 py-1.5 rounded-lg">Warden Response: {c.adminResponse}</p>
                                                    )}
                                                    {c.status === "resolved" && !c.studentFeedback?.rating && (
                                                        <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2 items-center">
                                                            <select
                                                                value={feedbackDrafts[c._id]?.rating || 5}
                                                                onChange={e => setFeedbackDrafts({ ...feedbackDrafts, [c._id]: { ...(feedbackDrafts[c._id] || {}), rating: Number(e.target.value) } })}
                                                                className="px-2 py-1 border border-slate-200 rounded-lg text-xs"
                                                            >
                                                                <option value={5}>5 ★</option><option value={4}>4 ★</option><option value={3}>3 ★</option><option value={2}>2 ★</option><option value={1}>1 ★</option>
                                                            </select>
                                                            <input
                                                                type="text"
                                                                placeholder="Resolution feedback..."
                                                                value={feedbackDrafts[c._id]?.comment || ""}
                                                                onChange={e => setFeedbackDrafts({ ...feedbackDrafts, [c._id]: { ...(feedbackDrafts[c._id] || { rating: 5 }), comment: e.target.value } })}
                                                                className="flex-1 px-2.5 py-1 border border-slate-200 rounded-lg text-xs"
                                                            />
                                                            <button onClick={() => handleComplaintFeedback(c._id)} className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-bold">Submit Feedback</button>
                                                        </div>
                                                    )}
                                                    {c.studentFeedback?.rating && (
                                                        <p className="text-xs text-emerald-700 font-semibold">Your Feedback: {c.studentFeedback.rating}★ {c.studentFeedback.comment ? `— "${c.studentFeedback.comment}"` : ""}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* LEAVES & GATE PASS TAB */}
                            {activeTab === "leaves" && (
                                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h3 className="font-bold text-slate-900">📝 Leave Applications & Digital Gate Passes</h3>
                                        <button onClick={() => setShowLeaveModal(true)} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold">+ Apply Leave</button>
                                    </div>
                                    {leaves.length === 0 ? (
                                        <p className="text-sm text-slate-500 py-8 text-center">No leave applications submitted yet.</p>
                                    ) : (
                                        <div className="space-y-3">
                                            {leaves.map(l => (
                                                <div key={l._id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                    <div>
                                                        <h4 className="font-bold text-slate-900">{l.leaveType} — {l.destination}</h4>
                                                        <p className="text-xs text-slate-500 mt-0.5">{new Date(l.fromDate).toLocaleDateString()} to {new Date(l.toDate).toLocaleDateString()}</p>
                                                        <p className="text-xs text-slate-600 mt-1">{l.reason}</p>
                                                        {l.gatePassId && (
                                                            <p className="text-xs font-bold text-blue-700 mt-1">Gate Pass ID: {l.gatePassId} {l.returnConfirmed ? "• Returned" : l.exitTime ? "• Checked Out" : "• Ready"}</p>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        {l.status === "approved" && l.gatePassId && (
                                                            <div className="p-2 bg-white border border-slate-200 rounded-lg">
                                                                <QRCodeSVG value={JSON.stringify({ gatePassId: l.gatePassId, student: user?.studentId, destination: l.destination })} size={56} />
                                                            </div>
                                                        )}
                                                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                                                            l.status === "approved" ? "bg-emerald-100 text-emerald-700" :
                                                            l.status === "rejected" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"
                                                        }`}>{l.status}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* MESS & FEEDBACK TAB */}
                            {activeTab === "mess" && (
                                <div className="space-y-6">
                                    <form onSubmit={handleMessFeedback} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                                        <h3 className="font-bold text-slate-900">⭐ Submit Mess Feedback</h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            <select value={messFeedbackForm.mealType} onChange={e => setMessFeedbackForm({ ...messFeedbackForm, mealType: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                                <option>Breakfast</option><option>Lunch</option><option>Snacks</option><option>Dinner</option><option>General</option>
                                            </select>
                                            <select value={messFeedbackForm.rating} onChange={e => setMessFeedbackForm({ ...messFeedbackForm, rating: Number(e.target.value) })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                                <option value={5}>5 ★ Excellent</option><option value={4}>4 ★ Good</option><option value={3}>3 ★ Average</option><option value={2}>2 ★ Poor</option><option value={1}>1 ★ Very Poor</option>
                                            </select>
                                            <input type="text" placeholder="Comments on food quality..." value={messFeedbackForm.comment} onChange={e => setMessFeedbackForm({ ...messFeedbackForm, comment: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                        </div>
                                        <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700">Submit Feedback</button>
                                    </form>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                                        <h3 className="font-bold text-slate-900 mb-4">🍽️ Weekly Mess Menu</h3>
                                        {hostelInfo && <p className="text-xs text-slate-500 mb-3">{hostelInfo.messTimings}</p>}
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-xs">
                                                <thead className="bg-slate-50 text-slate-500 uppercase">
                                                    <tr><th className="p-3">Day</th><th className="p-3">Breakfast</th><th className="p-3">Lunch</th><th className="p-3">Snacks</th><th className="p-3">Dinner</th></tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {messMenu.map(m => (
                                                        <tr key={m._id || m.day} className={m.day === todayName ? "bg-blue-50/50 font-semibold" : ""}>
                                                            <td className="p-3 font-bold">{m.day}</td>
                                                            <td className="p-3">{m.breakfast}</td>
                                                            <td className="p-3">{m.lunch}</td>
                                                            <td className="p-3">{m.snacks}</td>
                                                            <td className="p-3">{m.dinner}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* NOTIFICATIONS TAB */}
                            {activeTab === "notifications" && (
                                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                                    <div className="flex items-center justify-between">
                                        <h3 className="font-bold text-slate-900">🔔 Notification Center ({unreadCount} unread)</h3>
                                        {unreadCount > 0 && (
                                            <button onClick={handleMarkAllRead} className="text-xs font-bold text-blue-600 hover:underline">Mark All as Read</button>
                                        )}
                                    </div>
                                    {notices.length === 0 ? (
                                        <p className="text-sm text-slate-500 py-8 text-center">No notifications yet.</p>
                                    ) : (
                                        <div className="space-y-3">
                                            {notices.map(n => (
                                                <div key={n._id} className={`p-4 rounded-xl border flex items-start justify-between gap-3 ${n.isRead ? "bg-slate-50 border-slate-200" : "bg-blue-50 border-blue-200"}`}>
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 uppercase">{n.category}</span>
                                                            <h4 className="text-sm font-bold text-slate-900">{n.title}</h4>
                                                        </div>
                                                        <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                                                    </div>
                                                    {!n.isRead && (
                                                        <button onClick={() => handleMarkNotificationRead(n._id)} className="text-xs font-bold text-blue-600 shrink-0">Mark Read</button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* PROFILE TAB */}
                            {activeTab === "profile" && (
                                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="flex items-center gap-4">
                                            {user?.profilePhoto ? (
                                                <img src={`${BACKEND_ORIGIN}${user.profilePhoto}`} alt="Profile" className="w-16 h-16 rounded-full object-cover border-2 border-blue-500" />
                                            ) : (
                                                <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-2xl">
                                                    {user?.name?.charAt(0).toUpperCase() || "S"}
                                                </div>
                                            )}
                                            <div>
                                                <h3 className="font-bold text-slate-900 text-lg">{user?.name}</h3>
                                                <label className="inline-block mt-1 px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-bold cursor-pointer">
                                                    📷 Upload Photo
                                                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoUpload} className="hidden" />
                                                </label>
                                            </div>
                                        </div>
                                        <div className="flex gap-3">
                                            <Link to="/student/change-password" className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-2 rounded-lg">Change Password</Link>
                                            <Link to="/student/profile" className="text-xs font-bold text-white bg-blue-600 px-3 py-2 rounded-lg">Edit Details</Link>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                                        <div className="p-4 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Student ID</span><strong>{user?.studentId || "N/A"}</strong></div>
                                        <div className="p-4 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Email</span><strong>{user?.email}</strong></div>
                                        <div className="p-4 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Course & Dept</span><strong>{user?.course} — {user?.department}</strong></div>
                                        <div className="p-4 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Year</span><strong>{user?.year || "N/A"}</strong></div>
                                        <div className="p-4 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Phone</span><strong>{user?.phone || "N/A"}</strong></div>
                                        <div className="p-4 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Blood Group</span><strong>{user?.bloodGroup || "N/A"}</strong></div>
                                        <div className="p-4 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Parent/Guardian</span><strong>{user?.parentName || "N/A"} ({user?.parentPhone || "-"})</strong></div>
                                        <div className="p-4 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Emergency Contact</span><strong>{user?.emergencyContact || "N/A"}</strong></div>
                                        <div className="p-4 bg-slate-50 rounded-xl"><span className="text-xs text-slate-400 block">Room / Block</span><strong>{user?.roomNumber ? `Room ${user.roomNumber} (${user.block})` : "Unassigned"}</strong></div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </main>
            </div>

            {/* Complaint Modal */}
            {showComplaintModal && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-slate-900">Submit Hostel Complaint</h3>
                            <button onClick={() => setShowComplaintModal(false)} className="text-slate-400">✕</button>
                        </div>
                        <form onSubmit={handleQuickComplaint} className="space-y-3">
                            <input type="text" required placeholder="Issue title" value={complaintForm.title} onChange={e => setComplaintForm({ ...complaintForm, title: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
                            <div className="grid grid-cols-2 gap-3">
                                <select value={complaintForm.category} onChange={e => setComplaintForm({ ...complaintForm, category: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                    <option>Water</option><option>Electricity</option><option>Cleaning</option><option>Food Quality</option><option>Room Maintenance</option><option>Internet</option><option>Other</option>
                                </select>
                                <select value={complaintForm.priority} onChange={e => setComplaintForm({ ...complaintForm, priority: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                    <option>Low</option><option>Medium</option><option>High</option><option>Urgent</option>
                                </select>
                            </div>
                            <textarea required rows="3" placeholder="Describe the issue..." value={complaintForm.description} onChange={e => setComplaintForm({ ...complaintForm, description: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
                            <div>
                                <label className="text-xs text-slate-500 block mb-1">Attach Image (Optional, JPG/PNG, max 3MB)</label>
                                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setComplaintFile(e.target.files?.[0] || null)} className="text-xs" />
                            </div>
                            <button type="submit" disabled={submitting} className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 disabled:opacity-50">
                                {submitting ? "Submitting..." : "Submit Complaint"}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Leave Modal */}
            {showLeaveModal && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-bold text-slate-900">Apply for Hostel Leave</h3>
                            <button onClick={() => setShowLeaveModal(false)} className="text-slate-400">✕</button>
                        </div>
                        <form onSubmit={handleQuickLeave} className="space-y-3">
                            <select value={leaveForm.leaveType} onChange={e => setLeaveForm({ ...leaveForm, leaveType: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm">
                                <option>Home Visit</option><option>Medical Leave</option><option>Academic / Seminar</option><option>Personal</option><option>Emergency</option>
                            </select>
                            <div className="grid grid-cols-2 gap-3">
                                <input type="date" required value={leaveForm.fromDate} onChange={e => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                                <input type="date" required value={leaveForm.toDate} onChange={e => setLeaveForm({ ...leaveForm, toDate: e.target.value })} className="px-3 py-2 border border-slate-200 rounded-xl text-sm" />
                            </div>
                            <input type="text" required placeholder="Destination" value={leaveForm.destination} onChange={e => setLeaveForm({ ...leaveForm, destination: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
                            <input type="text" required placeholder="Parent/Guardian Contact" value={leaveForm.parentContact} onChange={e => setLeaveForm({ ...leaveForm, parentContact: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
                            <input type="text" required placeholder="Emergency Contact" value={leaveForm.emergencyContact} onChange={e => setLeaveForm({ ...leaveForm, emergencyContact: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
                            <textarea required rows="2" placeholder="Reason for leave..." value={leaveForm.reason} onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })} className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm" />
                            <button type="submit" disabled={submitting} className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 disabled:opacity-50">
                                {submitting ? "Submitting..." : "Submit Leave Request"}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default StudentDashboard;
