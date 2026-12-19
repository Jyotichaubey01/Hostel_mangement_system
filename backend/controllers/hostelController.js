const HostelInfo = require("../models/HostelInfo");
const { logAudit } = require("../utils/auditHelper");

// Get hostel information (creates default document if none exists)
const getHostelInfo = async (req, res) => {
    try {
        let info = await HostelInfo.findOne();
        if (!info) {
            info = await HostelInfo.create({});
        }
        res.status(200).json({ hostelInfo: info });
    } catch (error) {
        console.error("Get Hostel Info Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Update hostel information (Director / Admin only)
const updateHostelInfo = async (req, res) => {
    try {
        const {
            hostelName,
            institutionName,
            address,
            academicSession,
            totalCapacity,
            feeConfig,
            blocks,
            curfewTime,
            messTimings,
            helplinePhone,
            helplineEmail,
            rules
        } = req.body;

        let info = await HostelInfo.findOne();
        if (!info) {
            info = new HostelInfo({});
        }

        if (hostelName !== undefined) info.hostelName = hostelName;
        if (institutionName !== undefined) info.institutionName = institutionName;
        if (address !== undefined) info.address = address;
        if (academicSession !== undefined) info.academicSession = academicSession;
        if (totalCapacity !== undefined) info.totalCapacity = Number(totalCapacity) || info.totalCapacity;
        if (feeConfig !== undefined) {
            info.feeConfig = {
                hostelFee: Number(feeConfig.hostelFee ?? info.feeConfig?.hostelFee ?? 25000),
                messFee: Number(feeConfig.messFee ?? info.feeConfig?.messFee ?? 18000),
                maintenanceFee: Number(feeConfig.maintenanceFee ?? info.feeConfig?.maintenanceFee ?? 2500)
            };
        }
        if (blocks !== undefined) info.blocks = Array.isArray(blocks) ? blocks : String(blocks).split(",").map(b => b.trim()).filter(Boolean);
        if (curfewTime !== undefined) info.curfewTime = curfewTime;
        if (messTimings !== undefined) info.messTimings = messTimings;
        if (helplinePhone !== undefined) info.helplinePhone = helplinePhone;
        if (helplineEmail !== undefined) info.helplineEmail = helplineEmail;
        if (rules !== undefined) info.rules = Array.isArray(rules) ? rules : String(rules).split("\n").map(r => r.trim()).filter(Boolean);

        await info.save();

        await logAudit({
            actor: req.user.id,
            actorRole: req.user.role,
            action: "HOSTEL_SETTINGS_UPDATED",
            category: "SETTINGS",
            details: `Updated hostel settings (${info.hostelName}, session ${info.academicSession})`,
            ipAddress: req.ip
        });

        res.status(200).json({
            message: "Hostel information updated successfully",
            hostelInfo: info
        });
    } catch (error) {
        console.error("Update Hostel Info Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

// Get Mother Teresa Girls Hostel official details (public)
const getGirlsHostelInfo = async (req, res) => {
    try {
        return res.status(200).json({
            hostelName: "Mother Teresa Girls Hostel",
            capacity: 138,
            location: "Inside the institute campus (KIT).",
            erpUrl: "https://www.kit.ac.in/pay-fee/",
            facilities: [
                "Induction cooktop for preparing snacks.",
                "Recreational courtyard.",
                "Washing machine.",
                "Television.",
                "Female faculty accommodation.",
                "Supervised and secure recreational space."
            ],
            management: [
                { role: "Director", name: "Prof. Dr. Brajesh Varshney" },
                { role: "Faculty In-charge", name: "Ms. Parul Potlia", email: "parul.potlia@kit.ac.in" },
                { role: "Warden", name: "Ms. Preeti" },
                { role: "Student Representatives", name: "Elected Hostel Student Representatives" }
            ],
            fees: {
                nonAc: 73000,
                ac: 90000,
                currency: "INR",
                includesMess: true
            },
            rules: [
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
            ]
        });
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};

module.exports = {
    getHostelInfo,
    updateHostelInfo,
    getGirlsHostelInfo
};
