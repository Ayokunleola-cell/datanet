"use client";
import React, { useState, useEffect } from "react";
import { marketAPI } from "../../lib/api";
import { Navbar } from "../../components/layout/Navbar";
import { Button, Modal, Input, Textarea, Select, PageHeader, EmptyState, Spinner } from "../../components/ui";
import { DOMAINS, formatNaira, timeAgo , getApiError} from "../../lib/utils";
import { useAuthStore } from "../../store/auth";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export default function DataRequestsPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", domain: "", budget_naira: "" });
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    marketAPI.requests().then((r) => setRequests(r.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const submit = async () => {
    if (!user) { router.push("/login"); return; }
    if (!form.title.trim()) { toast.error("Title is required"); return; }
    setSubmitting(true);
    try {
      await marketAPI.createRequest({
        title: form.title,
        description: form.description || undefined,
        domain: form.domain || undefined,
        budget_naira: form.budget_naira ? parseFloat(form.budget_naira) : undefined,
      });
      toast.success("Data request posted!");
      setShowModal(false);
      setForm({ title: "", description: "", domain: "", budget_naira: "" });
      load();
    } catch (e: any) { toast.error(getApiError(e, "Failed")); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <PageHeader
          title="Data Requests"
          description="Looking for specific data? Post a request and let sellers respond."
          action={<Button onClick={() => user ? setShowModal(true) : router.push("/login")}>+ Post Request</Button>}
        />

        {loading ? (
          <div className="flex justify-center py-16"><Spinner size={28} /></div>
        ) : requests.length === 0 ? (
          <EmptyState
            title="No data requests yet"
            description="Be the first to post what data you need."
            action={<Button onClick={() => setShowModal(true)}>Post a request</Button>}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {requests.map((r: any) => (
              <div key={r.id} className="bg-white border border-gray-200 rounded-xl p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900 mb-1">{r.title}</h3>
                    {r.description && (
                      <p className="text-sm text-gray-600 mb-2 line-clamp-2">{r.description}</p>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs text-gray-400">
                      {r.domain && (
                        <span className="bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full">{r.domain}</span>
                      )}
                      {r.budget_naira && (
                        <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">
                          Budget: {formatNaira(r.budget_naira)}
                        </span>
                      )}
                      <span>{timeAgo(r.created_at)}</span>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${
                    r.status === "open" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                  }`}>
                    {r.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Post a Data Request">
        <div className="flex flex-col gap-4">
          <Input
            label="What data are you looking for? *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Student academic performance data — Lagos universities 2022-2024"
          />
          <Textarea
            label="Detailed description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            placeholder="Describe the variables, sample size, time period, geography, etc. you need."
          />
          <Select
            label="Domain"
            value={form.domain}
            onChange={(e) => setForm({ ...form, domain: e.target.value })}
            options={[{ value: "", label: "Any domain" }, ...DOMAINS.map((d) => ({ value: d, label: d }))]}
          />
          <Input
            label="Budget (₦) — optional"
            type="number"
            min="0"
            value={form.budget_naira}
            onChange={(e) => setForm({ ...form, budget_naira: e.target.value })}
            placeholder="How much are you willing to pay?"
          />
          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button className="flex-1" loading={submitting} onClick={submit}>Post Request</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
