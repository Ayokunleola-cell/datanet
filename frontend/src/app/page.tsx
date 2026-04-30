/**
 * DataNest Homepage — public marketplace landing
 */
"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { marketAPI } from "../lib/api";
import { DatasetCard } from "../components/marketplace/DatasetCard";
import { Navbar } from "../components/layout/Navbar";
import { Spinner } from "../components/ui";
import { formatNumber } from "../lib/utils";
import {
  GraduationCap, HeartPulse, Wheat, TrendingUp, Brain,
  Users, Globe, Cpu, Briefcase, Landmark, Scale, PieChart, Folder,
} from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const [featured, setFeatured] = useState<any[]>([]);
  const [trending, setTrending] = useState<any[]>([]);
  const [domains, setDomains] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      marketAPI.featured(),
      marketAPI.trending(),
      marketAPI.domains(),
    ]).then(([f, t, d]) => {
      setFeatured(f.data);
      setTrending(t.data);
      setDomains(d.data.slice(0, 12));
    }).finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/browse?q=${encodeURIComponent(search)}`);
  };

  const DOMAIN_ICONS: Record<string, React.ElementType> = {
    "Education":           GraduationCap,
    "Health & Medicine":   HeartPulse,
    "Agriculture":         Wheat,
    "Economics & Finance": TrendingUp,
    "Psychology":          Brain,
    "Sociology":           Users,
    "Environment":         Globe,
    "Technology":          Cpu,
    "Business":            Briefcase,
    "Political Science":   Landmark,
    "Law":                 Scale,
    "Demographics":        PieChart,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Hero */}
      <section className="bg-gradient-to-br from-teal-700 to-teal-900 text-white">
        <div className="max-w-5xl mx-auto px-6 py-20 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4 leading-tight">
            Nigeria's Academic Data Marketplace
          </h1>
          <p className="text-teal-100 text-lg mb-8 max-w-2xl mx-auto">
            Buy, sell, and download research datasets. From survey data to experimental results —
            ready for statistical analysis with ResearchForm.
          </p>
          <form onSubmit={handleSearch} className="flex gap-2 max-w-xl mx-auto">
            <input
              type="text"
              placeholder="Search datasets by topic, domain, or keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 px-4 py-3 rounded-xl text-gray-900 text-sm outline-none focus:ring-2 focus:ring-white"
            />
            <button
              type="submit"
              className="bg-white text-teal-700 font-semibold px-6 py-3 rounded-xl hover:bg-teal-50 transition"
            >
              Search
            </button>
          </form>

          {/* Stats */}
          <div className="flex justify-center gap-8 mt-10 text-sm text-teal-200">
            <StatBadge value="2,400+" label="Datasets" />
            <StatBadge value="15,000+" label="Downloads" />
            <StatBadge value="800+" label="Researchers" />
            <StatBadge value="14" label="Formats" />
          </div>
        </div>
      </section>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={32} /></div>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-14">

          {/* Domains */}
          <Section title="Browse by Domain" action={{ label: "View all", href: "/browse" }}>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {domains.map((d: any) => {
                  const DomainIcon = DOMAIN_ICONS[d.domain] || Folder;
                  return (
                    <button
                      key={d.domain}
                      onClick={() => router.push(`/browse?domain=${encodeURIComponent(d.domain)}`)}
                      className="bg-white border border-gray-200 rounded-xl p-3 text-center hover:border-teal-400 hover:shadow transition group"
                    >
                      <div className="flex justify-center mb-1.5">
                        <DomainIcon size={24} className="text-teal-600 group-hover:text-teal-700" />
                      </div>
                      <p className="text-xs font-medium text-gray-700 group-hover:text-teal-700 leading-tight">{d.domain}</p>
                    </button>
                  );
              })}

            </div>
          </Section>

          {/* Featured */}
          {featured.length > 0 && (
            <Section title="Featured Datasets" action={{ label: "Browse all", href: "/browse?sort=downloads" }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {featured.map((d: any) => (
                  <DatasetCard
                    key={d.id}
                    dataset={d}
                    onClick={() => router.push(`/datasets/${d.slug}`)}
                  />
                ))}
              </div>
            </Section>
          )}

          {/* Trending */}
          {trending.length > 0 && (
            <Section title="Trending This Week" action={{ label: "See more", href: "/browse?sort=downloads" }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {trending.slice(0, 8).map((d: any) => (
                  <DatasetCard
                    key={d.id}
                    dataset={d}
                    onClick={() => router.push(`/datasets/${d.slug}`)}
                  />
                ))}
              </div>
            </Section>
          )}

          {/* CTA */}
          <div className="bg-gradient-to-r from-purple-600 to-teal-600 rounded-2xl p-8 text-white text-center">
            <h2 className="text-2xl font-bold mb-2">Have research data to share?</h2>
            <p className="text-white/80 mb-6">
              Upload your dataset, earn money when others buy it, and contribute to Nigeria's research ecosystem.
            </p>
            <div className="flex justify-center gap-4 flex-wrap">
              <a href="/register" className="bg-white text-teal-700 font-semibold px-6 py-3 rounded-xl hover:bg-teal-50 transition">
                Start selling for free
              </a>
              <a href="/browse" className="border-2 border-white text-white font-semibold px-6 py-3 rounded-xl hover:bg-white/10 transition">
                Browse datasets
              </a>
            </div>
          </div>

        </div>
      )}

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-10 mt-12">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-sm">© {new Date().getFullYear()} DataNest — Powered by ResearchForm</p>
          <p className="text-xs mt-1">Academic research data marketplace for students and researchers</p>
        </div>
      </footer>
    </div>
  );
}

function StatBadge({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-2xl font-bold text-white">{value}</span>
      <span className="text-xs">{label}</span>
    </div>
  );
}

function Section({
  title, action, children,
}: {
  title: string;
  action?: { label: string; href: string };
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900">{title}</h2>
        {action && (
          <a href={action.href} className="text-sm text-teal-600 hover:underline font-medium">
            {action.label} →
          </a>
        )}
      </div>
      {children}
    </div>
  );
}
