export function StatCard({ title, value, subtitle, icon, accent = "indigo", onClick }) {
    const accents = {
        indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300",
        emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
        rose: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
        amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
        sky: "bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300",
        violet: "bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300"
    };

    const Tag = onClick ? "button" : "div";

    return (
        <Tag
            type={onClick ? "button" : undefined}
            onClick={onClick}
            className={`text-left w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs transition-all ${
                onClick ? "hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md cursor-pointer" : ""
            }`}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                        {title}
                    </p>
                    <p className="text-2xl font-black text-slate-900 dark:text-white mt-1.5 tracking-tight">
                        {value}
                    </p>
                    {subtitle && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">{subtitle}</p>
                    )}
                </div>
                {icon && (
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${accents[accent] || accents.indigo}`}>
                        {icon}
                    </div>
                )}
            </div>
        </Tag>
    );
}

export function DashboardSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-28 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 h-72 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
                <div className="lg:col-span-4 h-72 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
            </div>
        </div>
    );
}

export function EmptyState({ icon = "📭", title, description, actionLabel, onAction }) {
    return (
        <div className="py-12 px-6 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40">
            <span className="text-4xl block mb-3">{icon}</span>
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">{title}</h4>
            {description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">{description}</p>
            )}
            {actionLabel && onAction && (
                <button
                    type="button"
                    onClick={onAction}
                    className="mt-4 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
                >
                    {actionLabel}
                </button>
            )}
        </div>
    );
}

export function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", danger = false, onConfirm, onCancel }) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
                <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition ${
                            danger ? "bg-rose-600 hover:bg-rose-700" : "bg-indigo-600 hover:bg-indigo-700"
                        }`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
