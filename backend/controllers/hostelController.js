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

module.exports = {
    getHostelInfo,
    updateHostelInfo
};
