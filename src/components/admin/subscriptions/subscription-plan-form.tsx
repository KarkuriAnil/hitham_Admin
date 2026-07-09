"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { TagInput } from "@/components/admin/tag-input";
import {
  createSubscriptionPlan,
  updateSubscriptionPlan,
} from "@/lib/services/subscriptionPlans";
import type { SubscriptionPlan } from "@/types";

const DISEASE_TYPES = [
  "All", "Diabetes", "PCOS", "Weight Loss", "Weight Gain",
  "Gut Health", "Detox", "Cholesterol", "Healthy Lifestyle",
] as const;

const PLAN_TIERS = ["Basic", "Premium", "Elite", "Add-on"] as const;

const planSchema = z.object({
  title: z.string().min(2, "Title is required"),
  tier: z.enum(PLAN_TIERS).optional(),
  weeklyPrice: z.coerce.number().positive("Required"),
  monthlyPrice: z.coerce.number().positive("Required"),
  quarterlyPrice: z.coerce.number().positive("Required"),
  breakfastPrice: z.coerce.number().min(0).optional(),
  lunchPrice: z.coerce.number().min(0).optional(),
  dinnerPrice: z.coerce.number().min(0).optional(),
  mealsIncluded: z.coerce.number().int().positive("Required"),
  diseaseType: z.enum(DISEASE_TYPES),
  targetGoal: z.string().min(2, "Required"),
  benefits: z.array(z.string()),
  description: z.string().optional(),
});

type PlanFormInput = z.input<typeof planSchema>;
type PlanFormValues = z.output<typeof planSchema>;

export function SubscriptionPlanForm({ plan }: { plan?: SubscriptionPlan }) {
  const router = useRouter();
  const p = plan as (SubscriptionPlan & {
    tier?: string; breakfastPrice?: number;
    lunchPrice?: number; dinnerPrice?: number; description?: string;
  }) | undefined;

  const { register, control, handleSubmit, watch,
    formState: { errors, isSubmitting },
  } = useForm<PlanFormInput, unknown, PlanFormValues>({
    resolver: zodResolver(planSchema),
    defaultValues: p ? {
      title: p.title, tier: p.tier as PlanFormValues["tier"],
      weeklyPrice: p.weeklyPrice, monthlyPrice: p.monthlyPrice,
      quarterlyPrice: p.quarterlyPrice,
      breakfastPrice: p.breakfastPrice ?? 0,
      lunchPrice: p.lunchPrice ?? 0, dinnerPrice: p.dinnerPrice ?? 0,
      mealsIncluded: p.mealsIncluded,
      diseaseType: p.diseaseType as PlanFormValues["diseaseType"],
      targetGoal: p.targetGoal, benefits: p.benefits,
      description: p.description ?? "",
    } : {
      title: "", tier: "Basic", weeklyPrice: 0, monthlyPrice: 0,
      quarterlyPrice: 0, breakfastPrice: 0, lunchPrice: 0, dinnerPrice: 0,
      mealsIncluded: 28, diseaseType: "All", targetGoal: "", benefits: [],
      description: "",
    },
  });

  const monthlyWatch = watch("monthlyPrice");

  async function onSubmit(values: PlanFormValues) {
    try {
      if (plan) {
        await updateSubscriptionPlan(plan.id, values);
        toast.success("Plan updated");
      } else {
        await createSubscriptionPlan(values);
        toast.success("Plan created");
      }
      router.push("/admin/subscriptions");
    } catch (err) {
      console.error(err);
      toast.error("Couldn't save the plan. Try again.");
    }
  }

  const selectClass = "h-10 rounded-md border border-border-soft bg-white px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6 max-w-3xl">

      {/* Plan identity */}
      <div className="rounded-xl border border-border-soft p-5 flex flex-col gap-4">
        <p className="text-xs uppercase tracking-wide text-ink-soft font-medium">Plan identity</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label>Plan name</Label>
            <Input placeholder="e.g. Basic 28-Day Plan" {...register("title")} />
            {errors.title && <p className="text-xs text-clay">{errors.title.message}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label>Tier</Label>
            <select {...register("tier")} className={selectClass}>
              {PLAN_TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label>Health focus</Label>
            <select {...register("diseaseType")} className={selectClass}>
              {DISEASE_TYPES.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label>Target goal</Label>
            <Input placeholder="e.g. Sustainable weight loss" {...register("targetGoal")} />
            {errors.targetGoal && <p className="text-xs text-clay">{errors.targetGoal.message}</p>}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label>Short description (optional)</Label>
          <Textarea rows={2} placeholder="What makes this plan special?" {...register("description")} />
        </div>
      </div>

      {/* Combo pricing */}
      <div className="rounded-xl border border-border-soft p-5 flex flex-col gap-4">
        <p className="text-xs uppercase tracking-wide text-ink-soft font-medium">Combo pricing (full plan)</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label>Weekly (₹)</Label>
            <Input type="number" step="0.01" {...register("weeklyPrice")} />
            {errors.weeklyPrice && <p className="text-xs text-clay">{errors.weeklyPrice.message}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label>Monthly / 28-day (₹)</Label>
            <Input type="number" step="0.01" {...register("monthlyPrice")} />
            {errors.monthlyPrice && <p className="text-xs text-clay">{errors.monthlyPrice.message}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label>
              Quarterly (₹)
              {Number(monthlyWatch) > 0 && (
                <span className="ml-1 text-[10px] text-ink-soft font-normal">
                  (suggested ₹{Math.round(Number(monthlyWatch) * 2.8).toLocaleString("en-IN")})
                </span>
              )}
            </Label>
            <Input type="number" step="0.01" {...register("quarterlyPrice")} />
            {errors.quarterlyPrice && <p className="text-xs text-clay">{errors.quarterlyPrice.message}</p>}
          </div>
        </div>
      </div>

      {/* Meal-level pricing */}
      <div className="rounded-xl border border-border-soft p-5 flex flex-col gap-4">
        <p className="text-xs uppercase tracking-wide text-ink-soft font-medium">Per-meal pricing (monthly rate)</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label>Breakfast (₹)</Label>
            <Input type="number" step="0.01" placeholder="e.g. 2499" {...register("breakfastPrice")} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Lunch (₹)</Label>
            <Input type="number" step="0.01" placeholder="e.g. 3999" {...register("lunchPrice")} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Dinner (₹)</Label>
            <Input type="number" step="0.01" placeholder="e.g. 3899" {...register("dinnerPrice")} />
          </div>
        </div>
        <p className="text-xs text-ink-soft">Shown on the plan card as individual meal breakdown.</p>
      </div>

      {/* Includes */}
      <div className="rounded-xl border border-border-soft p-5 flex flex-col gap-4">
        <p className="text-xs uppercase tracking-wide text-ink-soft font-medium">What's included</p>
        <div className="flex flex-col gap-2">
          <Label>Includes (press Enter after each item)</Label>
          <Controller
            control={control}
            name="benefits"
            render={({ field }) => (
              <TagInput
                value={field.value}
                onChange={field.onChange}
                placeholder="e.g. Main Course, Boiled Egg / Vegetables…"
              />
            )}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Total days in plan</Label>
          <Input type="number" className="w-32" {...register("mealsIncluded")} />
          {errors.mealsIncluded && <p className="text-xs text-clay">{errors.mealsIncluded.message}</p>}
        </div>
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : plan ? "Save changes" : "Create plan"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/admin/subscriptions")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
