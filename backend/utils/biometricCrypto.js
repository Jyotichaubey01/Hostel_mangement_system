const crypto = require("crypto");

const getEncryptionKey = () => {
    const secret = process.env.BIOMETRIC_SECRET || process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("Biometric encryption secret is not configured");
    }
    return crypto.createHash("sha256").update(String(secret)).digest();
};

const encryptDescriptor = (descriptorData) => {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const plaintext = JSON.stringify(descriptorData);
    let encrypted = cipher.update(plaintext, "utf8", "hex");
    encrypted += cipher.final("hex");
    const authTag = cipher.getAuthTag().toString("hex");
    return `${iv.toString("hex")}:${authTag}:${encrypted}`;
};

const decryptDescriptor = (payload) => {
    const [ivHex, authTagHex, encryptedHex] = String(payload).split(":");
    if (!ivHex || !authTagHex || !encryptedHex) {
        throw new Error("Corrupted biometric template format");
    }
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
    let decrypted = decipher.update(encryptedHex, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return JSON.parse(decrypted);
};

const isValidDescriptor = (arr) => {
    return Array.isArray(arr) && arr.length === 128 && arr.every(v => typeof v === "number" && Number.isFinite(v));
};

const euclideanDistance = (a, b) => {
    if (!isValidDescriptor(a) || !isValidDescriptor(b)) return Infinity;
    let sum = 0;
    for (let i = 0; i < 128; i++) {
        const diff = a[i] - b[i];
        sum += diff * diff;
    }
    return Math.sqrt(sum);
};

module.exports = {
    encryptDescriptor,
    decryptDescriptor,
    isValidDescriptor,
    euclideanDistance
};
