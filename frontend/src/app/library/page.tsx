"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { purchaseAPI } from "../../lib/api";
import { useAuthStore } from "../../store/auth";
import { Navbar } from "../../components/layout/Navbar";
import { Button, Badge, Tabs, PageHeader, Spinner, EmptyState, Modal } from "../../components/ui";
import { FORMAT_COLORS, formatNaira, timeAgo, fileSize , getApiError} from "../../lib/utils";
import { Download, FlaskConical, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";

export default function LibraryPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [purchases, setPurchases] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("downloads");
  const [pipelineModal, setPipelineModal] = useState<any>(null);

  useEffect(() => {
    // Redirect unauthenticated users instead of showing an error
    if (!user) {
      router.push("/login");
      return;
    }
    Promise.all([
      purchaseAPI.library(),
      purchaseAPI.wishlist(),
    ]).then(([p, w]) => {
      setPurchases(p.data);
      setWishlist(w.data);
    }).catch((err) => {
      // Don't show toast for 401 — the axios interceptor already redirects to login
      if (err?.response?.status !== 401) {
        toast.error("Failed to load library — please try again");
      }
    }).finally(() => setLoading(false));
  }, [user]);

  // Show nothing while redirecting unauthenticated users
  if (!user) return null;

  const removeWishlist = async (datasetId: string) => {
    await purchaseAPI.removeWish(datasetId);
    setWishlist((w) => w.filter((x) => x.dataset_id !== datasetId));
    toast.success("Removed from wishlist");
  };

  const sendToPipeline = async (purchase: any) => {
    try {
      const res = await purchaseAPI.pipeline(purchase.id, {});
      toast.success("Sending to analysis...");
      router.push(res.data.redirect_url);
    } catch (e: any) { toast.error(getApiError(e, "Failed")); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <PageHeader
          title="My Library"
          description="All your downloaded and purchased datasets"
        />

        <Tabs
          tabs={[
            { id: "downloads", label: "Downloads & Purchases", count: purchases.length },
            { id: "wishlist", label: "Wishlist", count: wishlist.length },
          ]}
          active={tab}
          onChange={setTab}
        />

        <div className="mt-5">
          {loading ? (
            <div className="flex justify-center py-16"><Spinner size={28} /></div>
          ) : tab === "downloads" ? (
            purchases.length === 0 ? (
              <EmptyState
                title="No downloads yet"
                description="Browse the marketplace and download or purchase datasets."
                action={<Button onClick={() => router.push("/browse")}>Browse Datasets</Button>}
              />
            ) : (
              <div className="flex flex-col gap-3">
                {purchases.map((p: any) => {
                  const d = p.dataset;
                  const isFree = Number(p.price_paid_naira) === 0;
                  return (
                    <div key={p.id} className="bg-white border border-gray-200 rounded-xl p-4">
                      <div className="flex flex-col sm:flex-row gap-4">
                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h3
                              className="font-medium text-gray-900 text-sm cursor-pointer hover:text-teal-700 line-clamp-1"
                              onClick={() => d && router.push(`/datasets/${d.slug}`)}
                            >
                              {d?.title || "Dataset"}
                            </h3>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${isFree ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
                              {isFree ? "Free" : formatNaira(p.price_paid_naira)}
                            </span>
                          </div>

                          {/* Formats */}
                          {d?.files?.length > 0 && (
                            <div className="flex gap-1 mb-2">
                              {d.files.map((f: any) => (
                                <Badge key={f.id} className={`${FORMAT_COLORS[f.format] || "bg-gray-100 text-gray-600"} uppercase text-xs`}>
                                  {f.format}
                                  {f.file_size_bytes && <span className="ml-1 font-normal opacity-70">({fileSize(f.file_size_bytes)})</span>}
                                </Badge>
                              ))}
                            </div>
                          )}

                          <div className="flex flex-wrap gap-3 text-xs text-gray-400">
                            {p.downloaded_at
                              ? <span>Last downloaded {timeAgo(p.downloaded_at)}</span>
                              : <span>Not yet downloaded</span>}
                            <span>Purchased {timeAgo(p.created_at)}</span>
                            {p.pushed_to_pipeline && (
                              <span className="text-teal-600 flex items-center gap-1">
                                <CheckCircle2 size={12} />Used in analysis
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const url = `${process.env.NEXT_PUBLIC_API_URL}/api/market/download/${p.download_token}`;
                              window.open(url, "_blank");
                            }}
                          >
                            <Download size={14} className="mr-1" />Download
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setPipelineModal(p)}
                            title="Send to ResearchForm analysis pipeline"
                          >
                            <FlaskConical size={14} className="mr-1" />Analyse
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            /* Wishlist tab */
            wishlist.length === 0 ? (
              <EmptyState
                title="Your wishlist is empty"
                description="Click the heart icon on any dataset to save it for later."
                action={<Button onClick={() => router.push("/browse")}>Browse Datasets</Button>}
              />
            ) : (
              <div className="flex flex-col gap-3">
                {wishlist.map((w: any) => (
                  <div key={w.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">Dataset saved</p>
                      <p className="text-xs text-gray-400">ID: {w.dataset_id}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => router.push(`/datasets/${w.dataset_id}`)}>View</Button>
                      <Button size="sm" variant="ghost" onClick={() => removeWishlist(w.dataset_id)}>Remove</Button>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>

      {/* Pipeline push modal */}
      <Modal
        open={!!pipelineModal}
        onClose={() => setPipelineModal(null)}
        title="Send to ResearchForm Analysis"
      >
        {pipelineModal && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-gray-600">
              The dataset will be transferred server-to-server into your ResearchForm
              analysis pipeline — no manual download needed.
            </p>
            <div className="bg-teal-50 border border-teal-200 rounded-lg p-3">
              <p className="text-sm font-medium text-teal-800">
                {pipelineModal.dataset?.title || "Dataset"}
              </p>
              <p className="text-xs text-teal-600 mt-0.5">
                {pipelineModal.dataset?.files?.map((f: any) => f.format.toUpperCase()).join(" · ")}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setPipelineModal(null)}>Cancel</Button>
              <Button className="flex-1" onClick={() => { sendToPipeline(pipelineModal); setPipelineModal(null); }}>
                <FlaskConical size={14} className="mr-1" />Send to Analysis
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
