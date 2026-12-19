import { useMemo, useState } from "react";
import api from "../utils/api";

const FLOORS = [
    { id: 0, label: "Ground Floor", range: "Rooms 106 – 113", prefix: "1" },
    { id: 1, label: "First Floor", range: "Rooms 206 – 213", prefix: "2" },
    { id: 2, label: "Second Floor", range: "Rooms 306 – 313", prefix: "3" }
];

const getRoomVisualState = (room) => {
    if (room.status === "maintenance") {
        return {
            key: "maintenance",
            label: "Maintenance",
            cardClass: "border-amber-300 bg-amber-50/90 hover:border-amber-500",
            badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
            dotClass: "bg-amber-500"
        };
    }
    if (room.status === "full" || room.occupiedBeds >= room.capacity) {
        return {
            key: "full",
            label: "Full / Occupied",
            cardClass: "border-rose-300 bg-rose-50/90 hover:border-rose-500",
            badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
            dotClass: "bg-rose-500"
        };
    }
    if (room.occupiedBeds > 0) {
        return {
            key: "partial",
            label: "Partially Occupied",
            cardClass: "border-indigo-300 bg-indigo-50/80 hover:border-indigo-500",
            badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
            dotClass: "bg-indigo-500"
        };
    }
    return {
        key: "available",
        label: "Available",
        cardClass: "border-emerald-300 bg-emerald-50/80 hover:border-emerald-500",
        badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
        dotClass: "bg-emerald-500"
    };
};

function GirlsHostelFloorMap({
    rooms = [],
    summary = {},
    user = null,
    students = [],
    canManage = false,
    canViewOccupants = false,
    onRefresh
}) {
    const [activeFloor, setActiveFloor] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [selectedRoomId, setSelectedRoomId] = useState(null);

    const [selectedStudentId, setSelectedStudentId] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState({ type: "", text: "" });

    const showFeedback = (type, text) => {
        setFeedback({ type, text });
        setTimeout(() => setFeedback({ type: "", text: "" }), 4500);
    };

    const floorRooms = useMemo(() => {
        return rooms
            .filter((r) => Number(r.floor) === activeFloor)
            .sort((a, b) => Number(a.roomNumber) - Number(b.roomNumber));
    }, [rooms, activeFloor]);

    const filteredFloorRooms = useMemo(() => {
        return floorRooms.filter((room) => {
            if (searchQuery.trim()) {
                const q = searchQuery.trim().toLowerCase();
                if (!room.roomNumber.toLowerCase().includes(q)) return false;
            }
            if (statusFilter === "available") {
                return room.status === "available" && room.occupiedBeds < room.capacity;
            }
            if (statusFilter === "occupied") {
                return room.occupiedBeds > 0 || room.status === "full";
            }
            if (statusFilter === "maintenance") {
                return room.status === "maintenance";
            }
            return true;
        });
    }, [floorRooms, searchQuery, statusFilter]);

    const selectedRoom = useMemo(() => {
        if (!selectedRoomId) return floorRooms[0] || null;
        return rooms.find((r) => r._id === selectedRoomId) || floorRooms[0] || null;
    }, [rooms, floorRooms, selectedRoomId]);

    const handleFloorChange = (floorId) => {
        setActiveFloor(floorId);
        const firstOnFloor = rooms.find((r) => Number(r.floor) === floorId);
        setSelectedRoomId(firstOnFloor?._id || null);
    };

    const handleAllocate = async (e) => {
        e.preventDefault();
        if (!selectedRoom || !selectedStudentId) return;
        setSubmitting(true);
        try {
            const res = await api.post("/rooms/allocate", {
                roomId: selectedRoom._id,
                studentId: selectedStudentId
            });
            showFeedback("success", res.data?.message || `Allocated Room ${selectedRoom.roomNumber} successfully.`);
            setSelectedStudentId("");
            if (onRefresh) await onRefresh();
        } catch (err) {
            showFeedback("error", err.response?.data?.message || "Failed to allocate room.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleVacate = async (studentId) => {
        if (!selectedRoom || !studentId) return;
        setSubmitting(true);
        try {
            const res = await api.post("/rooms/vacate", {
                roomId: selectedRoom._id,
                studentId
            });
            showFeedback("success", res.data?.message || "Student vacated from room.");
            if (onRefresh) await onRefresh();
        } catch (err) {
            showFeedback("error", err.response?.data?.message || "Failed to vacate student.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggleMaintenance = async () => {
        if (!selectedRoom) return;
        const nextStatus = selectedRoom.status === "maintenance" ? "available" : "maintenance";
        setSubmitting(true);
        try {
            const res = await api.put(`/rooms/${selectedRoom._id}/status`, {
                status: nextStatus,
                maintenanceNotes: nextStatus === "maintenance" ? "Marked under maintenance from floor map" : ""
            });
            showFeedback("success", res.data?.message || `Room ${selectedRoom.roomNumber} updated.`);
            if (onRefresh) await onRefresh();
        } catch (err) {
            showFeedback("error", err.response?.data?.message || "Failed to update room status.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleStudentRequest = async () => {
        if (!selectedRoom) return;
        setSubmitting(true);
        try {
            const res = await api.post("/rooms/request", {
                roomId: selectedRoom._id,
                preferredSide: selectedRoom.side || "Left Side",
                preferredView: selectedRoom.view || "Garden View"
            });
            showFeedback("success", res.data?.message || `Allocation request submitted for Room ${selectedRoom.roomNumber}.`);
        } catch (err) {
            showFeedback("error", err.response?.data?.message || "Could not submit allocation request.");
        } finally {
            setSubmitting(false);
        }
    };

    const activeFloorMeta = FLOORS.find((f) => f.id === activeFloor);
    const totalRoomsCount = summary.totalRooms ?? rooms.length;
    const totalCap = summary.totalCapacity ?? rooms.reduce((s, r) => s + (r.capacity || 0), 0);
    const totalOcc = summary.totalOccupiedBeds ?? rooms.reduce((s, r) => s + (r.occupiedBeds || 0), 0);
    const availRoomsCount = summary.availableRooms ?? rooms.filter((r) => r.status === "available" && r.occupiedBeds < r.capacity).length;
    const occRoomsCount = summary.occupiedRooms ?? rooms.filter((r) => r.occupiedBeds > 0).length;

    const selectedVisual = selectedRoom ? getRoomVisualState(selectedRoom) : null;
    const isOwnSelectedRoom = Boolean(
        user && selectedRoom?.occupants?.some((o) => o._id === user._id || o._id === user.id)
    );
    const showOccupantsList = canViewOccupants || isOwnSelectedRoom;

    return (
        <section id="floor-map" className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Header + Summary Stats */}
            <div className="p-6 md:p-8 border-b border-slate-200 bg-gradient-to-r from-slate-900 via-slate-800 to-rose-950 text-white">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    <div>
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-200 text-xs font-bold uppercase tracking-wider mb-3">
                            📐 Architectural 2D Floor Plan
                        </span>
                        <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                            Interactive Hostel Floor Map
                        </h2>
                        <p className="text-slate-300 text-sm mt-1 max-w-2xl">
                            Explore all 3 floors of Mother Teresa Girls Hostel. Click any room on the Left Side wing to inspect capacity, occupancy, and manage allocations.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
                        <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl px-4 py-3">
                            <p className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">Total Rooms</p>
                            <p className="text-xl font-black mt-0.5">{totalRoomsCount}</p>
                        </div>
                        <div className="bg-emerald-500/15 border border-emerald-400/25 rounded-2xl px-4 py-3">
                            <p className="text-[11px] uppercase tracking-wider text-emerald-200 font-semibold">Available</p>
                            <p className="text-xl font-black text-emerald-300 mt-0.5">{availRoomsCount}</p>
                        </div>
                        <div className="bg-rose-500/15 border border-rose-400/25 rounded-2xl px-4 py-3">
                            <p className="text-[11px] uppercase tracking-wider text-rose-200 font-semibold">Occupied Rooms</p>
                            <p className="text-xl font-black text-rose-300 mt-0.5">{occRoomsCount}</p>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl px-4 py-3">
                            <p className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold">Bed Occupancy</p>
                            <p className="text-xl font-black mt-0.5">
                                {totalOcc} <span className="text-xs font-semibold text-slate-300">/ {totalCap}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Controls Bar: Floor Tabs, Search, Status Filter, Legend */}
            <div className="p-4 md:p-6 bg-slate-50 border-b border-slate-200 space-y-4">
                <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
                    {/* Floor Selection Tabs */}
                    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Hostel Floors">
                        {FLOORS.map((floor) => {
                            const isActive = activeFloor === floor.id;
                            return (
                                <button
                                    key={floor.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => handleFloorChange(floor.id)}
                                    className={`px-4 py-2.5 rounded-xl text-left transition-all border ${
                                        isActive
                                            ? "bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-600/20"
                                            : "bg-white text-slate-700 border-slate-200 hover:border-rose-300 hover:bg-rose-50/50"
                                    }`}
                                >
                                    <div className="text-xs font-extrabold">{floor.label}</div>
                                    <div className={`text-[11px] ${isActive ? "text-rose-100" : "text-slate-500"}`}>
                                        {floor.range}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Search & Filters */}
                    <div className="flex flex-col sm:flex-row gap-2.5">
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search room (e.g. 106)..."
                                aria-label="Search by room number"
                                className="w-full sm:w-52 pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                            />
                        </div>

                        <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
                            {[
                                { id: "all", label: "All" },
                                { id: "available", label: "Available" },
                                { id: "occupied", label: "Occupied" },
                                { id: "maintenance", label: "Maintenance" }
                            ].map((f) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setStatusFilter(f.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                        statusFilter === f.id
                                            ? "bg-slate-900 text-white"
                                            : "text-slate-600 hover:bg-slate-100"
                                    }`}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
                    <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">Legend:</span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Available
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span> Partially Occupied
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Full / Occupied
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Maintenance
                    </span>
                </div>
            </div>

            {feedback.text && (
                <div
                    className={`mx-6 mt-4 p-3.5 rounded-xl text-xs font-bold border flex items-center justify-between ${
                        feedback.type === "error"
                            ? "bg-rose-50 border-rose-200 text-rose-800"
                            : "bg-emerald-50 border-emerald-200 text-emerald-800"
                    }`}
                >
                    <span>{feedback.text}</span>
                    <button type="button" onClick={() => setFeedback({ type: "", text: "" })} className="ml-4 opacity-70 hover:opacity-100">
                        ✕
                    </button>
                </div>
            )}

            {/* Main Interactive Area: Architectural 2D Map + Room Details Panel */}
            <div className="p-4 md:p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Architectural 2D Floor Map (LEFT SIDE = Rooms, RIGHT SIDE = Mess, Girls Common Area, Green Garden) */}
                <div className="xl:col-span-8 bg-slate-100/80 rounded-2xl border-2 border-dashed border-slate-300 p-3 sm:p-5 overflow-x-auto">
                    <div className="min-w-[540px]">
                        {/* Direction Banner */}
                        <div className="grid grid-cols-12 gap-3 mb-3 items-center">
                            <div className="col-span-6 flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm">
                                <span className="text-[11px] font-black uppercase tracking-wider text-slate-800">
                                    ⬅️ LEFT SIDE — RESIDENTIAL WING
                                </span>
                                <span className="text-[11px] font-bold text-rose-600">{activeFloorMeta?.label}</span>
                            </div>
                            <div className="col-span-1 text-center text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                PATH
                            </div>
                            <div className="col-span-5 flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm">
                                <span className="text-[11px] font-black uppercase tracking-wider text-slate-800">
                                    RIGHT SIDE — SHARED CAMPUS ➡️
                                </span>
                                <span className="text-[10px] font-semibold text-emerald-700">All Floors</span>
                            </div>
                        </div>

                        {/* Blueprint Grid: Left Side Rooms | Central Corridor | Right Side Facilities */}
                        <div className="grid grid-cols-12 gap-3 items-stretch">
                            {/* LEFT SIDE: Rooms 106-113 / 206-213 / 306-313 */}
                            <div className="col-span-6 space-y-2.5 bg-white/70 p-3 rounded-2xl border border-slate-200">
                                <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold px-1 pb-1 border-b border-slate-200">
                                    <span>Hostel Rooms ({activeFloorMeta?.range})</span>
                                    <span>{filteredFloorRooms.length} shown</span>
                                </div>

                                {filteredFloorRooms.length === 0 ? (
                                    <div className="py-12 text-center text-sm text-slate-500">
                                        No rooms match your current search or filter on this floor.
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {filteredFloorRooms.map((room) => {
                                            const visual = getRoomVisualState(room);
                                            const isSelected = selectedRoom?._id === room._id;
                                            return (
                                                <button
                                                    key={room._id}
                                                    type="button"
                                                    onClick={() => setSelectedRoomId(room._id)}
                                                    className={`w-full text-left p-3 rounded-xl border-2 transition-all flex items-center justify-between gap-3 ${
                                                        visual.cardClass
                                                    } ${
                                                        isSelected
                                                            ? "ring-2 ring-rose-600 ring-offset-2 shadow-md"
                                                            : "shadow-sm"
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0 shadow-xs">
                                                            <span className="text-[10px] font-bold text-slate-400 uppercase leading-none">Room</span>
                                                            <span className="text-base font-black text-slate-900 leading-tight">{room.roomNumber}</span>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${visual.badgeClass}`}>
                                                                    <span className={`w-1.5 h-1.5 rounded-full ${visual.dotClass}`}></span>
                                                                    {visual.label}
                                                                </span>
                                                                <span className="px-1.5 py-0.5 rounded bg-white/90 border border-slate-200 text-[10px] font-bold text-slate-700">
                                                                    {room.acType || "Non-AC"}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-1.5 mt-1.5">
                                                                {Array.from({ length: room.capacity }).map((_, idx) => (
                                                                    <span
                                                                        key={idx}
                                                                        title={idx < room.occupiedBeds ? "Occupied Bed" : "Available Bed"}
                                                                        className={`w-2.5 h-2.5 rounded-sm border ${
                                                                            idx < room.occupiedBeds
                                                                                ? "bg-rose-500 border-rose-600"
                                                                                : "bg-white border-slate-300"
                                                                        }`}
                                                                    />
                                                                ))}
                                                                <span className="text-[11px] font-semibold text-slate-600 ml-1">
                                                                    {room.occupiedBeds}/{room.capacity} Beds
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="text-right shrink-0">
                                                        <span className="text-xs font-bold text-slate-500 block">🚪 Door</span>
                                                        <span className="text-[10px] font-semibold text-rose-600">Inspect →</span>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* CENTER: Architectural Corridor */}
                            <div className="col-span-1 flex flex-col items-center justify-between py-4 px-1 bg-slate-200/80 rounded-2xl border border-slate-300">
                                <div className="text-center">
                                    <span className="text-xs block">🚪</span>
                                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-600">Entry</span>
                                </div>
                                <div className="writing-mode-vertical text-[10px] font-black tracking-[0.25em] uppercase text-slate-500 select-none rotate-180" style={{ writingMode: "vertical-rl" }}>
                                    MAIN CORRIDOR • {activeFloorMeta?.label}
                                </div>
                                <div className="text-center">
                                    <span className="text-xs block">🪜</span>
                                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-600">Stairs</span>
                                </div>
                            </div>

                            {/* RIGHT SIDE: MESS, GIRLS COMMON AREA, GREEN GARDEN */}
                            <div className="col-span-5 flex flex-col gap-3 bg-white/70 p-3 rounded-2xl border border-slate-200">
                                <div className="text-[11px] text-slate-500 font-semibold px-1 pb-1 border-b border-slate-200 flex items-center justify-between">
                                    <span>Right Side Common Zones</span>
                                    <span>Shared</span>
                                </div>

                                {/* MESS */}
                                <div className="flex-1 min-h-[150px] rounded-2xl bg-gradient-to-br from-amber-50 to-orange-100/80 border-2 border-amber-300 p-4 flex flex-col justify-between shadow-sm">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 text-[10px] font-extrabold uppercase">
                                                Right Side • Dining
                                            </span>
                                            <h4 className="text-base font-black text-amber-950 mt-2">🍽️ MESS</h4>
                                        </div>
                                        <span className="text-2xl">🍲</span>
                                    </div>
                                    <p className="text-xs text-amber-900/80 leading-relaxed mt-2">
                                        Hygienic hostel dining hall serving nutritious meals included in annual hostel fees.
                                    </p>
                                </div>

                                {/* GIRLS COMMON AREA */}
                                <div className="flex-1 min-h-[150px] rounded-2xl bg-gradient-to-br from-rose-50 to-pink-100/80 border-2 border-rose-300 p-4 flex flex-col justify-between shadow-sm">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <span className="px-2 py-0.5 rounded-full bg-rose-200/80 text-rose-900 text-[10px] font-extrabold uppercase">
                                                Right Side • Near Mess
                                            </span>
                                            <h4 className="text-base font-black text-rose-950 mt-2">🛋️ GIRLS COMMON AREA</h4>
                                        </div>
                                        <span className="text-2xl">📺</span>
                                    </div>
                                    <p className="text-xs text-rose-900/80 leading-relaxed mt-2">
                                        Supervised &amp; secure recreational space with Television, Induction Cooktop &amp; Washing Machine access.
                                    </p>
                                </div>

                                {/* GREEN GARDEN */}
                                <div className="flex-1 min-h-[150px] rounded-2xl bg-gradient-to-br from-emerald-50 to-green-100/80 border-2 border-emerald-300 p-4 flex flex-col justify-between shadow-sm">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <span className="px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900 text-[10px] font-extrabold uppercase">
                                                Right Side • Outdoor
                                            </span>
                                            <h4 className="text-base font-black text-emerald-950 mt-2">🌿 GREEN GARDEN</h4>
                                        </div>
                                        <span className="text-2xl">🌳</span>
                                    </div>
                                    <p className="text-xs text-emerald-900/80 leading-relaxed mt-2">
                                        Lush landscaped recreational courtyard and open green space inside the secure KIT campus.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Room Details & Allocation Panel */}
                <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sticky top-6">
                    {!selectedRoom ? (
                        <div className="py-16 text-center text-slate-500 text-sm">
                            Select a room from the floor map to view details.
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {/* Room Header */}
                            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                                <div>
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
                                        {FLOORS.find((f) => f.id === Number(selectedRoom.floor))?.label || `Floor ${selectedRoom.floor}`} • {selectedRoom.side || "Left Side"}
                                    </span>
                                    <h3 className="text-2xl font-black text-slate-900 mt-0.5">
                                        Room {selectedRoom.roomNumber}
                                    </h3>
                                </div>
                                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${selectedVisual?.badgeClass}`}>
                                    {selectedVisual?.label}
                                </span>
                            </div>

                            {/* Key Metrics */}
                            <div className="grid grid-cols-3 gap-2.5 text-center">
                                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                                    <p className="text-[10px] font-bold uppercase text-slate-500">Room Type</p>
                                    <p className="text-sm font-extrabold text-slate-900 mt-0.5">{selectedRoom.acType || "Non-AC"}</p>
                                </div>
                                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                                    <p className="text-[10px] font-bold uppercase text-slate-500">Capacity</p>
                                    <p className="text-sm font-extrabold text-slate-900 mt-0.5">{selectedRoom.capacity} Beds</p>
                                </div>
                                <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200">
                                    <p className="text-[10px] font-bold uppercase text-slate-500">Occupied</p>
                                    <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                                        {selectedRoom.occupiedBeds} / {selectedRoom.capacity}
                                    </p>
                                </div>
                            </div>

                            {/* Facilities */}
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Room Facilities</h4>
                                <div className="flex flex-wrap gap-1.5">
                                    {(selectedRoom.facilities || []).map((fac, idx) => (
                                        <span
                                            key={idx}
                                            className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold"
                                        >
                                            ✓ {fac}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            {/* Occupants Section (Permission-aware) */}
                            <div className="pt-2 border-t border-slate-100">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                                    Allocated Residents ({selectedRoom.occupiedBeds})
                                </h4>

                                {!showOccupantsList ? (
                                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                                        {selectedRoom.occupiedBeds > 0
                                            ? `${selectedRoom.occupiedBeds} bed(s) currently occupied. Sign in as authorized Warden / Admin to view resident details.`
                                            : "All beds in this room are currently vacant."}
                                    </div>
                                ) : selectedRoom.occupants && selectedRoom.occupants.length > 0 ? (
                                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                                        {selectedRoom.occupants.map((occ) => (
                                            <div
                                                key={occ._id}
                                                className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2"
                                            >
                                                <div className="min-w-0">
                                                    <p className="text-xs font-bold text-slate-900 truncate">{occ.name}</p>
                                                    <p className="text-[11px] text-slate-600 truncate">
                                                        {occ.studentId || "ID N/A"} • {occ.department || "Student"}
                                                    </p>
                                                    <p className="text-[10px] text-slate-500 truncate">{occ.email}</p>
                                                </div>
                                                {canManage && (
                                                    <button
                                                        type="button"
                                                        disabled={submitting}
                                                        onClick={() => handleVacate(occ._id)}
                                                        className="px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 text-[11px] font-bold shrink-0 transition"
                                                    >
                                                        Vacate
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                                        No students currently allocated to Room {selectedRoom.roomNumber}.
                                    </div>
                                )}
                            </div>

                            {/* Staff Room Allocation Controls */}
                            {canManage && (
                                <div className="pt-3 border-t border-slate-200 space-y-3">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                                        Warden / Admin Allocation Controls
                                    </h4>

                                    <form onSubmit={handleAllocate} className="space-y-2.5">
                                        <select
                                            value={selectedStudentId}
                                            onChange={(e) => setSelectedStudentId(e.target.value)}
                                            disabled={
                                                submitting ||
                                                selectedRoom.status === "maintenance" ||
                                                selectedRoom.occupiedBeds >= selectedRoom.capacity
                                            }
                                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:bg-slate-100"
                                        >
                                            <option value="">-- Select Registered Student --</option>
                                            {students.map((st) => (
                                                <option key={st._id} value={st._id}>
                                                    {st.name} ({st.studentId || st.email}){st.roomNumber ? ` [Room ${st.roomNumber}]` : ""}
                                                </option>
                                            ))}
                                        </select>

                                        <button
                                            type="submit"
                                            disabled={
                                                submitting ||
                                                !selectedStudentId ||
                                                selectedRoom.status === "maintenance" ||
                                                selectedRoom.occupiedBeds >= selectedRoom.capacity
                                            }
                                            className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white text-xs font-bold transition shadow-sm"
                                        >
                                            {selectedRoom.status === "maintenance"
                                                ? "Room Under Maintenance"
                                                : selectedRoom.occupiedBeds >= selectedRoom.capacity
                                                ? "Room Already Full"
                                                : submitting
                                                ? "Allocating..."
                                                : `Allocate to Room ${selectedRoom.roomNumber}`}
                                        </button>
                                    </form>

                                    <button
                                        type="button"
                                        disabled={submitting}
                                        onClick={handleToggleMaintenance}
                                        className="w-full py-2 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
                                    >
                                        {selectedRoom.status === "maintenance"
                                            ? "Mark Room Available"
                                            : "Mark Under Maintenance"}
                                    </button>
                                </div>
                            )}

                            {/* Student Allocation Request Button */}
                            {user?.role === "student" &&
                                !isOwnSelectedRoom &&
                                selectedRoom.status === "available" &&
                                selectedRoom.occupiedBeds < selectedRoom.capacity && (
                                    <div className="pt-3 border-t border-slate-200">
                                        <button
                                            type="button"
                                            disabled={submitting}
                                            onClick={handleStudentRequest}
                                            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm"
                                        >
                                            {submitting ? "Submitting..." : `Request Room ${selectedRoom.roomNumber}`}
                                        </button>
                                    </div>
                                )}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

export default GirlsHostelFloorMap;
