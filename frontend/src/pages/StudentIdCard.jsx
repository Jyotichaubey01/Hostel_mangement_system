import { useEffect, useState, useRef } from "react";
import StudentNavbar from "../components/StudentNavbar";
import axios from "axios";
import { API_BASE_URL } from "../utils/api";

function StudentIdCard() {
    const [user, setUser] = useState({
        name: "Aman Sharma",
        studentId: "HST-2026-0842",
        email: "aman.student@hostel.edu",
        role: "student",
        roomNumber: "204",
        block: "Block A - Nalanda Hall",
        department: "Computer Science & Engineering",
        year: "3rd Year (Semester 5)",
        bloodGroup: "O+",
        phone: "+91 98765 43210",
        emergencyContact: "+91 91234 56789"
    });
    const [loading, setLoading] = useState(false);
    const cardRef = useRef(null);

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            try {
                const parsed = JSON.parse(storedUser);
                setUser((prev) => ({
                    ...prev,
                    ...parsed,
                    studentId: parsed.studentId || `HST-2026-${String(parsed.id || "0842").slice(-4).toUpperCase()}`
                }));
            } catch (e) {
                console.error(e);
            }
        }

        const token = localStorage.getItem("token");
        if (token) {
            setLoading(true);
            axios.get(`${API_BASE_URL}/auth/profile`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then((res) => {
                if (res.data && res.data.user) {
                    setUser((prev) => ({
                        ...prev,
                        ...res.data.user,
                        studentId: res.data.user.studentId || prev.studentId
                    }));
                }
            })
            .catch(() => {})
            .finally(() => setLoading(false));
        }
    }, []);

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">
            <div className="print:hidden">
                <StudentNavbar />
            </div>

            <main className="max-w-4xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 print:hidden">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
                            Smart Identity Badge
                        </span>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                            Student Hostel ID Card 🪪
                        </h1>
                        <p className="text-sm text-slate-500">
                            Official digital verification badge for hostel campus access, mess entry & gate check.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={handlePrint}
                            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95"
                        >
                            🖨️ Print / Download PDF
                        </button>
                    </div>
                </div>

                {/* ID Card Display */}
                <div className="flex justify-center">
                    <div
                        ref={cardRef}
                        className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200 relative print:shadow-none print:border-2 print:border-black"
                    >
                        {/* Card Header */}
                        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-5 text-center relative">
                            <div className="absolute top-3 left-4 text-2xl">🏛️</div>
                            <h2 className="text-base font-bold uppercase tracking-wider">
                                National Institute Hostel
                            </h2>
                            <p className="text-[11px] text-blue-200 uppercase tracking-widest font-medium">
                                Resident Student Identity Card
                            </p>
                            <span className="inline-block mt-1 text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full font-semibold">
                                Valid: 2026 – 2027
                            </span>
                        </div>

                        {/* Card Body */}
                        <div className="p-6">
                            <div className="flex flex-col items-center text-center pb-5 border-b border-slate-100">
                                {/* Photo Avatar */}
                                <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-indigo-500 to-blue-400 p-1 shadow-md mb-3">
                                    <div className="w-full h-full bg-white rounded-xl flex items-center justify-center text-3xl font-black text-indigo-700">
                                        {user.name ? user.name.charAt(0).toUpperCase() : "S"}
                                    </div>
                                </div>

                                <h3 className="text-xl font-bold text-slate-900">{user.name}</h3>
                                <p className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full mt-1">
                                    {user.studentId}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">
                                    {user.department} • {user.year}
                                </p>
                            </div>

                            {/* Details Grid */}
                            <div className="grid grid-cols-2 gap-3 py-4 text-xs">
                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Room & Bed</span>
                                    <strong className="text-slate-800 text-sm font-bold">Room {user.roomNumber || "204"}</strong>
                                    <p className="text-[11px] text-slate-500">{user.block || "Block A"}</p>
                                </div>

                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Blood Group</span>
                                    <strong className="text-rose-600 text-sm font-bold">{user.bloodGroup || "O+"}</strong>
                                    <p className="text-[11px] text-slate-500">Verified Medical</p>
                                </div>

                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Student Contact</span>
                                    <strong className="text-slate-800 font-medium block truncate">{user.phone || "+91 9876543210"}</strong>
                                    <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
                                </div>

                                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Emergency Contact</span>
                                    <strong className="text-slate-800 font-medium block">{user.emergencyContact || "+91 9123456789"}</strong>
                                    <p className="text-[10px] text-slate-500">Parent / Guardian</p>
                                </div>
                            </div>

                            {/* Simulated QR & Barcode Section */}
                            <div className="mt-2 pt-4 border-t border-dashed border-slate-200 flex items-center justify-between">
                                <div className="space-y-1">
                                    <div className="font-mono text-[9px] text-slate-400 tracking-wider">
                                        SECURE ID TOKEN: {String(user.studentId || "0842").replace(/[^a-zA-Z0-9]/g, "")}99X
                                    </div>
                                    <div className="text-[10px] text-emerald-600 flex items-center gap-1 font-semibold">
                                        <span>●</span> Official Hostel Resident
                                    </div>
                                </div>

                                {/* QR Code Simulation */}
                                <div className="w-14 h-14 bg-slate-900 rounded-lg p-1.5 flex flex-col justify-between items-center shadow-inner">
                                    <div className="grid grid-cols-4 gap-0.5 w-full h-full">
                                        {Array.from({ length: 16 }).map((_, i) => (
                                            <div
                                                key={i}
                                                className={`rounded-[1px] ${
                                                    i % 2 === 0 || i % 5 === 0 ? "bg-white" : "bg-transparent"
                                                }`}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Card Footer */}
                        <div className="bg-slate-100 px-5 py-2.5 text-center text-[10px] text-slate-500 border-t border-slate-200 font-medium">
                            If found, please return to Warden Office, Nalanda Hostel Block A.
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default StudentIdCard;
