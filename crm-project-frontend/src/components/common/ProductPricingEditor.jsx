import React, { useMemo, useState } from "react";
import CreatableSelect from "react-select/creatable";
import { Package, Plus, ShieldCheck, Trash2 } from "lucide-react";

export const DLP_DURATION_OPTIONS = [
  { value: "3", label: "3 Months" },
  { value: "6", label: "6 Months" },
  { value: "12", label: "12 Months (1 Year)" },
  { value: "18", label: "18 Months" },
  { value: "24", label: "24 Months (2 Years)" },
  { value: "36", label: "36 Months (3 Years)" },
  { value: "60", label: "60 Months (5 Years)" },
];

export const addMonthsToIsoDate = (dateStr, months) => {
  if (!dateStr || !months) return "";
  const parts = String(dateStr).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return "";
  const [year, month, day] = parts;
  const totalMonths = (month - 1) + Number(months);
  const targetYear = year + Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);
  const mm = String(targetMonth + 1).padStart(2, "0");
  const dd = String(clampedDay).padStart(2, "0");
  return `${targetYear}-${mm}-${dd}`;
};

const toNumber = (val, fallback = 0) => {
  if (val === "" || val === null || val === undefined) return fallback;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const calculateProductItemsTotal = (items = []) => {
  if (!Array.isArray(items)) return 0;
  const total = items.reduce((sum, item) => {
    const qty = Math.max(0, toNumber(item?.quantity ?? item?.qty, 1));
    const price = Math.max(0, toNumber(item?.price ?? item?.unit_price ?? item?.value, 0));
    return sum + qty * price;
  }, 0);
  return Math.round(total * 100) / 100;
};

export const computeTaxSummary = (
  itemsOrBase,
  hasExtraTax,
  taxMode = "percentage",
  taxValRaw = 0,
  fallbackBase = 0
) => {
  const productsTotal = Array.isArray(itemsOrBase)
    ? calculateProductItemsTotal(itemsOrBase)
    : 0;
  const baseAmount =
    productsTotal > 0
      ? productsTotal
      : Math.max(
          0,
          Array.isArray(itemsOrBase) ? toNumber(fallbackBase, 0) : toNumber(itemsOrBase, 0)
        );
  if (!hasExtraTax) {
    return { productsTotal, baseAmount, taxAmount: 0, totalWithTax: baseAmount };
  }
  const taxVal = Math.max(0, toNumber(taxValRaw, 0));
  const taxAmount =
    taxMode === "fixed"
      ? Math.round(taxVal * 100) / 100
      : Math.round(((baseAmount * taxVal) / 100) * 100) / 100;
  const totalWithTax = Math.round((baseAmount + taxAmount) * 100) / 100;
  return { productsTotal, baseAmount, taxAmount, totalWithTax };
};

export const GST_TYPE_OPTIONS = [
  { value: "CGST_SGST", label: "CGST + SGST" },
  { value: "IGST", label: "IGST" },
  { value: "NO_GST", label: "No GST (0%)" },
];

export const computeProductItemsGstSummary = (items = [], gstType = "CGST_SGST") => {
  if (!Array.isArray(items) || items.length === 0) {
    return { subtotal: 0, gstTotal: 0, cgstTotal: 0, sgstTotal: 0, igstTotal: 0, grandTotal: 0 };
  }
  const normalizedType = String(gstType || "CGST_SGST").toUpperCase();
  let subtotal = 0;
  let gstTotal = 0;
  items.forEach((item) => {
    const qty = Math.max(0, toNumber(item?.quantity ?? item?.qty, 1));
    const price = Math.max(0, toNumber(item?.price ?? item?.unit_price ?? item?.value, 0));
    const rowSub = Math.round(qty * price * 100) / 100;
    subtotal += rowSub;
    if (normalizedType !== "NO_GST") {
      const pct = Math.max(0, Math.min(100, toNumber(item?.gst_percentage ?? item?.gst_percent, 18)));
      gstTotal += Math.round(((rowSub * pct) / 100) * 100) / 100;
    }
  });
  subtotal = Math.round(subtotal * 100) / 100;
  gstTotal = normalizedType === "NO_GST" ? 0 : Math.round(gstTotal * 100) / 100;
  const cgstTotal =
    normalizedType === "CGST_SGST" ? Math.round((gstTotal / 2) * 100) / 100 : 0;
  const sgstTotal =
    normalizedType === "CGST_SGST" ? Math.round((gstTotal - cgstTotal) * 100) / 100 : 0;
  const igstTotal = normalizedType === "IGST" ? gstTotal : 0;
  const grandTotal = Math.round((subtotal + gstTotal) * 100) / 100;
  return { subtotal, gstTotal, cgstTotal, sgstTotal, igstTotal, grandTotal };
};

export const sanitizeProductItemsForPayload = (
  items = [],
  { includeGst = false, gstType = "CGST_SGST" } = {}
) => {
  if (!Array.isArray(items)) return [];
  const normalizedType = String(gstType || "CGST_SGST").toUpperCase();
  return items
    .map((item) => {
      const name = String(item?.name || item?.product_name || item?.product || "").trim();
      if (!name) return null;
      const qty = Math.max(1, toNumber(item?.quantity ?? item?.qty, 1));
      const price = Math.max(0, toNumber(item?.price ?? item?.unit_price ?? item?.value, 0));
      const clean = {
        product_id: item?.product_id ? Number(item.product_id) : null,
        name,
        quantity: qty,
        price: Math.round(price * 100) / 100,
      };
      if (includeGst || item?.gst_percentage !== undefined || item?.gst_percent !== undefined) {
        const rawPct =
          normalizedType === "NO_GST"
            ? 0
            : toNumber(item?.gst_percentage ?? item?.gst_percent, 18);
        clean.gst_percentage = Math.round(Math.max(0, Math.min(100, rawPct)) * 100) / 100;
      }
      const dlpMonths = item?.dlp_duration_months ? parseInt(item.dlp_duration_months, 10) : null;
      const dlpStart = item?.dlp_start_date ? String(item.dlp_start_date).trim() : "";
      const dlpEnd = item?.dlp_end_date ? String(item.dlp_end_date).trim() : "";
      if (dlpMonths || dlpStart || dlpEnd) {
        clean.dlp_duration_months = dlpMonths && dlpMonths > 0 ? dlpMonths : null;
        clean.dlp_start_date = dlpStart || null;
        clean.dlp_end_date = dlpEnd || null;
      }
      return clean;
    })
    .filter(Boolean);
};

export const normalizeProductItemsForForm = (
  rawItems,
  fallbackNames = [],
  catalogProducts = [],
  { includeGst = false, defaultGst = 18 } = {}
) => {
  const catalogById = new Map();
  const catalogByName = new Map();

  (Array.isArray(catalogProducts) ? catalogProducts : []).forEach((p) => {
    if (!p) return;
    if (p.id !== undefined && p.id !== null) {
      catalogById.set(Number(p.id), p);
    }
    const pName = String(p.product_name || p.name || "").trim().toLowerCase();
    if (pName) {
      catalogByName.set(pName, p);
    }
  });

  const normalized = [];

  if (Array.isArray(rawItems) && rawItems.length > 0) {
    rawItems.forEach((entry) => {
      if (!entry) return;
      if (typeof entry === "string") {
        const cleanName = entry.trim();
        if (!cleanName) return;
        const matched = catalogByName.get(cleanName.toLowerCase());
        const item = {
          product_id: matched?.id ? Number(matched.id) : null,
          name: cleanName,
          quantity: 1,
          price: matched ? toNumber(matched.unit_price ?? matched.price, 0) : 0,
        };
        if (includeGst) {
          item.gst_percentage =
            matched?.gst_percentage !== undefined && matched?.gst_percentage !== null && matched?.gst_percentage !== ""
              ? Math.max(0, Math.min(100, toNumber(matched.gst_percentage, defaultGst)))
              : defaultGst;
        }
        normalized.push(item);
        return;
      }

      if (typeof entry === "object") {
        const name = String(
          entry.name || entry.product_name || entry.product || ""
        ).trim();
        if (!name) return;
        const pid = entry.product_id ? Number(entry.product_id) : null;
        const matched =
          (pid && catalogById.get(pid)) || catalogByName.get(name.toLowerCase());
        const rawPrice = entry.price ?? entry.unit_price ?? entry.value;
        const hasExplicitPrice =
          rawPrice !== undefined && rawPrice !== null && rawPrice !== "";
        const rawGst =
          entry.gst_percentage !== undefined && entry.gst_percentage !== null && entry.gst_percentage !== ""
            ? entry.gst_percentage
            : entry.gst_percent;
        const hasExplicitGst =
          rawGst !== undefined && rawGst !== null && rawGst !== "";
        const item = {
          product_id: pid || (matched?.id ? Number(matched.id) : null),
          name,
          quantity: Math.max(1, toNumber(entry.quantity ?? entry.qty, 1)),
          price: hasExplicitPrice
            ? Math.max(0, toNumber(rawPrice, 0))
            : matched
              ? Math.max(0, toNumber(matched.unit_price ?? matched.price, 0))
              : 0,
          dlp_duration_months: entry.dlp_duration_months ? String(entry.dlp_duration_months) : "",
          dlp_start_date: entry.dlp_start_date || "",
          dlp_end_date: entry.dlp_end_date || "",
        };
        if (hasExplicitGst || includeGst) {
          item.gst_percentage = hasExplicitGst
            ? Math.max(0, Math.min(100, toNumber(rawGst, defaultGst)))
            : matched?.gst_percentage !== undefined && matched?.gst_percentage !== null && matched?.gst_percentage !== ""
              ? Math.max(0, Math.min(100, toNumber(matched.gst_percentage, defaultGst)))
              : defaultGst;
        }
        normalized.push(item);
      }
    });
  }

  if (normalized.length === 0 && fallbackNames) {
    const namesList = Array.isArray(fallbackNames)
      ? fallbackNames
      : typeof fallbackNames === "string"
        ? fallbackNames
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    namesList.forEach((rawName) => {
      const cleanName = String(rawName || "").trim();
      if (!cleanName) return;
      const matched = catalogByName.get(cleanName.toLowerCase());
      const item = {
        product_id: matched?.id ? Number(matched.id) : null,
        name: cleanName,
        quantity: 1,
        price: matched ? Math.max(0, toNumber(matched.unit_price ?? matched.price, 0)) : 0,
      };
      if (includeGst) {
        item.gst_percentage =
          matched?.gst_percentage !== undefined && matched?.gst_percentage !== null && matched?.gst_percentage !== ""
            ? Math.max(0, Math.min(100, toNumber(matched.gst_percentage, defaultGst)))
            : defaultGst;
      }
      normalized.push(item);
    });
  }

  return normalized;
};

const selectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: "38px",
    borderRadius: "0.5rem",
    borderColor: state.isFocused ? "#3b82f6" : "#cbd5e1",
    boxShadow: state.isFocused ? "0 0 0 2px rgba(59,130,246,0.18)" : "none",
    fontSize: "0.875rem",
    "&:hover": { borderColor: "#94a3b8" },
  }),
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  menu: (base) => ({ ...base, zIndex: 9999, fontSize: "0.875rem" }),
};

const ProductPricingEditor = ({
  catalogProducts = [],
  value = [],
  onChange,
  disabled = false,
  label = "Products & Pricing",
  required = false,
  helperText = "Search and add one or more products, or type a custom product name.",
  showDlp = false,
  defaultDlpStartDate = "",
  showGst = false,
  gstType = "CGST_SGST",
  onGstTypeChange = null,
}) => {
  const [selectKey, setSelectKey] = useState(0);

  const items = Array.isArray(value) ? value : [];

  const options = useMemo(() => {
    return (Array.isArray(catalogProducts) ? catalogProducts : []).map((p) => {
      const name = p.product_name || p.name || `Product #${p.id}`;
      const price = toNumber(p.unit_price ?? p.price, 0);
      const gst_percentage =
        p.gst_percentage !== undefined && p.gst_percentage !== null && p.gst_percentage !== ""
          ? Math.max(0, Math.min(100, toNumber(p.gst_percentage, 18)))
          : 18;
      return {
        value: p.id,
        label: `${name}${p.product_code ? ` (${p.product_code})` : ""}${price > 0 ? ` — ₹${price.toLocaleString("en-IN")}` : ""}`,
        product: p,
        name,
        price,
        gst_percentage,
      };
    });
  }, [catalogProducts]);

  const emitChange = (nextItems) => {
    if (typeof onChange === "function") {
      onChange(nextItems, calculateProductItemsTotal(nextItems));
    }
  };

  const handleAddCatalogOrCustom = (selected) => {
    if (!selected || disabled) return;

    const productId = selected.__isNew__
      ? null
      : selected.product?.id
        ? Number(selected.product.id)
        : null;
    const name = selected.__isNew__
      ? String(selected.value || selected.label || "").trim()
      : String(selected.name || selected.label || "").trim();

    if (!name) return;

    const unitPrice = selected.__isNew__ ? 0 : Math.max(0, toNumber(selected.price, 0));
    const itemGstPct = selected.__isNew__ ? 18 : toNumber(selected.gst_percentage, 18);

    const existingIndex = items.findIndex((it) => {
      if (productId && it.product_id && Number(it.product_id) === productId) {
        return true;
      }
      return String(it.name || "").trim().toLowerCase() === name.toLowerCase();
    });

    if (existingIndex >= 0) {
      const updated = items.map((it, idx) =>
        idx === existingIndex
          ? { ...it, quantity: Math.max(1, toNumber(it.quantity, 1)) + 1 }
          : it
      );
      emitChange(updated);
    } else {
      const newRow = {
        product_id: productId,
        name,
        quantity: 1,
        price: unitPrice,
        dlp_duration_months: "",
        dlp_start_date: "",
        dlp_end_date: "",
      };
      if (showGst) {
        newRow.gst_percentage = itemGstPct;
      }
      emitChange([...items, newRow]);
    }

    setSelectKey((k) => k + 1);
  };

  const handleAddEmptyRow = () => {
    if (disabled) return;
    const newRow = {
      product_id: null,
      name: "",
      quantity: 1,
      price: 0,
      dlp_duration_months: "",
      dlp_start_date: "",
      dlp_end_date: "",
    };
    if (showGst) {
      newRow.gst_percentage = 18;
    }
    emitChange([...items, newRow]);
  };

  const handleRowDlpDurationChange = (index, val) => {
    if (disabled) return;
    const updated = items.map((item, idx) => {
      if (idx !== index) return item;
      if (!val) {
        return { ...item, dlp_duration_months: "" };
      }
      const start =
        item.dlp_start_date ||
        defaultDlpStartDate ||
        new Date().toISOString().split("T")[0];
      return {
        ...item,
        dlp_duration_months: val,
        dlp_start_date: start,
        dlp_end_date: addMonthsToIsoDate(start, parseInt(val, 10)),
      };
    });
    emitChange(updated);
  };

  const handleRowDlpStartChange = (index, startVal) => {
    if (disabled) return;
    const updated = items.map((item, idx) => {
      if (idx !== index) return item;
      return {
        ...item,
        dlp_start_date: startVal,
        dlp_end_date:
          item.dlp_duration_months && startVal
            ? addMonthsToIsoDate(startVal, parseInt(item.dlp_duration_months, 10))
            : item.dlp_end_date || "",
      };
    });
    emitChange(updated);
  };

  const handleRowDlpEndChange = (index, endVal) => {
    if (disabled) return;
    const updated = items.map((item, idx) =>
      idx === index
        ? { ...item, dlp_end_date: endVal, dlp_duration_months: "" }
        : item
    );
    emitChange(updated);
  };

  const handleClearRowDlp = (index) => {
    if (disabled) return;
    const updated = items.map((item, idx) =>
      idx === index
        ? { ...item, dlp_duration_months: "", dlp_start_date: "", dlp_end_date: "" }
        : item
    );
    emitChange(updated);
  };

  const handleRowChange = (index, field, rawVal) => {
    if (disabled) return;
    const updated = items.map((item, idx) => {
      if (idx !== index) return item;
      if (field === "name") {
        return { ...item, name: rawVal };
      }
      if (field === "quantity") {
        if (rawVal === "") return { ...item, quantity: "" };
        return { ...item, quantity: Math.max(1, toNumber(rawVal, 1)) };
      }
      if (field === "price") {
        if (rawVal === "") return { ...item, price: "" };
        return { ...item, price: Math.max(0, toNumber(rawVal, 0)) };
      }
      if (field === "gst_percentage") {
        if (rawVal === "") return { ...item, gst_percentage: "" };
        return { ...item, gst_percentage: Math.max(0, Math.min(100, toNumber(rawVal, 0))) };
      }
      return item;
    });
    emitChange(updated);
  };

  const handleRemoveRow = (index) => {
    if (disabled) return;
    emitChange(items.filter((_, idx) => idx !== index));
  };

  const totalAmount = calculateProductItemsTotal(items);
  const gstSummary = showGst ? computeProductItemsGstSummary(items, gstType) : null;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-slate-600">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {showGst && (
            <div className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-0.5">
              <span className="text-[11px] font-semibold text-slate-500">GST Type:</span>
              <select
                disabled={disabled}
                value={gstType || "CGST_SGST"}
                onChange={(e) => onGstTypeChange?.(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer disabled:opacity-60"
              >
                {GST_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={handleAddEmptyRow}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-blue-600" />
            Add Custom Row
          </button>
        </div>
      </div>

      <CreatableSelect
        key={selectKey}
        isClearable
        isDisabled={disabled}
        options={options}
        value={null}
        onChange={handleAddCatalogOrCustom}
        placeholder="Search catalog product or type custom name and press Enter..."
        formatCreateLabel={(inputValue) => `Add "${inputValue}"`}
        styles={selectStyles}
        menuPortalTarget={typeof document !== "undefined" ? document.body : null}
        menuPosition="fixed"
      />

      {helperText && (
        <p className="text-[11px] text-slate-400">{helperText}</p>
      )}

      {items.length > 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-2 px-2.5 w-8">#</th>
                  <th className="py-2 px-2.5 min-w-[160px]">Product / Equipment</th>
                  <th className="py-2 px-2 w-20 min-w-[68px] text-right">Qty</th>
                  <th className="py-2 px-2 w-28 min-w-[105px] text-right">Unit Price (₹)</th>
                  {showGst && <th className="py-2 px-2 w-24 min-w-[88px] text-right">GST (%)</th>}
                  <th className="py-2 px-3 w-28 min-w-[96px] text-right">Total (₹)</th>
                  <th className="py-2 px-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 bg-white">
                {items.map((item, idx) => {
                  const qty = Math.max(0, toNumber(item.quantity, 1));
                  const price = Math.max(0, toNumber(item.price, 0));
                  const rowTotal = Math.round(qty * price * 100) / 100;
                  const rowGstPct =
                    !showGst || String(gstType || "").toUpperCase() === "NO_GST"
                      ? 0
                      : Math.max(0, Math.min(100, toNumber(item.gst_percentage ?? item.gst_percent, 18)));
                  const rowGstAmt = showGst ? Math.round(((rowTotal * rowGstPct) / 100) * 100) / 100 : 0;
                  const rowGrandTotal = Math.round((rowTotal + rowGstAmt) * 100) / 100;
                  const hasDlp = Boolean(
                    item.dlp_duration_months || item.dlp_start_date || item.dlp_end_date
                  );
                  return (
                    <React.Fragment key={`${item.product_id || "custom"}-${idx}`}>
                      <tr className="hover:bg-slate-50/60">
                        <td className="py-2 px-3 text-xs text-slate-400 font-medium">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            disabled={disabled}
                            value={item.name ?? ""}
                            onChange={(e) => handleRowChange(idx, "name", e.target.value)}
                            placeholder="Product name"
                            className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="1"
                            step="1"
                            disabled={disabled}
                            value={item.quantity}
                            onChange={(e) => handleRowChange(idx, "quantity", e.target.value)}
                            className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-right text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            disabled={disabled}
                            value={item.price}
                            onChange={(e) => handleRowChange(idx, "price", e.target.value)}
                            placeholder="0"
                            className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-right text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100"
                          />
                        </td>
                        {showGst && (
                          <td className="py-2 px-2 min-w-[88px]">
                            <div
                              className={`flex items-center rounded-md border border-slate-200 overflow-hidden focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 ${
                                disabled || String(gstType || "").toUpperCase() === "NO_GST"
                                  ? "bg-slate-100"
                                  : "bg-white"
                              }`}
                            >
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                disabled={disabled || String(gstType || "").toUpperCase() === "NO_GST"}
                                value={
                                  String(gstType || "").toUpperCase() === "NO_GST"
                                    ? 0
                                    : (item.gst_percentage ?? 18)
                                }
                                onChange={(e) =>
                                  handleRowChange(idx, "gst_percentage", e.target.value)
                                }
                                placeholder="18"
                                className="w-full min-w-[44px] bg-transparent px-2 py-1.5 text-right text-sm text-slate-800 focus:outline-none disabled:text-slate-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                              <span className="pr-2 pl-0.5 text-xs font-medium text-slate-400 select-none shrink-0">
                                %
                              </span>
                            </div>
                          </td>
                        )}
                        <td className="py-2 px-3 text-right text-sm font-semibold text-slate-700 whitespace-nowrap">
                          <div>
                            ₹{(showGst ? rowGrandTotal : rowTotal).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                          </div>
                          {showGst && rowGstAmt > 0 && (
                            <div className="text-[10px] font-normal text-slate-400">
                              +₹{rowGstAmt.toLocaleString("en-IN", { maximumFractionDigits: 2 })} GST
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => handleRemoveRow(idx)}
                            title="Remove product"
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                      {showDlp && (
                        <tr className="bg-emerald-50/40">
                          <td></td>
                          <td colSpan={showGst ? 6 : 5} className="px-3 pb-2.5 pt-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 shrink-0 mr-1">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                                Warranty / DLP:
                              </span>
                              <select
                                disabled={disabled}
                                value={item.dlp_duration_months || ""}
                                onChange={(e) => handleRowDlpDurationChange(idx, e.target.value)}
                                className="rounded-md border border-emerald-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                              >
                                <option value="">Custom Dates / None</option>
                                {DLP_DURATION_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] text-slate-500">Start</span>
                                <input
                                  type="date"
                                  disabled={disabled}
                                  value={item.dlp_start_date || ""}
                                  onChange={(e) => handleRowDlpStartChange(idx, e.target.value)}
                                  className="rounded-md border border-emerald-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                                />
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] text-slate-500">End</span>
                                <input
                                  type="date"
                                  disabled={disabled}
                                  value={item.dlp_end_date || ""}
                                  onChange={(e) => handleRowDlpEndChange(idx, e.target.value)}
                                  className="rounded-md border border-emerald-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                                />
                              </div>
                              {hasDlp && (
                                <button
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => handleClearRowDlp(idx)}
                                  className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 px-1.5 py-0.5 rounded hover:bg-rose-50"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-100/70 border-t border-slate-200 text-xs">
            <span className="text-slate-500 font-medium">
              {items.length} {items.length === 1 ? "product" : "products"} added
            </span>
            {showGst && gstSummary ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-right">
                <span className="text-slate-500">
                  Subtotal: <strong className="text-slate-700">₹{gstSummary.subtotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
                </span>
                {String(gstType || "").toUpperCase() === "NO_GST" ? (
                  <span className="text-slate-500">No GST (₹0)</span>
                ) : String(gstType || "").toUpperCase() === "IGST" ? (
                  <span className="text-slate-600">
                    IGST: <strong className="text-amber-700">+₹{gstSummary.igstTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
                  </span>
                ) : (
                  <span className="text-slate-600">
                    CGST: <strong className="text-amber-700">₹{gstSummary.cgstTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
                    {" + "}
                    SGST: <strong className="text-amber-700">₹{gstSummary.sgstTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
                  </span>
                )}
                <span className="font-bold text-slate-900">
                  Grand Total: ₹{gstSummary.grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                </span>
              </div>
            ) : (
              <span className="font-bold text-slate-800">
                Products Total: ₹{totalAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-3 text-xs text-slate-500 flex items-center gap-2">
          <Package className="w-4 h-4 text-slate-400 shrink-0" />
          <span>No products added yet. Use the search box above to add products and set pricing.</span>
        </div>
      )}
    </div>
  );
};

export default ProductPricingEditor;
