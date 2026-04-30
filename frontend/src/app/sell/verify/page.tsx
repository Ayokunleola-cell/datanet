"use client";
import React, { useState, useEffect } from "react";
import { sellerAPI } from "../../../lib/api";
import { Navbar } from "../../../components/layout/Navbar";
import { Button, Input, Select, Badge, PageHeader, Spinner } from "../../../components/ui";
import { Clock, CheckCircle, XCircle, Hourglass, PartyPopper, FileCheck } from "lucide-react";
import toast from "react-hot-toast";
import { getApiError } from "../../../lib/utils";

export default function SellerVerifyPage() {
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ verification_type: "student_id", institution_name: "", matric_number: "" });
  const [idFile, setIdFile] = useState<File | null>(null);

  useEffect(() => {
    sellerAPI.verifStatus().then((r) => setStatus(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const submit = async () => {
    if (!form.institution_name) { toast.error("Institution name required"); return; }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("verification_type", form.verification_type);
      fd.append("institution_name", form.institution_name);
      if (form.matric_number) fd.append("matric_number", form.matric_number);
      if (idFile) fd.append("id_document", idFile);
      await sellerAPI.submitVerif(fd);
      toast.success("Verification submitted! Review takes 24–48 hours.");
      setStatus({ status: "pending", institution_name: form.institution_name });
    } catch (e: any) { toast.error(getApiError(e, "Failed")); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div className="min-h-screen bg-gray-50"><Navbar /><div className="flex justify-center py-20"><Spinner size={28} /></div></div>;

  const STATUS_INFO: Record<string, { color: string; Icon: any; msg: string }> = {
    unverified: { color: "bg-gray-100 text-gray-700",   Icon: Hourglass,    msg: "Submit your identity to start receiving payouts" },
    pending:    { color: "bg-amber-100 text-amber-800", Icon: Clock,         msg: "Under review — typically 24–48 hours" },
    verified:   { color: "bg-green-100 text-green-800", Icon: CheckCircle,   msg: "Identity verified — payouts enabled" },
    suspended:  { color: "bg-red-100 text-red-800",     Icon: XCircle,       msg: "Account suspended — contact support" },
  };
  const info = STATUS_INFO[status?.status || "unverified"];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-lg mx-auto px-4 py-8">
        <PageHeader title="Seller Verification" description="Verify your identity to receive payouts" />

        {/* Status card */}
        <div className={`rounded-xl p-4 mb-6 ${info.color}`}>
          <div className="flex items-center gap-2 mb-1">
            <info.Icon size={18} />
            <span className="font-semibold capitalize">{status?.status || "Unverified"}</span>
          </div>
          <p className="text-sm">{info.msg}</p>
          {status?.institution_name && (
            <p className="text-sm mt-1"><strong>Institution:</strong> {status.institution_name}</p>
          )}
          {status?.verified_at && (
            <p className="text-sm mt-1"><strong>Verified:</strong> {new Date(status.verified_at).toLocaleDateString()}</p>
          )}
          {status?.rejection_reason && (
            <p className="text-sm mt-1 text-red-700"><strong>Reason:</strong> {status.rejection_reason}</p>
          )}
        </div>

        {/* Form — only show if unverified or rejected */}
        {(!status || ["unverified", "suspended"].includes(status.status)) && (
          <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col gap-4">
            <h2 className="font-semibold text-gray-900">Submit Verification</h2>

            <Select
              label="Verification type"
              value={form.verification_type}
              onChange={(e) => setForm({ ...form, verification_type: e.target.value })}
              options={[
                { value: "student_id", label: "Student ID" },
                { value: "researcher_id", label: "Researcher / Staff ID" },
                { value: "institutional", label: "Institutional email verification" },
              ]}
            />

            <Input
              label="Institution / University *"
              value={form.institution_name}
              onChange={(e) => setForm({ ...form, institution_name: e.target.value })}
              placeholder="University of Lagos"
            />

            {form.verification_type === "student_id" && (
              <Input
                label="Matriculation number"
                value={form.matric_number}
                onChange={(e) => setForm({ ...form, matric_number: e.target.value })}
                placeholder="e.g. 190201039"
                hint="Stored securely as a one-way hash — never in plain text"
              />
            )}

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Upload ID document</label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                className="text-sm text-gray-600"
              />
              {idFile && <p className="text-xs text-teal-600 flex items-center gap-1"><FileCheck size={12} />{idFile.name}</p>}
              <p className="text-xs text-gray-400">JPG, PNG, or PDF — max 5 MB. Deleted after verification.</p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs text-blue-800">
                <strong>Privacy:</strong> Your ID document is stored in an encrypted, restricted bucket
                and permanently deleted after verification is complete.
                Your matric number is stored as a one-way hash only.
              </p>
            </div>

            <Button loading={submitting} onClick={submit} className="w-full">
              Submit for Verification
            </Button>
          </div>
        )}

        {status?.status === "verified" && (
          <div className="bg-white border border-gray-200 rounded-xl p-6 text-center">
            <PartyPopper size={40} className="mx-auto mb-3 text-teal-500" />
            <h2 className="font-semibold text-gray-900 mb-1">You&apos;re verified!</h2>
            <p className="text-sm text-gray-600">You can now receive payouts for your dataset sales.</p>
          </div>
        )}
      </div>
    </div>
  );
}
