import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

function ParentDashboard() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [data, setData] = useState(null);

    const fetchParentData = async () => {
        setLoading(true);
        setError("");
        try {
            const res = await api.get("/parent/dashboard");
            setData(res.data);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load parent portal data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchParentData();
    }, []);

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
    };

    return (
        <div className="min-h-screen bg-slate-50">
            <header className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-lg">👪</div>
                    <div>
                        <h1 className="font-bold text-base">StayWise — Parent &amp; Guardian Portal</h1>
                        <p className="text-xs text-slate-400">Smart Living. Smarter Hostel Management.</p>
                    </div>
                </div>
                <button onClick={handleLogout} className="px-4 py-2 bg-rose-600 hover:bg-rose-700 rounded-xl text-xs font-bold">
                    Sign Out
                </button>
            </header>

            <main className="max-w-6xl mx-auto p-6 space-y-6">
                {error && (
                    <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm font-medium flex justify-between">
                        <span>⚠️ {error}</span>
                        <button onClick={fetchParentData} className="text-xs font-bold underline">Retry</button>
                    </div>
                )}

                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {[1, 2, 3].map(i => <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />)}
                    </div>
                ) : data && (
                    <>
                        {/* Student Info & KPIs */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                <p className="text-xs font-bold text-slate-400 uppercase">Linked Student</p>
                                <h3 className="text-lg font-extrabold text-slate-900 mt-1">{data.student.name}</h3>
                                <p className="text-xs text-slate-500">{data.student.studentId} • {data.student.course} ({data.student.year})</p>
                            </div>
                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                <p className="text-xs font-bold text-slate-400 uppercase">Room & Block</p>
                                <h3 className="text-lg font-extrabold text-blue-600 mt-1">
                                    {data.student.roomNumber ? `Room ${data.student.roomNumber}` : "Unassigned"}
                                </h3>
                                <p className="text-xs text-slate-500">{data.student.block || "-"}</p>
                            </div>
                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                <p className="text-xs font-bold text-slate-400 uppercase">Attendance</p>
                                <h3 className={`text-lg font-extrabold mt-1 ${data.attendance.percentage < 75 ? "text-rose-600" : "text-emerald-600"}`}>
                                    {data.attendance.totalDays > 0 ? `${data.attendance.percentage}%` : "No Records"}
                                </h3>
                                <p className="text-xs text-slate-500">{data.attendance.presentDays} / {data.attendance.totalDays} days present</p>
                            </div>
                            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                <p className="text-xs font-bold text-slate-400 uppercase">Pending Fees</p>
                                <h3 className={`text-lg font-extrabold mt-1 ${data.fees.pendingFees > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                                    ₹{data.fees.pendingFees.toLocaleString()}
                                </h3>
                                <p className="text-xs text-slate-500">Paid: ₹{data.fees.paidFees.toLocaleString()}</p>
                            </div>
                        </div>

                        {/* Leaves & Emergency Contact */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                                <h3 className="font-bold text-slate-900">📝 Leave & Gate Pass Status</h3>
                                {data.leaves.length === 0 ? (
                                    <p className="text-sm text-slate-500 py-4">No leave applications found.</p>
                                ) : (
                                    <div className="space-y-2.5 max-h-72 overflow-y-auto">
                                        {data.leaves.map(l => (
                                            <div key={l._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center">
                                                <div>
                                                    <p className="text-sm font-bold text-slate-900">{l.leaveType} — {l.destination}</p>
                                                    <p className="text-xs text-slate-500">{new Date(l.fromDate).toLocaleDateString()} to {new Date(l.toDate).toLocaleDateString()}</p>
                                                    {l.gatePassId && <p className="text-xs text-blue-600 font-semibold">Gate Pass: {l.gatePassId}</p>}
                                                </div>
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                                                    l.status === "approved" ? "bg-emerald-100 text-emerald-700" :
                                                    l.status === "rejected" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"
                                                }`}>{l.status}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-6">
                                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                                    <h3 className="font-bold text-slate-900">🚨 Hostel Emergency Contact</h3>
                                    <p className="text-sm text-slate-700 font-semibold">{data.emergencyContact.hostelName}</p>
                                    <p className="text-xs text-slate-600">Helpline: <strong>{data.emergencyContact.helplinePhone}</strong></p>
                                    <p className="text-xs text-slate-600">Email: <strong>{data.emergencyContact.helplineEmail}</strong></p>
                                    <p className="text-xs text-slate-600">Night Curfew: <strong>{data.emergencyContact.curfewTime}</strong></p>
                                </div>

                                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                                    <h3 className="font-bold text-slate-900">📢 Announcements</h3>
                                    {data.notifications.length === 0 ? (
                                        <p className="text-sm text-slate-500">No announcements.</p>
                                    ) : (
                                        <div className="space-y-2 max-h-48 overflow-y-auto">
                                            {data.notifications.map(n => (
                                                <div key={n._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                                    <h4 className="text-xs font-bold text-slate-900">{n.title}</h4>
                                                    <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}

export default ParentDashboard;
