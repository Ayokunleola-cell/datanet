/**
 * Left sidebar search filters for browse page
 */
import React from "react";
import { DOMAINS, LICENSES } from "../../lib/utils";
import { Button } from "../ui";

const FORMATS = ["csv", "xlsx", "sav", "json", "pdf", "zip", "png", "jpg"];
const SORT_OPTIONS = [
  { value: "newest",     label: "Newest first" },
  { value: "downloads",  label: "Most downloaded" },
  { value: "rating",     label: "Highest rated" },
  { value: "price_asc",  label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

interface Filters {
  q?: string; domain?: string; format?: string; price_type?: string;
  country?: string; sort?: string; license?: string;
  year_min?: string; year_max?: string;
}

interface Props {
  filters: Filters;
  onChange: (f: Filters) => void;
  onReset: () => void;
}

export function SearchFilters({ filters, onChange, onReset }: Props) {
  const set = (key: keyof Filters, val: string) =>
    onChange({ ...filters, [key]: val || undefined });

  const activeCount = Object.values(filters).filter(Boolean).length;

  return (
    <aside className="w-64 flex-shrink-0 flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Filters</h3>
        {activeCount > 0 && (
          <button onClick={onReset} className="text-xs text-teal-600 hover:underline">
            Clear all ({activeCount})
          </button>
        )}
      </div>

      {/* Search */}
      <FilterSection title="Search">
        <input
          type="text"
          placeholder="Keywords..."
          value={filters.q || ""}
          onChange={(e) => set("q", e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-teal-500"
        />
      </FilterSection>

      {/* Sort */}
      <FilterSection title="Sort by">
        <select
          value={filters.sort || "newest"}
          onChange={(e) => set("sort", e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </FilterSection>

      {/* Price */}
      <FilterSection title="Price">
        <RadioGroup
          name="price_type"
          options={[
            { value: "",     label: "All" },
            { value: "free", label: "Free only" },
            { value: "paid", label: "Paid only" },
          ]}
          value={filters.price_type || ""}
          onChange={(v) => set("price_type", v)}
        />
      </FilterSection>

      {/* Format */}
      <FilterSection title="File format">
        <div className="flex flex-wrap gap-1.5">
          {FORMATS.map((f) => (
            <button
              key={f}
              onClick={() => set("format", filters.format === f ? "" : f)}
              className={`px-2 py-1 rounded text-xs font-medium border transition ${
                filters.format === f
                  ? "bg-teal-600 text-white border-teal-600"
                  : "border-gray-300 text-gray-600 hover:border-teal-400"
              } uppercase`}
            >
              {f}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* Domain */}
      <FilterSection title="Domain">
        <select
          value={filters.domain || ""}
          onChange={(e) => set("domain", e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">All domains</option>
          {DOMAINS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </FilterSection>

      {/* License */}
      <FilterSection title="License">
        <select
          value={filters.license || ""}
          onChange={(e) => set("license", e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">Any license</option>
          {LICENSES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
        </select>
      </FilterSection>

      {/* Year */}
      <FilterSection title="Year collected">
        <div className="flex gap-2 items-center">
          <input
            type="number" placeholder="From" min="1990" max="2025"
            value={filters.year_min || ""}
            onChange={(e) => set("year_min", e.target.value)}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
          />
          <span className="text-gray-400">–</span>
          <input
            type="number" placeholder="To" min="1990" max="2025"
            value={filters.year_max || ""}
            onChange={(e) => set("year_max", e.target.value)}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
          />
        </div>
      </FilterSection>
    </aside>
  );
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{title}</h4>
      {children}
    </div>
  );
}

function RadioGroup({ name, options, value, onChange }: {
  name: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {options.map((o) => (
        <label key={o.value} className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
          <input
            type="radio" name={name} value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="accent-teal-600"
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}
