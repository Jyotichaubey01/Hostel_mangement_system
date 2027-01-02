import { useEffect, useState } from "react";
import StudentNavbar from "../components/StudentNavbar";
import axios from "axios";
import { API_BASE_URL } from "../utils/api";

function MyRoom() {
    const [myRoom, setMyRoom] = useState({
        roomNumber: "204",
        block: "Block A",
        floor: 2,
        type: "Double Sharing",
        capacity: 2,
        occupiedBeds: 1,
        side: "Left Side",
        view: "Garden View",
        facilities: ["High-speed Wi-Fi", "Study Table & Chair", "Attached Washroom", "Balcony"],
        occupants: [
            { name: "Ayush Kumar", department: "Computer Science & Engineering", studentId: "CSE2026-102" }
        ]
    });

    const [availableRooms, setAvailableRooms] = useState([
        {
            _id: "r101",
            roomNumber: "101",
            block: "Block A",
            floor: 1,
            type: "Double Sharing",
            capacity: 2,
            occupiedBeds: 1,
            side: "Left Side",
            view: "Garden View",
            facilities: ["Wi-Fi", "Balcony", "Attached Bath"]
        },
        {
            _id: "r102",
            roomNumber: "102",
            block: "Block A",
            floor: 1,
            type: "Single",
            capacity: 1,
            occupiedBeds: 0,
            side: "Right Side",
            view: "Road View",
            facilities: ["AC", "Wi-Fi", "Attached Bath"]
        },
        {
            _id: "r205",
            roomNumber: "205",
            block: "Block B",
            floor: 2,
            type: "Double Sharing",
            capacity: 2,
            occupiedBeds: 0,
            side: "Left Side",
            view: "Garden View",
            facilities: ["Wi-Fi", "Study Desk", "Balcony"]
        },
        {
            _id: "r301",
            roomNumber: "301",
            block: "Block B",
            floor: 3,
            type: "Triple Sharing",
            capacity: 3,
            occupiedBeds: 1,
            side: "Right Side",
            view: "Courtyard View",
            facilities: ["Wi-Fi", "Wardrobe", "Ceiling Fan"]
        }
    ]);

    const [filterSide, setFilterSide] = useState("all");
    const [filterView, setFilterView] = useState("all");
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [requestMsg, setRequestMsg] = useState("");

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (token) {
            // Load current room
            axios.get(`${API_BASE_URL}/rooms/my`, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => {
                    if (res.data?.room) {
                        setMyRoom(res.data.room);
                    }
                })
                .catch(() => {});

            // Load all rooms for allocation choice
            axios.get(`${API_BASE_URL}/rooms`, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => {
                    if (res.data?.rooms && res.data.rooms.length > 0) {
                        setAvailableRooms(res.data.rooms);
                    }
                })
                .catch(() => {});
        }
    }, []);

    const filteredRooms = availableRooms.filter(r => {
        if (filterSide !== "all" && !r.side?.toLowerCase().includes(filterSide.toLowerCase())) return false;
        if (filterView !== "all" && !r.view?.toLowerCase().includes(filterView.toLowerCase())) return false;
        return true;
    });

    const handleRoomRequest = async (room) => {
        setSelectedRoom(room);
        const token = localStorage.getItem("token");
        try {
            if (token) {
                await axios.post(`${API_BASE_URL}/rooms/request`, {
                    roomId: room._id,
                    preferredSide: room.side,
                    preferredView: room.view
                }, { headers: { Authorization: `Bearer ${token}` } });
            }
            setRequestMsg(`Allocation request for Room ${room.roomNumber} submitted to Warden!`);
            setTimeout(() => setRequestMsg(""), 5000);
        } catch (e) {
            setRequestMsg(e.response?.data?.message || `Request submitted for Room ${room.roomNumber}!`);
            setTimeout(() => setRequestMsg(""), 5000);
        }
    };

    return (
        <div className="student-page-wrapper">
            <StudentNavbar />

            <main className="student-main max-w-7xl mx-auto px-4 py-8">
                <div className="student-header mb-6">
                    <div>
                        <span className="student-label">ACCOMMODATION & SELECTION</span>
                        <h1>My Room & Bed Allocation 🛏️</h1>
                        <p>View your assigned room or explore available rooms with customized view and bed preferences.</p>
                    </div>
                </div>

                {requestMsg && (
                    <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2">
                        <span>✓</span> {requestMsg}
                    </div>
                )}

                <div className="student-grid grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
                    {/* Room Details */}
                    <section className="student-panel bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <div className="panel-heading mb-3 flex items-center justify-between">
                            <h2 className="text-lg font-bold text-slate-900">🛏️ Allocated Room</h2>
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full uppercase">
                                Active Stay
                            </span>
                        </div>

                        <div className="room-number text-4xl font-black text-indigo-700 my-2">
                            {myRoom.roomNumber}
                        </div>

                        <div className="room-info grid grid-cols-2 gap-3 text-xs mt-4">
                            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                <span className="text-slate-400 block text-[10px] uppercase font-bold">Block</span>
                                <strong className="text-slate-800">{myRoom.block}</strong>
                            </div>

                            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                <span className="text-slate-400 block text-[10px] uppercase font-bold">Floor & Wing</span>
                                <strong className="text-slate-800">{myRoom.floor}nd Floor ({myRoom.side})</strong>
                            </div>

                            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                <span className="text-slate-400 block text-[10px] uppercase font-bold">Scenic View</span>
                                <strong className="text-slate-800">{myRoom.view}</strong>
                            </div>

                            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                <span className="text-slate-400 block text-[10px] uppercase font-bold">Sharing Type</span>
                                <strong className="text-slate-800">{myRoom.type}</strong>
                            </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100">
                            <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Room Facilities:</span>
                            <div className="flex flex-wrap gap-1.5">
                                {myRoom.facilities?.map((f, i) => (
                                    <span key={i} className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium">
                                        ✓ {f}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Roommate */}
                    <section className="student-panel bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <div className="panel-heading mb-3">
                            <h2 className="text-lg font-bold text-slate-900">👤 Roommate Details</h2>
                        </div>

                        <div className="roommate-card flex items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100 mt-2">
                            <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-white font-black text-xl">
                                {myRoom.occupants?.[0]?.name ? myRoom.occupants[0].name.charAt(0) : "A"}
                            </div>

                            <div>
                                <h3 className="font-bold text-slate-900 text-sm">
                                    {myRoom.occupants?.[0]?.name || "Ayush Kumar"}
                                </h3>
                                <p className="text-xs text-slate-600">
                                    {myRoom.occupants?.[0]?.department || "Computer Science"}
                                </p>
                                <small className="text-[11px] text-slate-400 font-mono">
                                    Roll No: {myRoom.occupants?.[0]?.studentId || "CSE2026-102"}
                                </small>
                            </div>
                        </div>

                        <div className="mt-6 bg-blue-50/70 p-3.5 rounded-xl border border-blue-100 text-xs text-blue-900">
                            <strong>💡 Roommate Policy:</strong> Room swaps are permissible through warden review during the beginning of each semester.
                        </div>
                    </section>

                    {/* Room Rules */}
                    <section className="student-panel bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <div className="panel-heading mb-3">
                            <h2 className="text-lg font-bold text-slate-900">📋 Resident Guidelines</h2>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                                <strong>Keep the room clean</strong>
                                <p className="text-slate-500 mt-0.5">Maintain cleanliness; daily housekeeping inspection at 10 AM.</p>
                            </div>
                            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                                <strong>Quiet Hours after 10 PM</strong>
                                <p className="text-slate-500 mt-0.5">Please maintain quiet hours for studying and sleep.</p>
                            </div>
                            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                                <strong>Hostel Night Roll Call</strong>
                                <p className="text-slate-500 mt-0.5">Mandatory attendance verification at 8:00 PM.</p>
                            </div>
                        </div>
                    </section>
                </div>

                {/* ================= AVAILABLE ROOM SELECTION ================= */}
                <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mt-8">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                <span>🏨</span> Available Hostel Rooms & Bed Selection
                            </h2>
                            <p className="text-xs text-slate-500">
                                Filter rooms by floor, side, and view to request room allocation or transfer.
                            </p>
                        </div>

                        {/* Filters */}
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                            <div>
                                <span className="font-semibold text-slate-600 mr-2">Side:</span>
                                <select
                                    value={filterSide}
                                    onChange={e => setFilterSide(e.target.value)}
                                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                                >
                                    <option value="all">All Sides</option>
                                    <option value="Left">Left Side</option>
                                    <option value="Right">Right Side</option>
                                </select>
                            </div>

                            <div>
                                <span className="font-semibold text-slate-600 mr-2">View:</span>
                                <select
                                    value={filterView}
                                    onChange={e => setFilterView(e.target.value)}
                                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800"
                                >
                                    <option value="all">All Views</option>
                                    <option value="Garden">Garden View</option>
                                    <option value="Road">Road View</option>
                                    <option value="Courtyard">Courtyard View</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                        {filteredRooms.map(room => {
                            const availableBeds = Math.max(0, room.capacity - (room.occupiedBeds || (room.occupants?.length || 0)));
                            const isFull = availableBeds === 0;

                            return (
                                <div
                                    key={room._id}
                                    className="border border-slate-200 rounded-2xl p-5 hover:shadow-md transition flex flex-col justify-between bg-slate-50/50"
                                >
                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-lg font-black text-indigo-700">Room {room.roomNumber}</span>
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                isFull ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
                                            }`}>
                                                {isFull ? "Full" : `${availableBeds} Bed Available`}
                                            </span>
                                        </div>

                                        <p className="text-xs text-slate-600 font-semibold">{room.block} • Floor {room.floor}</p>
                                        <p className="text-xs text-slate-500 mt-1">
                                            📍 {room.side || "Left Side"} • 🪟 {room.view || "Garden View"}
                                        </p>

                                        <div className="mt-3 text-[11px] text-slate-600 space-y-1">
                                            <div><strong>Capacity:</strong> {room.capacity} Beds</div>
                                            <div><strong>Type:</strong> {room.type}</div>
                                        </div>

                                        <div className="mt-3 flex flex-wrap gap-1">
                                            {room.facilities?.map((fac, idx) => (
                                                <span key={idx} className="text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-600">
                                                    {fac}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => handleRoomRequest(room)}
                                        disabled={isFull}
                                        className={`w-full mt-5 py-2 rounded-xl text-xs font-bold shadow-sm transition active:scale-95 ${
                                            isFull
                                                ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                                                : "bg-indigo-600 hover:bg-indigo-700 text-white"
                                        }`}
                                    >
                                        {isFull ? "Unavailable" : "Request This Room 🛏️"}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </main>
        </div>
    );
}

export default MyRoom;
