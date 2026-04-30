/**
 * Dataset card — used in browse grid and trending lists
 */
import React from "react";
import { cn, formatNaira, formatNumber, timeAgo, FORMAT_COLORS, fileSize } from "../../lib/utils";
import { Badge, StarRating, Card } from "../ui";
import { Download } from "lucide-react";

interface Dataset {
  id: string; title: string; slug: string; description: string;
  domain?: string; country?: string; price_naira: number;
  license: string; sample_size?: number; download_count: number;
  average_rating?: number; thumbnail_path?: string; tags?: string[];
  seller?: { full_name: string; institution?: string; username?: string };
  files?: { format: string; file_size_bytes?: number; is_primary: boolean }[];
  created_at: string; status?: string;
}

interface Props {
  dataset: Dataset;
  onClick: () => void;
  showActions?: boolean;
  onWishlist?: () => void;
  wishlisted?: boolean;
}

export function DatasetCard({ dataset: d, onClick, showActions, onWishlist, wishlisted }: Props) {
  const primaryFile = d.files?.find((f) => f.is_primary);
  const allFormats = d.files?.map((f) => f.format) || [];

  return (
    <Card
      onClick={onClick}
      className="flex flex-col overflow-hidden hover:shadow-lg transition-all group"
    >
      {/* Thumbnail / domain banner */}
      <div className="h-28 bg-gradient-to-br from-teal-500 to-teal-700 relative overflow-hidden">
        {d.thumbnail_path ? (
          <img
            src={`${process.env.NEXT_PUBLIC_CDN_URL}/${d.thumbnail_path}`}
            alt={d.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <span className="text-white/60 text-4xl font-bold">
              {d.domain?.charAt(0) || "D"}
            </span>
          </div>
        )}
        {/* Price badge */}
        <div className="absolute top-2 right-2">
          <span className={cn(
            "text-xs font-bold px-2 py-1 rounded-full",
            d.price_naira > 0 ? "bg-amber-400 text-amber-900" : "bg-green-400 text-green-900"
          )}>
            {formatNaira(d.price_naira)}
          </span>
        </div>
        {/* Wishlist button */}
        {onWishlist && (
          <button
            className="absolute top-2 left-2 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
            onClick={(e) => { e.stopPropagation(); onWishlist(); }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill={wishlisted ? "#ef4444" : "none"}
              stroke={wishlisted ? "#ef4444" : "#6b7280"} strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex flex-col flex-1 p-4 gap-3">
        {/* Title */}
        <div>
          <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 group-hover:text-teal-700 transition-colors">
            {d.title}
          </h3>
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{d.description}</p>
        </div>

        {/* Formats */}
        {allFormats.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {allFormats.slice(0, 4).map((fmt) => (
              <Badge key={fmt} className={cn(FORMAT_COLORS[fmt] || "bg-gray-100 text-gray-600", "uppercase")}>
                {fmt}
              </Badge>
            ))}
            {allFormats.length > 4 && (
              <Badge className="bg-gray-100 text-gray-500">+{allFormats.length - 4}</Badge>
            )}
          </div>
        )}

        {/* Meta row */}
        <div className="flex items-center justify-between text-xs text-gray-500 mt-auto">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-0.5"><Download size={12} />{formatNumber(d.download_count)}</span>
            {d.sample_size && <span>{formatNumber(d.sample_size)} rows</span>}
            {d.country && <span>{d.country}</span>}
          </div>
          {d.average_rating && d.average_rating > 0 && (
            <div className="flex items-center gap-1">
              <StarRating value={d.average_rating} size={12} />
              <span>{Number(d.average_rating).toFixed(1)}</span>
            </div>
          )}
        </div>

        {/* Seller */}
        {d.seller && (
          <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
            <div className="w-6 h-6 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-xs">
              {d.seller.full_name.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-700 truncate">{d.seller.full_name}</p>
              {d.seller.institution && (
                <p className="text-xs text-gray-400 truncate">{d.seller.institution}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
