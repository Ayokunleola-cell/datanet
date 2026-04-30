/**
 * Multi-step dataset upload / listing creation form
 */
import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Check } from "lucide-react";
import { sellerAPI } from "../../lib/api";
import { Button, Input, Textarea, Select } from "../ui";
import { DOMAINS, LICENSES, COLLECTION_METHODS } from "../../lib/utils";

const schema = z.object({
  title:             z.string().min(5, "Min 5 characters"),
  description:       z.string().min(50, "Min 50 characters — help buyers understand your data"),
  domain:            z.string().min(1, "Required"),
  sub_domain:        z.string().optional(),
  country:           z.string().min(1, "Required"),
  collection_method: z.string().min(1, "Required"),
  year_collected:    z.coerce.number().min(1900).max(2100),
  license:           z.string(),
  price_naira:       z.coerce.number().min(0),
  visibility:        z.string(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  onSuccess: (data: any) => void;
  onCancel: () => void;
}

const STEPS = ["File", "Details", "Pricing", "Review"];

const STEP_FIELDS: Record<number, (keyof FormData)[]> = {
  0: [],  // file only — handled separately
  1: ["title", "description", "domain", "country", "collection_method", "year_collected"],
  2: ["license", "price_naira", "visibility"],
  3: [],  // review — no new fields
};

export function UploadForm({ onSuccess, onCancel }: Props) {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors }, watch, trigger, getValues } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      license: "CC-BY", price_naira: 0, visibility: "public",
      year_collected: new Date().getFullYear(),
    },
  });

  const onDrop = useCallback((accepted: File[]) => {
    if (accepted[0]) setFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: 1,
    maxSize: 500 * 1024 * 1024,
    accept: {
      "text/csv": [".csv"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/vnd.ms-excel": [".xls"],
      "application/octet-stream": [".sav"],
      "application/json": [".json"],
      "application/pdf": [".pdf"],
      "application/zip": [".zip"],
      "image/*": [".jpg", ".jpeg", ".png", ".tiff"],
    },
  });

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t) && tags.length < 10) {
      setTags([...tags, t]);
      setTagInput("");
    }
  };

  const onSubmit = async (data: FormData) => {
    if (!file) { toast.error("Please upload a file first"); return; }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      Object.entries(data).forEach(([k, v]) => fd.append(k, String(v)));
      fd.append("tags", JSON.stringify(tags));

      const res = await sellerAPI.create(fd);
      toast.success("Dataset uploaded! Verification in progress.");
      onSuccess(res.data);
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      const msg = typeof detail === "string" ? detail
        : Array.isArray(detail) ? detail.map((d: any) => d.msg).join("; ")
        : "Upload failed — please try again";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = async () => {
    if (step === 0) {
      if (!file) { toast.error("Please upload a file first"); return; }
      setStep(1);
      return;
    }
    // Validate only the current step's fields before advancing
    const fields = STEP_FIELDS[step];
    const valid = fields.length === 0 || await trigger(fields);
    if (valid) setStep((s) => s + 1);
    else toast.error("Please fill in all required fields before continuing");
  };

  const vals = watch();

  return (
    <div className="flex flex-col gap-6">
      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <div className={`flex items-center gap-1.5 ${i === step ? "text-teal-700 font-semibold" : i < step ? "text-teal-500" : "text-gray-400"}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs border-2 ${
                i < step ? "bg-teal-600 border-teal-600 text-white" :
                i === step ? "border-teal-600 text-teal-700" :
                "border-gray-300 text-gray-400"
              }`}>
                {i < step ? <Check size={12} /> : i + 1}
              </div>
              <span className="text-sm hidden sm:inline">{s}</span>
            </div>
            {i < STEPS.length - 1 && <div className={`flex-1 h-px ${i < step ? "bg-teal-500" : "bg-gray-200"}`} />}
          </React.Fragment>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">

        {/* Step 0: File upload */}
        {step === 0 && (
          <div className="flex flex-col gap-4">
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition ${
                isDragActive ? "border-teal-500 bg-teal-50" : "border-gray-300 hover:border-teal-400 hover:bg-gray-50"
              }`}
            >
              <input {...getInputProps()} />
              {file ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="font-medium text-gray-900">{file.name}</p>
                  <p className="text-sm text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  <button type="button" onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    className="text-xs text-red-500 hover:underline">Remove</button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                  </div>
                  <p className="font-medium text-gray-700">
                    {isDragActive ? "Drop your file here" : "Drag & drop or click to upload"}
                  </p>
                  <p className="text-xs text-gray-400">
                    CSV, XLSX, SAV, JSON, PDF, ZIP, PNG, JPG — up to 500 MB
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 1: Details */}
        {step === 1 && (
          <div className="flex flex-col gap-4">
            <Input label="Dataset title *" {...register("title")} error={errors.title?.message}
              placeholder="e.g. Student Academic Performance Survey — University of Lagos 2024" />
            <Textarea label="Description *" {...register("description")} error={errors.description?.message}
              rows={5} placeholder="What is this data about? How was it collected? What research questions can it answer?" />

            <div className="grid grid-cols-2 gap-4">
              <Select label="Domain *" {...register("domain")} error={errors.domain?.message}
                options={[{ value: "", label: "Select domain..." }, ...DOMAINS.map((d) => ({ value: d, label: d }))]} />
              <Input label="Sub-domain" {...register("sub_domain")} placeholder="e.g. Higher education" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input label="Country *" {...register("country")} error={errors.country?.message} placeholder="Nigeria" />
              <Input label="Year collected *" type="number" {...register("year_collected")}
                error={errors.year_collected?.message} />
            </div>

            <Select label="Collection method *" {...register("collection_method")}
              error={errors.collection_method?.message}
              options={[{ value: "", label: "Select..." }, ...COLLECTION_METHODS.map((m) => ({ value: m, label: m }))]} />

            {/* Tags */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">Tags</label>
              <div className="flex gap-2">
                <input
                  type="text" placeholder="Add a tag..." value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500"
                />
                <Button type="button" variant="outline" size="sm" onClick={addTag}>Add</Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <span key={t} className="bg-teal-100 text-teal-800 text-xs px-2 py-1 rounded-full flex items-center gap-1">
                      {t}
                      <button type="button" onClick={() => setTags(tags.filter((x) => x !== t))} className="hover:text-red-600">×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Pricing & License */}
        {step === 2 && (
          <div className="flex flex-col gap-4">
            <Select label="License *" {...register("license")} options={LICENSES} />
            <div>
              <label className="text-sm font-medium text-gray-700">Price (₦)</label>
              <p className="text-xs text-gray-500 mb-2">Set to 0 for a free dataset</p>
              <input
                type="number" min="0" step="100"
                {...register("price_naira")}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500"
              />
              {vals.price_naira > 0 && (
                <p className="text-xs text-teal-600 mt-1">
                  You earn ₦{(vals.price_naira * 0.85).toLocaleString()} per sale (85% after 15% platform fee)
                </p>
              )}
            </div>
            <Select label="Visibility"
              {...register("visibility")}
              options={[
                { value: "public", label: "Public — visible to everyone" },
                { value: "unlisted", label: "Unlisted — only accessible via link" },
                { value: "private", label: "Private — only you" },
              ]}
            />
          </div>
        )}

        {/* Step 3: Review & submit */}
        {step === 3 && (
          <div className="flex flex-col gap-4">
            <div className="bg-gray-50 rounded-xl p-4 flex flex-col gap-3 text-sm">
              <ReviewRow label="File" value={file?.name || "—"} />
              <ReviewRow label="Title" value={vals.title} />
              <ReviewRow label="Domain" value={vals.domain} />
              <ReviewRow label="Country" value={vals.country} />
              <ReviewRow label="Year" value={String(vals.year_collected)} />
              <ReviewRow label="License" value={vals.license} />
              <ReviewRow label="Price" value={vals.price_naira > 0 ? `₦${vals.price_naira.toLocaleString()}` : "Free"} />
              <ReviewRow label="Tags" value={tags.join(", ") || "None"} />
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-xs text-amber-800">
                <strong>Important:</strong> Your dataset will be reviewed for PII (personal identifiable information) and data quality before being published.
                This usually takes 5–30 minutes for automated checks, or up to 48 hours if manual review is needed.
              </p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between pt-2 border-t">
          {step > 0 ? (
            <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)}>Back</Button>
          ) : (
            <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
          )}

          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={handleContinue}>
              Continue
            </Button>
          ) : (
            <Button type="submit" loading={loading} disabled={!file || loading}>
              Upload Dataset
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <span className="text-gray-500 w-24 flex-shrink-0">{label}</span>
      <span className="text-gray-900 font-medium">{value}</span>
    </div>
  );
}
