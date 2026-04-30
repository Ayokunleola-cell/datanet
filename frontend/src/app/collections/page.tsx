"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { marketAPI } from "../../lib/api";
import { Navbar } from "../../components/layout/Navbar";
import { Spinner } from "../../components/ui";
import { formatNumber } from "../../lib/utils";

export default function CollectionsPage() {
  const router = useRouter();
  const [collections, setCollections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    marketAPI.collections()
      .then((r) => setCollections(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Hero */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dataset Collections</h1>
          <p className="text-gray-500 max-w-2xl">
            Curated bundles of related datasets — perfect for comprehensive research projects.
            Each collection is hand-picked by DataNest editors.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner size={28} />
          </div>
        ) : collections.length === 0 ? (
          /* Empty state */
          <div className="text-center py-24">
            <div className="w-20 h-20 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
              <svg className="w-10 h-10 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">No collections yet</h2>
            <p className="text-gray-500 mb-6 max-w-sm mx-auto">
              Our editors are curating the first collections of high-quality African research datasets.
              Check back soon, or browse individual datasets in the meantime.
            </p>
            <button
              onClick={() => router.push("/browse")}
              className="bg-teal-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-teal-700 transition"
            >
              Browse all datasets →
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {collections.map((col: any) => (
              <button
                key={col.id}
                onClick={() => router.push(`/collections/${col.id}`)}
                className="bg-white border border-gray-200 rounded-2xl p-5 text-left hover:border-teal-400 hover:shadow-md transition group"
              >
                {/* Colour band */}
                <div className="w-full h-2 rounded-full bg-gradient-to-r from-teal-400 to-purple-500 mb-4" />

                <h3 className="font-bold text-gray-900 text-base mb-1 group-hover:text-teal-700 transition">
                  {col.name}
                </h3>
                {col.description && (
                  <p className="text-sm text-gray-500 line-clamp-2 mb-3">{col.description}</p>
                )}

                <div className="flex items-center gap-3 text-xs text-gray-400">
                  <span className="bg-gray-100 rounded-full px-2 py-0.5">
                    {col.dataset_count ?? (col.datasets?.length ?? 0)} datasets
                  </span>
                  {col.domain && (
                    <span className="bg-teal-50 text-teal-700 rounded-full px-2 py-0.5">
                      {col.domain}
                    </span>
                  )}
                </div>

                {/* Preview thumbnails (up to 3 initials) */}
                {col.datasets?.length > 0 && (
                  <div className="flex gap-1 mt-3">
                    {col.datasets.slice(0, 3).map((d: any, i: number) => (
                      <div
                        key={i}
                        className="w-7 h-7 rounded-lg bg-teal-600 flex items-center justify-center text-white text-xs font-bold"
                      >
                        {d.title?.charAt(0) ?? "D"}
                      </div>
                    ))}
                    {col.datasets.length > 3 && (
                      <div className="w-7 h-7 rounded-lg bg-gray-200 flex items-center justify-center text-gray-600 text-xs font-medium">
                        +{col.datasets.length - 3}
                      </div>
                    )}
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
