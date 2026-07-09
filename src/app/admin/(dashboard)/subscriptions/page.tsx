"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, CalendarRange } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/admin/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/admin/empty-state";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import { getSubscriptionPlans, deleteSubscriptionPlan } from "@/lib/services/subscriptionPlans";
import type { SubscriptionPlan } from "@/types";

type ExtendedPlan = SubscriptionPlan & {
  tier?: string;
  breakfastPrice?: number;
  lunchPrice?: number;
  dinnerPrice?: number;
  description?: string;
};

const TIER_STYLE: Record<string, { badge: string; border: string }> = {
  Basic:    { badge: "bg-sage-dim text-success border-sage-light",  border: "border-t-[3px] border-t-sage" },
  Premium:  { badge: "bg-gold/10 text-gold border-gold/30",         border: "border-t-[3px] border-t-gold" },
  Elite:    { badge: "bg-moss text-ivory border-moss",               border: "border-t-[3px] border-t-moss" },
  "Add-on": { badge: "bg-clay-dim text-clay border-clay/30",         border: "border-t-[3px] border-t-clay" },
};

function fmt(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export default function SubscriptionsPage() {
  const [plans, setPlans] = useState<ExtendedPlan[] | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExtendedPlan | null>(null);

  useEffect(() => {
    let cancelled = false;
    getSubscriptionPlans()
      .then((data) => { if (!cancelled) setPlans(data as ExtendedPlan[]); })
      .catch((err) => {
        console.error(err);
        if (!cancelled) { toast.error("Couldn't load plans."); setPlans([]); }
      });
    return () => { cancelled = true; };
  }, []);

  async function handleDelete() {
    if (!deleteTarget) return;
    await deleteSubscriptionPlan(deleteTarget.id);
    setPlans((prev) => prev?.filter((p) => p.id !== deleteTarget.id) ?? null);
    toast.success("Plan deleted");
  }

  return (
    <div>
      <PageHeader
        title="Subscription plans"
        description="28-day diet programs — Basic, Premium, and Elite — plus any add-ons."
        action={
          <Button asChild>
            <Link href="/admin/subscriptions/new">
              <Plus className="h-4 w-4" /> Add plan
            </Link>
          </Button>
        }
      />

      {plans && plans.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title="No plans yet"
          description="Add your Basic, Premium, and Elite 28-day programs to get started."
          actionLabel="Add plan"
          actionHref="/admin/subscriptions/new"
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {plans?.map((plan) => {
            const tier = plan.tier || "Basic";
            const style = TIER_STYLE[tier] || TIER_STYLE["Basic"];
            const hasMeals = plan.breakfastPrice || plan.lunchPrice || plan.dinnerPrice;

            return (
              <div key={plan.id}
                className={`flex flex-col rounded-xl border border-border-soft bg-white/60 overflow-hidden ${style.border}`}
              >
                {/* Header */}
                <div className="flex items-start justify-between p-5 pb-3">
                  <div>
                    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.badge}`}>
                      {tier}
                    </span>
                    <h3 className="mt-2 font-display text-lg font-medium text-ink">{plan.title}</h3>
                    {plan.description && (
                      <p className="mt-0.5 text-xs text-ink-soft">{plan.description}</p>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button asChild variant="ghost" size="icon">
                      <Link href={`/admin/subscriptions/${plan.id}`}>
                        <Pencil className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(plan)}>
                      <Trash2 className="h-4 w-4 text-clay" />
                    </Button>
                  </div>
                </div>

                {/* Meal breakdown */}
                {hasMeals && (
                  <div className="mx-5 mb-3 rounded-lg bg-ivory-dim p-3">
                    <p className="mb-2 text-[10px] uppercase tracking-wide text-ink-soft font-medium">Per meal (monthly)</p>
                    <div className="flex flex-col gap-1.5">
                      {plan.breakfastPrice ? (
                        <div className="flex justify-between text-sm">
                          <span className="text-ink-soft">🌅 Breakfast</span>
                          <span className="font-medium text-ink">{fmt(plan.breakfastPrice)}</span>
                        </div>
                      ) : null}
                      {plan.lunchPrice ? (
                        <div className="flex justify-between text-sm">
                          <span className="text-ink-soft">☀️ Lunch</span>
                          <span className="font-medium text-ink">{fmt(plan.lunchPrice)}</span>
                        </div>
                      ) : null}
                      {plan.dinnerPrice ? (
                        <div className="flex justify-between text-sm">
                          <span className="text-ink-soft">🌙 Dinner</span>
                          <span className="font-medium text-ink">{fmt(plan.dinnerPrice)}</span>
                        </div>
                      ) : null}
                      <div className="mt-1 flex justify-between border-t border-border-soft pt-1.5 text-sm">
                        <span className="font-medium text-ink">Combo</span>
                        <span className="font-display font-medium text-ink">{fmt(plan.monthlyPrice)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Weekly / Monthly / Quarterly */}
                <div className="mx-5 mb-3 grid grid-cols-3 divide-x divide-border-soft rounded-lg border border-border-soft text-center">
                  <div className="py-2.5 px-1">
                    <p className="text-[10px] uppercase tracking-wide text-ink-soft">Weekly</p>
                    <p className="mt-0.5 text-sm font-medium text-ink">{fmt(plan.weeklyPrice)}</p>
                  </div>
                  <div className="py-2.5 px-1">
                    <p className="text-[10px] uppercase tracking-wide text-ink-soft">Monthly</p>
                    <p className="mt-0.5 text-sm font-medium text-ink">{fmt(plan.monthlyPrice)}</p>
                  </div>
                  <div className="py-2.5 px-1">
                    <p className="text-[10px] uppercase tracking-wide text-ink-soft">Quarterly</p>
                    <p className="mt-0.5 text-sm font-medium text-ink">{fmt(plan.quarterlyPrice)}</p>
                  </div>
                </div>

                {/* Includes */}
                {plan.benefits.length > 0 && (
                  <div className="mx-5 mb-4">
                    <p className="mb-1.5 text-[10px] uppercase tracking-wide text-ink-soft font-medium">Includes</p>
                    <div className="flex flex-col gap-1">
                      {plan.benefits.map((b) => (
                        <div key={b} className="flex items-start gap-1.5 text-xs text-ink-soft">
                          <span className="mt-0.5 text-success shrink-0">✓</span>
                          {b}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="mt-auto border-t border-border-soft px-5 py-3 flex items-center gap-2">
                  <Badge variant="outline">{plan.diseaseType}</Badge>
                  <span className="text-xs text-ink-soft">{plan.mealsIncluded} days</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete this plan?"
        description={`"${deleteTarget?.title}" will be removed permanently.`}
        onConfirm={handleDelete}
      />
    </div>
  );
}
