import { useEffect, useState } from "react";
import StudentNavbar from "../components/StudentNavbar";
import axios from "axios";
import { API_BASE_URL } from "../utils/api";

function StudentAttendance() {
    const [stats, setStats] = useState({
        totalDays: 28,
        presentDays: 26,
        absentDays: 1,
        leaveDays: 1,
        attendancePercentage: 92.8
    });

    const [records, setRecords] = useState([
        { date: "2026-11-24", status: "Present", checkInTime: "08:15 PM", remarks: "Night Roll-Call Verified" },
        { date: "2026-11-23", status: "Present", checkInTime: "07:55 PM", remarks: "Biometric Verified" },
        { date: "2026-11-22", status: "Present", checkInTime: "08:02 PM", remarks: "Night Roll-Call Verified" },
        { date: "2026-11-21", status: "On Leave", checkInTime: "--", remarks: "Weekend Gate Pass Approved" },
        { date: "2026-11-20", status: "Present", checkInTime: "08:20 PM", remarks: "Night Roll-Call Verified" },
        { date: "2026-11-19", status: "Absent", checkInTime: "--", remarks: "Unexcused Absence - Fine Alert" },
        { date: "2026-11-18", status: "Present", checkInTime: "07:45 PM", remarks: "Biometric Verified" }
    ]);

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (token) {
            axios
                .get(`${API_BASE_URL}/attendance/my`, {
                    headers: { Authorization: `Bearer ${token}` }
                })
                .then((res) => {
                    if (res.data && res.data.records && res.data.records.length > 0) {
                        setStats({
                            totalDays: res.data.totalDays,
                            presentDays: res.data.presentDays,
                            absentDays: res.data.absentDays,
                            leaveDays: res.data.leaveDays,
                            attendancePercentage: res.data.attendancePercentage
                        });
                        setRecords(res.data.records);
                    }
                })
                .catch(() => {});
        }
    }, []);

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">
            <StudentNavbar />

            <main className="max-w-6xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="mb-8">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">
                        Daily Roll-Call & Night Curfew
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                        Attendance Records 📋
                    </h1>
                    <p className="text-sm text-slate-500">
                        Track mandatory night roll-call attendance, biometric punch-ins, and minimum criteria.
                    </p>
                </div>

                {/* Metric Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                        <span className="text-xs text-slate-400 font-bold uppercase">Monthly Attendance</span>
                        <div className="flex items-baseline gap-2 mt-1">
                            <span className="text-2xl font-black text-slate-900">{stats.attendancePercentage}%</span>
                            <span className="text-[10px] text-emerald-600 font-bold">Good Standing</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3">
                            <div
                                className="bg-emerald-500 h-1.5 rounded-full"
                                style={{ width: `${stats.attendancePercentage}%` }}
                            ></div>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                        <span className="text-xs text-slate-400 font-bold uppercase">Days Present</span>
                        <div className="text-2xl font-black text-emerald-600 mt-1">{stats.presentDays} Days</div>
                        <span className="text-[10px] text-slate-400">Out of {stats.totalDays} sessions</span>
                    </div>

                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                        <span className="text-xs text-slate-400 font-bold uppercase">Authorized Leave</span>
                        <div className="text-2xl font-black text-blue-600 mt-1">{stats.leaveDays} Day</div>
                        <span className="text-[10px] text-slate-400">With valid outstation pass</span>
                    </div>

                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                        <span className="text-xs text-slate-400 font-bold uppercase">Unexcused Absences</span>
                        <div className="text-2xl font-black text-rose-600 mt-1">{stats.absentDays} Day</div>
                        <span className="text-[10px] text-rose-500">Curfew violation notice</span>
                    </div>
                </div>

                {/* Attendance Log Table */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            <span>📅</span> Recent Attendance History
                        </h2>
                        <span className="text-xs text-slate-400">Curfew cutoff: 09:00 PM</span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                                <tr>
                                    <th className="py-3 px-4">Date</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4">Check-in Time</th>
                                    <th className="py-3 px-4">Verification Remarks</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {records.map((r, i) => (
                                    <tr key={i} className="hover:bg-slate-50 transition">
                                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                                            {new Date(r.date).toLocaleDateString("en-US", {
                                                weekday: "short",
                                                year: "numeric",
                                                month: "short",
                                                day: "numeric"
                                            })}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <span
                                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                                                    r.status === "Present"
                                                        ? "bg-emerald-100 text-emerald-700"
                                                        : r.status === "On Leave"
                                                        ? "bg-blue-100 text-blue-700"
                                                        : "bg-rose-100 text-rose-700 font-black"
                                                }`}
                                            >
                                                {r.status}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 text-slate-700 font-mono font-medium">
                                            {r.checkInTime}
                                        </td>
                                        <td className="py-3.5 px-4 text-slate-500">
                                            {r.remarks || "Standard check-in"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default StudentAttendance;
