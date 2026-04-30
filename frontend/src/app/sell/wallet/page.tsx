"use client";
import React, { useState, useEffect } from "react";
import { sellerAPI } from "../../../lib/api";
import { Navbar } from "../../../components/layout/Navbar";
import { Button, Modal, Input, PageHeader, Spinner } from "../../../components/ui";
import { formatNaira, timeAgo , getApiError} from "../../../lib/utils";
import toast from "react-hot-toast";

export default function WalletPage() {
  const [wallet, setWallet] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [showBank, setShowBank] = useState(false);
  const [amount, setAmount] = useState("");
  const [bankForm, setBankForm] = useState({ bank_name: "", account_number: "", account_name: "" });
  const [actionLoading, setActionLoading] = useState(false);

  const load = async () => {
    try {
      const [w, t] = await Promise.all([sellerAPI.wallet(), sellerAPI.transactions()]);
      setWallet(w.data); setTransactions(t.data);
    } catch { toast.error("Failed to load wallet"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const withdraw = async () => {
    const amt = parseFloat(amount);
    if (!amt || amt < 1000) { toast.error("Minimum withdrawal is ₦1,000"); return; }
    setActionLoading(true);
    try {
      await sellerAPI.withdraw(amt);
      toast.success("Withdrawal initiated! Arrives in 3–5 business days.");
      setShowWithdraw(false); setAmount("");
      load();
    } catch (e: any) { toast.error(getApiError(e, "Failed")); }
    finally { setActionLoading(false); }
  };

  const saveBank = async () => {
    if (!bankForm.bank_name || !bankForm.account_number || !bankForm.account_name) {
      toast.error("All fields required"); return;
    }
    setActionLoading(true);
    try {
      await sellerAPI.updateBank(bankForm);
      toast.success("Bank details saved!");
      setShowBank(false); load();
    } catch { toast.error("Failed"); }
    finally { setActionLoading(false); }
  };

  if (loading) return <div className="min-h-screen bg-gray-50"><Navbar /><div className="flex justify-center py-20"><Spinner size={28} /></div></div>;

  const TX_COLORS: Record<string, string> = {
    credit_sale: "text-green-700 bg-green-50",
    credit_refund: "text-blue-700 bg-blue-50",
    debit_withdrawal: "text-red-700 bg-red-50",
    debit_fee: "text-amber-700 bg-amber-50",
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <PageHeader title="My Wallet" description="Earnings, transactions, and withdrawals" />

        {/* Balance cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {[
            { label: "Available balance", value: formatNaira(wallet?.balance_naira || 0), color: "text-teal-700", sub: "Ready to withdraw" },
            { label: "Pending (7-day hold)", value: formatNaira(wallet?.pending_naira || 0), color: "text-amber-700", sub: "Clears after 7 days" },
            { label: "Total earned", value: formatNaira(wallet?.total_earned_naira || 0), color: "text-gray-900", sub: "All time" },
          ].map((c) => (
            <div key={c.label} className="bg-white border border-gray-200 rounded-xl p-5">
              <p className="text-xs text-gray-500">{c.label}</p>
              <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
              <p className="text-xs text-gray-400 mt-0.5">{c.sub}</p>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-3 mb-6">
          <Button onClick={() => setShowWithdraw(true)}
            disabled={!wallet?.balance_naira || parseFloat(wallet.balance_naira) < 1000}>
            Withdraw Funds
          </Button>
          <Button variant="outline" onClick={() => setShowBank(true)}>
            {wallet?.bank_name ? "Update Bank Details" : "Add Bank Details"}
          </Button>
        </div>

        {/* Bank info */}
        {wallet?.bank_name && (
          <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Bank Account</p>
            <div className="flex gap-8 text-sm">
              <div><span className="text-gray-500">Bank: </span><span className="font-medium">{wallet.bank_name}</span></div>
              <div><span className="text-gray-500">Account: </span><span className="font-medium">{wallet.account_name}</span></div>
              {wallet.verified_bank && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Verified</span>}
            </div>
          </div>
        )}

        {/* Transactions */}
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="font-semibold text-gray-900">Transaction history</h3>
          </div>
          {transactions.length === 0 ? (
            <div className="py-10 text-center text-gray-400 text-sm">No transactions yet</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {transactions.map((t: any) => (
                <div key={t.id} className="flex items-center justify-between px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TX_COLORS[t.type] || "text-gray-600 bg-gray-100"}`}>
                      {t.type.replace(/_/g, " ")}
                    </span>
                    <span className="text-sm text-gray-600 line-clamp-1">{t.description}</span>
                  </div>
                  <div className="text-right flex-shrink-0 ml-4">
                    <p className={`font-semibold text-sm ${t.amount_naira > 0 ? "text-green-700" : "text-red-600"}`}>
                      {t.amount_naira > 0 ? "+" : ""}{formatNaira(Math.abs(t.amount_naira))}
                    </p>
                    <p className="text-xs text-gray-400">{timeAgo(t.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Withdraw modal */}
      <Modal open={showWithdraw} onClose={() => setShowWithdraw(false)} title="Withdraw Funds">
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-600">Available: <strong>{formatNaira(wallet?.balance_naira || 0)}</strong></p>
          <Input label="Amount (₦)" type="number" min="1000" step="100" value={amount}
            onChange={(e) => setAmount(e.target.value)} hint="Minimum ₦1,000" />
          {wallet?.bank_name ? (
            <div className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
              <p>Sending to: <strong>{wallet.bank_name}</strong> — {wallet.account_name}</p>
              <p className="text-xs text-gray-400 mt-1">Processing: 3–5 business days</p>
            </div>
          ) : (
            <p className="text-sm text-amber-700 bg-amber-50 p-3 rounded-lg">Please add bank details before withdrawing.</p>
          )}
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowWithdraw(false)}>Cancel</Button>
            <Button className="flex-1" loading={actionLoading} onClick={withdraw} disabled={!wallet?.bank_name}>Withdraw</Button>
          </div>
        </div>
      </Modal>

      {/* Bank modal */}
      <Modal open={showBank} onClose={() => setShowBank(false)} title="Bank Account Details">
        <div className="flex flex-col gap-4">
          <Input label="Bank name" value={bankForm.bank_name} onChange={(e) => setBankForm({...bankForm, bank_name: e.target.value})} placeholder="e.g. First Bank Nigeria" />
          <Input label="Account number" value={bankForm.account_number} onChange={(e) => setBankForm({...bankForm, account_number: e.target.value})} placeholder="10-digit account number" />
          <Input label="Account name" value={bankForm.account_name} onChange={(e) => setBankForm({...bankForm, account_name: e.target.value})} placeholder="As it appears on your account" />
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowBank(false)}>Cancel</Button>
            <Button className="flex-1" loading={actionLoading} onClick={saveBank}>Save</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
