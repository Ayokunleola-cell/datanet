"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "../../store/auth";
import { authAPI, sellerAPI } from "../../lib/api";
import { Navbar } from "../../components/layout/Navbar";
import { Input, Textarea, Button, Spinner } from "../../components/ui";
import {
  Shield, CheckCircle, Users, BarChart2, Package,
  Lock, User, Building2, FileText, AlertTriangle, LogOut,
} from "lucide-react";
import toast from "react-hot-toast";
import { getApiError } from "../../lib/utils";

/* ─── Section wrapper ─────────────────────────────────────────────────────── */
function Section({ title, description, children }: {
  title: string; description?: string; children: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <h2 className="text-base font-bold text-gray-900 mb-0.5">{title}</h2>
      {description && <p className="text-sm text-gray-500 mb-5">{description}</p>}
      {!description && <div className="mb-5" />}
      {children}
    </div>
  );
}

/* ─── Role badge ──────────────────────────────────────────────────────────── */
const ROLE_COLORS: Record<string, string> = {
  admin:      "bg-purple-100 text-purple-800",
  researcher: "bg-blue-100 text-blue-800",
  student:    "bg-teal-100 text-teal-800",
};
const ROLE_LABELS: Record<string, string> = {
  admin:      "Platform Admin",
  researcher: "Researcher / Seller",
  student:    "Student",
};

export default function SettingsPage() {
  const router = useRouter();
  const { user, setUser } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [bankLoading, setBankLoading] = useState(false);

  // Profile form
  const [profile, setProfile] = useState({
    full_name: "", institution: "", bio: "", username: "",
  });

  // Password form
  const [pw, setPw] = useState({ current_password: "", new_password: "", confirm: "" });

  // Bank form (researcher/admin only)
  const [bank, setBank] = useState({ bank_name: "", account_number: "", account_name: "" });

  useEffect(() => {
    if (!user) { router.push("/login"); return; }
    setProfile({
      full_name:   user.full_name   || "",
      institution: user.institution || "",
      bio:         (user as any).bio || "",
      username:    (user as any).username || "",
    });
    // Load bank details for researchers
    if (user.role === "researcher" || user.role === "admin") {
      sellerAPI.wallet().then((r) => {
        const w = r.data;
        setBank({
          bank_name:      w.bank_name      || "",
          account_number: w.account_number || "",
          account_name:   w.account_name   || "",
        });
      }).catch(() => {});
    }
  }, [user]);

  if (!user) return null;

  /* ── Save profile ──────────────────────────────────────────────────────── */
  const saveProfile = async () => {
    setLoading(true);
    try {
      const res = await authAPI.updateProfile({
        full_name:   profile.full_name   || undefined,
        institution: profile.institution || undefined,
        bio:         profile.bio         || undefined,
        username:    profile.username    || undefined,
      });
      setUser({ ...user, ...res.data });
      toast.success("Profile updated!");
    } catch (e: any) {
      toast.error(getApiError(e, "Failed to update profile"));
    } finally { setLoading(false); }
  };

  /* ── Change password ────────────────────────────────────────────────────── */
  const changePassword = async () => {
    if (pw.new_password !== pw.confirm) {
      toast.error("New passwords don't match"); return;
    }
    if (pw.new_password.length < 8) {
      toast.error("New password must be at least 8 characters"); return;
    }
    setPwLoading(true);
    try {
      await authAPI.changePassword({ current_password: pw.current_password, new_password: pw.new_password });
      toast.success("Password changed!");
      setPw({ current_password: "", new_password: "", confirm: "" });
    } catch (e: any) {
      toast.error(getApiError(e, "Failed to change password"));
    } finally { setPwLoading(false); }
  };

  /* ── Save bank details ──────────────────────────────────────────────────── */
  const saveBank = async () => {
    setBankLoading(true);
    try {
      await sellerAPI.updateBank(bank);
      toast.success("Bank details saved!");
    } catch (e: any) {
      toast.error(getApiError(e, "Failed to save bank details"));
    } finally { setBankLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">

        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Account Settings</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your profile, security, and preferences.</p>
        </div>

        {/* Role badge */}
        <div className="flex items-center gap-3 mb-8 bg-white border border-gray-200 rounded-2xl p-4">
          <div className="w-12 h-12 rounded-xl bg-teal-600 flex items-center justify-center text-white text-xl font-bold">
            {user.full_name.charAt(0)}
          </div>
          <div>
            <p className="font-semibold text-gray-900">{user.full_name}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-gray-400">{user.email}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_COLORS[user.role] || "bg-gray-100 text-gray-600"}`}>
                {ROLE_LABELS[user.role] || user.role}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">

          {/* ── Profile section (all roles) ─────────────────────────────── */}
          <Section title="Profile Information" description="Update your public profile details.">
            <div className="flex flex-col gap-4">
              <Input
                label="Full Name"
                value={profile.full_name}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                placeholder="Your full name"
              />
              <Input
                label="Username"
                value={profile.username}
                onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                placeholder="e.g. amara_okafor"
              />
              <Input
                label="Institution / Organisation"
                value={profile.institution}
                onChange={(e) => setProfile({ ...profile, institution: e.target.value })}
                placeholder={
                  user.role === "student"     ? "Your university or school" :
                  user.role === "researcher"  ? "Your university or research centre" :
                                                "Organisation"
                }
              />
              {/* Bio — shown for researchers and admins */}
              {(user.role === "researcher" || user.role === "admin") && (
                <Textarea
                  label="Bio"
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  rows={3}
                  placeholder="A short description of your research interests or expertise"
                />
              )}
              <div className="flex justify-end">
                <Button onClick={saveProfile} loading={loading}>Save Profile</Button>
              </div>
            </div>
          </Section>

          {/* ── Researcher-specific: seller identity verification ─────── */}
          {user.role === "researcher" && (
            <Section
              title="Seller Verification"
              description="Verify your identity to unlock higher earning limits and a trust badge on your listings."
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 text-lg">🔐</div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">Identity Verification</p>
                    <p className="text-xs text-gray-500">Submit your NIN or staff ID for review</p>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => router.push("/sell/verify")}>
                  Verify Now →
                </Button>
              </div>
            </Section>
          )}

          {/* ── Researcher / Admin: bank details ─────────────────────── */}
          {(user.role === "researcher" || user.role === "admin") && (
            <Section
              title="Bank Account"
              description="Where your earnings will be transferred when you request a withdrawal."
            >
              <div className="flex flex-col gap-4">
                <Input
                  label="Bank Name"
                  value={bank.bank_name}
                  onChange={(e) => setBank({ ...bank, bank_name: e.target.value })}
                  placeholder="e.g. Access Bank, GTBank, Zenith Bank"
                />
                <Input
                  label="Account Number"
                  value={bank.account_number}
                  onChange={(e) => setBank({ ...bank, account_number: e.target.value })}
                  placeholder="10-digit NUBAN account number"
                  maxLength={10}
                />
                <Input
                  label="Account Name"
                  value={bank.account_name}
                  onChange={(e) => setBank({ ...bank, account_name: e.target.value })}
                  placeholder="As it appears on your bank statement"
                />
                <div className="flex justify-end">
                  <Button onClick={saveBank} loading={bankLoading}>Save Bank Details</Button>
                </div>
              </div>
            </Section>
          )}

          {/* ── Student-specific: research interests ──────────────────── */}
          {user.role === "student" && (
            <Section
              title="Academic Profile"
              description="Help us recommend the most relevant datasets for your studies."
            >
              <div className="flex flex-col gap-4">
                <Textarea
                  label="Research Interests"
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  rows={3}
                  placeholder="e.g. Public health, gender studies, economics in West Africa..."
                />
                <div className="flex justify-end">
                  <Button onClick={saveProfile} loading={loading}>Save</Button>
                </div>
              </div>
            </Section>
          )}

          {/* ── Admin-specific: platform shortcuts ───────────────────── */}
          {user.role === "admin" && (
            <Section
              title="Admin Tools"
              description="Quick access to platform management."
            >
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Verification Queue", Icon: CheckCircle, href: "/admin" },
                  { label: "Manage Sellers",     Icon: Users,       href: "/admin" },
                  { label: "Platform Analytics", Icon: BarChart2,   href: "/admin" },
                  { label: "Manage Collections", Icon: Package,     href: "/admin" },
                ].map((a) => (
                  <button
                    key={a.label}
                    onClick={() => router.push(a.href)}
                    className="flex items-center gap-2 p-3 rounded-xl border border-gray-200 hover:border-purple-400 hover:bg-purple-50 transition text-left"
                  >
                    <a.Icon size={18} className="text-purple-500 flex-shrink-0" />
                    <span className="text-sm font-medium text-gray-700">{a.label}</span>
                  </button>
                ))}
              </div>
            </Section>
          )}

          {/* ── Security (all roles) ──────────────────────────────────── */}
          <Section title="Security" description="Change your account password.">
            <div className="flex flex-col gap-4">
              <Input
                label="Current Password"
                type="password"
                value={pw.current_password}
                onChange={(e) => setPw({ ...pw, current_password: e.target.value })}
                placeholder="Enter your current password"
              />
              <Input
                label="New Password"
                type="password"
                value={pw.new_password}
                onChange={(e) => setPw({ ...pw, new_password: e.target.value })}
                placeholder="At least 8 characters"
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                placeholder="Repeat new password"
              />
              <div className="flex justify-end">
                <Button onClick={changePassword} loading={pwLoading}>Change Password</Button>
              </div>
            </div>
          </Section>

          {/* ── Danger zone (all roles) ───────────────────────────────── */}
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-red-800 mb-1">Danger Zone</h2>
            <p className="text-sm text-red-600 mb-4">
              Sign out of your current session, or contact support to delete your account.
            </p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => { useAuthStore.getState().logout(); router.push("/"); }}
                className="border-red-300 text-red-600 hover:bg-red-50"
              >
                <LogOut size={15} className="mr-1.5" />Sign Out
              </Button>
              <Button
                variant="ghost"
                onClick={() => toast("Contact support@datanest.app to delete your account.", { icon: "ℹ️" })}
                className="text-red-500"
              >
                <AlertTriangle size={15} className="mr-1.5" />Delete Account
              </Button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
