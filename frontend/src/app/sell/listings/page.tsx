"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { sellerAPI } from "../../../lib/api";
import { Navbar } from "../../../components/layout/Navbar";
import { Button, Badge, Tabs, PageHeader, Spinner, EmptyState, Modal } from "../../../components/ui";
import { UploadForm } from "../../../components/marketplace/UploadForm";
import { STATUS_COLORS, formatNaira, formatNumber, timeAgo , getApiError} from "../../../lib/utils";
import { Download, Eye, ShoppingCart } from "lucide-react";
import toast from "react-hot-toast";

export default function MyListingsPage() {
  const router = useRouter();
  const [listings, setListings] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [showUpload, setShowUpload] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [l, a] = await Promise.all([sellerAPI.listings(), sellerAPI.analytics()]);
      setListings(l.data);
      setAnalytics(a.data);
    } catch { toast.error("Failed to load listings"); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const filtered = activeTab === "all" ? listings : listings.filter((l) => l.status === activeTab);

  const relist = async (id: string) => {
    try { await sellerAPI.relist(id); toast.success("Resubmitted for verification"); load(); }
    catch (e: any) { toast.error(getApiError(e, "Failed")); }
  };

  const archive = async (id: string) => {
    if (!confirm("Archive this listing?")) return;
    try { await sellerAPI.archive(id); toast.success("Archived"); load(); }
    catch { toast.error("Failed"); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <PageHeader title="My Listings" description="Manage your datasets on DataNest"
          action={<Button onClick={() => setShowUpload(true)}>+ Upload New Dataset</Button>} />

        {/* Stats */}
        {analytics && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Total listings", value: analytics.total_listings },
              { label: "Total downloads", value: formatNumber(analytics.total_downloads) },
              { label: "Total sales", value: formatNumber(analytics.total_sales) },
              { label: "Total views", value: formatNumber(analytics.total_views) },
            ].map((s) => (
              <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4">
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{s.value}</p>
              </div>
            ))}
          </div>
        )}

        <Tabs
          tabs={[
            { id: "all", label: "All", count: listings.length },
            { id: "verified", label: "Live", count: listings.filter((l) => l.status === "verified").length },
            { id: "pending_verification", label: "Pending" },
            { id: "rejected", label: "Rejected" },
          ]}
          active={activeTab}
          onChange={setActiveTab}
        />

        <div className="mt-4">
          {loading ? <div className="flex justify-center py-16"><Spinner size={28} /></div> :
            filtered.length === 0 ? (
              <EmptyState title="No listings" description="Upload a dataset to get started."
                action={<Button onClick={() => setShowUpload(true)}>Upload Dataset</Button>} />
            ) : (
              <div className="flex flex-col gap-3">
                {filtered.map((l) => (
                  <div key={l.id} className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-medium text-gray-900 text-sm line-clamp-1 cursor-pointer hover:text-teal-700"
                          onClick={() => router.push(`/datasets/${l.slug}`)}>
                          {l.title}
                        </h3>
                        <Badge className={STATUS_COLORS[l.status] || "bg-gray-100 text-gray-600"}>
                          {l.status.replace("_", " ")}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-0.5"><Download size={12} />{formatNumber(l.download_count)} downloads</span>
                        <span className="flex items-center gap-0.5"><Eye size={12} />{formatNumber(l.view_count)} views</span>
                        <span className="flex items-center gap-0.5"><ShoppingCart size={12} />{l.purchase_count} sales</span>
                        <span>{l.price_naira > 0 ? formatNaira(l.price_naira) : "Free"}</span>
                        {l.verification_score > 0 && <span>Score: {l.verification_score}/100</span>}
                        <span className="text-gray-400">{timeAgo(l.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {l.status === "verified" && (
                        <Button size="sm" variant="outline" onClick={() => router.push(`/datasets/${l.slug}`)}>View</Button>
                      )}
                      {l.status === "rejected" && (
                        <Button size="sm" variant="secondary" onClick={() => relist(l.id)}>Relist</Button>
                      )}
                      {["draft","rejected","archived"].includes(l.status) && (
                        <Button size="sm" variant="ghost" onClick={() => archive(l.id)}>Archive</Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>

      <Modal open={showUpload} onClose={() => setShowUpload(false)} title="Upload New Dataset" maxWidth="max-w-2xl">
        <UploadForm onSuccess={(d) => { setShowUpload(false); load(); toast.success("Dataset uploaded!"); }}
          onCancel={() => setShowUpload(false)} />
      </Modal>
    </div>
  );
}
