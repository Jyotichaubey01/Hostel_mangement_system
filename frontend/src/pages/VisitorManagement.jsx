import { useEffect, useState } from "react";
import StudentNavbar from "../components/StudentNavbar";
import axios from "axios";
import { API_BASE_URL } from "../utils/api";

function VisitorManagement() {
    const [visitors, setVisitors] = useState([
        {
            _id: "vis-1",
            visitorName: "Rajesh Sharma",
            relationship: "Parent",
            contactNumber: "+91 9876543210",
            idProofType: "Aadhar Card",
            inTime: "04:30 PM",
            outTime: "06:15 PM",
            purpose: "Delivering books and medicines",
            status: "Checked Out",
            createdAt: new Date().toISOString()
        },
        {
            _id: "vis-2",
            visitorName: "Sunita Sharma",
            relationship: "Parent",
            contactNumber: "+91 9123456789",
            idProofType: "Voter ID",
            inTime: "05:00 PM",
            outTime: "",
            purpose: "Meeting regarding semester fees & vacation plan",
            status: "Inside",
            createdAt: new Date().toISOString()
        }
    ]);

    const [form, setForm] = useState({
        visitorName: "",
        relationship: "Parent",
        contactNumber: "",
        idProofType: "Aadhar / Govt ID",
        inTime: "",
        purpose: ""
    });

    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState({ text: "", type: "" });

    const fetchVisitors = () => {
        const token = localStorage.getItem("token");
        if (!token) return;

        axios
            .get(`${API_BASE_URL}/visitors/my`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then((res) => {
                if (res.data && res.data.visitors && res.data.visitors.length > 0) {
                    setVisitors(res.data.visitors);
                }
            })
            .catch(() => {});
    };

    useEffect(() => {
        fetchVisitors();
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
                const res = await axios.post(`${API_BASE_URL}/visitors`, form, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setMessage({ text: "Visitor entry registered successfully!", type: "success" });
                setVisitors([res.data.visitor, ...visitors]);
            } else {
                const newVisitor = {
                    _id: "demo-" + Date.now(),
                    ...form,
                    inTime: form.inTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    outTime: "",
                    status: "Inside",
                    createdAt: new Date().toISOString()
                };
                setVisitors([newVisitor, ...visitors]);
                setMessage({ text: "Visitor logged in (Demo Mode)!", type: "success" });
            }

            setForm({
                visitorName: "",
                relationship: "Parent",
                contactNumber: "",
                idProofType: "Aadhar / Govt ID",
                inTime: "",
                purpose: ""
            });
        } catch (error) {
            setMessage({
                text: error.response?.data?.message || "Failed to log visitor entry.",
                type: "error"
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleCheckout = async (id) => {
        const token = localStorage.getItem("token");
        const checkoutTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        try {
            if (token) {
                await axios.put(
                    `${API_BASE_URL}/visitors/${id}/checkout`,
                    { outTime: checkoutTime },
                    { headers: { Authorization: `Bearer ${token}` } }
                );
            }
            setVisitors(
                visitors.map((v) =>
                    v._id === id ? { ...v, status: "Checked Out", outTime: checkoutTime } : v
                )
            );
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">
            <StudentNavbar />

            <main className="max-w-6xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="mb-8">
                    <span className="text-xs font-bold uppercase tracking-wider text-purple-600 bg-purple-50 px-2.5 py-1 rounded-md">
                        Hostel Security & Check-in
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                        Visitor Management 👥
                    </h1>
                    <p className="text-sm text-slate-500">
                        Pre-register guests, record guardian arrivals, and track real-time security check-ins.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Visitor Log Form */}
                    <div className="lg:col-span-1">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 sticky top-24">
                            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                                <span>✍️</span> Register New Visitor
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
                                    <label className="block font-semibold text-slate-700 mb-1">Visitor Full Name</label>
                                    <input
                                        type="text"
                                        name="visitorName"
                                        required
                                        placeholder="Full name of visitor"
                                        value={form.visitorName}
                                        onChange={handleChange}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block font-semibold text-slate-700 mb-1">Relationship</label>
                                        <select
                                            name="relationship"
                                            value={form.relationship}
                                            onChange={handleChange}
                                            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        >
                                            <option value="Parent">Parent</option>
                                            <option value="Sibling">Sibling</option>
                                            <option value="Guardian">Guardian</option>
                                            <option value="Relative">Relative</option>
                                            <option value="Friend">Friend</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block font-semibold text-slate-700 mb-1">Contact Phone</label>
                                        <input
                                            type="tel"
                                            name="contactNumber"
                                            required
                                            placeholder="+91..."
                                            value={form.contactNumber}
                                            onChange={handleChange}
                                            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Govt ID Type</label>
                                    <input
                                        type="text"
                                        name="idProofType"
                                        placeholder="Aadhar / PAN / Driving License"
                                        value={form.idProofType}
                                        onChange={handleChange}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    />
                                </div>

                                <div>
                                    <label className="block font-semibold text-slate-700 mb-1">Visit Purpose</label>
                                    <textarea
                                        name="purpose"
                                        rows="2"
                                        required
                                        placeholder="Reason for campus visit..."
                                        value={form.purpose}
                                        onChange={handleChange}
                                        className="w-full border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    ></textarea>
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 rounded-xl shadow transition active:scale-95"
                                >
                                    {submitting ? "Logging..." : "Log Visitor Entry"}
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Visitors Table */}
                    <div className="lg:col-span-2">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                    <span>📋</span> Visitor Records & Gate History
                                </h2>
                                <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-semibold">
                                    {visitors.length} entries
                                </span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                                        <tr>
                                            <th className="py-3 px-4">Visitor</th>
                                            <th className="py-3 px-4">Relation & Phone</th>
                                            <th className="py-3 px-4">In / Out Time</th>
                                            <th className="py-3 px-4">Status</th>
                                            <th className="py-3 px-4 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {visitors.map((v) => (
                                            <tr key={v._id} className="hover:bg-slate-50/80 transition">
                                                <td className="py-3.5 px-4 font-semibold text-slate-900">
                                                    {v.visitorName}
                                                    <span className="block text-[10px] text-slate-400 font-normal">
                                                        {v.purpose}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-slate-600">
                                                    <span className="font-medium text-slate-800">{v.relationship}</span>
                                                    <span className="block text-[10px] text-slate-400">{v.contactNumber}</span>
                                                </td>
                                                <td className="py-3.5 px-4 text-slate-600">
                                                    <div>In: <strong className="text-slate-800">{v.inTime}</strong></div>
                                                    {v.outTime && <div>Out: <strong className="text-slate-500">{v.outTime}</strong></div>}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span
                                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                                            v.status === "Inside"
                                                                ? "bg-amber-100 text-amber-700 animate-pulse"
                                                                : "bg-emerald-100 text-emerald-700"
                                                        }`}
                                                    >
                                                        {v.status}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-right">
                                                    {v.status === "Inside" && (
                                                        <button
                                                            onClick={() => handleCheckout(v._id)}
                                                            className="bg-slate-800 hover:bg-black text-white px-3 py-1 rounded-lg text-[11px] font-semibold transition"
                                                        >
                                                            Mark Out
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default VisitorManagement;
