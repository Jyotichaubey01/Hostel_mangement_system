import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../utils/api";
import GirlsHostelFloorMap from "../components/GirlsHostelFloorMap";

const FACILITY_ICONS = [
    { icon: "🍳", title: "Induction Cooktop", desc: "Induction cooktop for preparing snacks." },
    { icon: "🌿", title: "Recreational Courtyard", desc: "Recreational courtyard." },
    { icon: "🧺", title: "Laundry Facility", desc: "Washing machine." },
    { icon: "📺", title: "Common Television", desc: "Television." },
    { icon: "👩‍🏫", title: "Faculty Residence", desc: "Female faculty accommodation." },
    { icon: "🛡️", title: "Secure Recreation", desc: "Supervised and secure recreational space." }
];

const DEFAULT_MANAGEMENT = [
    { role: "Director", name: "Prof. Dr. Brajesh Varshney", icon: "🏛️" },
    { role: "Faculty In-charge", name: "Ms. Parul Potlia", email: "parul.potlia@kit.ac.in", icon: "👩‍🏫" },
    { role: "Warden", name: "Ms. Preeti", icon: "👩‍💼" },
    { role: "Student Representatives", name: "Hostel Student Representatives", icon: "🎓" }
];

const DEFAULT_RULES = [
    "Fees are payable annually.",
    "Students can pay in two semester instalments.",
    "Fees are non-refundable.",
    "Hostel registration must be completed through the institute ERP portal.",
    "Room allotment is approved by Hostel Management.",
    "Students must submit a parent-endorsed undertaking.",
    "Hostel residents must follow hostel rules and regulations.",
    "Students must leave the hostel immediately after final examinations/viva.",
    "Students must return on the institute reopening date.",
    "Only registered hostel residents are permitted to stay.",
    "Students must carry their institute ID card when entering or leaving the hostel.",
    "Room inventory will be physically verified at the end of the session."
];

function MotherTeresaGirlsHostel() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [hostelMeta, setHostelMeta] = useState(null);
    const [rooms, setRooms] = useState([]);
    const [summary, setSummary] = useState({});
    const [students, setStudents] = useState([]);
    const [canManage, setCanManage] = useState(false);
    const [canViewOccupants, setCanViewOccupants] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser));
            } catch {
                setUser(null);
            }
        }
    }, []);

    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [infoRes, roomsRes] = await Promise.all([
                api.get("/hostel/girls-hostel"),
                api.get("/rooms/girls-hostel")
            ]);

            if (infoRes.data) {
                setHostelMeta(infoRes.data);
            }
            if (roomsRes.data) {
                setRooms(roomsRes.data.rooms || []);
                setSummary(roomsRes.data.summary || {});
                setCanManage(Boolean(roomsRes.data.canManage));
                setCanViewOccupants(Boolean(roomsRes.data.canViewOccupants));

                if (roomsRes.data.canManage) {
                    const usersRes = await api.get("/auth/users?role=student");
                    setStudents(usersRes.data?.users || []);
                }
            }
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load Mother Teresa Girls Hostel data.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const dashboardPath = user?.role
        ? user.role === "warden"
            ? "/warden"
            : user.role === "director"
            ? "/director"
            : user.role === "admin"
            ? "/admin"
            : user.role === "parent"
            ? "/parent"
            : "/student"
        : "/";

    const managementList = hostelMeta?.management
        ? hostelMeta.management.map((m, idx) => ({
              ...m,
              icon: DEFAULT_MANAGEMENT[idx]?.icon || "👤"
          }))
        : DEFAULT_MANAGEMENT;

    const rulesList = hostelMeta?.rules || DEFAULT_RULES;
    const erpUrl = hostelMeta?.erpUrl || "https://www.kit.ac.in/pay-fee/";

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <Link
                            to={dashboardPath}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
                        >
                            ← {user ? "Back to Portal" : "Home"}
                        </Link>
                        <div className="hidden sm:block">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">KIT Campus Residence</p>
                            <h1 className="text-sm font-extrabold text-slate-900">Mother Teresa Girls Hostel</h1>
                        </div>
                    </div>

                    <nav className="hidden md:flex items-center gap-1 text-xs font-bold text-slate-600">
                        <a href="#overview" className="px-3 py-2 rounded-lg hover:bg-slate-100 hover:text-rose-600 transition">Overview</a>
                        <a href="#management" className="px-3 py-2 rounded-lg hover:bg-slate-100 hover:text-rose-600 transition">Management</a>
                        <a href="#fees-rules" className="px-3 py-2 rounded-lg hover:bg-slate-100 hover:text-rose-600 transition">Fees &amp; Rules</a>
                        <a href="#floor-map" className="px-3 py-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition">Floor Map</a>
                    </nav>

                    <div className="flex items-center gap-2">
                        <a
                            href={erpUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition"
                        >
                            ERP Registration ↗
                        </a>
                        {!user && (
                            <button
                                type="button"
                                onClick={() => navigate("/login")}
                                className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
                            >
                                Login
                            </button>
                        )}
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
                {/* 1. Hero / Introductory Banner */}
                <section
                    id="overview"
                    className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-rose-900 via-slate-900 to-indigo-950 text-white shadow-xl"
                >
                    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,_#fb7185,_transparent_45%),radial-gradient(circle_at_bottom_left,_#38bdf8,_transparent_45%)]" />
                    <div className="relative p-7 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                        <div className="lg:col-span-7 space-y-5">
                            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-200 text-xs font-bold uppercase tracking-wider">
                                🏛️ Official Campus Accommodation • KIT
                            </span>
                            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
                                Mother Teresa Girls Hostel
                            </h2>
                            <p className="text-slate-200 text-sm sm:text-base max-w-2xl leading-relaxed">
                                A safe, well-supervised, and comfortable residential wing located inside the institute campus (KIT), designed to support academic focus and community living for 138 girl students.
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                                <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-4">
                                    <p className="text-[11px] uppercase tracking-wider text-rose-200 font-bold">Total Capacity</p>
                                    <p className="text-2xl font-black mt-1">138 Girls</p>
                                </div>
                                <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-4">
                                    <p className="text-[11px] uppercase tracking-wider text-rose-200 font-bold">Location</p>
                                    <p className="text-sm font-bold mt-1.5 leading-snug">Inside the institute campus (KIT)</p>
                                </div>
                                <div className="bg-white/10 backdrop-blur border border-white/15 rounded-2xl p-4">
                                    <p className="text-[11px] uppercase tracking-wider text-rose-200 font-bold">Structure</p>
                                    <p className="text-sm font-bold mt-1.5 leading-snug">3 Floors • 24 Rooms (AC &amp; Non-AC)</p>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-3 pt-2">
                                <a
                                    href="#floor-map"
                                    className="px-5 py-3 rounded-xl bg-white text-slate-900 hover:bg-rose-50 text-xs sm:text-sm font-extrabold shadow-md transition"
                                >
                                    Explore 2D Floor Map ↓
                                </a>
                                <a
                                    href={erpUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-extrabold shadow-md transition"
                                >
                                    Register Through Institute ERP ↗
                                </a>
                            </div>
                        </div>

                        {/* Visual Campus Card */}
                        <div className="lg:col-span-5">
                            <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 p-6 space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold uppercase tracking-wider text-rose-200">Campus Wing Snapshot</span>
                                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[11px] font-bold">
                                        24/7 Supervised
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 gap-3 text-xs">
                                    <div className="bg-slate-950/40 rounded-2xl p-3.5 border border-white/10">
                                        <span className="text-xl block mb-1">⬅️</span>
                                        <p className="font-bold text-white">Left Side Wing</p>
                                        <p className="text-slate-300 text-[11px] mt-0.5">Rooms 106–113, 206–213, 306–313</p>
                                    </div>
                                    <div className="bg-slate-950/40 rounded-2xl p-3.5 border border-white/10">
                                        <span className="text-xl block mb-1">➡️</span>
                                        <p className="font-bold text-white">Right Side Campus</p>
                                        <p className="text-slate-300 text-[11px] mt-0.5">Mess, Girls Common Area &amp; Green Garden</p>
                                    </div>
                                    <div className="bg-slate-950/40 rounded-2xl p-3.5 border border-white/10">
                                        <span className="text-xl block mb-1">👩‍🏫</span>
                                        <p className="font-bold text-white">Faculty Residence</p>
                                        <p className="text-slate-300 text-[11px] mt-0.5">Female faculty accommodation on-site</p>
                                    </div>
                                    <div className="bg-slate-950/40 rounded-2xl p-3.5 border border-white/10">
                                        <span className="text-xl block mb-1">🪪</span>
                                        <p className="font-bold text-white">ID Verified Entry</p>
                                        <p className="text-slate-300 text-[11px] mt-0.5">Institute ID mandatory at entry/exit</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Facilities Cards */}
                <section className="space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                        <div>
                            <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600">Hostel Amenities</span>
                            <h2 className="text-2xl font-black text-slate-900 mt-1">Official Hostel Facilities</h2>
                        </div>
                        <p className="text-xs text-slate-500">Thoughtfully equipped for comfort, safety, and daily convenience.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {FACILITY_ICONS.map((item) => (
                            <div
                                key={item.title}
                                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-rose-200 transition flex items-start gap-4"
                            >
                                <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-2xl shrink-0">
                                    {item.icon}
                                </div>
                                <div>
                                    <h3 className="text-sm font-extrabold text-slate-900">{item.title}</h3>
                                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 2. Hostel Management Information */}
                <section id="management" className="space-y-5">
                    <div>
                        <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600">Administration &amp; Oversight</span>
                        <h2 className="text-2xl font-black text-slate-900 mt-1">Hostel Management</h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {managementList.map((member) => (
                            <div
                                key={member.role}
                                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-xl">
                                            {member.icon}
                                        </span>
                                        <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-[10px] font-extrabold uppercase tracking-wider">
                                            {member.role}
                                        </span>
                                    </div>
                                    <h3 className="text-base font-extrabold text-slate-900">{member.name}</h3>
                                    <p className="text-xs text-slate-500 mt-0.5">{member.role}</p>
                                </div>

                                {member.email && (
                                    <a
                                        href={`mailto:${member.email}`}
                                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 break-all"
                                    >
                                        ✉️ {member.email}
                                    </a>
                                )}
                            </div>
                        ))}
                    </div>
                </section>

                {/* 3. Hostel Registration, Fee Details & Rules */}
                <section id="fees-rules" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Fee Structure & ERP Registration */}
                    <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
                        <div>
                            <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600">Fee Structure</span>
                            <h2 className="text-2xl font-black text-slate-900 mt-1">Annual Hostel Fees</h2>
                            <p className="text-xs text-slate-500 mt-1">Annual Hostel Fees (including Mess)</p>
                        </div>

                        <div className="space-y-3">
                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Non-AC Room</p>
                                    <p className="text-xs text-slate-600 mt-0.5">Includes Mess &amp; Standard Amenities</p>
                                </div>
                                <div className="text-2xl font-black text-slate-900">₹73,000</div>
                            </div>

                            <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-50 to-orange-50 border border-rose-200 flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-rose-700">AC Room</p>
                                    <p className="text-xs text-rose-900/75 mt-0.5">Includes Mess &amp; Air Conditioning</p>
                                </div>
                                <div className="text-2xl font-black text-rose-700">₹90,000</div>
                            </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 space-y-3">
                            <p className="text-xs font-semibold text-blue-900 leading-relaxed">
                                Hostel registration and fee payment must be completed through the official institute ERP portal.
                            </p>
                            <a
                                href={erpUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-extrabold shadow-md transition"
                            >
                                Register Through Institute ERP ↗
                            </a>
                        </div>
                    </div>

                    {/* Hostel Rules & Regulations */}
                    <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
                        <div>
                            <span className="text-xs font-extrabold uppercase tracking-wider text-rose-600">Code of Conduct</span>
                            <h2 className="text-2xl font-black text-slate-900 mt-1">Hostel Registration &amp; Rules</h2>
                        </div>

                        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {rulesList.map((rule, index) => (
                                <li
                                    key={index}
                                    className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed"
                                >
                                    <span className="w-6 h-6 rounded-lg bg-rose-100 text-rose-700 font-extrabold flex items-center justify-center shrink-0 text-[11px]">
                                        {index + 1}
                                    </span>
                                    <span>{rule}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                {/* 4. Interactive 2D Hostel Floor Map */}
                {error && (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold">
                        {error}
                    </div>
                )}

                {loading && rooms.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500 text-sm font-semibold">
                        Loading Mother Teresa Girls Hostel floor map &amp; live room availability...
                    </div>
                ) : (
                    <GirlsHostelFloorMap
                        rooms={rooms}
                        summary={summary}
                        user={user}
                        students={students}
                        canManage={canManage}
                        canViewOccupants={canViewOccupants}
                        onRefresh={loadData}
                    />
                )}
            </main>
        </div>
    );
}

export default MotherTeresaGirlsHostel;
