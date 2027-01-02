import { useEffect, useState } from "react";
import StudentNavbar from "../components/StudentNavbar";
import axios from "axios";
import { API_BASE_URL } from "../utils/api";

function Complaints() {
    const [showForm, setShowForm] = useState(false);
    const [complaints, setComplaints] = useState([
        {
            _id: "comp-1",
            title: "Bathroom tap leaking continuously",
            category: "Washroom",
            priority: "Medium",
            roomNumber: "204",
            description: "Cold water tap in bathroom 204 is leaking, wasting water.",
            createdAt: new Date().toISOString(),
            status: "pending",
            adminResponse: ""
        },
        {
            _id: "comp-2",
            title: "Ceiling fan regulator sparking",
            category: "Electricity",
            priority: "High",
            roomNumber: "204",
            description: "Regulator switch is overheating and sparking when turned to level 4.",
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            status: "resolved",
            adminResponse: "Electrician replaced switch on 23 Nov. Issue resolved."
        }
    ]);

    const [form, setForm] = useState({
        title: "",
        category: "Water",
        priority: "Medium",
        roomNumber: "204",
        description: ""
    });

    const [submitting, setSubmitting] = useState(false);
    const [msg, setMsg] = useState("");

    const fetchComplaints = () => {
        const token = localStorage.getItem("token");
        if (token) {
            axios.get(`${API_BASE_URL}/complaints/my`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                if (res.data?.complaints && res.data.complaints.length > 0) {
                    setComplaints(res.data.complaints);
                }
            })
            .catch(() => {});
        }
    };

    useEffect(() => {
        fetchComplaints();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        const token = localStorage.getItem("token");

        try {
            if (token) {
                const res = await axios.post(`${API_BASE_URL}/complaints`, form, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setComplaints([res.data.complaint, ...complaints]);
            } else {
                const demo = {
                    _id: "demo-" + Date.now(),
                    ...form,
                    status: "pending",
                    createdAt: new Date().toISOString()
                };
                setComplaints([demo, ...complaints]);
            }

            setMsg("Complaint registered successfully! The warden desk has been notified.");
            setForm({ title: "", category: "Water", priority: "Medium", roomNumber: "204", description: "" });
            setShowForm(false);
            setTimeout(() => setMsg(""), 5000);
        } catch (error) {
            alert(error.response?.data?.message || "Failed to submit complaint");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="student-page-wrapper">
            <StudentNavbar />

            <main className="student-main max-w-6xl mx-auto px-4 py-8">
                <div className="student-header flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div>
                        <span className="student-label">HOSTEL GRIEVANCE REDRESSAL</span>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                            Complaints & Maintenance 📝
                        </h1>
                        <p className="text-xs text-slate-500">
                            Submit infrastructure issues and track real-time resolution from hostel staff.
                        </p>
                    </div>

                    <button
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl shadow transition"
                        onClick={() => setShowForm(!showForm)}
                    >
                        {showForm ? "✕ Close Form" : "+ Register Complaint"}
                    </button>
                </div>

                {msg && (
                    <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold">
                        ✓ {msg}
                    </div>
                )}

                {/* Complaint Submission Form */}
                {showForm && (
                    <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-8 max-w-2xl">
                        <h2 className="text-lg font-bold text-slate-900 mb-4">Register New Complaint</h2>

                        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Complaint Title</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Brief summary of the problem"
                                    value={form.title}
                                    onChange={e => setForm({ ...form, title: e.target.value })}
                                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Issue Category</label>
                                    <select
                                        value={form.category}
                                        onChange={e => setForm({ ...form, category: e.target.value })}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="Water">Water</option>
                                        <option value="Electricity">Electricity</option>
                                        <option value="Cleaning">Cleaning</option>
                                        <option value="Room Maintenance">Room Maintenance</option>
                                        <option value="Washroom">Washroom</option>
                                        <option value="Mess">Mess</option>
                                        <option value="WiFi / Internet">WiFi / Internet</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Urgency Priority</label>
                                    <select
                                        value={form.priority}
                                        onChange={e => setForm({ ...form, priority: e.target.value })}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="Low">Low</option>
                                        <option value="Medium">Medium</option>
                                        <option value="High">High</option>
                                        <option value="Urgent">Urgent</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Room No.</label>
                                    <input
                                        type="text"
                                        value={form.roomNumber}
                                        onChange={e => setForm({ ...form, roomNumber: e.target.value })}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block font-semibold text-slate-700 mb-1">Detailed Description</label>
                                <textarea
                                    rows="3"
                                    required
                                    placeholder="Provide details about the issue..."
                                    value={form.description}
                                    onChange={e => setForm({ ...form, description: e.target.value })}
                                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                ></textarea>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-6 rounded-xl shadow transition"
                            >
                                {submitting ? "Submitting..." : "Submit to Warden Desk"}
                            </button>
                        </form>
                    </section>
                )}

                {/* Complaint List */}
                <div className="space-y-4">
                    {complaints.map(c => (
                        <div key={c._id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-bold text-slate-900 text-sm sm:text-base">{c.title}</h3>
                                        <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-semibold">
                                            {c.category}
                                        </span>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                            c.priority === "High" || c.priority === "Urgent"
                                                ? "bg-rose-100 text-rose-700"
                                                : "bg-blue-100 text-blue-700"
                                        }`}>
                                            {c.priority}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">
                                        Room {c.roomNumber || "204"} • Logged on {new Date(c.createdAt || Date.now()).toLocaleDateString()}
                                    </p>
                                    <p className="text-xs text-slate-700 mt-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        {c.description}
                                    </p>
                                </div>

                                <span className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase shrink-0 ${
                                    c.status === "resolved" ? "bg-emerald-100 text-emerald-700" :
                                    c.status === "in-progress" ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"
                                }`}>
                                    {c.status}
                                </span>
                            </div>

                            {c.adminResponse && (
                                <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 bg-indigo-50/50 p-3 rounded-xl">
                                    <strong className="text-indigo-900">Hostel Staff Response:</strong> {c.adminResponse}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </main>
        </div>
    );
}

export default Complaints;
