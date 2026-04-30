"use client";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { marketAPI } from "../../../lib/api";
import { Navbar } from "../../../components/layout/Navbar";
import { DatasetCard } from "../../../components/marketplace/DatasetCard";
import { Spinner } from "../../../components/ui";

export default function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [collection, setCollection] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!id) return;
    marketAPI.collection(id as string)
      .then((r) => setCollection(r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex justify-center py-32"><Spinner size={32} /></div>
      </div>
    );
  }

  if (error || !collection) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <div className="text-5xl mb-4">📦</div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Collection not found</h1>
          <p className="text-gray-500 mb-6">This collection may have been removed or doesn&apos;t exist.</p>
          <button
            onClick={() => router.push("/collections")}
            className="bg-teal-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-teal-700 transition"
          >
            All Collections
          </button>
        </div>
      </div>
    );
  }

  const datasets: any[] = collection.datasets ?? [];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <button
            onClick={() => router.push("/collections")}
            className="text-sm text-teal-600 hover:underline mb-4 block"
          >
            ← All Collections
          </button>
          <div className="w-full h-1.5 rounded-full bg-gradient-to-r from-teal-400 to-purple-500 mb-5 max-w-xs" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{collection.name}</h1>
          {collection.description && (
            <p className="text-gray-500 max-w-2xl">{collection.description}</p>
          )}
          <p className="text-sm text-gray-400 mt-3">{datasets.length} datasets in this collection</p>
        </div>
      </div>

      {/* Dataset grid */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {datasets.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-500">No datasets in this collection yet.</p>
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
