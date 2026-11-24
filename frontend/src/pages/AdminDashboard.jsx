import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function AdminDashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState("overview");

    const [stats, setStats] = useState({
        rooms: { totalRooms: 45, occupiedRooms: 38, availableRooms: 7, totalCapacity: 90, totalOccupiedBeds: 76, availableBeds: 14, occupancyRate: 84 },
        users: { totalStudents: 76, totalWardens: 4 },
        complaints: {
            total: 18,
            pending: 5,
            inProgress: 3,
            resolved: 10,
            byCategory: { Water: 4, Electricity: 6, Cleaning: 3, "Room Maintenance": 3, "WiFi / Internet": 2 }
        },
        fees: { totalAmount: 456000, collectedAmount: 387600, pendingAmount: 68400, collectionRate: 85 },
        leaves: { total: 12, pending: 3, approved: 9 },
        visitors: { total: 24, inside: 4 }
    });

    const [allocationRequests, setAllocationRequests] = useState([
        {
            _id: "req-1",
            student: { name: "Rahul Verma", studentId: "HST-2026-0120", department: "Mechanical", year: "2nd Year" },
            room: { roomNumber: "302", block: "Block B", floor: 3, capacity: 2, occupants: [1] },
            preferredSide: "Garden View",
            preferredView: "Right Side",
            bedNumber: "Bed 2",
            status: "pending",
            createdAt: new Date().toISOString()
        },
        {
            _id: "req-2",
            student: { name: "Priya Nair", studentId: "HST-2026-0341", department: "Electronics", year: "3rd Year" },
            room: { roomNumber: "105", block: "Block A", floor: 1, capacity: 2, occupants: [] },
            preferredSide: "Road View",
            preferredView: "Left Side",
            bedNumber: "Bed 1",
            status: "pending",
            createdAt: new Date().toISOString()
        }
    ]);

    const [complaints, setComplaints] = useState([
        {
            _id: "comp-1",
            title: "Water leakage from washroom ceiling",
            student: { name: "Aman Sharma", roomNumber: "204", block: "Block A" },
            category: "Water",
            priority: "High",
            description: "Water continuously dripping from upper floor pipe.",
            status: "pending",
            adminResponse: ""
        },
        {
            _id: "comp-2",
            title: "Study lamp and socket not working",
            student: { name: "Rohan Gupta", roomNumber: "108", block: "Block A" },
            category: "Electricity",
            priority: "Medium",
            description: "Bed 1 main socket tripped after power cut.",
            status: "in-progress",
            adminResponse: "Electrician assigned for 4:00 PM."
        }
    ]);

    const [leaves, setLeaves] = useState([
        {
            _id: "lv-1",
            student: { name: "Suresh Patel", studentId: "HST-2026-0512", roomNumber: "201" },
            leaveType: "Home Visit",
            destination: "Ahmedabad, Gujarat",
            fromDate: "2026-11-28",
            toDate: "2026-12-03",
            reason: "Sister marriage celebration",
            status: "pending"
        }
    ]);

    const [noticeForm, setNoticeForm] = useState({
        title: "",
        message: "",
        category: "General",
        priority: "Normal"
    });
    const [noticeSuccess, setNoticeSuccess] = useState("");

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser));
            } catch (e) {
                console.error(e);
            }
        }

        const token = localStorage.getItem("token");
        if (token) {
            // Load stats
            axios.get("http://localhost:5000/api/stats/dashboard", { headers: { Authorization: `Bearer ${token}` } })
                .then(res => { if (res.data) setStats(res.data); })
                .catch(() => {});

            // Load allocation requests
            axios.get("http://localhost:5000/api/rooms/requests", { headers: { Authorization: `Bearer ${token}` } })
                .then(res => { if (res.data?.requests?.length) setAllocationRequests(res.data.requests); })
                .catch(() => {});

            // Load complaints
            axios.get("http://localhost:5000/api/complaints", { headers: { Authorization: `Bearer ${token}` } })
                .then(res => { if (res.data?.complaints?.length) setComplaints(res.data.complaints); })
                .catch(() => {});

            // Load leaves
            axios.get("http://localhost:5000/api/leaves", { headers: { Authorization: `Bearer ${token}` } })
                .then(res => { if (res.data?.leaves?.length) setLeaves(res.data.leaves); })
                .catch(() => {});
        }
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    const handleAllocationDecision = async (id, status) => {
        const token = localStorage.getItem("token");
        try {
            if (token) {
                await axios.put(`http://localhost:5000/api/rooms/requests/${id}`, { status }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            }
            setAllocationRequests(allocationRequests.map(r => r._id === id ? { ...r, status } : r));
            alert(`Allocation request ${status} successfully!`);
        } catch (e) {
            alert(e.response?.data?.message || "Failed to update allocation");
        }
    };

    const handleComplaintStatus = async (id, status, responseText) => {
        const token = localStorage.getItem("token");
        try {
            if (token) {
                await axios.put(`http://localhost:5000/api/complaints/${id}`, {
                    status,
                    adminResponse: responseText
                }, { headers: { Authorization: `Bearer ${token}` } });
            }
            setComplaints(complaints.map(c => c._id === id ? { ...c, status, adminResponse: responseText } : c));
        } catch (e) {
            alert("Failed to update complaint");
        }
    };

    const handleLeaveDecision = async (id, status) => {
        const token = localStorage.getItem("token");
        try {
            if (token) {
                await axios.put(`http://localhost:5000/api/leaves/${id}/status`, { status }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            }
            setLeaves(leaves.map(l => l._id === id ? { ...l, status } : l));
        } catch (e) {
            alert("Failed to update leave");
        }
    };

    const handlePublishNotice = async (e) => {
        e.preventDefault();
        const token = localStorage.getItem("token");
        try {
            if (token) {
                await axios.post("http://localhost:5000/api/notifications", noticeForm, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            }
            setNoticeSuccess("Official Announcement published to students!");
            setNoticeForm({ title: "", message: "", category: "General", priority: "Normal" });
            setTimeout(() => setNoticeSuccess(""), 4000);
        } catch (e) {
            alert("Failed to publish notice");
        }
    };

    const roleName = user?.role === "director" ? "Hostel Director" : (user?.role === "warden" ? "Chief Warden" : "Hostel Administrator");

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
            {/* Topbar */}
            <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-lg font-bold">
                            🏛️
                        </div>
                        <div>
                            <h2 className="text-base font-bold leading-tight">HostelHub Command Center</h2>
                            <p className="text-[11px] text-slate-400 capitalize">{roleName} Portal</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="hidden sm:block text-right">
                            <span className="block text-xs font-semibold text-slate-200">{user?.name || "Admin Staff"}</span>
                            <span className="block text-[10px] text-indigo-400 uppercase tracking-wider font-bold">{user?.role || "Admin"}</span>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg transition"
                        >
                            Logout 🚪
                        </button>
                    </div>
                </div>

                {/* Subnav Tabs */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-2 overflow-x-auto text-xs font-semibold border-t border-slate-800/80">
                    {[
                        { id: "overview", label: "📊 Analytics & Charts" },
                        { id: "allocations", label: `🛏️ Room Requests (${allocationRequests.filter(r => r.status === "pending").length})` },
                        { id: "complaints", label: `📝 Complaints (${complaints.filter(c => c.status === "pending").length})` },
                        { id: "leaves", label: `✈️ Leave Approvals (${leaves.filter(l => l.status === "pending").length})` },
                        { id: "notices", label: "📢 Publish Notices" }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`py-3 px-3.5 border-b-2 transition whitespace-nowrap ${
                                activeTab === tab.id
                                    ? "border-indigo-400 text-white font-bold"
                                    : "border-transparent text-slate-400 hover:text-slate-200"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </header>

            {/* Main Content Area */}
            <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 flex-1">
                {/* ================= OVERVIEW / CHARTS TAB ================= */}
                {activeTab === "overview" && (
                    <div className="space-y-8">
                        {/* Stat Cards */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                <span className="text-xs text-slate-400 font-bold uppercase">Room Occupancy</span>
                                <div className="text-2xl font-black text-slate-900 mt-1">{stats.rooms.occupancyRate}%</div>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                    {stats.rooms.totalOccupiedBeds} / {stats.rooms.totalCapacity} Beds Filled
                                </p>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                <span className="text-xs text-slate-400 font-bold uppercase">Pending Grievances</span>
                                <div className="text-2xl font-black text-rose-600 mt-1">{stats.complaints.pending}</div>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                    {stats.complaints.resolved} Resolved out of {stats.complaints.total}
                                </p>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                <span className="text-xs text-slate-400 font-bold uppercase">Fee Recovery</span>
                                <div className="text-2xl font-black text-emerald-600 mt-1">{stats.fees.collectionRate}%</div>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                    ₹{stats.fees.collectedAmount.toLocaleString()} Collected
                                </p>
                            </div>

                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                <span className="text-xs text-slate-400 font-bold uppercase">Active Residents</span>
                                <div className="text-2xl font-black text-indigo-600 mt-1">{stats.users.totalStudents}</div>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                    Supported by {stats.users.totalWardens} Wardens
                                </p>
                            </div>
                        </div>

                        {/* Visual Analytics / Charts Section */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* Room Occupancy Visual Chart */}
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-base font-bold text-slate-900">🛏️ Bed & Room Allocation Breakdown</h3>
                                    <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full font-bold">
                                        Capacity: {stats.rooms.totalCapacity}
                                    </span>
                                </div>

                                <div className="space-y-4 pt-2">
                                    <div>
                                        <div className="flex justify-between text-xs font-semibold mb-1">
                                            <span className="text-slate-700">Occupied Beds ({stats.rooms.totalOccupiedBeds})</span>
                                            <span className="text-indigo-600 font-bold">{stats.rooms.occupancyRate}%</span>
                                        </div>
                                        <div className="w-full bg-slate-100 rounded-full h-3">
                                            <div
                                                className="bg-indigo-600 h-3 rounded-full transition-all duration-500"
                                                style={{ width: `${stats.rooms.occupancyRate}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex justify-between text-xs font-semibold mb-1">
                                            <span className="text-slate-700">Available Beds ({stats.rooms.availableBeds})</span>
                                            <span className="text-emerald-600 font-bold">{100 - stats.rooms.occupancyRate}%</span>
                                        </div>
                                        <div className="w-full bg-slate-100 rounded-full h-3">
                                            <div
                                                className="bg-emerald-500 h-3 rounded-full transition-all duration-500"
                                                style={{ width: `${100 - stats.rooms.occupancyRate}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100 text-center text-xs">
                                        <div className="bg-slate-50 p-3 rounded-xl">
                                            <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Rooms</span>
                                            <strong className="text-slate-800 text-lg">{stats.rooms.totalRooms}</strong>
                                        </div>
                                        <div className="bg-slate-50 p-3 rounded-xl">
                                            <span className="text-slate-400 block text-[10px] uppercase font-bold">Occupied Rooms</span>
                                            <strong className="text-slate-800 text-lg">{stats.rooms.occupiedRooms}</strong>
                                        </div>
                                        <div className="bg-slate-50 p-3 rounded-xl">
                                            <span className="text-slate-400 block text-[10px] uppercase font-bold">Vacant Rooms</span>
                                            <strong className="text-emerald-600 text-lg">{stats.rooms.availableRooms}</strong>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Complaint Categories Distribution */}
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-base font-bold text-slate-900">📝 Grievances by Infrastructure Category</h3>
                                    <span className="text-xs bg-rose-50 text-rose-700 px-2.5 py-1 rounded-full font-bold">
                                        {stats.complaints.total} Total Complaints
                                    </span>
                                </div>

                                <div className="space-y-3 pt-2">
                                    {Object.entries(stats.complaints.byCategory).map(([cat, count]) => {
                                        const pct = Math.round((count / (stats.complaints.total || 1)) * 100);
                                        return (
                                            <div key={cat}>
                                                <div className="flex justify-between text-xs font-semibold mb-1">
                                                    <span className="text-slate-700">{cat}</span>
                                                    <span className="text-slate-500">{count} complaints ({pct}%)</span>
                                                </div>
                                                <div className="w-full bg-slate-100 rounded-full h-2">
                                                    <div
                                                        className="bg-amber-500 h-2 rounded-full"
                                                        style={{ width: `${pct}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="grid grid-cols-3 gap-2 pt-5 border-t border-slate-100 text-center text-xs">
                                    <div className="p-2 rounded-lg bg-amber-50 text-amber-800">
                                        <span className="block text-[10px] font-bold">Pending</span>
                                        <strong>{stats.complaints.pending}</strong>
                                    </div>
                                    <div className="p-2 rounded-lg bg-blue-50 text-blue-800">
                                        <span className="block text-[10px] font-bold">In-Progress</span>
                                        <strong>{stats.complaints.inProgress}</strong>
                                    </div>
                                    <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800">
                                        <span className="block text-[10px] font-bold">Resolved</span>
                                        <strong>{stats.complaints.resolved}</strong>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ================= ROOM REQUESTS TAB ================= */}
                {activeTab === "allocations" && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">Bed & Room Allocation Requests</h3>
                                <p className="text-xs text-slate-500">Approve or re-assign student room selection requests.</p>
                            </div>
                            <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-bold">
                                {allocationRequests.length} Total Requests
                            </span>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                                    <tr>
                                        <th className="py-3 px-4">Student</th>
                                        <th className="py-3 px-4">Requested Room</th>
                                        <th className="py-3 px-4">Preferences</th>
                                        <th className="py-3 px-4">Status</th>
                                        <th className="py-3 px-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {allocationRequests.map(r => (
                                        <tr key={r._id} className="hover:bg-slate-50 transition">
                                            <td className="py-3.5 px-4 font-semibold text-slate-900">
                                                {r.student?.name}
                                                <span className="block text-[10px] text-slate-400 font-normal">
                                                    {r.student?.studentId} • {r.student?.department}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <strong className="text-indigo-600">Room {r.room?.roomNumber}</strong>
                                                <span className="block text-[10px] text-slate-500">{r.room?.block} (Floor {r.room?.floor})</span>
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-600">
                                                <div>Side: <strong className="text-slate-800">{r.preferredSide}</strong></div>
                                                <div>View: <strong className="text-slate-800">{r.preferredView}</strong></div>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                    r.status === "approved" ? "bg-emerald-100 text-emerald-700" :
                                                    r.status === "rejected" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"
                                                }`}>
                                                    {r.status}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                {r.status === "pending" ? (
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button
                                                            onClick={() => handleAllocationDecision(r._id, "approved")}
                                                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-lg text-xs font-semibold"
                                                        >
                                                            Approve
                                                        </button>
                                                        <button
                                                            onClick={() => handleAllocationDecision(r._id, "rejected")}
                                                            className="bg-rose-600 hover:bg-rose-700 text-white px-3 py-1 rounded-lg text-xs font-semibold"
                                                        >
                                                            Reject
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <span className="text-[11px] text-slate-400 italic">Completed</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* ================= COMPLAINTS TAB ================= */}
                {activeTab === "complaints" && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">Student Grievances & Maintenance Desk</h3>
                                <p className="text-xs text-slate-500">Review reported issues, post updates, and mark resolved.</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {complaints.map(c => (
                                <div key={c._id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h4 className="font-bold text-slate-900 text-sm">{c.title}</h4>
                                                <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-semibold">
                                                    {c.category}
                                                </span>
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                    c.priority === "High" ? "bg-rose-100 text-rose-700" : "bg-blue-100 text-blue-700"
                                                }`}>
                                                    {c.priority} Priority
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-500 mt-1">
                                                By: <strong className="text-slate-700">{c.student?.name}</strong> • Room {c.student?.roomNumber || "204"} ({c.student?.block || "Block A"})
                                            </p>
                                            <p className="text-xs text-slate-700 mt-2 bg-white p-3 rounded-lg border border-slate-100">
                                                {c.description}
                                            </p>
                                        </div>

                                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase shrink-0 ${
                                            c.status === "resolved" ? "bg-emerald-100 text-emerald-700" :
                                            c.status === "in-progress" ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"
                                        }`}>
                                            {c.status}
                                        </span>
                                    </div>

                                    {/* Action row */}
                                    <div className="mt-3 pt-3 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2">
                                        <div className="text-xs text-slate-500">
                                            {c.adminResponse && <span><strong>Staff Note:</strong> {c.adminResponse}</span>}
                                        </div>

                                        <div className="flex items-center gap-2">
                                            {c.status !== "in-progress" && (
                                                <button
                                                    onClick={() => handleComplaintStatus(c._id, "in-progress", "Assigned technician.")}
                                                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-lg text-xs font-semibold"
                                                >
                                                    Mark In-Progress
                                                </button>
                                            )}
                                            {c.status !== "resolved" && (
                                                <button
                                                    onClick={() => handleComplaintStatus(c._id, "resolved", "Resolved and verified by staff.")}
                                                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-lg text-xs font-semibold"
                                                >
                                                    Mark Resolved ✓
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* ================= LEAVES TAB ================= */}
                {activeTab === "leaves" && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <h3 className="text-lg font-bold text-slate-900 mb-1">Student Leave Applications</h3>
                        <p className="text-xs text-slate-500 mb-4">Authorize student gate passes for night-out & vacations.</p>

                        <div className="space-y-3">
                            {leaves.map(l => (
                                <div key={l._id} className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div>
                                        <span className="font-bold text-slate-900 text-sm">{l.student?.name}</span>
                                        <span className="text-xs text-slate-500 ml-2">({l.leaveType})</span>
                                        <p className="text-xs text-slate-600 mt-1">
                                            📍 Destination: <strong>{l.destination}</strong> | 📅 {l.fromDate} to {l.toDate}
                                        </p>
                                        <p className="text-xs text-slate-500 italic mt-0.5">"{l.reason}"</p>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                            l.status === "approved" ? "bg-emerald-100 text-emerald-700" :
                                            l.status === "rejected" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"
                                        }`}>
                                            {l.status}
                                        </span>

                                        {l.status === "pending" && (
                                            <>
                                                <button
                                                    onClick={() => handleLeaveDecision(l._id, "approved")}
                                                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-lg text-xs font-bold"
                                                >
                                                    Approve
                                                </button>
                                                <button
                                                    onClick={() => handleLeaveDecision(l._id, "rejected")}
                                                    className="bg-rose-600 hover:bg-rose-700 text-white px-3 py-1 rounded-lg text-xs font-bold"
                                                >
                                                    Reject
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* ================= NOTICES TAB ================= */}
                {activeTab === "notices" && (
                    <div className="max-w-2xl bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                        <h3 className="text-lg font-bold text-slate-900 mb-1">📢 Post Official Notice</h3>
                        <p className="text-xs text-slate-500 mb-4">Broadcast announcements to students and hostel residents.</p>

                        {noticeSuccess && (
                            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-bold mb-4">
                                {noticeSuccess}
                            </div>
                        )}

                        <form onSubmit={handlePublishNotice} className="space-y-4 text-xs">
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Announcement Title</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Mandatory Curfew Timings for Exam Week"
                                    value={noticeForm.title}
                                    onChange={e => setNoticeForm({ ...noticeForm, title: e.target.value })}
                                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Category</label>
                                    <select
                                        value={noticeForm.category}
                                        onChange={e => setNoticeForm({ ...noticeForm, category: e.target.value })}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="General">General</option>
                                        <option value="Fee">Fee Notice</option>
                                        <option value="Mess">Mess Announcement</option>
                                        <option value="Maintenance">Maintenance</option>
                                        <option value="Emergency">Emergency</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Priority</label>
                                    <select
                                        value={noticeForm.priority}
                                        onChange={e => setNoticeForm({ ...noticeForm, priority: e.target.value })}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="Normal">Normal</option>
                                        <option value="Important">Important</option>
                                        <option value="Urgent">Urgent</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Notice Message</label>
                                <textarea
                                    rows="4"
                                    required
                                    placeholder="Type complete notice instructions..."
                                    value={noticeForm.message}
                                    onChange={e => setNoticeForm({ ...noticeForm, message: e.target.value })}
                                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                ></textarea>
                            </div>

                            <button
                                type="submit"
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-6 rounded-xl shadow transition"
                            >
                                Publish Notice 🚀
                            </button>
                        </form>
                    </div>
                )}
            </main>
        </div>
    );
}

export default AdminDashboard;
