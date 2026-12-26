import React, { useEffect, useState } from "react";
import { Edit2, Loader2, Package, ShieldCheck, X } from "lucide-react";
import ProductPricingEditor, {
  calculateProductItemsTotal,
  computeProductItemsGstSummary,
  normalizeProductItemsForForm,
  sanitizeProductItemsForPayload,
} from "./ProductPricingEditor";

const formatCurrency = (val) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
};

const formatDlpDate = (val) => {
  if (!val) return "—";
  const dt = new Date(val);
  if (Number.isNaN(dt.getTime())) return String(val);
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const ProductsPricingCard = ({
  title = "Products & Pricing",
  productItems = [],
  fallbackNames = [],
  catalogProducts = [],
  canEdit = false,
  onSave,
  valueLabel = "Products Total",
  showDlp = false,
  defaultDlpStartDate = "",
  showGst = false,
  gstType = "CGST_SGST",
  taxInfo = null,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draftItems, setDraftItems] = useState([]);
  const [draftGstType, setDraftGstType] = useState(gstType || "CGST_SGST");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const displayItems = normalizeProductItemsForForm(
    productItems,
    fallbackNames,
    catalogProducts,
    { includeGst: showGst }
  );
  const grandTotal = calculateProductItemsTotal(displayItems);
  const gstSummary = showGst
    ? computeProductItemsGstSummary(displayItems, gstType || "CGST_SGST")
    : null;

  const hasNonComprehensiveTax =
    Boolean(taxInfo?.has_extra_tax) ||
    Boolean(taxInfo?.tax_type) ||
    Number(taxInfo?.tax_value || 0) > 0 ||
    (!showGst && Number(taxInfo?.tax_amount || 0) > 0);

  const computedTaxAmount = hasNonComprehensiveTax
    ? taxInfo?.tax_mode === "fixed"
      ? Math.max(0, Number(taxInfo?.tax_value || 0))
      : Math.round(((grandTotal * Math.max(0, Number(taxInfo?.tax_value || 0))) / 100) * 100) / 100
    : 0;
  const finalTaxAmount =
    hasNonComprehensiveTax && grandTotal === 0 && Number(taxInfo?.tax_amount || 0) > 0
      ? Number(taxInfo.tax_amount)
      : computedTaxAmount;
  const basePlusGst = showGst && gstSummary ? gstSummary.grandTotal : grandTotal;
  const totalWithTax = Math.round((basePlusGst + finalTaxAmount) * 100) / 100;

  useEffect(() => {
    if (isModalOpen) {
      setDraftItems(
        normalizeProductItemsForForm(productItems, fallbackNames, catalogProducts, {
          includeGst: showGst,
        })
      );
      setDraftGstType(gstType || "CGST_SGST");
      setErrorMsg("");
    }
  }, [isModalOpen, productItems, fallbackNames, catalogProducts, showGst, gstType]);

  const handleSave = async () => {
    if (typeof onSave !== "function") return;
    const cleaned = sanitizeProductItemsForPayload(draftItems, {
      includeGst: showGst,
      gstType: draftGstType,
    });
    const total = calculateProductItemsTotal(cleaned);
    const savedGstSummary = showGst
      ? computeProductItemsGstSummary(cleaned, draftGstType)
      : null;
    setIsSaving(true);
    setErrorMsg("");
    try {
      await onSave(
        cleaned,
        showGst && savedGstSummary ? savedGstSummary.grandTotal : total,
        {
          gstType: draftGstType,
          gstSummary: savedGstSummary,
          subtotal: total,
        }
      );
      setIsModalOpen(false);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.detail ||
          err?.message ||
          "Failed to update products & pricing."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Package className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 truncate">{title}</h3>
            {displayItems.length > 0 && (
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                {displayItems.length}
              </span>
            )}
          </div>

          {canEdit && typeof onSave === "function" && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors shrink-0"
            >
              <Edit2 className="w-3 h-3 text-indigo-600" />
              {displayItems.length > 0 ? "Edit Pricing" : "Add Products"}
            </button>
          )}
        </div>

        <div className="mt-3">
          {displayItems.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-2">
              No products added yet.
            </p>
          ) : (
            <div className="space-y-2">
              {displayItems.map((item, idx) => {
                const qty = Math.max(1, Number(item.quantity || 1));
                const price = Math.max(0, Number(item.price || 0));
                const rowTotal = Math.round(qty * price * 100) / 100;
                const rowGstPct =
                  !showGst || String(gstType || "").toUpperCase() === "NO_GST"
                    ? 0
                    : Math.max(0, Number(item.gst_percentage ?? 18));
                const rowGstAmt = showGst ? Math.round(((rowTotal * rowGstPct) / 100) * 100) / 100 : 0;
                return (
                  <div
                    key={`${item.product_id || "item"}-${idx}`}
                    className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 break-words">
                        {idx + 1}. {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Qty: {qty} × {formatCurrency(price)}
                        {showGst && (
                          <span className="ml-1.5 text-amber-700 font-medium">
                            · {String(gstType || "").toUpperCase() === "NO_GST" ? "No GST" : `GST ${rowGstPct}%`}
                          </span>
                        )}
                      </p>
                      {(item.dlp_duration_months || item.dlp_start_date || item.dlp_end_date) && (
                        <p className="text-[11px] text-emerald-700 font-medium mt-1 inline-flex items-center gap-1 flex-wrap">
                          <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span>
                            DLP{item.dlp_duration_months ? ` (${item.dlp_duration_months}M)` : ""}:{" "}
                            {formatDlpDate(item.dlp_start_date)} – {formatDlpDate(item.dlp_end_date)}
                          </span>
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold text-slate-800">
                        {formatCurrency(showGst ? rowTotal + rowGstAmt : rowTotal)}
                      </span>
                      {showGst && rowGstAmt > 0 && (
                        <span className="block text-[10px] text-slate-400">
                          incl. {formatCurrency(rowGstAmt)} GST
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="pt-2 mt-2 border-t border-slate-100 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-500">
                    {showGst ? "Products Subtotal" : valueLabel}
                  </span>
                  <span className="font-bold text-slate-900">
                    {formatCurrency(grandTotal)}
                  </span>
                </div>
                {showGst && gstSummary && (
                  <>
                    {String(gstType || "").toUpperCase() === "NO_GST" ? (
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>GST (No GST)</span>
                        <span>₹0</span>
                      </div>
                    ) : String(gstType || "").toUpperCase() === "IGST" ? (
                      <div className="flex items-center justify-between text-[11px] text-amber-700">
                        <span>IGST</span>
                        <span className="font-semibold">+ {formatCurrency(gstSummary.igstTotal)}</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-[11px] text-amber-700">
                          <span>CGST</span>
                          <span className="font-semibold">+ {formatCurrency(gstSummary.cgstTotal)}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-amber-700">
                          <span>SGST</span>
                          <span className="font-semibold">+ {formatCurrency(gstSummary.sgstTotal)}</span>
                        </div>
                      </>
                    )}
                    {!hasNonComprehensiveTax && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                        <span className="font-bold text-slate-800">Grand Total (incl. GST)</span>
                        <span className="font-bold text-emerald-700">
                          {formatCurrency(gstSummary.grandTotal)}
                        </span>
                      </div>
                    )}
                  </>
                )}
                {hasNonComprehensiveTax && (
                  <>
                    <div className="flex items-center justify-between text-[11px] text-amber-700">
                      <span>
                        {taxInfo?.tax_type || "Extra Tax"}
                        {taxInfo?.tax_mode === "fixed"
                          ? " (Fixed)"
                          : ` (${Number(taxInfo?.tax_value || 0)}%)`}
                      </span>
                      <span className="font-semibold">
                        + {formatCurrency(finalTaxAmount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                      <span className="font-bold text-slate-800">
                        {showGst ? "Total (incl. GST & Extra Tax)" : "Total (incl. Tax)"}
                      </span>
                      <span className="font-bold text-emerald-700">
                        {formatCurrency(totalWithTax)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
          onClick={() => !isSaving && setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{title}</h4>
                  <p className="text-xs text-slate-500">
                    Add or remove products and update per-product unit pricing.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 max-h-[70vh] overflow-y-auto space-y-3">
              {errorMsg && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}
              <ProductPricingEditor
                catalogProducts={catalogProducts}
                value={draftItems}
                onChange={(nextItems) => setDraftItems(nextItems)}
                disabled={isSaving}
                label="Products & Per-Product Pricing"
                showDlp={showDlp}
                defaultDlpStartDate={defaultDlpStartDate}
                showGst={showGst}
                gstType={draftGstType}
                onGstTypeChange={setDraftGstType}
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-100 bg-slate-50/60">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Products & Pricing
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProductsPricingCard;
