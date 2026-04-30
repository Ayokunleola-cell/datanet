"use client";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { marketAPI } from "../../../lib/api";
import { Navbar } from "../../../components/layout/Navbar";
import { DatasetCard } from "../../../components/marketplace/DatasetCard";
import { Spinner, Badge } from "../../../components/ui";
import { formatNumber } from "../../../lib/utils";
import { Building2, Star, Download, Package } from "lucide-react";

export default function SellerProfilePage() {
  const { username } = useParams<{ username: string }>();
  const router = useRouter();
  const [seller, setSeller] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!username) return;
    marketAPI.seller(username as string)
      .then((r) => setSeller(r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [username]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex justify-center items-center py-32">
          <Spinner size={32} />
        </div>
      </div>
    );
  }

  if (error || !seller) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <div className="text-5xl mb-4">👤</div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Seller not found</h1>
          <p className="text-gray-500 mb-6">The seller profile <strong>@{username}</strong> does not exist.</p>
          <button
            onClick={() => router.push("/browse")}
            className="bg-teal-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-teal-700 transition"
          >
            Browse Datasets
          </button>
        </div>
      </div>
    );
  }

  const datasets: any[] = seller.datasets ?? [];
  const verifiedDatasets = datasets.filter((d) => d.status === "verified");
  const totalDownloads = datasets.reduce((sum: number, d: any) => sum + (d.download_count ?? 0), 0);
  const avgRating =
    datasets.filter((d) => d.average_rating).length > 0
      ? (
          datasets.reduce((sum: number, d: any) => sum + parseFloat(d.average_rating ?? "0"), 0) /
          datasets.filter((d) => d.average_rating).length
        ).toFixed(1)
      : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Profile Hero */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Avatar */}
            <div className="w-20 h-20 rounded-2xl bg-teal-600 flex items-center justify-center text-white text-3xl font-bold flex-shrink-0">
              {seller.full_name.charAt(0)}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-2xl font-bold text-gray-900">{seller.full_name}</h1>
                {seller.is_verified && (
                  <span className="bg-teal-100 text-teal-700 text-xs font-medium px-2 py-0.5 rounded-full">
                    ✓ Verified Seller
                  </span>
                )}
              </div>
              {seller.username && (
                <p className="text-sm text-gray-400 mb-1">@{seller.username}</p>
              )}
              {seller.institution && (
                <p className="text-sm text-gray-600 flex items-center gap-1.5">
                  <Building2 size={14} className="text-gray-400" />{seller.institution}
                </p>
              )}
              {seller.bio && (
                <p className="text-sm text-gray-600 mt-2 max-w-2xl">{seller.bio}</p>
              )}
            </div>

            {/* Stats */}
            <div className="flex gap-6 text-center flex-shrink-0">
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-1 text-2xl font-bold text-gray-900">
                  <Package size={20} className="text-teal-500" />{verifiedDatasets.length}
                </div>
                <p className="text-xs text-gray-500">Datasets</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-1 text-2xl font-bold text-gray-900">
                  <Download size={20} className="text-teal-500" />{formatNumber(totalDownloads)}
                </div>
                <p className="text-xs text-gray-500">Downloads</p>
              </div>
              {avgRating && (
                <div className="flex flex-col items-center">
                  <div className="flex items-center gap-1 text-2xl font-bold text-gray-900">
                    <Star size={18} className="text-amber-400 fill-amber-400" />{avgRating}
                  </div>
                  <p className="text-xs text-gray-500">Avg. Rating</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Datasets */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900">
            All Datasets
            <span className="ml-2 text-sm font-normal text-gray-400">({datasets.length})</span>
          </h2>
        </div>

        {datasets.length === 0 ? (
          <div className="bg-white border border-dashed border-gray-300 rounded-xl p-16 text-center">
            <div className="text-4xl mb-3">📦</div>
            <p className="text-gray-500">This seller hasn't published any datasets yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {datasets.map((d: any) => (
              <DatasetCard
                key={d.id}
                dataset={d}
                onClick={() => router.push(`/datasets/${d.slug}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
