/**
 * Top navigation bar — public site and portal
 */
"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "../../store/auth";
import {
  ShoppingBag, BookOpen, Package, Wallet, ClipboardList,
  LogOut, Settings, LayoutDashboard, ChevronDown, Menu, X,
  ShieldCheck, BarChart2, Store,
} from "lucide-react";

export function Navbar({ mode = "public" }: { mode?: "public" | "portal" }) {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">D</span>
            </div>
            <span className="font-bold text-gray-900 text-lg">DataNest</span>
            {mode === "portal" && (
              <span className="hidden sm:inline text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full ml-1">
                Portal
              </span>
            )}
          </Link>

          {/* Centre nav */}
          <div className="hidden md:flex items-center gap-6">
            <Link href="/browse" className="text-sm text-gray-600 hover:text-teal-700 transition">Browse</Link>
            <Link href="/collections" className="text-sm text-gray-600 hover:text-teal-700 transition">Collections</Link>
            <Link href="/requests" className="text-sm text-gray-600 hover:text-teal-700 transition">Data Requests</Link>
            {user && (
              <>
                <Link href="/library" className="text-sm text-gray-600 hover:text-teal-700 transition">My Library</Link>
                <Link href="/sell" className="text-sm text-gray-600 hover:text-teal-700 transition">Sell Data</Link>
              </>
            )}
          </div>

          {/* Right */}
          <div className="flex items-center gap-3">
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="flex items-center gap-2 text-sm text-gray-700 hover:text-teal-700"
                >
                  <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-sm">
                    {user.full_name.charAt(0)}
                  </div>
                  <span className="hidden sm:inline max-w-24 truncate">{user.full_name}</span>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-52 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900 truncate">{user.full_name}</p>
                      <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                    </div>
                    <Link href="/library" className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setMenuOpen(false)}>
                      <BookOpen size={15} className="text-gray-400" />My Library
                    </Link>
                    <Link href="/sell" className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setMenuOpen(false)}>
                      <Package size={15} className="text-gray-400" />Sell Data
                    </Link>
                    <Link href="/sell/wallet" className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setMenuOpen(false)}>
                      <Wallet size={15} className="text-gray-400" />Wallet
                    </Link>
                    <Link href="/settings" className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setMenuOpen(false)}>
                      <Settings size={15} className="text-gray-400" />Settings
                    </Link>
                    {user.role === "admin" && (
                      <Link href="/admin" className="flex items-center gap-2.5 px-4 py-2 text-sm text-purple-700 hover:bg-purple-50" onClick={() => setMenuOpen(false)}>
                        <ShieldCheck size={15} className="text-purple-400" />Admin Panel
                      </Link>
                    )}
                    <div className="border-t border-gray-100 mt-1 pt-1">
                      <button
                        onClick={() => { logout(); router.push("/"); setMenuOpen(false); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        <LogOut size={15} />Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login" className="text-sm text-gray-600 hover:text-teal-700 px-3 py-2">Sign in</Link>
                <Link href="/register" className="bg-teal-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-teal-700 transition">
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export function PortalSidebar() {
  const { user, logout } = useAuthStore();
  const router = useRouter();

  const navItems = [
    { href: "/marketplace", Icon: Store,         label: "Browse DataNest" },
    { href: "/library",     Icon: BookOpen,       label: "My Library" },
    { href: "/sell",        Icon: Package,        label: "Sell Data" },
    { href: "/sell/wallet", Icon: Wallet,         label: "Wallet" },
    { href: "/requests",   Icon: ClipboardList,  label: "Data Requests" },
  ];

  return (
    <aside className="w-56 bg-white border-r border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 bg-teal-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-xs">D</span>
          </div>
          <span className="font-bold text-gray-900">DataNest</span>
        </Link>
      </div>

      <nav className="flex-1 p-3 flex flex-col gap-0.5">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-teal-50 hover:text-teal-700 transition"
          >
            <item.Icon size={16} className="flex-shrink-0" />
            {item.label}
          </Link>
        ))}
      </nav>

      {user && (
        <div className="p-3 border-t">
          <div className="flex items-center gap-2 px-3 py-2">
            <div className="w-7 h-7 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 text-xs font-bold">
              {user.full_name.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-900 truncate">{user.full_name}</p>
              <p className="text-xs text-gray-400 capitalize">{user.role}</p>
            </div>
          </div>
          <Link
            href="/settings"
            className="w-full mt-1 flex items-center gap-2 px-3 py-1.5 text-xs text-gray-500 hover:bg-gray-50 rounded-lg transition"
          >
            <Settings size={13} />Settings
          </Link>
          <button
            onClick={() => { logout(); router.push("/"); }}
            className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-red-500 hover:bg-red-50 rounded-lg transition"
          >
            <LogOut size={13} />Sign out
          </button>
        </div>
      )}
    </aside>
  );
}
