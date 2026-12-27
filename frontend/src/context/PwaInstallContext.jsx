import { createContext, useContext, useEffect, useState } from "react";

const PwaInstallContext = createContext({
    canInstall: false,
    isInstalled: false,
    isIos: false,
    promptInstall: async () => {}
});

export function PwaInstallProvider({ children }) {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [isInstalled, setIsInstalled] = useState(() => {
        if (typeof window === "undefined") return false;
        return (
            window.matchMedia("(display-mode: standalone)").matches ||
            window.navigator.standalone === true
        );
    });
    const [showIosGuide, setShowIosGuide] = useState(false);

    const isIos =
        typeof window !== "undefined" &&
        /iphone|ipad|ipod/i.test(window.navigator.userAgent);

    useEffect(() => {
        const handleBeforeInstall = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };
        const handleInstalled = () => {
            setIsInstalled(true);
            setDeferredPrompt(null);
        };

        window.addEventListener("beforeinstallprompt", handleBeforeInstall);
        window.addEventListener("appinstalled", handleInstalled);
        return () => {
            window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
            window.removeEventListener("appinstalled", handleInstalled);
        };
    }, []);

    const promptInstall = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            if (choice?.outcome === "accepted") {
                setIsInstalled(true);
            }
            setDeferredPrompt(null);
            return;
        }
        if (isIos && !isInstalled) {
            setShowIosGuide(true);
        }
    };

    const canInstall = !isInstalled && (Boolean(deferredPrompt) || isIos);

    return (
        <PwaInstallContext.Provider value={{ canInstall, isInstalled, isIos, promptInstall }}>
            {children}

            {showIosGuide && (
                <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                            Add StayWise to Home Screen
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                            {"\n"}2. Scroll down and tap <strong>&quot;Add to Home Screen&quot;</strong>.
                            {"\n"}3. Tap <strong>Add</strong> to launch StayWise like a native iOS app.
                        </p>
                        <button
                            type="button"
                            onClick={() => setShowIosGuide(false)}
                            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                            Got It
                        </button>
                    </div>
                </div>
            )}
        </PwaInstallContext.Provider>
    );
}

export const usePwaInstall = () => useContext(PwaInstallContext);

export function InstallAppButton({ className = "" }) {
    const { canInstall, promptInstall } = usePwaInstall();
    if (!canInstall) return null;

    return (
        <button
            type="button"
            onClick={promptInstall}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition ${className}`}
        >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Install App</span>
        </button>
    );
}
