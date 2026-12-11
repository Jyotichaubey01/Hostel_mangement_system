const Mess = require("../models/Mess");
const MessFeedback = require("../models/MessFeedback");

const defaultWeeklyMenu = [
    { day: "Monday", breakfast: "Aloo Paratha, Curd, Butter, Tea/Coffee", lunch: "Dal Makhani, Mix Veg, Steamed Rice, Roti, Salad, Gulab Jamun", snacks: "Samosa, Mint Chutney, Tea", dinner: "Paneer Butter Masala, Jeera Rice, Chapati, Dal Tadka, Kheer" },
    { day: "Tuesday", breakfast: "Idli, Vada, Sambar, Coconut Chutney, Tea/Coffee", lunch: "Rajma Masala, Aloo Gobi, Basmati Rice, Phulka, Papad", snacks: "Veg Cutlet, Tomato Sauce, Tea", dinner: "Kadhai Veg, Plain Rice, Chapati, Moong Dal, Custard" },
    { day: "Wednesday", breakfast: "Poha, Sev, Boiled Eggs / Sprout Salad, Tea/Coffee", lunch: "Chole Bhature / Jeera Rice, Boondi Raita, Onion Salad", snacks: "Bread Pakora, Green Chutney, Coffee", dinner: "Egg Curry / Malai Kofta, Fried Rice, Roti, Dal Fry, Ice Cream" },
    { day: "Thursday", breakfast: "Puri Bhaji, Halwa, Pickle, Tea/Coffee", lunch: "Kadhi Pakora, Aloo Jeera, Steamed Rice, Phulka, Pickle", snacks: "Veg Sandwich, Chips, Tea", dinner: "Shahi Paneer, Peas Pulao, Butter Naan / Tandoori Roti, Rasgulla" },
    { day: "Friday", breakfast: "Masala Dosa, Sambhar, Red & White Chutneys, Tea/Coffee", lunch: "Dal Tadka, Bhindi Masala, Steamed Rice, Roti, Curd", snacks: "Pani Puri / Bhel Puri, Tea", dinner: "Special Veg Biryani, Mirchi Ka Salan, Raita, Fruit Salad" },
    { day: "Saturday", breakfast: "Uttapam, Sambar, Coconut Chutney, Boiled Eggs, Tea", lunch: "Paneer Bhurji / Soya Chaap, Dal Palak, Rice, Chapati", snacks: "Pav Bhaji, Lemonade / Tea", dinner: "Dal Makhani, Veg Manchurian, Fried Rice, Roti, Halwa" },
    { day: "Sunday", breakfast: "Bread Butter Omelette / Veg Sandwich, Cornflakes & Milk, Tea", lunch: "Hostel Special Feast: Dum Biryani, Paneer Tikka Masala, Raita, Sweet", snacks: "Biscuits & Tea", dinner: "Light Khichdi / Veg Pulao, Kadhi, Papad, Ice Cream" }
];

const getWeeklyMenu = async (req, res) => {
    try {
        let menu = await Mess.find();
        if (!menu || menu.length === 0) {
            menu = await Mess.insertMany(defaultWeeklyMenu);
        }
        res.status(200).json({ count: menu.length, menu });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const updateMenuDay = async (req, res) => {
    try {
        const { day } = req.params;
        const { breakfast, lunch, snacks, dinner, specialItem, timings } = req.body;

        const updated = await Mess.findOneAndUpdate(
            { day },
            { breakfast, lunch, snacks, dinner, specialItem, timings },
            { new: true, upsert: true }
        );

        res.status(200).json({ message: `Mess menu for ${day} updated successfully`, menu: updated });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const submitMessFeedback = async (req, res) => {
    try {
        const { mealType, rating, comment } = req.body;
        const feedback = await MessFeedback.create({
            type: "feedback",
            student: req.user.id,
            mealType: mealType || "General",
            rating: Math.min(5, Math.max(1, Number(rating) || 4)),
            comment: comment || ""
        });
        res.status(201).json({ message: "Mess feedback submitted", feedback });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const addMessExpense = async (req, res) => {
    try {
        const { expenseTitle, expenseAmount, expenseDate } = req.body;
        if (!expenseTitle || !expenseAmount) {
            return res.status(400).json({ message: "Expense title and amount are required" });
        }
        const expense = await MessFeedback.create({
            type: "expense",
            expenseTitle,
            expenseAmount: Number(expenseAmount),
            expenseDate: expenseDate || new Date(),
            recordedBy: req.user.id
        });
        res.status(201).json({ message: "Mess expense recorded", expense });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

const getMessReports = async (req, res) => {
    try {
        const [feedbacks, expenses] = await Promise.all([
            MessFeedback.find({ type: "feedback" }).populate("student", "name studentId").sort({ createdAt: -1 }),
            MessFeedback.find({ type: "expense" }).sort({ expenseDate: -1 })
        ]);

        const avgRating = feedbacks.length > 0
            ? Number((feedbacks.reduce((s, f) => s + (f.rating || 0), 0) / feedbacks.length).toFixed(1))
            : 0;
        const totalExpense = expenses.reduce((s, e) => s + (e.expenseAmount || 0), 0);

        res.status(200).json({
            avgRating,
            feedbackCount: feedbacks.length,
            totalExpense,
            feedbacks,
            expenses
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    getWeeklyMenu,
    updateMenuDay,
    submitMessFeedback,
    addMessExpense,
    getMessReports
};
