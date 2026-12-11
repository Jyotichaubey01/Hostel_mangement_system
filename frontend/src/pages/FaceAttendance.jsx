import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import api from "../utils/api";
import { loadFaceModels, detectSingleFace } from "../utils/faceApiLoader";

function FaceAttendance() {
    const videoRef = useRef(null);
    const streamRef = useRef(null);

    const [modelsReady, setModelsReady] = useState(false);
    const [statusInfo, setStatusInfo] = useState(null);
    const [cameraActive, setCameraActive] = useState(false);
    const [capturedDescriptor, setCapturedDescriptor] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [visitCycle, setVisitCycle] = useState(null);

    const [showFallback, setShowFallback] = useState(false);
    const [fallbackReason, setFallbackReason] = useState("");

    const fetchStatus = async () => {
        try {
            const res = await api.get("/face/status");
            setStatusInfo(res.data);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load hostel status.");
        }
    };

    useEffect(() => {
        fetchStatus();
        loadFaceModels()
            .then(() => setModelsReady(true))
            .catch(() => setError("Failed to load AI face recognition models."));

        return () => stopCamera();
    }, []);

    const startCamera = async () => {
        setError("");
        setSuccess("");
        setCapturedDescriptor(null);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
                audio: false
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setCameraActive(true);
        } catch {
            setError("Camera permission denied or unavailable.");
            setShowFallback(true);
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(t => t.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    };

    const handleScanFace = async () => {
        setError("");
        setSuccess("");
        setBusy(true);
        try {
            const result = await detectSingleFace(videoRef.current);
            if (result.error) {
                setError(result.error);
            } else {
                setCapturedDescriptor(result.descriptor);
            }
        } catch {
            setError("Could not capture face. Try better lighting.");
        } finally {
            setBusy(false);
        }
    };

    const handleConfirmAttendance = async () => {
        if (!capturedDescriptor) return;
        setBusy(true);
        setError("");
        try {
            const res = await api.post("/face/verify-and-record", {
                descriptor: capturedDescriptor,
                confirmed: true
            });
            setSuccess(res.data?.message || "Attendance recorded!");
            if (res.data?.visitCycle) setVisitCycle(res.data.visitCycle);
            setCapturedDescriptor(null);
            stopCamera();
            fetchStatus();
        } catch (err) {
            setError(err.response?.data?.message || "Face verification failed.");
            setCapturedDescriptor(null);
            if (err.response?.status === 401) {
                setShowFallback(true);
            }
        } finally {
            setBusy(false);
        }
    };

    const handleManualFallback = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            const nextEvent = statusInfo?.hostelStatus?.currentStatus === "INSIDE" ? "EXIT" : "ENTRY";
            const res = await api.post("/face/manual-fallback", {
                reason: fallbackReason,
                requestedEvent: nextEvent
            });
            setSuccess(res.data?.message || "Manual fallback submitted for Warden review.");
            setShowFallback(false);
            setFallbackReason("");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to submit manual fallback.");
        } finally {
            setBusy(false);
        }
    };

    const currentStatus = statusInfo?.hostelStatus?.currentStatus || "INSIDE";
    const nextAction = currentStatus === "INSIDE" ? "EXIT" : "ENTRY";

    return (
        <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
            <div className="max-w-3xl mx-auto space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-extrabold text-slate-900">Smart Face Entry / Exit</h1>
                        <p className="text-xs text-slate-500 mt-1">Server-verified biometric attendance with automatic INSIDE / OUTSIDE tracking.</p>
                    </div>
                    <Link to="/student" className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold">← Dashboard</Link>
                </div>

                {error && <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm font-medium">⚠️ {error}</div>}
                {success && <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm font-semibold">✅ {success}</div>}

                {visitCycle && (
                    <div className="bg-white rounded-2xl border border-blue-200 p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="space-y-1">
                            <p className="text-xs font-bold text-blue-600 uppercase">Unique Visit Cycle QR</p>
                            <h3 className="text-lg font-extrabold text-slate-900">{visitCycle.cycleId}</h3>
                            <p className="text-xs text-slate-600">Exit: {new Date(visitCycle.exitTime).toLocaleString()}</p>
                            <p className="text-xs text-slate-600">Return: {visitCycle.entryTime ? new Date(visitCycle.entryTime).toLocaleString() : "Waiting for Return"}</p>
                            <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${visitCycle.status === "COMPLETED" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                                {visitCycle.status === "COMPLETED" ? "Completed" : "Waiting for Return"}
                            </span>
                        </div>
                        <div className="p-3 bg-white border border-slate-200 rounded-xl">
                            <QRCodeSVG value={visitCycle.qrPayload} size={110} />
                        </div>
                    </div>
                )}

                {/* Hostel Status Banner */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase">Current Hostel Status</p>
                        <h3 className={`text-xl font-black mt-1 ${currentStatus === "INSIDE" ? "text-emerald-600" : "text-amber-600"}`}>
                            {currentStatus}
                        </h3>
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase">Next Valid Action</p>
                        <h3 className="text-xl font-black text-blue-600 mt-1">{nextAction}</h3>
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase">Face Profile</p>
                        <h3 className="text-sm font-bold text-slate-900 mt-2">
                            {statusInfo?.registrationStatus === "REGISTERED" ? "✅ Registered" : "⚠️ Not Registered"}
                        </h3>
                    </div>
                </div>

                {statusInfo && statusInfo.registrationStatus !== "REGISTERED" ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-3">
                        <p className="text-sm font-semibold text-amber-900">You need to register your face before using Face Scan Attendance.</p>
                        <Link to="/student/face-register" className="inline-block px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold">
                            Register Face Now
                        </Link>
                    </div>
                ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                        <div className="flex flex-wrap gap-3">
                            {!cameraActive ? (
                                <button onClick={startCamera} disabled={!modelsReady} className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 disabled:opacity-50">
                                    {modelsReady ? `📷 Face Scan (${nextAction})` : "Loading AI Models..."}
                                </button>
                            ) : (
                                <button onClick={stopCamera} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-xl text-xs font-bold">Stop Camera</button>
                            )}
                            <button onClick={() => setShowFallback(!showFallback)} className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold">
                                Camera / Face Issue? Manual Fallback
                            </button>
                        </div>

                        <div className={`relative rounded-2xl overflow-hidden bg-slate-900 ${cameraActive ? "block" : "hidden"}`}>
                            <video ref={videoRef} autoPlay playsInline muted className="w-full max-h-80 object-cover -scale-x-100" />
                        </div>

                        {cameraActive && !capturedDescriptor && (
                            <button onClick={handleScanFace} disabled={busy} className="w-full py-3 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 disabled:opacity-50">
                                {busy ? "Detecting Face..." : "Capture & Verify Face"}
                            </button>
                        )}

                        {capturedDescriptor && (
                            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-3">
                                <p className="text-sm font-bold text-blue-900">
                                    Single face detected! Confirm to record your <strong>{nextAction}</strong> event now.
                                </p>
                                <div className="flex gap-3">
                                    <button onClick={handleConfirmAttendance} disabled={busy} className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 disabled:opacity-50">
                                        {busy ? "Verifying on Server..." : `Confirm & Record ${nextAction}`}
                                    </button>
                                    <button onClick={() => setCapturedDescriptor(null)} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold">
                                        Retake
                                    </button>
                                </div>
                            </div>
                        )}

                        {showFallback && (
                            <form onSubmit={handleManualFallback} className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                                <h4 className="text-sm font-bold text-amber-900">Manual Fallback Request (Sent to Warden for Verification)</h4>
                                <input type="text" required placeholder="Reason (e.g. poor lighting / camera issue)" value={fallbackReason} onChange={e => setFallbackReason(e.target.value)} className="w-full px-3 py-2 border border-amber-200 rounded-xl text-sm bg-white" />
                                <button type="submit" disabled={busy} className="px-4 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold">
                                    Submit Manual {nextAction} Request
                                </button>
                            </form>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default FaceAttendance;
