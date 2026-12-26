import React from "react";
import { computeTaxSummary } from "./ProductPricingEditor";

export default function ExtraTaxSection({
  amcType = "comprehensive",
  hasExtraTax = false,
  taxType = "",
  taxMode = "percentage",
  taxValue = "",
  productItems = [],
  fallbackBase = 0,
  gstAmount = 0,
  onChange,
  entityLabel = "AMC",
  datalistId = "extra-tax-type-suggestions",
}) {
  const { baseAmount, taxAmount, totalWithTax } = computeTaxSummary(
    productItems,
    hasExtraTax,
    taxMode,
    taxValue,
    fallbackBase
  );
  const effectiveGst = Math.max(0, Number(gstAmount || 0));
  const combinedTotal = Math.round((totalWithTax + effectiveGst) * 100) / 100;

  const coverageLabel =
    amcType === "non_comprehensive" ? "Non-Comprehensive" : "Comprehensive";
  const baseLabel =
    Array.isArray(productItems) && productItems.length > 0
      ? "Products Total"
      : "Base Charge";

  return (
    <div className="md:col-span-2 p-3.5 rounded-xl border border-amber-200/90 bg-amber-50/40 space-y-3">
      <label className="flex items-center gap-2.5 cursor-pointer select-none">
        <input
          type="checkbox"
          name="has_extra_tax"
          checked={Boolean(hasExtraTax)}
          onChange={onChange}
          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
        />
        <div>
          <span className="block text-xs font-bold text-slate-800">
            Add Extra Taxes
          </span>
          <span className="block text-[11px] text-slate-500">
            Check to apply tax (% or fixed ₹ amount) on {baseLabel} for this{" "}
            {coverageLabel} {entityLabel}.
          </span>
        </div>
      </label>

      {hasExtraTax && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Tax Type
              </label>
              <input
                type="text"
                name="tax_type"
                list={datalistId}
                value={taxType}
                onChange={onChange}
                placeholder="e.g. GST, IGST, CGST + SGST"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white h-[38px]"
              />
              <datalist id={datalistId}>
                <option value="GST" />
                <option value="CGST + SGST" />
                <option value="IGST" />
                <option value="Service Tax" />
                <option value="VAT" />
              </datalist>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Tax Rate (%) / Amount (₹)
              </label>
              <div className="flex rounded-lg border border-slate-200 bg-white overflow-hidden h-[38px] focus-within:ring-1 focus-within:ring-blue-500">
                <select
                  name="tax_mode"
                  value={taxMode}
                  onChange={onChange}
                  className="bg-slate-50 border-r border-slate-200 px-2.5 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="percentage">% Percent</option>
                  <option value="fixed">₹ Amount</option>
                </select>
                <input
                  type="number"
                  name="tax_value"
                  value={taxValue}
                  onChange={onChange}
                  placeholder={taxMode === "fixed" ? "e.g. 5000" : "e.g. 18"}
                  min="0"
                  step="any"
                  className="w-full px-3 py-1.5 text-sm text-slate-800 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-200/70 text-xs">
            <span className="text-slate-600">
              {baseLabel}:{" "}
              <strong className="text-slate-800">
                ₹{baseAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </strong>
              {effectiveGst > 0 && (
                <>
                  {" + GST: "}
                  <strong className="text-amber-700">
                    ₹{effectiveGst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </strong>
                </>
              )}
              {" + "}
              {taxType || "Tax"}
              {taxMode === "fixed"
                ? " (Fixed)"
                : ` (${parseFloat(taxValue) || 0}%)`}
              :{" "}
              <strong className="text-amber-700">
                ₹{taxAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </strong>
            </span>
            <span className="font-bold text-emerald-700">
              {effectiveGst > 0 ? "Total with GST & Tax" : "Total with Tax"}: ₹{combinedTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
