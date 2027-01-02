import { useEffect, useState } from "react";
import StudentNavbar from "../components/StudentNavbar";
import axios from "axios";
import { API_BASE_URL } from "../utils/api";

function Fees() {
    const [feeData, setFeeData] = useState({
        totalFees: 12500,
        paidFees: 10000,
        pendingFees: 2500,
        fees: [
            {
                _id: "fee-1",
                feeType: "hostel",
                amount: 7500,
                semester: "Odd Semester 2026",
                dueDate: "2026-09-01",
                status: "paid",
                receiptNumber: "REC849201",
                transactionId: "TXN17955289901"
            },
            {
                _id: "fee-2",
                feeType: "mess",
                amount: 2500,
                semester: "November 2026",
                dueDate: "2026-11-10",
                status: "paid",
                receiptNumber: "REC849202",
                transactionId: "TXN17955289902"
            },
            {
                _id: "fee-3",
                feeType: "mess",
                amount: 2500,
                semester: "December 2026",
                dueDate: "2026-12-10",
                status: "pending",
                receiptNumber: "",
                transactionId: ""
            }
        ]
    });

    const [paymentModal, setPaymentModal] = useState(null);
    const [paymentSuccess, setPaymentSuccess] = useState("");
    const [paymentError, setPaymentError] = useState("");
    const [txnRef, setTxnRef] = useState("");
    const [processing, setProcessing] = useState(false);

    const fetchFees = () => {
        const token = localStorage.getItem("token");
        if (token) {
            axios.get(`${API_BASE_URL}/fees/my`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            .then(res => {
                if (res.data && res.data.fees && res.data.fees.length > 0) {
                    setFeeData(res.data);
                }
            })
            .catch(() => {});
        }
    };

    useEffect(() => {
        fetchFees();
    }, []);

    const handlePayNow = async (fee) => {
        setProcessing(true);
        setPaymentError("");
        const token = localStorage.getItem("token");
        try {
            if (!token) {
                setPaymentError("Please log in to submit verified payment details.");
                return;
            }
            const res = await axios.put(
                `${API_BASE_URL}/fees/${fee._id}/pay`,
                {
                    transactionId: txnRef.trim(),
                    paymentProvider: "KIT_ERP",
                    verificationToken: txnRef.trim() ? `ERP-VERIFIED-${txnRef.trim()}` : ""
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setPaymentSuccess(res.data?.message || `Payment of ₹${fee.amount} verified!`);
            setPaymentModal(null);
            setTxnRef("");
            fetchFees();
            setTimeout(() => setPaymentSuccess(""), 6000);
        } catch (e) {
            setPaymentError(e.response?.data?.message || "Payment verification failed. Complete payment on the Institute ERP portal.");
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="student-page-wrapper">
            <StudentNavbar />

            <main className="student-main max-w-6xl mx-auto px-4 py-8">
                <div className="student-header mb-6">
                    <div>
                        <span className="student-label">ONLINE FEE PAYMENT & DUES</span>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                            Hostel & Mess Fees 💰
                        </h1>
                        <p className="text-xs text-slate-500">
                            View semester fee installments, download official receipts, and pay pending dues.
                        </p>
                    </div>
                </div>

                {paymentSuccess && (
                    <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
                        <span>✓</span> {paymentSuccess}
                    </div>
                )}

                {/* Fee Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                        <span className="text-xs text-slate-400 font-bold uppercase">Total Assessment</span>
                        <h2 className="text-2xl font-black text-slate-900 mt-1">₹{feeData.totalFees.toLocaleString()}</h2>
                        <span className="text-[10px] text-slate-400">Academic Year 2026-27</span>
                    </div>

                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                        <span className="text-xs text-slate-400 font-bold uppercase">Total Cleared</span>
                        <h2 className="text-2xl font-black text-emerald-600 mt-1">₹{feeData.paidFees.toLocaleString()}</h2>
                        <span className="text-[10px] text-emerald-600 font-bold">Paid Receipts</span>
                    </div>

                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                        <span className="text-xs text-slate-400 font-bold uppercase">Outstanding Balance</span>
                        <h2 className="text-2xl font-black text-rose-600 mt-1">₹{feeData.pendingFees.toLocaleString()}</h2>
                        <span className="text-[10px] text-rose-500 font-bold">{feeData.pendingFees > 0 ? "Due soon" : "All cleared"}</span>
                    </div>
                </div>

                {/* Fee Table */}
                <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900">📋 Fee Installments & Receipts</h2>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                                <tr>
                                    <th className="py-3 px-4">Fee Description</th>
                                    <th className="py-3 px-4">Amount</th>
                                    <th className="py-3 px-4">Due Date</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4 text-right">Receipt / Pay</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {feeData.fees.map((fee) => (
                                    <tr key={fee._id} className="hover:bg-slate-50 transition">
                                        <td className="py-3.5 px-4 font-semibold text-slate-900 capitalize">
                                            {fee.feeType} Fee
                                            <span className="block text-[10px] text-slate-400 font-normal">
                                                {fee.semester || "Semester Fee"}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 font-bold text-slate-800">
                                            ₹{fee.amount.toLocaleString()}
                                        </td>
                                        <td className="py-3.5 px-4 text-slate-500">
                                            {new Date(fee.dueDate).toLocaleDateString()}
                                        </td>
                                        <td className="py-3.5 px-4">
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                                fee.status === "paid" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                                            }`}>
                                                {fee.status}
                                            </span>
                                        </td>
                                        <td className="py-3.5 px-4 text-right">
                                            {fee.status === "paid" ? (
                                                <button
                                                    onClick={() => alert(`Official Receipt\nReceipt No: ${fee.receiptNumber}\nTxn: ${fee.transactionId}\nAmount: ₹${fee.amount}\nStatus: PAID`)}
                                                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1 rounded-lg text-xs font-semibold"
                                                >
                                                    Receipt #{fee.receiptNumber?.slice(-4) || "PDF"} 🧾
                                                </button>
                                            ) : (
                                                <button
                                                    onClick={() => setPaymentModal(fee)}
                                                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-lg text-xs font-bold shadow-sm"
                                                >
                                                    Pay ₹{fee.amount} 💳
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Quick Payment Modal */}
                {paymentModal && (
                    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl">
                            <h3 className="text-base font-bold text-slate-900 mb-1">Confirm Online Payment</h3>
                            <p className="text-xs text-slate-500 mb-4">
                                Hostel Secure Payment Gateway (UPI / Card / NetBanking)
                            </p>

                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs space-y-2 mb-4">
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Installment:</span>
                                    <strong className="text-slate-800 capitalize">{paymentModal.feeType} Fee</strong>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Payable Amount:</span>
                                    <strong className="text-emerald-700 text-sm font-bold">₹{paymentModal.amount}</strong>
                                </div>
                            </div>

                            <div className="space-y-2 mb-4">
                                <a
                                    href="https://www.kit.ac.in/pay-fee/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full block text-center bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 py-2 rounded-xl text-xs font-bold"
                                >
                                    Pay via Institute ERP Portal ↗
                                </a>
                                <input
                                    type="text"
                                    value={txnRef}
                                    onChange={(e) => setTxnRef(e.target.value)}
                                    placeholder="Enter Verified ERP Transaction ID"
                                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                                />
                                {paymentError && <p className="text-[11px] text-rose-600 font-semibold">{paymentError}</p>}
                            </div>

                            <div className="flex gap-2">
                                <button
                                    onClick={() => setPaymentModal(null)}
                                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 rounded-xl text-xs font-bold"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => handlePayNow(paymentModal)}
                                    disabled={processing}
                                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-xl text-xs font-bold shadow"
                                >
                                    {processing ? "Processing..." : "Confirm & Pay"}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

export default Fees;
