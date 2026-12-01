import React from "react";

export const EMPTY_MODEL_DETAILS = {
  model: "",
  width: "",
  length: "",
  height: "",
  pit_depth: "",
  types_of_car: "",
  weight: "",
  remark: "",
};

export const MODEL_DETAIL_FIELDS = [
  { key: "model", label: "Model", placeholder: "e.g. Two-Post Stacker" },
  { key: "width", label: "Width (mm)", placeholder: "e.g. 2400" },
  { key: "length", label: "Length (mm)", placeholder: "e.g. 5200" },
  { key: "height", label: "Height (mm)", placeholder: "e.g. 3600" },
  { key: "pit_depth", label: "Pit Depth (mm)", placeholder: "e.g. 0 or 1800" },
  { key: "types_of_car", label: "Types of CAR", placeholder: "e.g. Sedan / SUV" },
  { key: "weight", label: "Weight", placeholder: "e.g. 2000 kg" },
  { key: "remark", label: "Remark", placeholder: "Model remark..." },
];

/**
 * Extracts normalized Model Details string values from a site/lead/customer object.
 */
export function pickModelDetails(source = {}) {
  const out = {};
  for (const { key } of MODEL_DETAIL_FIELDS) {
    const val = source && source[key] !== undefined && source[key] !== null ? String(source[key]) : "";
    out[key] = val;
  }
  return out;
}

/**
 * Builds trimmed Model Details payload entries for API requests.
 */
export function buildModelDetailsPayload(source = {}) {
  const out = {};
  for (const { key } of MODEL_DETAIL_FIELDS) {
    const val = source && source[key] !== undefined && source[key] !== null ? String(source[key]).trim() : "";
    out[key] = val;
  }
  return out;
}

/**
 * Reusable "Model Details (System Data in mm)" input block for Site/Company forms.
 */
export function ModelDetailsFields({
  values = {},
  onChange,
  compact = false,
  className = "",
}) {
  return (
    <div className={`pt-3 border-t border-slate-200 ${className}`}>
      <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
        Model Details{" "}
        <span className="text-blue-600 font-semibold normal-case">
          (System Data in mm)
        </span>
      </h5>
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          compact ? "md:grid-cols-4 gap-2.5" : "md:grid-cols-4 gap-3"
        }`}
      >
        {MODEL_DETAIL_FIELDS.map(({ key, label, placeholder }) => (
          <div key={key} className="space-y-1">
            <label className="block text-xs font-semibold text-slate-600">
              {label}
            </label>
            <input
              type="text"
              name={key}
              value={values[key] ?? ""}
              onChange={(e) => onChange(key, e.target.value)}
              placeholder={placeholder}
              className={`w-full px-3 ${
                compact ? "py-1.5 text-xs" : "py-2 text-sm"
              } border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Compact read-only Model Details display for Site cards and summaries.
 */
export function ModelDetailsSummary({ data, variant = "card" }) {
  if (!data) return null;
  const hasAny = MODEL_DETAIL_FIELDS.some(
    ({ key }) => data[key] !== undefined && data[key] !== null && String(data[key]).trim() !== ""
  );
  if (!hasAny) return null;

  if (variant === "table") {
    const dims = [
      data.width ? `W:${data.width}` : null,
      data.length ? `L:${data.length}` : null,
      data.height ? `H:${data.height}` : null,
      data.pit_depth ? `Pit:${data.pit_depth}` : null,
    ].filter(Boolean);

    return (
      <div className="text-[11px] text-slate-700 space-y-0.5 text-left max-w-[230px] whitespace-normal">
        {data.model && <div className="font-semibold text-slate-900">{data.model}</div>}
        {dims.length > 0 && <div className="text-[10px] text-slate-500 font-mono">{dims.join(" · ")} mm</div>}
        {(data.types_of_car || data.weight) && (
          <div className="text-[10px] text-slate-600">
            {[data.types_of_car, data.weight].filter(Boolean).join(" · ")}
          </div>
        )}
        {data.remark && (
          <div className="text-[10px] text-slate-400 truncate" title={data.remark}>
            {data.remark}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="pt-1.5 mt-1 border-t border-slate-100 space-y-1">
      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
        Model Details (mm)
      </span>
      <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] text-slate-600">
        {data.model && (
          <div className="col-span-2 truncate">
            <span className="text-slate-400">Model:</span>{" "}
            <strong className="text-slate-800">{data.model}</strong>
          </div>
        )}
        {data.width && (
          <div className="truncate">
            <span className="text-slate-400">Width:</span> {data.width}
          </div>
        )}
        {data.length && (
          <div className="truncate">
            <span className="text-slate-400">Length:</span> {data.length}
          </div>
        )}
        {data.height && (
          <div className="truncate">
            <span className="text-slate-400">Height:</span> {data.height}
          </div>
        )}
        {data.pit_depth && (
          <div className="truncate">
            <span className="text-slate-400">Pit Depth:</span> {data.pit_depth}
          </div>
        )}
        {data.types_of_car && (
          <div className="truncate">
            <span className="text-slate-400">CAR:</span> {data.types_of_car}
          </div>
        )}
        {data.weight && (
          <div className="truncate">
            <span className="text-slate-400">Weight:</span> {data.weight}
          </div>
        )}
        {data.remark && (
          <div className="col-span-2 truncate" title={data.remark}>
            <span className="text-slate-400">Remark:</span> {data.remark}
          </div>
        )}
      </div>
    </div>
  );
}
