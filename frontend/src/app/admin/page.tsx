"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { adminAPI } from "../../lib/api";
import { Navbar } from "../../components/layout/Navbar";
import { Button, Badge, Tabs, PageHeader, Modal, Spinner } from "../../components/ui";
import { formatNaira, timeAgo , getApiError} from "../../lib/utils";
import { useAuthStore } from "../../store/auth";
import { CheckCircle, XCircle, AlertTriangle, CheckCheck } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [tab, setTab] = useState("queue");
  const [queue, setQueue] = useState<any[]>([]);
  const [sellers, setSellers] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionModal, setActionModal] = useState<{ job: any; action: "approve" | "reject" } | null>(null);
  const [notes, setNotes] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (user && user.role !== "admin") { router.push("/"); return; }
    loadData();
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [q, s, a] = await Promise.all([
        adminAPI.queue(),
        adminAPI.sellers(),
        adminAPI.analytics(),
      ]);
      setQueue(q.data);
      setSellers(s.data);
      setAnalytics(a.data);
    } catch { toast.error("Failed to load admin data"); }
    finally { setLoading(false); }
  };

  const handleAction = async () => {
    if (!actionModal) return;
    setActionLoading(true);
    try {
      if (actionModal.action === "approve") {
        await adminAPI.approve(actionModal.job.dataset_id, { action: "approve", notes });
        toast.success("Dataset approved and published!");
      } else {
        await adminAPI.reject(actionModal.job.dataset_id, { action: "reject", notes, rejection_reason: rejectReason });
        toast.success("Dataset rejected. Seller notified.");
      }
      setActionModal(null); setNotes(""); setRejectReason("");
      loadData();
    } catch (e: any) { toast.error(getApiError(e, "Action failed")); }
    finally { setActionLoading(false); }
  };

  const toggleFeatured = async (id: string) => {
    await adminAPI.feature(id);
    toast.success("Featured status toggled");
  };

  const verifySeller = async (userId: string, action: string) => {
    try {
      await adminAPI.verifySeller(userId, { action });
      toast.success(`Seller ${action}d`);
      loadData();
    } catch { toast.error("Failed"); }
  };

  if (!user || user.role !== "admin") {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center"><p className="text-gray-500">Access denied</p></div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <PageHeader title="Admin Panel" description="DataNest marketplace management" />

        {/* Platform analytics */}
        {analytics && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Total datasets", value: analytics.datasets?.total || 0, color: "text-gray-900" },
              { label: "Verified & live", value: analytics.datasets?.verified || 0, color: "text-teal-700" },
              { label: "Pending review", value: analytics.datasets?.pending_review || 0, color: "text-amber-700" },
              { label: "Platform revenue", value: formatNaira(analytics.purchases?.platform_revenue_naira || 0), color: "text-purple-700" },
            ].map((s) => (
              <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </div>
        )}

        <Tabs
          tabs={[
            { id: "queue", label: "Verification Queue", count: queue.length },
            { id: "sellers", label: "Sellers", count: sellers.length },
          ]}
          active={tab}
          onChange={setTab}
        />

        <div className="mt-5">
          {loading ? (
            <div className="flex justify-center py-16"><Spinner size={28} /></div>
          ) : tab === "queue" ? (
            queue.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <CheckCheck size={40} className="mx-auto mb-3 text-teal-400" />
                <p className="font-medium">Verification queue is empty</p>
                <p className="text-sm">All datasets have been reviewed</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {queue.map((job: any) => (
                  <div key={job.job_id} className="bg-white border border-gray-200 rounded-xl p-5">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-medium text-gray-900">{job.dataset_title}</h3>
                          <Badge className="bg-amber-100 text-amber-800">Awaiting review</Badge>
                        </div>

                        {/* Scores */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                          <ScoreCard label="Auto score" value={job.auto_score} max={100} />
                          <ScoreCard label="Metadata" value={job.metadata_completeness} max={100} />
                          <ScoreCard label="PII risk" value={job.pii_score} max={100} danger />
                          <ScoreCard label="Submitted" value={timeAgo(job.created_at)} />
                        </div>

                        {/* PII details */}
                        {job.pii_scan_result?.found && (
                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-3">
                            <p className="text-xs font-semibold text-amber-800 mb-1 flex items-center gap-1">
                              <AlertTriangle size={13} />PII detected — review required
                            </p>
                            {job.pii_scan_result.entities?.map((e: any, i: number) => (
                              <p key={i} className="text-xs text-amber-700">
                                Column "{e.column}": {e.entity_types?.join(", ")} ({e.hit_count} hits)
                              </p>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        <Button size="sm" onClick={() => setActionModal({ job, action: "approve" })}>
                          <CheckCircle size={14} className="mr-1" />Approve
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setActionModal({ job, action: "reject" })}>
                          <XCircle size={14} className="mr-1" />Reject
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => router.push(`/datasets/${job.dataset_id}`)}
                        >
                          Preview
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            /* Sellers tab */
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {["Name", "Institution", "Role", "Verification", "Actions"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {sellers.map((s: any) => (
                    <tr key={s.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-gray-900">{s.full_name}</p>
                          <p className="text-xs text-gray-400">{s.email}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs">{s.institution || "—"}</td>
                      <td className="px-4 py-3">
                        <Badge className="bg-blue-100 text-blue-700 capitalize">{s.role}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={{
                          verified:   "bg-green-100 text-green-700",
                          pending:    "bg-amber-100 text-amber-700",
                          unverified: "bg-gray-100 text-gray-600",
                          suspended:  "bg-red-100 text-red-700",
                        }[s.verification_status] || "bg-gray-100 text-gray-600"}>
                          {s.verification_status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          {s.verification_status === "pending" && (
                            <>
                              <button
                                onClick={() => verifySeller(s.id, "approve")}
                                className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => verifySeller(s.id, "reject")}
                                className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded hover:bg-red-200"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Approve/Reject modal */}
      <Modal
        open={!!actionModal}
        onClose={() => { setActionModal(null); setNotes(""); setRejectReason(""); }}
        title={actionModal?.action === "approve" ? "Approve Dataset" : "Reject Dataset"}
      >
        {actionModal && (
          <div className="flex flex-col gap-4">
            <div className={`rounded-lg p-3 ${actionModal.action === "approve" ? "bg-teal-50 border border-teal-200" : "bg-red-50 border border-red-200"}`}>
              <p className={`text-sm font-medium ${actionModal.action === "approve" ? "text-teal-800" : "text-red-800"}`}>
                {actionModal.job.dataset_title}
              </p>
              <p className={`text-xs mt-0.5 ${actionModal.action === "approve" ? "text-teal-600" : "text-red-600"}`}>
                Auto score: {actionModal.job.auto_score}/100 · PII risk: {actionModal.job.pii_score}/100
              </p>
            </div>

            {actionModal.action === "reject" && (
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">Rejection reason (sent to seller) *</label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={3}
                  placeholder="Explain why this dataset is being rejected and what the seller needs to fix..."
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:border-teal-500"
                />
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Internal notes (optional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Internal notes for the team..."
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:border-teal-500"
              />
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setActionModal(null)}>Cancel</Button>
              <Button
                className="flex-1"
                variant={actionModal.action === "approve" ? "primary" : "danger"}
                loading={actionLoading}
                onClick={handleAction}
                disabled={actionModal.action === "reject" && !rejectReason.trim()}
              >
                {actionModal.action === "approve"
                  ? <><CheckCircle size={14} className="mr-1" />Approve &amp; Publish</>
                  : <><XCircle size={14} className="mr-1" />Reject Dataset</>}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function ScoreCard({ label, value, max, danger }: { label: string; value: any; max?: number; danger?: boolean }) {
  const isNum = typeof value === "number" && max !== undefined;
  const pct = isNum ? Math.round((value / max) * 100) : null;
  const color = danger
    ? value > 50 ? "text-red-700" : value > 20 ? "text-amber-700" : "text-green-700"
    : value >= 70 ? "text-teal-700" : value >= 40 ? "text-amber-700" : "text-red-700";
  return (
    <div className="bg-gray-50 rounded-lg p-2.5">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-lg font-bold ${isNum ? color : "text-gray-700"}`}>
        {isNum ? `${value}` : value}
        {isNum && <span className="text-xs font-normal text-gray-400">/{max}</span>}
      </p>
    </div>
  );
}
