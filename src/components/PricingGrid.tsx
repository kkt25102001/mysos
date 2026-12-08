import Link from "next/link";
import { CheckCircle2, Sparkles } from "lucide-react";
import { parseFeaturesJson } from "@/lib/api-helpers";
import { formatCurrencyINR } from "@/lib/constants";
import type { PlanRecord } from "@/lib/public-data";

export default function PricingGrid({ plans }: { plans: PlanRecord[] }) {
  return (
    <div
      className={
        plans.length === 1
          ? "mx-auto max-w-md"
          : plans.length === 2
          ? "mx-auto grid max-w-4xl gap-8 md:grid-cols-2"
          : "grid gap-8 lg:grid-cols-3"
      }
    >
      {plans.map((plan) => {
        const features = parseFeaturesJson(plan.features_json);
        const popular = plan.is_popular === 1;
        return (
          <div
            key={plan.id}
            className={`relative flex flex-col rounded-3xl border p-8 transition ${
              popular
                ? "border-emerald-500 bg-[#0B1F3A] text-white shadow-2xl ring-2 ring-emerald-500/20"
                : "border-slate-200 bg-white text-slate-900 shadow-sm hover:shadow-md"
            }`}
          >
            {plan.badge_text && (
              <span
                className={`mb-4 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  popular
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-100 text-[#0B1F3A]"
                }`}
              >
                {popular && <Sparkles className="h-3.5 w-3.5" />}
                {plan.badge_text}
              </span>
            )}

            <h3 className={`text-xl font-bold ${popular ? "text-white" : "text-[#0B1F3A]"}`}>
              {plan.name}
            </h3>
            <p className={`mt-2 text-sm ${popular ? "text-slate-300" : "text-slate-600"}`}>
              {plan.description}
            </p>

            <div className="mt-6 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tracking-tight">
                {formatCurrencyINR(plan.price_inr)}
              </span>
              <span className={`text-xs font-medium ${popular ? "text-slate-300" : "text-slate-500"}`}>
                one-time sticker order
              </span>
            </div>

            <ul className="mt-7 flex-1 space-y-3">
              {features.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm">
                  <CheckCircle2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      popular ? "text-emerald-400" : "text-emerald-600"
                    }`}
                  />
                  <span className={popular ? "text-slate-100" : "text-slate-700"}>{feat}</span>
                </li>
              ))}
            </ul>

            <Link
              href={`/register?plan=${plan.slug}`}
              className={`mt-8 block rounded-xl px-5 py-3.5 text-center text-sm font-semibold transition ${
                popular
                  ? "bg-emerald-500 text-white hover:bg-emerald-600"
                  : "bg-[#0B1F3A] text-white hover:bg-[#132d52]"
              }`}
            >
              Choose {plan.name} Plan
            </Link>
          </div>
        );
      })}
    </div>
  );
}
