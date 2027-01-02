import { useEffect, useState } from "react";
import StudentNavbar from "../components/StudentNavbar";
import axios from "axios";
import { API_BASE_URL } from "../utils/api";

function LeaveManagement() {
    const [leaves, setLeaves] = useState([
        {
            _id: "demo-leave-1",
            leaveType: "Home Visit",
            fromDate: "2026-11-28",
            toDate: "2026-12-02",
            destination: "Varanasi, UP",
            reason: "Family gathering & wedding function",
            emergencyContact: "+91 9876543210",
            status: "approved",
            remarks: "Approved. Please return before 8:00 PM on Dec 2.",
            createdAt: new Date().toISOString()
        },
        {
            _id: "demo-leave-2",
            leaveType: "Medical Leave",
            fromDate: "2026-12-10",
            toDate: "2026-12-12",
            destination: "City Hospital",
            reason: "Dental checkup and surgery appointment",
            emergencyContact: "+91 9123456789",
            status: "pending",
            remarks: "Awaiting Warden verification",
            createdAt: new Date().toISOString()
        }
    ]);

    const [form, setForm] = useState({
        leaveType: "Home Visit",
        fromDate: "",
        toDate: "",
        destination: "",
        reason: "",
        emergencyContact: ""
    });

    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState({ text: "", type: "" });

    const fetchLeaves = () => {
        const token = localStorage.getItem("token");
        if (!token) return;

        axios
            .get(`${API_BASE_URL}/leaves/my`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then((res) => {
                if (res.data && res.data.leaves && res.data.leaves.length > 0) {
                    setLeaves(res.data.leaves);
                }
            })
            .catch(() => {});
    };

    useEffect(() => {
        fetchLeaves();
    }, []);

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setMessage({ text: "", type: "" });

        const token = localStorage.getItem("token");

        try {
            if (token) {
                const res = await axios.post(`${API_BASE_URL}/leaves`, form, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setMessage({ text: "Leave request submitted successfully!", type: "success" });
                setLeaves([res.data.leave, ...leaves]);
            } else {
                // Demo fallback
                const newLeave = {
                    _id: "demo-" + Date.now(),
                    ...form,
                    status: "pending",
                    remarks: "Pending warden review",
                    createdAt: new Date().toISOString()
                };
                setLeaves([newLeave, ...leaves]);
                setMessage({ text: "Leave request submitted (Demo mode)!", type: "success" });
            }

            setForm({
                leaveType: "Home Visit",
                fromDate: "",
                toDate: "",
                destination: "",
                reason: "",
                emergencyContact: ""
            });
        } catch (error) {
            setMessage({
                text: error.response?.data?.message || "Failed to submit leave application.",
                type: "error"
            });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">
            <StudentNavbar />

            <main className="max-w-6xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="mb-8">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md">
                        Hostel Gate Pass & Permissions
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                        Leave Management ✈️
                    </h1>
                    <p className="text-sm text-slate-500">
                        Submit formal outstation leave requests and monitor status approval from your Warden.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Apply Form */}
                    <div className="lg:col-span-1">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 sticky top-24">
                            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                                <span>📝</span> Apply for Leave
                            </h2>

                            {message.text && (
                                <div
                                    className={`p-3 rounded-xl text-xs font-medium mb-4 ${
                                        message.type === "success"
                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                            : "bg-rose-50 text-rose-700 border border-rose-200"
                                    }`}
                                >
                                    {message.text}
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Leave Category</label>
                                    <select
                                        name="leaveType"
                                        value={form.leaveType}
                                        onChange={handleChange}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="Home Visit">Home Visit</option>
                                        <option value="Medical Leave">Medical Leave</option>
                                        <option value="Academic / Seminar">Academic / Seminar</option>
                                        <option value="Emergency">Emergency</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block font-semibold text-slate-700 mb-1">From Date</label>
                                        <input
                                            type="date"
                                            name="fromDate"
                                            required
                                            value={form.fromDate}
                                            onChange={handleChange}
                                            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="block font-semibold text-slate-700 mb-1">To Date</label>
                                        <input
                                            type="date"
                                            name="toDate"
                                            required
                                            value={form.toDate}
                                            onChange={handleChange}
                                            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Destination Address</label>
                                    <input
                                        type="text"
                                        name="destination"
                                        required
                                        placeholder="City, State / Full address"
                                        value={form.destination}
                                        onChange={handleChange}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Emergency Phone No.</label>
                                    <input
                                        type="tel"
                                        name="emergencyContact"
                                        required
                                        placeholder="Parent or Guardian's contact"
                                        value={form.emergencyContact}
                                        onChange={handleChange}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Reason for Leave</label>
                                    <textarea
                                        name="reason"
                                        rows="3"
                                        required
                                        placeholder="Explain reason for taking leave..."
                                        value={form.reason}
                                        onChange={handleChange}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    ></textarea>
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl shadow transition active:scale-95"
                                >
                                    {submitting ? "Submitting..." : "Submit Leave Application"}
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Leave History */}
                    <div className="lg:col-span-2">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                    <span>📋</span> Leave Application History
                                </h2>
                                <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-semibold">
                                    {leaves.length} records
                                </span>
                            </div>

                            <div className="space-y-4">
                                {leaves.map((l) => (
                                    <div
                                        key={l._id}
                                        className="border border-slate-100 bg-slate-50/50 hover:bg-slate-50 p-4 rounded-xl transition"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-900 text-sm">
                                                        {l.leaveType}
                                                    </span>
                                                    <span
                                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                                            l.status === "approved"
                                                                ? "bg-emerald-100 text-emerald-700"
                                                                : l.status === "rejected"
                                                                ? "bg-rose-100 text-rose-700"
                                                                : "bg-amber-100 text-amber-700"
                                                        }`}
                                                    >
                                                        {l.status}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-600 mt-1">
                                                    📍 {l.destination}
                                                </p>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    📅 Duration:{" "}
                                                    <strong className="text-slate-700">
                                                        {new Date(l.fromDate).toLocaleDateString()}
                                                    </strong>{" "}
                                                    to{" "}
                                                    <strong className="text-slate-700">
                                                        {new Date(l.toDate).toLocaleDateString()}
                                                    </strong>
                                                </p>
                                            </div>

                                            <div className="text-right text-[11px] text-slate-400">
                                                Applied on {new Date(l.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>

                                        <div className="mt-3 text-xs bg-white p-3 rounded-lg border border-slate-100">
                                            <p className="text-slate-700">
                                                <strong>Reason:</strong> {l.reason}
                                            </p>
                                            {l.remarks && (
                                                <p className="mt-1 text-slate-500 italic">
                                                    <strong>Warden Note:</strong> {l.remarks}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default LeaveManagement;
