"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { marketAPI, sellerAPI } from "../../lib/api";
import { DatasetCard } from "../../components/marketplace/DatasetCard";
import { PortalSidebar } from "../../components/layout/Navbar";
import { Button, Modal, Spinner } from "../../components/ui";
import { UploadForm } from "../../components/marketplace/UploadForm";
import { formatNaira } from "../../lib/utils";
import { useAuthStore } from "../../store/auth";
import { Search, BookOpen, Wallet, ClipboardList } from "lucide-react";
import toast from "react-hot-toast";

export default function MarketplacePortalPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [featured, setFeatured] = useState<any[]>([]);
  const [recommended, setRecommended] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!user) { router.push("/login"); return; }
    Promise.all([
      marketAPI.featured(),
      marketAPI.trending(),
      sellerAPI.analytics().catch(() => null),
    ]).then(([f, r, a]) => {
      setFeatured(f.data.slice(0, 4));
      setRecommended(r.data.slice(0, 8));
      if (a) setAnalytics(a.data);
    }).finally(() => setLoading(false));
  }, [user]);

  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <PortalSidebar />
      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-6 py-8">
          {/* Welcome bar */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome, {user.full_name.split(" ")[0]}
              </h1>
              <p className="text-gray-500 text-sm mt-0.5">
                Discover and analyse research data or sell your own
              </p>
            </div>
            <Button onClick={() => setShowUpload(true)}>+ Upload & Sell</Button>
          </div>

          {/* Search bar */}
          <form
            onSubmit={(e) => { e.preventDefault(); router.push(`/browse?q=${encodeURIComponent(search)}`); }}
            className="flex gap-2 mb-6"
          >
            <input
              type="text"
              placeholder="Search datasets by topic, domain, or keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-teal-500 bg-white"
            />
            <button
              type="submit"
              className="bg-teal-600 text-white px-5 py-3 rounded-xl text-sm font-medium hover:bg-teal-700 transition"
            >
              Search
            </button>
          </form>

          {loading ? (
            <div className="flex justify-center py-16"><Spinner size={28} /></div>
          ) : (
            <div className="flex flex-col gap-10">
              {/* Seller stats (if they have data) */}
              {analytics && analytics.total_listings > 0 && (
                <section>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-bold text-gray-900">Your selling activity</h2>
                    <button onClick={() => router.push("/sell/listings")} className="text-sm text-teal-600 hover:underline">
                      View listings →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: "Listings", value: analytics.total_listings },
                      { label: "Downloads", value: analytics.total_downloads },
                      { label: "Sales", value: analytics.total_sales },
                      { label: "Balance", value: formatNaira(analytics.wallet_balance) },
                    ].map((s) => (
                      <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4">
                        <p className="text-xs text-gray-500">{s.label}</p>
                        <p className="text-xl font-bold text-gray-900 mt-1">{s.value}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Quick actions */}
              <section>
                <h2 className="font-bold text-gray-900 mb-3">Quick actions</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { Icon: Search,        label: "Browse all data", href: "/browse" },
                    { Icon: BookOpen,      label: "My library",     href: "/library" },
                    { Icon: Wallet,        label: "My wallet",      href: "/sell/wallet" },
                    { Icon: ClipboardList, label: "Data requests",  href: "/requests" },
                  ].map((a) => (
                    <button
                      key={a.href}
                      onClick={() => router.push(a.href)}
                      className="bg-white border border-gray-200 rounded-xl p-4 text-center hover:border-teal-400 hover:shadow transition"
                    >
                      <a.Icon size={22} className="text-teal-500 mb-2 mx-auto" />
                      <p className="text-sm font-medium text-gray-700">{a.label}</p>
                    </button>
                  ))}
                </div>
              </section>

              {/* Featured datasets */}
              {featured.length > 0 && (
                <section>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-bold text-gray-900">Featured datasets</h2>
                    <button onClick={() => router.push("/browse")} className="text-sm text-teal-600 hover:underline">
                      Browse all →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {featured.map((d) => (
                      <DatasetCard key={d.id} dataset={d} onClick={() => router.push(`/datasets/${d.slug}`)} />
                    ))}
                  </div>
                </section>
              )}

              {/* Trending */}
              {recommended.length > 0 && (
                <section>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-bold text-gray-900">Trending this week</h2>
                    <button onClick={() => router.push("/browse?sort=downloads")} className="text-sm text-teal-600 hover:underline">
                      See more →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {recommended.map((d) => (
                      <DatasetCard key={d.id} dataset={d} onClick={() => router.push(`/datasets/${d.slug}`)} />
                    ))}
                  </div>
                </section>
              )}

              {/* Sell CTA (for users who haven't sold yet) */}
              {(!analytics || analytics.total_listings === 0) && (
                <div className="bg-gradient-to-r from-teal-600 to-purple-600 rounded-2xl p-6 text-white">
                  <h2 className="text-lg font-bold mb-1">Turn your research data into income</h2>
                  <p className="text-white/80 text-sm mb-4">
                    Upload your survey data, earn ₦ when other researchers buy it.
                    Free to upload — you keep 85% of every sale.
                  </p>
                  <Button
                    variant="outline"
                    className="border-white text-white hover:bg-white/10"
                    onClick={() => setShowUpload(true)}
                  >
                    Upload my first dataset →
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <Modal open={showUpload} onClose={() => setShowUpload(false)} title="Upload Dataset to DataNest" maxWidth="max-w-2xl">
        <UploadForm
          onSuccess={() => { setShowUpload(false); toast.success("Uploaded! Verification in progress."); }}
          onCancel={() => setShowUpload(false)}
        />
      </Modal>
    </div>
  );
}
