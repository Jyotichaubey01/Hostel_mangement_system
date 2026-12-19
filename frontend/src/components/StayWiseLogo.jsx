function StayWiseLogo({
    size = "md",
    showWordmark = true,
    showTagline = false,
    darkText = true,
    className = ""
}) {
    const iconSizes = {
        sm: "w-8 h-8",
        md: "w-9 h-9",
        lg: "w-11 h-11",
        xl: "w-14 h-14"
    };

    const textSizes = {
        sm: "text-sm",
        md: "text-base",
        lg: "text-xl",
        xl: "text-2xl"
    };

    return (
        <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
            {/* Architectural Smart Home/Hostel Emblem */}
            <div className={`${iconSizes[size] || iconSizes.md} shrink-0 relative`}>
                <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-xs">
                    <defs>
                        <linearGradient id="staywise-navy" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#0f172a" />
                            <stop offset="100%" stopColor="#1e293b" />
                        </linearGradient>
                        <linearGradient id="staywise-emerald" x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#34d399" />
                            <stop offset="100%" stopColor="#059669" />
                        </linearGradient>
                    </defs>
                    <rect width="48" height="48" rx="14" fill="url(#staywise-navy)" />
                    <path
                        d="M11 23L24 12L37 23V35C37 36.6569 35.6569 38 34 38H14C12.3431 38 11 36.6569 11 35V23Z"
                        stroke="url(#staywise-emerald)"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    <path
                        d="M19 38V27C19 25.8954 19.8954 25 21 25H27C28.1046 25 29 25.8954 29 27V38"
                        stroke="#e2e8f0"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                    />
                    <circle cx="24" cy="19.5" r="2.2" fill="#34d399" />
                </svg>
            </div>

            {showWordmark && (
                <div className="min-w-0 leading-tight">
                    <div className={`${textSizes[size] || textSizes.md} font-black tracking-tight flex items-center`}>
                        <span className={darkText ? "text-slate-900 dark:text-white" : "text-white"}>Stay</span>
                        <span className="text-emerald-500">Wise</span>
                    </div>
                    {showTagline && (
                        <p className={`text-[10px] font-semibold tracking-wide truncate ${darkText ? "text-slate-500 dark:text-slate-400" : "text-slate-300"}`}>
                            Smart Living. Smarter Hostel Management.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

export default StayWiseLogo;
