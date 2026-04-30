"use client";
import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { marketAPI, purchaseAPI } from "../../../lib/api";
import { DataPreview } from "../../../components/marketplace/DataPreview";
import { Navbar } from "../../../components/layout/Navbar";
import { Button, Badge, StarRating, Modal, Tabs, Spinner } from "../../../components/ui";
import { formatNaira, formatNumber, timeAgo, FORMAT_COLORS, STATUS_COLORS, fileSize , getApiError} from "../../../lib/utils";
import { useAuthStore } from "../../../store/auth";
import toast from "react-hot-toast";

export default function DatasetDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuthStore();
  const [dataset, setDataset] = useState<any>(null);
  const [preview, setPreview] = useState<any>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [purchaseLoading, setPurchaseLoading] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showPipelineModal, setShowPipelineModal] = useState(false);
  const [myPurchase, setMyPurchase] = useState<any>(null);

  useEffect(() => {
    Promise.all([
      marketAPI.get(slug),
      marketAPI.reviews(slug),
    ]).then(([d, r]) => {
      setDataset(d.data);
      setReviews(r.data);
      marketAPI.view(slug);
    }).catch(() => toast.error("Dataset not found"))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (user) {
      purchaseAPI.library().then((r) => {
        const p = r.data.find((p: any) => p.dataset?.slug === slug);
        if (p) setMyPurchase(p);
      }).catch(() => {});
    }
  }, [user, slug]);

  const loadPreview = async () => {
    if (preview) return;
    setPreviewLoading(true);
    try {
      const res = await marketAPI.preview(slug);
      setPreview(res.data);
    } catch { setPreview(null); }
    finally { setPreviewLoading(false); }
  };

  const handleDownloadFree = async () => {
    if (!user) { router.push("/login"); return; }
    setPurchaseLoading(true);
    try {
      const res = await purchaseAPI.free(slug);
      toast.success("Added to your library!");
      setMyPurchase({ id: "free", download_token: res.data.download_token });
      window.open(res.data.download_url, "_blank");
    } catch (e: any) { toast.error(getApiError(e, "Download failed")); }
    finally { setPurchaseLoading(false); }
  };

  const handleBuy = async () => {
    if (!user) { router.push("/login"); return; }
    setPurchaseLoading(true);
    try {
      const res = await purchaseAPI.buy(slug);
      window.location.href = res.data.authorization_url;
    } catch (e: any) { toast.error(getApiError(e, "Purchase failed")); }
    finally { setPurchaseLoading(false); }
  };

  const handleSendToPipeline = async () => {
    if (!myPurchase) return;
    try {
      const res = await purchaseAPI.pipeline(myPurchase.id, {});
      toast.success(res.data.message);
      router.push(res.data.redirect_url);
    } catch (e: any) { toast.error(getApiError(e, "Failed to send to pipeline")); }
  };

  if (loading) return <div className="min-h-screen bg-gray-50"><Navbar /><div className="flex justify-center py-20"><Spinner size={32} /></div></div>;
  if (!dataset) return <div className="min-h-screen bg-gray-50"><Navbar /><div className="text-center py-20 text-gray-500">Dataset not found</div></div>;

  const isFree = Number(dataset.price_naira) === 0;
  const hasPurchased = !!myPurchase;

  const tabularFormats = ["csv", "xlsx", "xls", "sav", "json"];
  const hasTabularPreview = dataset.files?.some((f: any) => tabularFormats.includes(f.format));

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">

          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Breadcrumb */}
            <nav className="text-sm text-gray-500 mb-4">
              <a href="/browse" className="hover:text-teal-700">Browse</a>
              {dataset.domain && <><span className="mx-2">›</span>
                <a href={`/browse?domain=${dataset.domain}`} className="hover:text-teal-700">{dataset.domain}</a></>}
              <span className="mx-2">›</span>
              <span className="text-gray-700 truncate">{dataset.title}</span>
            </nav>

            <h1 className="text-2xl font-bold text-gray-900 mb-2">{dataset.title}</h1>

            {/* Meta row */}
            <div className="flex flex-wrap gap-3 mb-4 text-sm text-gray-600">
              {dataset.country && <span>📍 {dataset.country}</span>}
              {dataset.year_collected && <span>📅 {dataset.year_collected}</span>}
              {dataset.sample_size && <span>👥 {formatNumber(dataset.sample_size)} respondents</span>}
              {dataset.collection_method && <span>🔬 {dataset.collection_method}</span>}
              <span className="text-gray-400">👁 {formatNumber(dataset.view_count)} views</span>
              <span className="text-gray-400">↓ {formatNumber(dataset.download_count)} downloads</span>
            </div>

            {/* Tags */}
            {dataset.tags?.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                {dataset.tags.map((t: string) => (
                  <a key={t} href={`/browse?q=${t}`} className="bg-gray-100 hover:bg-teal-50 text-gray-600 hover:text-teal-700 text-xs px-3 py-1 rounded-full transition">
                    #{t}
                  </a>
                ))}
              </div>
            )}

            {/* Tabs */}
            <Tabs
              tabs={[
                { id: "overview", label: "Overview" },
                { id: "preview", label: "Data Preview" },
                { id: "reviews", label: "Reviews", count: reviews.length },
              ]}
              active={activeTab}
              onChange={(t) => { setActiveTab(t); if (t === "preview") loadPreview(); }}
            />

            <div className="mt-5">
              {activeTab === "overview" && (
                <div className="prose prose-sm max-w-none">
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{dataset.description}</p>
                  {dataset.doi && (
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-xs text-blue-700"><strong>DOI:</strong> {dataset.doi}</p>
                    </div>
                  )}
                  {dataset.has_pii_flag && (
                    <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                      <p className="text-xs text-amber-800">⚠️ This dataset was reviewed for sensitive information. Use responsibly and in accordance with the license.</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "preview" && (
                <DataPreview preview={preview} loading={previewLoading}
                  error={!hasTabularPreview ? "Preview only available for CSV, Excel, and SPSS files." : undefined} />
              )}

              {activeTab === "reviews" && (
                <div className="flex flex-col gap-4">
                  {reviews.length === 0 ? (
                    <p className="text-gray-400 text-sm">No reviews yet. Be the first to review this dataset.</p>
                  ) : reviews.map((r: any) => (
                    <div key={r.id} className="bg-white border border-gray-200 rounded-xl p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 text-xs font-bold">
                            {r.reviewer?.full_name?.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{r.reviewer?.full_name}</p>
                            {r.verified_purchase && <span className="text-xs text-teal-600">✓ Verified buyer</span>}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <StarRating value={r.rating} size={14} />
                          <span className="text-xs text-gray-400">{timeAgo(r.created_at)}</span>
                        </div>
                      </div>
                      {r.title && <p className="font-medium text-gray-800 text-sm mb-1">{r.title}</p>}
                      {r.body && <p className="text-sm text-gray-600">{r.body}</p>}
                      {r.used_for && <p className="text-xs text-gray-400 mt-2">Used for: {r.used_for}</p>}
                      {r.seller_reply && (
                        <div className="mt-3 pl-3 border-l-2 border-teal-300">
                          <p className="text-xs font-medium text-teal-700 mb-1">Seller reply:</p>
                          <p className="text-sm text-gray-600">{r.seller_reply}</p>
                        </div>
                      )}
                    </div>
                  ))}
                  {hasPurchased && (
                    <Button variant="outline" size="sm" onClick={() => setShowReviewModal(true)}>Write a review</Button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar purchase card */}
          <div className="w-full lg:w-80 flex-shrink-0">
            <div className="bg-white border border-gray-200 rounded-2xl p-5 sticky top-20 shadow-sm">
              {/* Price */}
              <div className="text-center mb-4">
                <div className="text-3xl font-bold text-gray-900">
                  {isFree ? <span className="text-teal-600">Free</span> : <>{formatNaira(dataset.price_naira)}</>}
                </div>
                {!isFree && <p className="text-xs text-gray-400 mt-1">One-time purchase · Lifetime access</p>}
              </div>

              {/* Format badges */}
              {dataset.files?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 justify-center mb-4">
                  {dataset.files.map((f: any) => (
                    <Badge key={f.id} className={`${FORMAT_COLORS[f.format] || "bg-gray-100 text-gray-600"} uppercase`}>
                      {f.format}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Actions */}
              {hasPurchased ? (
                <div className="flex flex-col gap-2">
                  <Button className="w-full" onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_URL}/api/market/download/${myPurchase.download_token}`)}>
                    ↓ Download Again
                  </Button>
                  <Button variant="secondary" className="w-full" onClick={() => setShowPipelineModal(true)}>
                    🔬 Analyse in ResearchForm
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {isFree ? (
                    <Button className="w-full" loading={purchaseLoading} onClick={handleDownloadFree}>
                      ↓ Download Free
                    </Button>
                  ) : (
                    <Button className="w-full" loading={purchaseLoading} onClick={handleBuy}>
                      Buy Now — {formatNaira(dataset.price_naira)}
                    </Button>
                  )}
                  {!isFree && (
                    <p className="text-xs text-center text-gray-400">Secure payment via Paystack</p>
                  )}
                </div>
              )}

              <hr className="my-4 border-gray-100" />

              {/* Dataset stats */}
              <div className="flex flex-col gap-2 text-sm">
                {dataset.sample_size && <StatRow label="Sample size" value={formatNumber(dataset.sample_size) + " rows"} />}
                {dataset.files?.[0]?.file_size_bytes && <StatRow label="File size" value={fileSize(dataset.files[0].file_size_bytes)} />}
                <StatRow label="License" value={dataset.license} />
                <StatRow label="Downloads" value={formatNumber(dataset.download_count)} />
                {dataset.average_rating > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Rating</span>
                    <div className="flex items-center gap-1">
                      <StarRating value={Number(dataset.average_rating)} size={14} />
                      <span className="text-gray-700">{Number(dataset.average_rating).toFixed(1)}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Seller */}
              {dataset.seller && (
                <>
                  <hr className="my-4 border-gray-100" />
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Seller</p>
                    <div className="flex items-center gap-2">
                      <div className="w-9 h-9 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold">
                        {dataset.seller.full_name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{dataset.seller.full_name}</p>
                        {dataset.seller.institution && <p className="text-xs text-gray-400">{dataset.seller.institution}</p>}
                      </div>
                    </div>
                    {dataset.seller.username && (
                      <a href={`/sellers/${dataset.seller.username}`} className="text-xs text-teal-600 hover:underline mt-1 inline-block">
                        View all datasets →
                      </a>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pipeline modal */}
      <Modal open={showPipelineModal} onClose={() => setShowPipelineModal(false)} title="Send to ResearchForm Analysis">
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-600">
            Your dataset will be transferred directly to your ResearchForm analysis pipeline.
            No download needed — the file is copied server-to-server.
          </p>
          <div className="bg-teal-50 border border-teal-200 rounded-lg p-3">
            <p className="text-sm font-medium text-teal-800">{dataset.title}</p>
            <p className="text-xs text-teal-600 mt-1">
              {dataset.files?.map((f: any) => f.format.toUpperCase()).join(", ")}
            </p>
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowPipelineModal(false)}>Cancel</Button>
            <Button className="flex-1" onClick={() => { setShowPipelineModal(false); handleSendToPipeline(); }}>
              🔬 Send to Analysis
            </Button>
          </div>
        </div>
      </Modal>

      {/* Review modal */}
      <ReviewModal open={showReviewModal} onClose={() => setShowReviewModal(false)}
        slug={slug} onSubmitted={(r) => setReviews([r, ...reviews])} />
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className="text-gray-900 font-medium">{value}</span>
    </div>
  );
}

function ReviewModal({ open, onClose, slug, onSubmitted }: any) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [usedFor, setUsedFor] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      const res = await purchaseAPI.review(slug, { rating, title, body, used_for: usedFor });
      toast.success("Review submitted!");
      onSubmitted(res.data);
      onClose();
    } catch (e: any) { toast.error(getApiError(e, "Failed")); }
    finally { setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Write a Review">
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Rating</p>
          <div className="flex gap-1">
            {[1,2,3,4,5].map((s) => (
              <button key={s} onClick={() => setRating(s)}
                className={`text-2xl ${s <= rating ? "text-amber-400" : "text-gray-200"}`}>★</button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="Brief summary..." className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">Review</label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={3}
            placeholder="Describe the data quality, completeness, and how you used it..." className="border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-gray-700">Used for</label>
          <select value={usedFor} onChange={(e) => setUsedFor(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Select...</option>
            {["Analysis","Model training","Teaching","Reference","Other"].map((v) => <option key={v} value={v.toLowerCase()}>{v}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" loading={loading} onClick={submit}>Submit Review</Button>
        </div>
      </div>
    </Modal>
  );
}
