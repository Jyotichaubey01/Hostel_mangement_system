import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/api";
import { loadFaceModels, detectSingleFace } from "../utils/faceApiLoader";

const SAMPLE_PROMPTS = [
    "Sample 1/3: Look straight at the camera",
    "Sample 2/3: Turn head slightly left",
    "Sample 3/3: Turn head slightly right"
];

function FaceRegistration() {
    const videoRef = useRef(null);
    const streamRef = useRef(null);

    const [modelsReady, setModelsReady] = useState(false);
    const [statusInfo, setStatusInfo] = useState(null);
    const [consentGiven, setConsentGiven] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [samples, setSamples] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchStatus = async () => {
        try {
            const res = await api.get("/face/status");
            setStatusInfo(res.data);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load face registration status.");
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
        if (!consentGiven) {
            setError("Please accept the biometric consent notice first.");
            return;
        }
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
        } catch (err) {
            setError("Camera access denied or unavailable. Please allow front camera permissions.");
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(t => t.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    };

    const handleCaptureSample = async () => {
        if (!modelsReady || !cameraActive) return;
        setError("");
        setBusy(true);
        try {
            const result = await detectSingleFace(videoRef.current);
            if (result.error) {
                setError(result.error);
            } else {
                const updated = [...samples, result.descriptor];
                setSamples(updated);
                if (updated.length >= 3) {
                    setSuccess("All 3 face samples captured! Click 'Save Face Registration' below.");
                }
            }
        } catch (err) {
            setError("Face detection failed. Please try again.");
        } finally {
            setBusy(false);
        }
    };

    const handleSubmitRegistration = async () => {
        if (samples.length < 3) {
            setError("Please capture 3 face samples first.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            const res = await api.post("/face/register", {
                descriptors: samples,
                consentGiven: true
            });
            setSuccess(res.data?.message || "Face registered successfully!");
            setSamples([]);
            stopCamera();
            fetchStatus();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to save face registration.");
        } finally {
            setBusy(false);
        }
    };

    const handleDeleteFace = async () => {
        if (!window.confirm("Permanently delete your registered biometric face data?")) return;
        setError("");
        try {
            const res = await api.delete("/face/profile");
            setSuccess(res.data?.message || "Biometric data deleted.");
            fetchStatus();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to delete biometric data.");
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
            <div className="max-w-3xl mx-auto space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-extrabold text-slate-900">Biometric Face Registration</h1>
                        <p className="text-xs text-slate-500 mt-1">Only encrypted numerical face descriptors are stored—no raw photos are saved.</p>
                    </div>
                    <Link to="/student" className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold">← Back to Dashboard</Link>
                </div>

                {error && <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm font-medium">⚠️ {error}</div>}
                {success && <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl text-sm font-semibold">✅ {success}</div>}

                {/* Status Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase">Registration Status</p>
                        <h3 className={`text-lg font-extrabold mt-1 ${statusInfo?.registrationStatus === "REGISTERED" ? "text-emerald-600" : "text-amber-600"}`}>
                            {statusInfo?.registrationStatus || "Loading..."}
                        </h3>
                        {statusInfo?.registeredAt && (
                            <p className="text-xs text-slate-500">Samples: {statusInfo.sampleCount} • Updated: {new Date(statusInfo.updatedAt).toLocaleString()}</p>
                        )}
                    </div>
                    {statusInfo?.registrationStatus === "REGISTERED" && (
                        <button onClick={handleDeleteFace} className="px-4 py-2 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold hover:bg-rose-100">
                            Delete Biometric Data
                        </button>
                    )}
                </div>

                {/* Consent & Camera */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                    <label className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 border border-blue-100 cursor-pointer">
                        <input type="checkbox" checked={consentGiven} onChange={e => setConsentGiven(e.target.checked)} className="mt-1" />
                        <span className="text-xs text-slate-700">
                            <strong>Biometric Consent:</strong> I consent to generating an encrypted 128-dimensional mathematical face descriptor for hostel entry/exit verification. No raw camera images are stored on the server, and I may delete my biometric profile at any time.
                        </span>
                    </label>

                    <div className="flex flex-wrap gap-3">
                        {!cameraActive ? (
                            <button onClick={startCamera} disabled={!modelsReady} className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 disabled:opacity-50">
                                {modelsReady ? "📷 Open Front Camera" : "Loading AI Models..."}
                            </button>
                        ) : (
                            <button onClick={stopCamera} className="px-5 py-2.5 bg-slate-200 text-slate-800 rounded-xl text-xs font-bold">
                                Stop Camera
                            </button>
                        )}
                    </div>

                    <div className={`relative rounded-2xl overflow-hidden bg-slate-900 ${cameraActive ? "block" : "hidden"}`}>
                        <video ref={videoRef} autoPlay playsInline muted className="w-full max-h-80 object-cover -scale-x-100" />
                    </div>

                    {cameraActive && (
                        <div className="space-y-3">
                            <p className="text-sm font-bold text-blue-700">
                                {samples.length < 3 ? SAMPLE_PROMPTS[samples.length] : "All 3 samples ready!"}
                            </p>
                            <div className="flex flex-wrap gap-3">
                                {samples.length < 3 && (
                                    <button onClick={handleCaptureSample} disabled={busy} className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 disabled:opacity-50">
                                        {busy ? "Detecting Face..." : `Capture Sample (${samples.length + 1}/3)`}
                                    </button>
                                )}
                                {samples.length >= 3 && (
                                    <button onClick={handleSubmitRegistration} disabled={busy} className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 disabled:opacity-50">
                                        {busy ? "Encrypting & Saving..." : "Save Face Registration"}
                                    </button>
                                )}
                                {samples.length > 0 && (
                                    <button onClick={() => setSamples([])} className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold">
                                        Reset Samples
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default FaceRegistration;
