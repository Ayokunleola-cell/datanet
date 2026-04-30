"use client";
import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { marketAPI, purchaseAPI } from "../../lib/api";
import { DatasetCard } from "../../components/marketplace/DatasetCard";
import { SearchFilters } from "../../components/marketplace/SearchFilters";
import { Navbar } from "../../components/layout/Navbar";
import { Spinner, EmptyState } from "../../components/ui";
import { useAuthStore } from "../../store/auth";
import toast from "react-hot-toast";

export default function BrowsePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuthStore();
  const [datasets, setDatasets] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState({
    q: searchParams.get("q") || "", domain: searchParams.get("domain") || "",
    format: "", price_type: "", sort: "newest", country: "", license: "", year_min: "", year_max: "",
  });

  const fetchDatasets = useCallback(async (f: any, p: number) => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries({ ...f, page: p, per_page: 20 }).filter(([, v]) => v !== ""));
      const res = await marketAPI.list(params);
      setDatasets(res.data.items || []);
      setTotal(res.data.total || 0);
      setPages(res.data.pages || 1);
    } catch { toast.error("Failed to load datasets"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchDatasets(filters, page); }, [filters, page]);
  useEffect(() => {
    if (user) purchaseAPI.wishlist().then((r) => setWishlist(new Set(r.data.map((w: any) => w.dataset_id)))).catch(() => {});
  }, [user]);

  const toggleWishlist = async (id: string) => {
    if (!user) { router.push("/login"); return; }
    try {
      if (wishlist.has(id)) { await purchaseAPI.removeWish(id); setWishlist((p) => { const s = new Set(p); s.delete(id); return s; }); toast.success("Removed"); }
      else { await purchaseAPI.addWish(id); setWishlist((p) => new Set([...p, id])); toast.success("Added to wishlist"); }
    } catch { toast.error("Action failed"); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8 flex gap-8">
        <div className="hidden lg:block">
          <SearchFilters filters={filters} onChange={(f) => { setFilters(f); setPage(1); }}
            onReset={() => { setFilters({ q:"",domain:"",format:"",price_type:"",sort:"newest",country:"",license:"",year_min:"",year_max:"" }); setPage(1); }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Browse Datasets</h1>
              {!loading && <p className="text-sm text-gray-500">{total.toLocaleString()} datasets</p>}
            </div>
            <select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white">
              <option value="newest">Newest</option>
              <option value="downloads">Most downloaded</option>
              <option value="rating">Top rated</option>
              <option value="price_asc">Price ↑</option>
              <option value="price_desc">Price ↓</option>
            </select>
          </div>
          {loading ? <div className="flex justify-center py-20"><Spinner size={32} /></div> :
            datasets.length === 0 ? <EmptyState title="No datasets found" description="Try adjusting your filters." /> : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {datasets.map((d) => (
                    <DatasetCard key={d.id} dataset={d} onClick={() => router.push(`/datasets/${d.slug}`)}
                      onWishlist={() => toggleWishlist(d.id)} wishlisted={wishlist.has(d.id)} />
                  ))}
                </div>
                {pages > 1 && (
                  <div className="flex justify-center gap-2 mt-8">
                    <button onClick={() => setPage((p) => Math.max(1, p-1))} disabled={page===1} className="px-4 py-2 border rounded-lg text-sm disabled:opacity-40">←</button>
                    {Array.from({length:Math.min(7,pages)},(_,i)=>i+1).map((p)=>(
                      <button key={p} onClick={()=>setPage(p)} className={`px-4 py-2 border rounded-lg text-sm ${p===page?"bg-teal-600 text-white border-teal-600":"hover:bg-gray-50"}`}>{p}</button>
                    ))}
                    <button onClick={()=>setPage((p)=>Math.min(pages,p+1))} disabled={page===pages} className="px-4 py-2 border rounded-lg text-sm disabled:opacity-40">→</button>
                  </div>
                )}
              </>
            )}
        </div>
      </div>
    </div>
  );
}
