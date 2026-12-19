import { useEffect, useMemo, useState } from "react";
import api from "../utils/api";
import { exportToCSV, exportToExcel, exportToPDF } from "../utils/exportUtils";
import { EmptyState } from "./UIPrimitives";

// ==========================================
// 1. LOST & FOUND MODULE
// ==========================================
export function LostFoundModule({ isStaff = false, onNotify }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ type: "lost", title: "", description: "", location: "", category: "Other", contactInfo: "" });
    const [submitting, setSubmitting] = useState(false);

    const load = async () => {
        setLoading(true);
        try {
            const res = await api.get("/extras/lost-found");
            setItems(res.data?.items || []);
        } catch {
            // ignore
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await api.post("/extras/lost-found", form);
            setForm({ type: "lost", title: "", description: "", location: "", category: "Other", contactInfo: "" });
            if (onNotify) onNotify("Lost & Found post published!");
            await load();
        } catch (err) {
            if (onNotify) onNotify(err.response?.data?.message || "Failed to post item");
        } finally {
            setSubmitting(false);
        }
    };

    const handleStatus = async (id, status) => {
        try {
            await api.put(`/extras/lost-found/${id}`, { status });
            if (onNotify) onNotify(`Item marked as ${status}`);
            await load();
        } catch (err) {
            if (onNotify) onNotify(err.response?.data?.message || "Update failed");
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleSubmit} className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit">
                <h3 className="text-sm font-extrabold">🔎 Post Lost / Found Item</h3>
                <div className="grid grid-cols-2 gap-2">
                    <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
                        <option value="lost">Lost Item</option>
                        <option value="found">Found Item</option>
                    </select>
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
                        <option value="Electronics">Electronics</option>
                        <option value="ID Card / Docs">ID Card / Docs</option>
                        <option value="Keys">Keys</option>
                        <option value="Clothing">Clothing</option>
                        <option value="Books">Books</option>
                        <option value="Other">Other</option>
                    </select>
                </div>
                <input required placeholder="Item title (e.g. Blue Water Bottle)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                <input placeholder="Location (e.g. Girls Common Area)" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                <input placeholder="Contact phone / room" value={form.contactInfo} onChange={(e) => setForm({ ...form, contactInfo: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                <textarea required rows={3} placeholder="Description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                <button type="submit" disabled={submitting} className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">
                    {submitting ? "Posting..." : "Submit Post"}
                </button>
            </form>

            <div className="lg:col-span-8 space-y-3">
                {loading ? (
                    <div className="h-40 rounded-2xl bg-slate-200/60 dark:bg-slate-800 animate-pulse" />
                ) : items.length === 0 ? (
                    <EmptyState icon="🎒" title="No Lost & Found posts" description="Items reported by students or staff will appear here." />
                ) : (
                    items.map((item) => (
                        <div key={item._id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${item.type === "lost" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                                        {item.type}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold">{item.category}</span>
                                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold uppercase">{item.status}</span>
                                </div>
                                <h4 className="text-sm font-extrabold mt-1.5">{item.title}</h4>
                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{item.description}</p>
                                <p className="text-[11px] text-slate-400 mt-1">
                                    Location: {item.location} • By {item.reportedBy?.name || "Resident"} {item.contactInfo ? `• Contact: ${item.contactInfo}` : ""}
                                </p>
                            </div>
                            <div className="flex gap-2 shrink-0">
                                {item.status === "open" && (
                                    <button type="button" onClick={() => handleStatus(item._id, "claimed")} className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold">
                                        Mark Claimed
                                    </button>
                                )}
                                {isStaff && item.status !== "resolved" && (
                                    <button type="button" onClick={() => handleStatus(item._id, "resolved")} className="px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-bold">
                                        Resolve
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

// ==========================================
// 2. HOSTEL EVENT CALENDAR MODULE
// ==========================================
export function EventsCalendarModule({ isStaff = false, onNotify }) {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ title: "", eventDate: "", timeSlot: "05:00 PM", venue: "Recreational Courtyard", category: "General", description: "" });

    const load = async () => {
        setLoading(true);
        try {
            const res = await api.get("/extras/events");
            setEvents(res.data?.events || []);
        } catch {
            // ignore
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await api.post("/extras/events", form);
            setForm({ title: "", eventDate: "", timeSlot: "05:00 PM", venue: "Recreational Courtyard", category: "General", description: "" });
            if (onNotify) onNotify("Hostel event published & residents notified!");
            await load();
        } catch (err) {
            if (onNotify) onNotify(err.response?.data?.message || "Failed to create event");
        }
    };

    const handleDelete = async (id) => {
        try {
            await api.delete(`/extras/events/${id}`);
            if (onNotify) onNotify("Event removed");
            await load();
        } catch {
            // ignore
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {isStaff && (
                <form onSubmit={handleCreate} className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit">
                    <h3 className="text-sm font-extrabold">📅 Schedule Hostel Event</h3>
                    <input required placeholder="Event Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                    <div className="grid grid-cols-2 gap-2">
                        <input required type="date" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                        <input placeholder="Time (e.g. 05:00 PM)" value={form.timeSlot} onChange={(e) => setForm({ ...form, timeSlot: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                    </div>
                    <input placeholder="Venue" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
                        <option value="General">General</option>
                        <option value="Cultural">Cultural</option>
                        <option value="Sports">Sports</option>
                        <option value="Academic">Academic</option>
                        <option value="Inspection">Inspection</option>
                    </select>
                    <textarea rows={2} placeholder="Event details..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                    <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">
                        Publish Event
                    </button>
                </form>
            )}

            <div className={`${isStaff ? "lg:col-span-8" : "lg:col-span-12"} grid grid-cols-1 md:grid-cols-2 gap-4`}>
                {loading ? (
                    <div className="h-36 rounded-2xl bg-slate-200/60 dark:bg-slate-800 animate-pulse col-span-2" />
                ) : events.length === 0 ? (
                    <div className="col-span-2">
                        <EmptyState icon="🗓️" title="No upcoming hostel events" description="Scheduled cultural, inspection, and academic events will appear here." />
                    </div>
                ) : (
                    events.map((ev) => (
                        <div key={ev._id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold uppercase">
                                        {ev.category}
                                    </span>
                                    <span className="text-xs font-bold text-slate-500">
                                        {new Date(ev.eventDate).toLocaleDateString()} • {ev.timeSlot}
                                    </span>
                                </div>
                                <h4 className="text-sm font-extrabold mt-2">{ev.title}</h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{ev.description || "Hostel community event"}</p>
                            </div>
                            <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                                <span className="text-slate-500 font-semibold">📍 {ev.venue}</span>
                                {isStaff && (
                                    <button type="button" onClick={() => handleDelete(ev._id)} className="text-rose-600 font-bold hover:underline">
                                        Delete
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

// ==========================================
// 3. INVENTORY MANAGEMENT MODULE (STAFF)
// ==========================================
export function InventoryModule({ onNotify }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ itemName: "", category: "Furniture", hostelName: "Mother Teresa Girls Hostel", roomNumber: "Common Area", quantity: 1, condition: "Good" });

    const load = async () => {
        setLoading(true);
        try {
            const res = await api.get("/extras/inventory");
            setItems(res.data?.items || []);
        } catch {
            // ignore
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const handleAdd = async (e) => {
        e.preventDefault();
        try {
            await api.post("/extras/inventory", form);
            setForm({ itemName: "", category: "Furniture", hostelName: "Mother Teresa Girls Hostel", roomNumber: "Common Area", quantity: 1, condition: "Good" });
            if (onNotify) onNotify("Inventory item added!");
            await load();
        } catch (err) {
            if (onNotify) onNotify(err.response?.data?.message || "Failed to add inventory");
        }
    };

    const handleCondition = async (id, condition) => {
        try {
            await api.put(`/extras/inventory/${id}`, { condition });
            if (onNotify) onNotify("Inventory condition updated");
            await load();
        } catch {
            // ignore
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleAdd} className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit">
                <h3 className="text-sm font-extrabold">📦 Add Hostel Asset / Inventory</h3>
                <input required placeholder="Asset Name (e.g. Induction Cooktop)" value={form.itemName} onChange={(e) => setForm({ ...form, itemName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
                        <option value="Furniture">Furniture</option>
                        <option value="Appliances">Appliances</option>
                        <option value="Electrical">Electrical</option>
                        <option value="Mess Equipment">Mess Equipment</option>
                        <option value="Safety">Safety</option>
                        <option value="Other">Other</option>
                    </select>
                    <input type="number" min="0" placeholder="Qty" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                </div>
                <input placeholder="Hostel Name" value={form.hostelName} onChange={(e) => setForm({ ...form, hostelName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                <input placeholder="Room / Location" value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">
                    Add to Inventory
                </button>
            </form>

            <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center text-xs text-slate-400">Loading inventory...</div>
                ) : items.length === 0 ? (
                    <div className="p-6">
                        <EmptyState icon="📦" title="No inventory items recorded" description="Track beds, induction cooktops, washing machines, TVs, and room assets here." />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                                <tr>
                                    <th className="p-3 font-bold">Asset</th>
                                    <th className="p-3 font-bold">Hostel / Room</th>
                                    <th className="p-3 font-bold">Qty</th>
                                    <th className="p-3 font-bold">Condition</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {items.map((it) => (
                                    <tr key={it._id}>
                                        <td className="p-3 font-bold">{it.itemName} <span className="block text-[10px] font-normal text-slate-400">{it.category}</span></td>
                                        <td className="p-3">{it.hostelName} • {it.roomNumber}</td>
                                        <td className="p-3 font-bold">{it.quantity}</td>
                                        <td className="p-3">
                                            <select value={it.condition} onChange={(e) => handleCondition(it._id, e.target.value)} className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold">
                                                <option value="Good">Good</option>
                                                <option value="Fair">Fair</option>
                                                <option value="Needs Repair">Needs Repair</option>
                                                <option value="Damaged">Damaged</option>
                                            </select>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

// ==========================================
// 4. REPORTS & ANALYTICS EXPORT MODULE
// ==========================================
export function ReportsModule({ students = [], rooms = [], attendance = [], leaves = [], complaints = [], fees = [], visitors = [], messFeedbacks = [], visitCycles = [] }) {
    const [reportType, setReportType] = useState("students");
    const [search, setSearch] = useState("");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");

    const dataset = useMemo(() => {
        const filterByDate = (dt) => {
            if (!dt) return true;
            const d = new Date(dt);
            if (fromDate && d < new Date(fromDate)) return false;
            if (toDate) {
                const end = new Date(toDate);
                end.setHours(23, 59, 59, 999);
                if (d > end) return false;
            }
            return true;
        };

        let raw = [];
        if (reportType === "students") {
            raw = students.filter((s) => filterByDate(s.createdAt)).map((s) => ({
                Name: s.name,
                StudentID: s.studentId || "-",
                Email: s.email,
                Room: s.roomNumber || "Unassigned",
                Block: s.block || "-",
                Department: s.department || "-",
                Status: s.status || "active"
            }));
        } else if (reportType === "rooms") {
            raw = rooms.map((r) => ({
                Room: r.roomNumber,
                HostelBlock: r.block,
                Floor: r.floor,
                Type: r.acType || r.type,
                Capacity: r.capacity,
                Occupied: r.occupiedBeds,
                Status: r.status
            }));
        } else if (reportType === "fees") {
            raw = fees.filter((f) => filterByDate(f.createdAt)).map((f) => ({
                Student: f.student?.name || "Student",
                FeeType: f.feeType,
                Amount: f.amount,
                Status: f.status,
                DueDate: f.dueDate ? new Date(f.dueDate).toLocaleDateString() : "-",
                Receipt: f.receiptNumber || "-"
            }));
        } else if (reportType === "leaves") {
            raw = leaves.filter((l) => filterByDate(l.createdAt)).map((l) => ({
                Student: l.student?.name || "Student",
                Type: l.leaveType,
                From: l.fromDate ? new Date(l.fromDate).toLocaleDateString() : "-",
                To: l.toDate ? new Date(l.toDate).toLocaleDateString() : "-",
                Destination: l.destination || "-",
                Status: l.status
            }));
        } else if (reportType === "complaints") {
            raw = complaints.filter((c) => filterByDate(c.createdAt)).map((c) => ({
                Title: c.title,
                Category: c.category,
                Priority: c.priority,
                Status: c.status,
                Room: c.roomNumber || "-",
                Date: new Date(c.createdAt).toLocaleDateString()
            }));
        } else if (reportType === "visitors") {
            raw = visitors.filter((v) => filterByDate(v.createdAt)).map((v) => ({
                Visitor: v.visitorName,
                Phone: v.phone || "-",
                Student: v.student?.name || "-",
                Purpose: v.purpose,
                Status: v.status,
                CheckIn: v.checkInTime ? new Date(v.checkInTime).toLocaleString() : "-"
            }));
        } else if (reportType === "gate") {
            raw = visitCycles.filter((c) => filterByDate(c.exitTime || c.createdAt)).map((c) => ({
                CycleID: c.cycleId,
                Student: c.student?.name || "-",
                Status: c.status,
                ExitTime: c.exitTime ? new Date(c.exitTime).toLocaleString() : "-",
                ReturnTime: c.returnTime ? new Date(c.returnTime).toLocaleString() : "-"
            }));
        } else if (reportType === "mess") {
            raw = messFeedbacks.filter((m) => filterByDate(m.createdAt)).map((m) => ({
                Student: m.student?.name || "Resident",
                Meal: m.mealType,
                Rating: m.rating,
                Comment: m.comment || "-",
                Date: new Date(m.createdAt).toLocaleDateString()
            }));
        } else if (reportType === "attendance") {
            raw = attendance.map((a) => ({
                Student: a.student?.name || a.name || "Resident",
                Present: a.present ?? 0,
                Absent: a.absent ?? 0,
                Leave: a.leave ?? 0,
                Percentage: `${a.percentage ?? 0}%`
            }));
        }

        if (!search.trim()) return raw;
        const q = search.toLowerCase();
        return raw.filter((row) => Object.values(row).some((val) => String(val).toLowerCase().includes(q)));
    }, [reportType, search, fromDate, toDate, students, rooms, fees, leaves, complaints, visitors, visitCycles, messFeedbacks, attendance]);

    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h3 className="text-base font-extrabold">📊 Downloadable Reports &amp; Analytics</h3>
                    <p className="text-xs text-slate-500">Filter live MongoDB records and export to PDF, Excel, or CSV.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => exportToPDF(`hostel-${reportType}-report`, `HostelHub ${reportType.toUpperCase()} Report`, dataset)} className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold">
                        📄 Export PDF
                    </button>
                    <button type="button" onClick={() => exportToExcel(`hostel-${reportType}-report`, reportType, dataset)} className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                        📗 Export Excel
                    </button>
                    <button type="button" onClick={() => exportToCSV(`hostel-${reportType}-report`, dataset)} className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">
                        📑 Export CSV
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
                    <option value="students">Student Details</option>
                    <option value="rooms">Room Occupancy</option>
                    <option value="attendance">Attendance Summary</option>
                    <option value="gate">Gate Activity</option>
                    <option value="leaves">Leave Records</option>
                    <option value="complaints">Complaints</option>
                    <option value="mess">Mess Feedback</option>
                    <option value="fees">Fee Collection</option>
                    <option value="visitors">Visitor Records</option>
                </select>
                <input placeholder="Search records..." value={search} onChange={(e) => setSearch(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
                <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs" />
            </div>

            {dataset.length === 0 ? (
                <EmptyState icon="📑" title="No records match this filter" description="Try clearing the date filter or selecting a different report category." />
            ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                            <tr>
                                {Object.keys(dataset[0]).map((h) => (
                                    <th key={h} className="p-3 font-bold text-slate-500">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {dataset.slice(0, 25).map((row, idx) => (
                                <tr key={idx}>
                                    {Object.values(row).map((val, cIdx) => (
                                        <td key={cIdx} className="p-3">{String(val)}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

// ==========================================
// 5. HELP & SUPPORT MODULE
// ==========================================
export function HelpSupportModule() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                <h3 className="text-base font-extrabold">📞 Emergency &amp; Hostel Contacts</h3>
                <div className="space-y-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex justify-between">
                        <span className="font-bold">Director</span>
                        <span>Prof. Dr. Brajesh Varshney</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex justify-between">
                        <span className="font-bold">Faculty In-charge</span>
                        <a href="mailto:parul.potlia@kit.ac.in" className="text-indigo-600 dark:text-indigo-400 font-bold">Ms. Parul Potlia (parul.potlia@kit.ac.in)</a>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex justify-between">
                        <span className="font-bold">Girls Hostel Warden</span>
                        <span>Ms. Preeti</span>
                    </div>
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 flex justify-between font-bold">
                        <span>24/7 Campus Security / SOS</span>
                        <span>Use 🚨 SOS button in top bar</span>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
                <h3 className="text-base font-extrabold">📘 Quick Resident Guidelines</h3>
                <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                    <li>Carry your digital or physical Institute ID card whenever entering or leaving the hostel.</li>
                    <li>Use Face Attendance or Gate Pass QR for every hostel exit and return.</li>
                    <li>Apply for overnight leave in advance for Warden approval.</li>
                    <li>Raise maintenance, electricity, Wi-Fi, or cleaning tickets in the Complaints tab.</li>
                </ul>
            </div>
        </div>
    );
}
