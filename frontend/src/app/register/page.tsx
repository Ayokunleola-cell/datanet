"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { useAuthStore } from "../../store/auth";
import { Button, Input, Select } from "../../components/ui";
import { getApiError } from "../../lib/utils";

const schema = z.object({
  full_name:   z.string().min(3, "Enter your full name"),
  email:       z.string().email("Enter a valid email"),
  institution: z.string().min(2, "Enter your institution"),
  role:        z.string(),
  password:    z.string().min(8, "Minimum 8 characters"),
  confirm:     z.string(),
}).refine((d) => d.password === d.confirm, {
  message: "Passwords do not match",
  path: ["confirm"],
});
type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { register: storeRegister, isLoading } = useAuthStore();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: "student" },
  });

  const onSubmit = async (data: FormData) => {
    const { confirm, ...payload } = data;
    try {
      await storeRegister(payload);
      toast.success("Account created! Welcome to DataNest.");
      router.push("/marketplace");
    } catch (e: any) {
      toast.error(getApiError(e, "Registration failed"));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">D</span>
            </div>
            <span className="text-2xl font-bold text-gray-900">DataNest</span>
          </Link>
          <h1 className="text-xl font-semibold text-gray-900">Create your account</h1>
          <p className="text-gray-500 text-sm mt-1">Free to join — start downloading or selling data today</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <Input label="Full name" placeholder="Dr. Amaka Okonkwo" {...register("full_name")} error={errors.full_name?.message} />
            <Input label="Email" type="email" placeholder="you@university.edu.ng" {...register("email")} error={errors.email?.message} />
            <Input label="Institution / University" placeholder="University of Lagos" {...register("institution")} error={errors.institution?.message} />
            <Select
              label="I am a..."
              {...register("role")}
              options={[
                { value: "student",    label: "Student" },
                { value: "researcher", label: "Researcher / Lecturer" },
                { value: "other",      label: "Other professional" },
              ]}
            />
            <Input label="Password" type="password" placeholder="Min. 8 characters" {...register("password")} error={errors.password?.message} />
            <Input label="Confirm password" type="password" placeholder="Repeat password" {...register("confirm")} error={errors.confirm?.message} />

            <p className="text-xs text-gray-400">
              By creating an account you agree to our{" "}
              <Link href="/terms" className="text-teal-600 hover:underline">Terms of Service</Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-teal-600 hover:underline">Privacy Policy</Link>.
            </p>

            <Button type="submit" loading={isLoading} className="w-full mt-1">
              Create account
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-teal-600 font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
