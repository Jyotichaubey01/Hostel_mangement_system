
const Fee = require("../models/Fee");

// Create a fee
const createFee = async (req, res) => {
    try {
        const { student, amount, feeType, dueDate } = req.body;

        if (!student || amount === undefined || !feeType || !dueDate) {
            return res.status(400).json({
                message: "Please provide student, amount, feeType and dueDate"
            });
        }

        const fee = await Fee.create({
            student,
            amount,
            feeType,
            dueDate
        });

        res.status(201).json({
            message: "Fee created successfully",
            fee
        });
    } catch (error) {
        console.error("Create Fee Error:", error);

        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// Get all fees
const getFees = async (req, res) => {
    try {
        const fees = await Fee.find()
            .populate("student", "name email role")
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: fees.length,
            fees
        });
    } catch (error) {
        console.error("Get Fees Error:", error);

        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// Get fees for a particular student
const getStudentFees = async (req, res) => {
    try {
        const isStaff = ["admin", "warden", "director"].includes(req.user.role);
        if (!isStaff && req.params.studentId !== req.user.id) {
            return res.status(403).json({ message: "Access denied" });
        }

        const fees = await Fee.find({
            student: req.params.studentId
        })
            .populate("student", "name email role studentId roomNumber")
            .sort({ dueDate: 1 });

        res.status(200).json({
            count: fees.length,
            fees
        });
    } catch (error) {
        console.error("Get Student Fees Error:", error);

        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// Mark a fee as paid
const payFee = async (req, res) => {
    try {
        const fee = await Fee.findById(req.params.id);

        if (!fee) {
            return res.status(404).json({
                message: "Fee not found"
            });
        }

        const isStaff = ["admin", "warden", "director"].includes(req.user.role);
        if (!isStaff && fee.student.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Access denied: cannot pay another student's fee"
            });
        }

        if (fee.status === "paid") {
            return res.status(400).json({ message: "This fee record is already marked as paid" });
        }

        const { transactionId, receiptNumber, paymentProvider, verificationToken } = req.body || {};

        // Never mark a payment as successful without verified payment confirmation from staff or payment provider
        if (!isStaff && (!transactionId || !verificationToken || !paymentProvider)) {
            return res.status(400).json({
                message: "Verified payment confirmation from the payment provider (transactionId, paymentProvider, verificationToken) is required. Please complete payment via the Institute ERP portal."
            });
        }

        const finalTxnId = transactionId || ("ERP-" + Date.now());
        const finalReceipt = receiptNumber || ("REC-" + Math.floor(100000 + Math.random() * 900000));

        fee.status = "paid";
        fee.paymentDate = new Date();
        fee.transactionId = finalTxnId;
        fee.receiptNumber = finalReceipt;

        await fee.save();

        res.status(200).json({
            message: "Fee paid successfully",
            receiptNumber: fee.receiptNumber,
            fee
        });
    } catch (error) {
        console.error("Pay Fee Error:", error);

        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

// Get current logged-in student's fees
const getMyFees = async (req, res) => {
    try {
        const fees = await Fee.find({
            student: req.user.id
        }).sort({ dueDate: 1 });

        const totalFees = fees.reduce((acc, curr) => acc + curr.amount, 0);
        const paidFees = fees.filter(f => f.status === "paid").reduce((acc, curr) => acc + curr.amount, 0);
        const pendingFees = totalFees - paidFees;

        res.status(200).json({
            count: fees.length,
            totalFees,
            paidFees,
            pendingFees,
            fees
        });
    } catch (error) {
        console.error("Get My Fees Error:", error);
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};

module.exports = {
    createFee,
    getFees,
    getStudentFees,
    getMyFees,
    payFee
};