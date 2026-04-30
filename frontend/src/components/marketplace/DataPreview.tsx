/**
 * Interactive data preview table — shows first 10 rows
 */
import React, { useState } from "react";
import { Spinner } from "../ui";

interface PreviewData {
  columns: string[];
  rows: Record<string, any>[];
  total_columns: number;
}

interface Props {
  preview: PreviewData | null;
  loading: boolean;
  error?: string;
}

export function DataPreview({ preview, loading, error }: Props) {
  const [search, setSearch] = useState("");

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-gray-400">
        <Spinner size={24} />
        <span className="ml-2 text-sm">Loading preview...</span>
      </div>
    );
  }

  if (error || !preview) {
    return (
      <div className="text-center py-10 text-gray-400">
        <p className="text-sm">{error || "Preview not available for this format."}</p>
      </div>
    );
  }

  const filteredCols = search
    ? preview.columns.filter((c) => c.toLowerCase().includes(search.toLowerCase()))
    : preview.columns;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Showing {preview.rows.length} rows × {preview.total_columns} columns
        </p>
        <input
          type="text"
          placeholder="Filter columns..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-gray-300 rounded px-3 py-1 text-xs w-40 focus:outline-none focus:border-teal-500"
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="bg-teal-50 border-b border-teal-200">
              <th className="px-3 py-2 text-left text-gray-500 font-medium w-10">#</th>
              {filteredCols.map((col) => (
                <th
                  key={col}
                  className="px-3 py-2 text-left font-medium text-teal-800 whitespace-nowrap max-w-32 truncate"
                  title={col}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.rows.map((row, ri) => (
              <tr
                key={ri}
                className={ri % 2 === 0 ? "bg-white" : "bg-gray-50"}
              >
                <td className="px-3 py-1.5 text-gray-400">{ri + 1}</td>
                {filteredCols.map((col) => (
                  <td
                    key={col}
                    className="px-3 py-1.5 text-gray-700 max-w-36 truncate"
                    title={String(row[col] ?? "")}
                  >
                    {row[col] === null || row[col] === undefined ? (
                      <span className="text-gray-300 italic">null</span>
                    ) : (
                      String(row[col])
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-gray-400">
        Preview shows the first {preview.rows.length} rows only.
        {preview.total_columns > filteredCols.length &&
          ` Showing ${filteredCols.length} of ${preview.total_columns} columns.`}
      </p>
    </div>
  );
}
