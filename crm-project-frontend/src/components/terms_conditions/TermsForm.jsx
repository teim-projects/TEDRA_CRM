import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";
import { RxCross2 } from "react-icons/rx";
import { MoreVertical } from "lucide-react";
import Select from "react-select";

const BASE_API = import.meta.env.VITE_BASE_API_URL ?? "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: `${BASE_API}/`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access") || localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default function TermsForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();
  const isEdit = !!id;

  const queryParams = new URLSearchParams(location.search);
  const presetCategoryId = queryParams.get('category');

  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [openCellMenu, setOpenCellMenu] = useState(null);

  useEffect(() => {
    if (!openCellMenu) return;
    const closeMenu = () => setOpenCellMenu(null);
    window.addEventListener("mousedown", closeMenu);
    window.addEventListener("scroll", closeMenu, true);
    return () => {
      window.removeEventListener("mousedown", closeMenu);
      window.removeEventListener("scroll", closeMenu, true);
    };
  }, [openCellMenu]);
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    table_data: null,
    category: presetCategoryId || "",
    is_default: false,
    is_default_amc: false,
    is_active: true,
    sort_order: 0,
  });

  // Get category name for display when preset
  const presetCategoryName = useMemo(() => {
    if (!presetCategoryId) return null;
    const category = categories.find(c => c.id === parseInt(presetCategoryId));
    return category ? category.name : null;
  }, [categories, presetCategoryId]);

  useEffect(() => {
    const fetchCategories = async () => {
      setLoadingCategories(true);
      try {
        const res = await api.get(`quotation/term-categories/?is_active=true`);
        const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
        setCategories(data);
      } catch (err) {
        console.error("Error fetching categories:", err);
      } finally {
        setLoadingCategories(false);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    if (!isEdit) return;

    const fetchTerm = async () => {
      setLoading(true);
      try {
        const res = await api.get(`quotation/terms/${id}/`);
        setFormData({
          name: res.data.name || "",
          description: res.data.description || "",
          table_data: res.data.table_data || null,
          category: res.data.category || "",
          is_default: res.data.is_default || false,
          is_default_amc: res.data.is_default_amc || false,
          is_active: res.data.is_active !== undefined ? res.data.is_active : true,
          sort_order: res.data.sort_order || 0,
        });
      } catch (err) {
        console.error("Error fetching term:", err);
        Swal.fire({ icon: "error", title: "Error", text: "Failed to load term" });
        navigate("/terms");
      } finally {
        setLoading(false);
      }
    };

    fetchTerm();
  }, [id, isEdit, navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const categoryOptions = useMemo(() => {
    return categories.map(cat => ({
      value: cat.id,
      label: cat.name,
    }));
  }, [categories]);

  const handleCategoryChange = (selected) => {
    setFormData((prev) => ({
      ...prev,
      category: selected ? selected.value : "",
    }));
  };

  const selectedCategoryOption = useMemo(() => {
    return categoryOptions.find(opt => opt.value === formData.category) || null;
  }, [categoryOptions, formData.category]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      Swal.fire({ icon: "error", title: "Validation", text: "Term name is required" });
      return;
    }
    if (!formData.category) {
      Swal.fire({ icon: "error", title: "Validation", text: "Please select a category" });
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        table_data: formData.table_data || null,
        category: parseInt(formData.category),
        is_default: formData.is_default,
        is_default_amc: formData.is_default_amc,
        is_active: formData.is_active,
        sort_order: parseInt(formData.sort_order) || 0,
      };

      if (isEdit) {
        await api.put(`quotation/terms/${id}/`, payload);
      } else {
        await api.post("quotation/terms/", payload);
      }

      Swal.fire({
        icon: "success",
        text: isEdit ? "Term updated successfully" : "Term created successfully",
        timer: 1200,
        showConfirmButton: false,
      });

      navigate("/terms");
    } catch (err) {
      console.error("Error saving term:", err);
      let errorMsg = "Failed to save term";
      if (err.response?.data) {
        const data = err.response.data;
        if (typeof data === "object") {
          const errors = Object.entries(data)
            .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(", ") : msgs}`)
            .join("\n");
          errorMsg = errors || errorMsg;
        }
      }
      Swal.fire({ icon: "error", title: "Error", text: errorMsg });
    } finally {
      setLoading(false);
    }
  };

  const isSplitCell = (cell) => cell && typeof cell === "object" && Array.isArray(cell.subRows);
  const getCellColspan = (cell) =>
    cell && typeof cell === "object" && Number(cell.colspan) > 1 ? Number(cell.colspan) : 1;
  const getCellText = (cell) => {
    if (typeof cell === "string") return cell;
    if (cell && typeof cell === "object" && typeof cell.text === "string") return cell.text;
    return "";
  };

  const updateTermTableRows = (updater) => {
    setFormData((prev) => {
      if (!prev.table_data) return prev;
      return {
        ...prev,
        table_data: {
          ...prev.table_data,
          rows: updater(prev.table_data.rows || []),
        },
      };
    });
  };

  const handleTermCellChange = (rIdx, cIdx, val) => {
    updateTermTableRows((rows) =>
      rows.map((r, ri) => {
        if (ri !== rIdx) return r;
        const copy = [...r];
        const span = getCellColspan(copy[cIdx]);
        copy[cIdx] = span > 1 ? { text: val, colspan: span } : val;
        return copy;
      })
    );
  };

  const handleTermMergeNeighbor = (rIdx, cIdx, direction) => {
    updateTermTableRows((rows) =>
      rows.map((r, ri) => {
        if (ri !== rIdx) return r;
        const copy = [...r];
        const targetIdx = direction === "left" ? cIdx - 1 : cIdx;
        const absorbIdx = targetIdx + 1;
        if (targetIdx < 0 || absorbIdx >= copy.length) return r;
        const leftCell = copy[targetIdx];
        const rightCell = copy[absorbIdx];
        const combinedSpan = getCellColspan(leftCell) + getCellColspan(rightCell);
        if (isSplitCell(leftCell)) {
          copy[targetIdx] = { ...leftCell, colspan: combinedSpan };
        } else if (isSplitCell(rightCell)) {
          copy[targetIdx] = { ...rightCell, colspan: combinedSpan };
        } else {
          const mergedText = [getCellText(leftCell).trim(), getCellText(rightCell).trim()]
            .filter(Boolean)
            .join(" ");
          copy[targetIdx] = { text: mergedText, colspan: combinedSpan };
        }
        copy.splice(absorbIdx, 1);
        return copy;
      })
    );
  };

  const handleTermUnmerge = (rIdx, cIdx) => {
    updateTermTableRows((rows) =>
      rows.map((r, ri) => {
        if (ri !== rIdx) return r;
        const copy = [...r];
        const cell = copy[cIdx];
        const span = getCellColspan(cell);
        if (span <= 1) return r;
        const firstCell = isSplitCell(cell) ? { subRows: cell.subRows } : getCellText(cell);
        copy.splice(cIdx, 1, firstCell, ...Array(span - 1).fill(""));
        return copy;
      })
    );
  };

  const handleTermSplitCell = (rIdx, cIdx) => {
    updateTermTableRows((rows) =>
      rows.map((r, ri) => {
        if (ri !== rIdx) return r;
        const copy = [...r];
        const span = getCellColspan(copy[cIdx]);
        const currentVal = getCellText(copy[cIdx]);
        copy[cIdx] = span > 1 ? { subRows: [[currentVal, ""]], colspan: span } : { subRows: [[currentVal, ""]] };
        return copy;
      })
    );
  };

  const handleTermMergeBackSplit = (rIdx, cIdx) => {
    updateTermTableRows((rows) =>
      rows.map((r, ri) => {
        if (ri !== rIdx) return r;
        const copy = [...r];
        const cell = copy[cIdx];
        if (!isSplitCell(cell)) return r;
        const flat = cell.subRows
          .map((sr) => sr.filter((x) => x && x.trim()).join(": "))
          .filter(Boolean)
          .join(" | ");
        const span = getCellColspan(cell);
        copy[cIdx] = span > 1 ? { text: flat, colspan: span } : flat;
        return copy;
      })
    );
  };

  const handleTermAddSubRow = (rIdx, cIdx) => {
    updateTermTableRows((rows) =>
      rows.map((r, ri) => {
        if (ri !== rIdx) return r;
        const copy = [...r];
        const cell = copy[cIdx];
        if (!isSplitCell(cell)) return r;
        const cols = cell.subRows[0]?.length || 2;
        copy[cIdx] = { ...cell, subRows: [...cell.subRows, Array(cols).fill("")] };
        return copy;
      })
    );
  };

  const handleTermDeleteSubRow = (rIdx, cIdx, srIdx) => {
    updateTermTableRows((rows) =>
      rows.map((r, ri) => {
        if (ri !== rIdx) return r;
        const copy = [...r];
        const cell = copy[cIdx];
        if (!isSplitCell(cell)) return r;
        if (cell.subRows.length <= 1) {
          const span = getCellColspan(cell);
          const val = cell.subRows[0]?.[0] || "";
          copy[cIdx] = span > 1 ? { text: val, colspan: span } : val;
        } else {
          copy[cIdx] = { ...cell, subRows: cell.subRows.filter((_, i) => i !== srIdx) };
        }
        return copy;
      })
    );
  };

  const handleTermAddSubCol = (rIdx, cIdx) => {
    updateTermTableRows((rows) =>
      rows.map((r, ri) => {
        if (ri !== rIdx) return r;
        const copy = [...r];
        const cell = copy[cIdx];
        if (!isSplitCell(cell)) return r;
        copy[cIdx] = { ...cell, subRows: cell.subRows.map((sr) => [...sr, ""]) };
        return copy;
      })
    );
  };

  const handleTermDeleteSubCol = (rIdx, cIdx, scIdx) => {
    updateTermTableRows((rows) =>
      rows.map((r, ri) => {
        if (ri !== rIdx) return r;
        const copy = [...r];
        const cell = copy[cIdx];
        if (!isSplitCell(cell) || (cell.subRows[0]?.length || 0) <= 1) return r;
        copy[cIdx] = { ...cell, subRows: cell.subRows.map((sr) => sr.filter((_, i) => i !== scIdx)) };
        return copy;
      })
    );
  };

  const handleTermSubCellChange = (rIdx, cIdx, srIdx, scIdx, val) => {
    updateTermTableRows((rows) =>
      rows.map((r, ri) => {
        if (ri !== rIdx) return r;
        const copy = [...r];
        const cell = copy[cIdx];
        if (!isSplitCell(cell)) return r;
        copy[cIdx] = {
          ...cell,
          subRows: cell.subRows.map((sr, i) => (i === srIdx ? sr.map((sv, j) => (j === scIdx ? val : sv)) : sr)),
        };
        return copy;
      })
    );
  };

  // ✅ Determine if category should be hidden/disabled
  const isCategoryPreset = !!presetCategoryId && !isEdit;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
      <div className={`bg-white rounded-xl shadow-xl border border-slate-100 ${formData.table_data ? "max-w-3xl" : "max-w-2xl"} w-full mx-auto my-8 relative max-h-[90vh] flex flex-col overflow-hidden transition-all`}>
        {/* Header */}
        <div className="bg-white px-6 pt-6 pb-2 flex justify-between items-start">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              {isEdit ? "Edit Term" : "Add New Term"}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {isEdit 
                ? "Update term details" 
                : isCategoryPreset 
                  ? `Adding term to: ${presetCategoryName || "Selected Category"}` 
                  : "Create a new term & condition"}
            </p>
          </div>
          <button
            onClick={() => navigate("/terms")}
            className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-50"
          >
            <RxCross2 size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 scrollbar-thin">
          <form onSubmit={handleSubmit} className="space-y-6 text-slate-800">
            <div className="space-y-4">
              {/* ✅ Category Field - Hidden/Disabled when preset */}
              {isCategoryPreset ? (
                // Show category as disabled/read-only when preset
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-600">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={presetCategoryName || "Loading..."}
                      disabled
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-600 cursor-not-allowed"
                    />
                    <span className="text-[10px] text-blue-600 font-medium bg-blue-50 px-2 py-1 rounded">
                      Auto-selected
                    </span>
                  </div>
                  <input
                    type="hidden"
                    name="category"
                    value={formData.category}
                  />
                </div>
              ) : (
                // Show category dropdown when not preset
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-600">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <Select
                    options={categoryOptions}
                    value={selectedCategoryOption}
                    onChange={handleCategoryChange}
                    placeholder={loadingCategories ? "Loading categories..." : "Select category..."}
                    isLoading={loadingCategories}
                    styles={{
                      control: (base) => ({
                        ...base,
                        minHeight: "38px",
                        borderColor: "#e2e8f0",
                        borderRadius: "0.5rem",
                        "&:hover": { borderColor: "#e2e8f0" },
                      }),
                    }}
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Term Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. 30 Days Payment Terms"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-600">Description</label>
                  <button
                    type="button"
                    onClick={() => {
                      if (formData.table_data) {
                        setFormData((prev) => ({ ...prev, table_data: null }));
                      } else {
                        setFormData((prev) => ({
                          ...prev,
                          table_data: {
                            headers: ["%", "TERMS"],
                            rows: [["50", "Advance payment along with the LOI OR purchase order."]],
                          },
                        }));
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                      formData.table_data
                        ? "bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100"
                        : "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
                    }`}
                  >
                    {formData.table_data ? "Remove Table" : "+ Add Table"}
                  </button>
                </div>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Detailed description of the term..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white"
                />
                <p className="text-[11px] text-sky-700 bg-sky-50/80 border border-sky-200/80 rounded-md px-2.5 py-1 mt-1">
                  <strong>Tip:</strong> Use <code className="bg-white px-1 rounded border border-sky-200 font-bold">[h] text</code> for heading, <code className="bg-white px-1 rounded border border-sky-200 font-bold">**bold**</code> for bold, <code className="bg-white px-1 rounded border border-sky-200 font-bold">[br]</code> for line break, <code className="bg-white px-1 rounded border border-sky-200 font-bold">[bullet]</code> or <code className="bg-white px-1 rounded border border-sky-200 font-bold">- </code> at line start for bullets, and <code className="bg-white px-1 rounded border border-sky-200 font-bold">[tick]</code> for &#10003;.
                </p>
              </div>

              {formData.table_data && (
                <div className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Term Table</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            table_data: {
                              headers: [...prev.table_data.headers, `Column ${prev.table_data.headers.length + 1}`],
                              rows: prev.table_data.rows.map((r) => [...r, ""]),
                            },
                          }))
                        }
                        className="px-2 py-1 bg-white border border-slate-200 hover:border-sky-400 text-[11px] font-semibold text-sky-700 rounded-lg cursor-pointer"
                      >
                        + Add Column
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            table_data: {
                              ...prev.table_data,
                              rows: [...prev.table_data.rows, Array(prev.table_data.headers.length).fill("")],
                            },
                          }))
                        }
                        className="px-2 py-1 bg-white border border-slate-200 hover:border-emerald-400 text-[11px] font-semibold text-emerald-700 rounded-lg cursor-pointer"
                      >
                        + Add Row
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto border border-slate-800 rounded-lg bg-white">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="bg-[#0070c0] text-white">
                          {(formData.table_data.headers || []).map((h, cIdx) => (
                            <th key={cIdx} className="p-2 border border-slate-800">
                              <div className="flex items-center justify-between gap-1">
                                <input
                                  type="text"
                                  value={h}
                                  onChange={(e) => {
                                    const headers = [...formData.table_data.headers];
                                    headers[cIdx] = e.target.value;
                                    setFormData((prev) => ({
                                      ...prev,
                                      table_data: { ...prev.table_data, headers },
                                    }));
                                  }}
                                  className="bg-transparent text-white font-bold text-xs w-full focus:outline-hidden"
                                />
                                {formData.table_data.headers.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const headers = formData.table_data.headers.filter((_, i) => i !== cIdx);
                                      const rows = formData.table_data.rows.map((r) => r.filter((_, i) => i !== cIdx));
                                      setFormData((prev) => ({
                                        ...prev,
                                        table_data: { headers, rows },
                                      }));
                                    }}
                                    className="text-sky-100 hover:text-white cursor-pointer"
                                  >
                                    &times;
                                  </button>
                                )}
                              </div>
                            </th>
                          ))}
                          <th className="w-7 p-1 border border-slate-800"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {(formData.table_data.rows || []).map((row, rIdx) => (
                          <tr key={rIdx} className={rIdx % 2 === 0 ? "bg-[#d9e2f3]" : "bg-[#b4c6e7]"}>
                            {row.map((cell, cIdx) => {
                              const cellSpan = getCellColspan(cell);
                              const cellTextVal = getCellText(cell);
                              const cellKey = `term-${rIdx}-${cIdx}`;
                              const isMenuOpen = openCellMenu?.key === cellKey;
                              return (
                                <td key={cIdx} colSpan={cellSpan} className={`border border-slate-800 align-middle ${isSplitCell(cell) ? "p-0" : "p-1"}`}>
                                  {isSplitCell(cell) ? (
                                    <div>
                                      <table className="w-full border-collapse">
                                        <tbody>
                                          {cell.subRows.map((sr, srIdx) => (
                                            <tr key={srIdx} className="border-b border-slate-800 last:border-b-0">
                                              {sr.map((sv, scIdx) => (
                                                <td key={scIdx} className="p-1 border-r border-slate-800 last:border-r-0">
                                                  <div className="flex items-center gap-0.5">
                                                    <input
                                                      type="text"
                                                      value={sv}
                                                      onChange={(e) => handleTermSubCellChange(rIdx, cIdx, srIdx, scIdx, e.target.value)}
                                                      placeholder="..."
                                                      className="w-full px-1.5 py-0.5 text-xs text-slate-900 bg-transparent focus:bg-white rounded focus:outline-hidden"
                                                    />
                                                    {srIdx === 0 && sr.length > 1 && (
                                                      <button
                                                        type="button"
                                                        onClick={() => handleTermDeleteSubCol(rIdx, cIdx, scIdx)}
                                                        className="text-slate-500 hover:text-rose-600 px-0.5 text-[11px] cursor-pointer shrink-0"
                                                      >
                                                        &times;
                                                      </button>
                                                    )}
                                                  </div>
                                                </td>
                                              ))}
                                              <td className="w-6 p-0.5 text-center border-l border-slate-800">
                                                <button
                                                  type="button"
                                                  onClick={() => handleTermDeleteSubRow(rIdx, cIdx, srIdx)}
                                                  className="text-slate-500 hover:text-rose-600 text-xs cursor-pointer"
                                                >
                                                  &times;
                                                </button>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                      <div className="flex items-center justify-end gap-1.5 px-1.5 py-1 bg-white/60 border-t border-slate-800 text-[10px]">
                                        <button
                                          type="button"
                                          onClick={() => handleTermAddSubCol(rIdx, cIdx)}
                                          className="px-1.5 py-0.5 bg-white border border-slate-300 hover:border-sky-500 text-sky-700 font-semibold rounded cursor-pointer"
                                        >
                                          + Sub-Col
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleTermAddSubRow(rIdx, cIdx)}
                                          className="px-1.5 py-0.5 bg-white border border-slate-300 hover:border-emerald-500 text-emerald-700 font-semibold rounded cursor-pointer"
                                        >
                                          + Sub-Row
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleTermMergeBackSplit(rIdx, cIdx)}
                                          className="px-1.5 py-0.5 bg-white border border-slate-300 hover:border-rose-400 text-slate-600 hover:text-rose-600 font-medium rounded cursor-pointer"
                                        >
                                          Merge
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1 group">
                                      <input
                                        type="text"
                                        value={cellTextVal}
                                        onChange={(e) => handleTermCellChange(rIdx, cIdx, e.target.value)}
                                        placeholder="..."
                                        className="flex-1 min-w-0 w-full px-2 py-1 text-xs text-slate-900 bg-transparent focus:bg-white rounded focus:outline-hidden"
                                      />
                                      <div className="relative shrink-0" onMouseDown={(e) => e.stopPropagation()}>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (isMenuOpen) {
                                              setOpenCellMenu(null);
                                              return;
                                            }
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            setOpenCellMenu({
                                              key: cellKey,
                                              top: rect.bottom + 4,
                                              right: Math.max(8, window.innerWidth - rect.right),
                                            });
                                          }}
                                          className={`p-1 rounded cursor-pointer transition-colors ${
                                            isMenuOpen
                                              ? "bg-sky-600 text-white"
                                              : "text-slate-500 hover:text-slate-900 hover:bg-white/80 opacity-60 group-hover:opacity-100"
                                          }`}
                                          title="Cell options (Merge, Split, Tick)"
                                        >
                                          <MoreVertical className="w-3.5 h-3.5" />
                                        </button>
                                        {isMenuOpen && (
                                          <div
                                            style={{
                                              position: "fixed",
                                              top: `${openCellMenu.top}px`,
                                              right: `${openCellMenu.right}px`,
                                            }}
                                            className="w-44 bg-white border border-slate-200 rounded-lg shadow-xl py-1 z-[9999] text-xs text-slate-700"
                                          >
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const cur = cellTextVal.trim();
                                                const nextVal = cur === "✓" ? "" : cur ? `${cur} ✓` : "✓";
                                                handleTermCellChange(rIdx, cIdx, nextVal);
                                                setOpenCellMenu(null);
                                              }}
                                              className="w-full px-3 py-1.5 text-left hover:bg-emerald-50 hover:text-emerald-700 flex items-center gap-2 cursor-pointer font-medium"
                                            >
                                              <span className="text-emerald-600 font-bold">&#10003;</span>
                                              <span>{cellTextVal.trim() === "✓" ? "Remove Tick" : "Add Tick (✓)"}</span>
                                            </button>
                                            {cIdx > 0 && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  handleTermMergeNeighbor(rIdx, cIdx, "left");
                                                  setOpenCellMenu(null);
                                                }}
                                                className="w-full px-3 py-1.5 text-left hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2 cursor-pointer font-medium"
                                              >
                                                <span className="text-indigo-600 font-bold">&larr;</span>
                                                <span>Merge Left</span>
                                              </button>
                                            )}
                                            {cIdx < row.length - 1 && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  handleTermMergeNeighbor(rIdx, cIdx, "right");
                                                  setOpenCellMenu(null);
                                                }}
                                                className="w-full px-3 py-1.5 text-left hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2 cursor-pointer font-medium"
                                              >
                                                <span className="text-indigo-600 font-bold">&rarr;</span>
                                                <span>Merge Right</span>
                                              </button>
                                            )}
                                            {cellSpan > 1 && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  handleTermUnmerge(rIdx, cIdx);
                                                  setOpenCellMenu(null);
                                                }}
                                                className="w-full px-3 py-1.5 text-left hover:bg-amber-50 hover:text-amber-800 flex items-center gap-2 cursor-pointer font-medium"
                                              >
                                                <span className="text-amber-600 font-bold">&harr;</span>
                                                <span>Unmerge Columns</span>
                                              </button>
                                            )}
                                            <div className="my-1 border-t border-slate-100" />
                                            <button
                                              type="button"
                                              onClick={() => {
                                                handleTermSplitCell(rIdx, cIdx);
                                                setOpenCellMenu(null);
                                              }}
                                              className="w-full px-3 py-1.5 text-left hover:bg-sky-50 hover:text-sky-700 flex items-center gap-2 cursor-pointer font-medium"
                                            >
                                              <span className="text-sky-600 font-bold">+</span>
                                              <span>Split into Sub-Cells</span>
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </td>
                              );
                            })}
                            <td className="p-1 text-center border border-slate-800">
                              <button
                                type="button"
                                onClick={() => {
                                  const rows = formData.table_data.rows.filter((_, ri) => ri !== rIdx);
                                  setFormData((prev) => ({
                                    ...prev,
                                    table_data: { ...prev.table_data, rows },
                                  }));
                                }}
                                className="text-slate-600 hover:text-rose-600 cursor-pointer font-bold"
                              >
                                &times;
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-600">Sort Order</label>
                  <input
                    type="number"
                    name="sort_order"
                    value={formData.sort_order}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white"
                    min="0"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-600">Default Term</label>
                  <div className="flex flex-wrap items-center gap-4 mt-1">
                    <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        name="is_default"
                        checked={formData.is_default}
                        onChange={handleChange}
                        className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                      />
                      Auto-select in quotations
                    </label>
                    <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        name="is_default_amc"
                        checked={formData.is_default_amc}
                        onChange={handleChange}
                        className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                      />
                      Auto-select in AMC contract
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleChange}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                  />
                  Active
                </label>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 mt-4">
              <button
                type="button"
                onClick={() => navigate("/terms")}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-colors shadow-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-sm shadow-blue-500/10"
              >
                {loading ? "Saving..." : isEdit ? "Update Term" : "Create Term"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}