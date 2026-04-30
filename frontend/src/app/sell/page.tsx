"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sellerAPI } from "../../lib/api";
import { useAuthStore } from "../../store/auth";
import { PortalSidebar } from "../../components/layout/Navbar";
import { Button, Modal, Spinner } from "../../components/ui";
import { UploadForm } from "../../components/marketplace/UploadForm";
import { formatNaira } from "../../lib/utils";
import {
  Upload, Wallet, ShieldCheck, Download, ShoppingCart,
  Package, TrendingUp, PlusCircle, AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";

export default function SellPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [analytics, setAnalytics] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);

  useEffect(() => {
    if (!user) { router.push("/login"); return; }
    Promise.all([
      sellerAPI.analytics().catch(() => null),
      sellerAPI.wallet().catch(() => null),
      sellerAPI.listings().catch(() => ({ data: [] })),
    ]).then(([a, w, l]) => {
      if (a) setAnalytics(a.data);
      if (w) setWallet(w.data);
      setListings(l?.data ?? []);
    }).finally(() => setLoading(false));
  }, [user]);

  if (!user) return null;

  const STATUS_COLOR: Record<string, string> = {
    verified:             "bg-green-100 text-green-800",
    pending_verification: "bg-yellow-100 text-yellow-800",
    rejected:             "bg-red-100 text-red-800",
    archived:             "bg-gray-100 text-gray-600",
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <PortalSidebar />
      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-6 py-8">

          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Sell Data</h1>
              <p className="text-gray-500 text-sm mt-0.5">
                Upload datasets, track sales, and manage your listings
              </p>
            </div>
            <Button onClick={() => setShowUpload(true)}>+ Upload Dataset</Button>
          </div>

          {loading ? (
            <div className="flex justify-center py-20"><Spinner size={28} /></div>
          ) : (
            <div className="flex flex-col gap-8">

              {/* Stats Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                { label: "Total Listings",  value: analytics?.total_listings  ?? listings.length, Icon: Package },
                  { label: "Total Downloads", value: analytics?.total_downloads ?? 0,              Icon: Download },
                  { label: "Total Sales",     value: analytics?.total_sales     ?? 0,              Icon: ShoppingCart },
                  { label: "Wallet Balance",  value: formatNaira(wallet?.balance_naira ?? 0),     Icon: Wallet },
                ].map((s) => (
                  <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-2">
                      <s.Icon size={16} className="text-teal-500" />
                      <p className="text-xs text-gray-500">{s.label}</p>
                    </div>
                    <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                  </div>
                ))}
              </div>

              {/* Quick Actions */}
              <div>
                <h2 className="font-semibold text-gray-900 mb-3">Quick Actions</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { Icon: Upload,      label: "Upload new dataset",    action: () => setShowUpload(true) },
                    { Icon: Wallet,      label: "View wallet & earnings", action: () => router.push("/sell/wallet") },
                    { Icon: ShieldCheck, label: "Verify seller identity", action: () => router.push("/sell/verify") },
                  ].map((a) => (
                    <button
                      key={a.label}
                      onClick={a.action}
                      className="bg-white border border-gray-200 rounded-xl p-4 text-left hover:border-teal-400 hover:shadow transition"
                    >
                      <a.Icon size={22} className="text-teal-500 mb-2" />
                      <p className="text-sm font-medium text-gray-700">{a.label}</p>
                    </button>
                  ))}

                </div>
              </div>

              {/* Listings Table */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold text-gray-900">
                    My Listings ({listings.length})
                  </h2>
                  {listings.length > 0 && (
                    <button
                      onClick={() => router.push("/sell/listings")}
                      className="text-sm text-teal-600 hover:underline"
                    >
                      View all →
                    </button>
                  )}
                </div>

                {listings.length === 0 ? (
                  <div className="bg-white border border-dashed border-gray-300 rounded-xl p-12 text-center">
                    <Package size={40} className="text-gray-300 mx-auto mb-3" />
                    <h3 className="font-medium text-gray-900 mb-1">No datasets yet</h3>
                    <p className="text-sm text-gray-500 mb-4">
                      Upload your first dataset and start earning when researchers buy it.
                    </p>
                    <Button onClick={() => setShowUpload(true)}>Upload my first dataset</Button>
                  </div>
                ) : (
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="text-left px-4 py-3 text-gray-600 font-medium">Dataset</th>
                          <th className="text-left px-4 py-3 text-gray-600 font-medium">Domain</th>
                          <th className="text-left px-4 py-3 text-gray-600 font-medium">Price</th>
                          <th className="text-left px-4 py-3 text-gray-600 font-medium">Status</th>
                          <th className="text-left px-4 py-3 text-gray-600 font-medium">Downloads</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {listings.slice(0, 10).map((d: any) => (
                          <tr
                            key={d.id}
                            className="hover:bg-gray-50 cursor-pointer transition"
                            onClick={() => router.push(`/datasets/${d.slug}`)}
                          >
                            <td className="px-4 py-3">
                              <p className="font-medium text-gray-900 line-clamp-1">{d.title}</p>
                              <p className="text-xs text-gray-400">{d.country} · {d.year_collected}</p>
                            </td>
                            <td className="px-4 py-3 text-gray-600">{d.domain}</td>
                            <td className="px-4 py-3 text-gray-900 font-medium">
                              {parseFloat(d.price_naira) === 0 ? "Free" : `₦${parseFloat(d.price_naira).toLocaleString()}`}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[d.status] ?? "bg-gray-100 text-gray-600"}`}>
                                {d.status.replace(/_/g, " ")}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-gray-600">{d.download_count ?? 0}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Seller verification banner */}
              {analytics?.verification_status !== "verified" && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-4">
                  <AlertCircle size={24} className="text-amber-500 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-amber-900 mb-1">Verify your identity to unlock higher limits</h3>
                    <p className="text-sm text-amber-700 mb-3">
                      Verified sellers get a trust badge, higher withdrawal limits, and priority in search results.
                    </p>
                    <Button size="sm" variant="outline" onClick={() => router.push("/sell/verify")}>
                      Start verification →
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <Modal open={showUpload} onClose={() => setShowUpload(false)} title="Upload Dataset to DataNest" maxWidth="max-w-2xl">
        <UploadForm
          onSuccess={() => {
            setShowUpload(false);
            toast.success("Dataset uploaded! Verification in progress.");
            sellerAPI.listings().then((r) => setListings(r.data)).catch(() => {});
          }}
          onCancel={() => setShowUpload(false)}
        />
      </Modal>
    </div>
  );
}
