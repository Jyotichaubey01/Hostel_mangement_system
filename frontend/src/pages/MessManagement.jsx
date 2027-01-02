import { useEffect, useState } from "react";
import StudentNavbar from "../components/StudentNavbar";
import axios from "axios";
import { API_BASE_URL } from "../utils/api";

function MessManagement() {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const currentDayName = days[(new Date().getDay() + 6) % 7]; // Map Sun=0 to 6th index, Mon=1 to 0th
    const [selectedDay, setSelectedDay] = useState(currentDayName);
    const [menus, setMenus] = useState([]);
    const [loading, setLoading] = useState(false);

    const defaultMenu = [
        {
            day: "Monday",
            breakfast: "Aloo Paratha, Curd, Butter, Tea/Coffee",
            lunch: "Dal Makhani, Mix Veg, Steamed Rice, Roti, Salad, Gulab Jamun",
            snacks: "Samosa, Mint Chutney, Tea",
            dinner: "Paneer Butter Masala, Jeera Rice, Chapati, Dal Tadka, Kheer"
        },
        {
            day: "Tuesday",
            breakfast: "Idli, Vada, Sambar, Coconut Chutney, Tea/Coffee",
            lunch: "Rajma Masala, Aloo Gobi, Basmati Rice, Phulka, Papad",
            snacks: "Veg Cutlet, Tomato Sauce, Tea",
            dinner: "Kadhai Veg, Plain Rice, Chapati, Moong Dal, Custard"
        },
        {
            day: "Wednesday",
            breakfast: "Poha, Sev, Boiled Eggs / Sprout Salad, Tea/Coffee",
            lunch: "Chole Bhature / Jeera Rice, Boondi Raita, Onion Salad",
            snacks: "Bread Pakora, Green Chutney, Coffee",
            dinner: "Egg Curry / Malai Kofta, Fried Rice, Roti, Dal Fry, Ice Cream"
        },
        {
            day: "Thursday",
            breakfast: "Puri Bhaji, Halwa, Pickle, Tea/Coffee",
            lunch: "Kadhi Pakora, Aloo Jeera, Steamed Rice, Phulka, Pickle",
            snacks: "Veg Sandwich, Chips, Tea",
            dinner: "Shahi Paneer, Peas Pulao, Butter Naan / Tandoori Roti, Rasgulla"
        },
        {
            day: "Friday",
            breakfast: "Masala Dosa, Sambhar, Red & White Chutneys, Tea/Coffee",
            lunch: "Dal Tadka, Bhindi Masala, Steamed Rice, Roti, Curd",
            snacks: "Pani Puri / Bhel Puri, Tea",
            dinner: "Special Veg Biryani, Mirchi Ka Salan, Raita, Fruit Salad"
        },
        {
            day: "Saturday",
            breakfast: "Uttapam, Sambar, Coconut Chutney, Boiled Eggs, Tea",
            lunch: "Paneer Bhurji / Soya Chaap, Dal Palak, Rice, Chapati",
            snacks: "Pav Bhaji, Lemonade / Tea",
            dinner: "Dal Makhani, Veg Manchurian, Fried Rice, Roti, Halwa"
        },
        {
            day: "Sunday",
            breakfast: "Bread Butter Omelette / Veg Sandwich, Cornflakes & Milk, Tea",
            lunch: "Hostel Special Feast: Dum Biryani, Paneer Tikka Masala, Raita, Sweet",
            snacks: "Biscuits & Tea",
            dinner: "Light Khichdi / Veg Pulao, Kadhi, Papad, Ice Cream"
        }
    ];

    useEffect(() => {
        const token = localStorage.getItem("token");
        setLoading(true);
        axios
            .get(`${API_BASE_URL}/mess`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })
            .then((res) => {
                if (res.data && res.data.menu && res.data.menu.length > 0) {
                    setMenus(res.data.menu);
                } else {
                    setMenus(defaultMenu);
                }
            })
            .catch(() => {
                setMenus(defaultMenu);
            })
            .finally(() => setLoading(false));
    }, []);

    const activeMenu = menus.find((m) => m.day === selectedDay) || defaultMenu.find((m) => m.day === selectedDay);

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">
            <StudentNavbar />

            <main className="max-w-6xl mx-auto px-4 py-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-amber-600 bg-amber-50 px-2.5 py-1 rounded-md">
                            Dining & Nutrition
                        </span>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                            Mess Menu & Timings 🍲
                        </h1>
                        <p className="text-sm text-slate-500">
                            Nutritious 4-meal daily menu curated by the Hostel Food & Hygiene Committee.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl border border-emerald-200 text-xs font-semibold">
                        <span>●</span> Today is {currentDayName}
                    </div>
                </div>

                {/* Day Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 scrollbar-none">
                    {days.map((d) => (
                        <button
                            key={d}
                            onClick={() => setSelectedDay(d)}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
                                selectedDay === d
                                    ? "bg-amber-600 text-white shadow-md shadow-amber-600/20"
                                    : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                            }`}
                        >
                            {d} {d === currentDayName && "🌟"}
                        </button>
                    ))}
                </div>

                {/* Active Day Menu Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* Breakfast */}
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:shadow-md transition">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-2xl">🥞</span>
                            <span className="text-[11px] font-semibold text-slate-400">7:30 AM - 9:30 AM</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mb-2">Breakfast</h3>
                        <p className="text-xs text-slate-600 leading-relaxed font-medium">
                            {activeMenu?.breakfast}
                        </p>
                        <div className="mt-4 pt-3 border-t border-slate-100 text-[10px] text-amber-700 font-semibold">
                            Includes Hot Tea / Coffee / Milk
                        </div>
                    </div>

                    {/* Lunch */}
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:shadow-md transition">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-2xl">🍛</span>
                            <span className="text-[11px] font-semibold text-slate-400">12:30 PM - 2:30 PM</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mb-2">Lunch</h3>
                        <p className="text-xs text-slate-600 leading-relaxed font-medium">
                            {activeMenu?.lunch}
                        </p>
                        <div className="mt-4 pt-3 border-t border-slate-100 text-[10px] text-amber-700 font-semibold">
                            Unlimited Salad, Roti & Papad
                        </div>
                    </div>

                    {/* Snacks */}
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:shadow-md transition">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-2xl">☕</span>
                            <span className="text-[11px] font-semibold text-slate-400">5:00 PM - 6:00 PM</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mb-2">Evening Snacks</h3>
                        <p className="text-xs text-slate-600 leading-relaxed font-medium">
                            {activeMenu?.snacks}
                        </p>
                        <div className="mt-4 pt-3 border-t border-slate-100 text-[10px] text-amber-700 font-semibold">
                            Served at Central Dining Hall
                        </div>
                    </div>

                    {/* Dinner */}
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:shadow-md transition">
                        <div className="flex items-center justify-between mb-3">
                            <span className="text-2xl">🍲</span>
                            <span className="text-[11px] font-semibold text-slate-400">7:45 PM - 9:45 PM</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mb-2">Dinner</h3>
                        <p className="text-xs text-slate-600 leading-relaxed font-medium">
                            {activeMenu?.dinner}
                        </p>
                        <div className="mt-4 pt-3 border-t border-slate-100 text-[10px] text-emerald-700 font-semibold">
                            Dessert / Sweet Dish Included
                        </div>
                    </div>
                </div>

                {/* Hygiene & Guidelines Notice */}
                <div className="mt-8 bg-amber-50/70 border border-amber-200 p-5 rounded-2xl flex flex-col sm:flex-row items-start gap-4">
                    <span className="text-3xl">📌</span>
                    <div>
                        <h4 className="text-sm font-bold text-amber-900">Mess Dining Regulations & Hygiene Standards</h4>
                        <p className="text-xs text-amber-800/90 mt-1 leading-relaxed">
                            Students must present their digital Student ID card for mess entry. Carrying outside utensils into hostel rooms is strictly prohibited. For special diet requests (fever / sick diet), contact the Mess Manager before 10:00 AM.
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default MessManagement;
