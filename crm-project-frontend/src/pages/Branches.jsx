import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Swal from "sweetalert2";
import {
  MdAdd,
  MdDelete,
  MdDownload,
  MdEdit,
  MdFilterList,
  MdRefresh,
  MdZoomIn,
} from "react-icons/md";
import { Building2, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import Base from "../components/Base";
import TableView from "../components/TableView";
import AdvancedTableFilter from "../components/AdvancedTableFilter";
import RecordViewer from "../components/RecordViewer";
import AddBranchForm from "../components/accounts/AddBranchForm";
import { useUserRole } from "../hooks/useAuth";
import { exportToExcel, formatExcelDate } from "../utils/excelExport";
import { getBaseApiUrl } from "../utils/apiConfig";

export default function Branches() {
  const BASE_API = getBaseApiUrl();
  const API_URL = `${BASE_API}/api/branch/`;

  const { hasPermission } = useUserRole(BASE_API);
  const canCreate = hasPermission("branches", "create");
  const canEdit = hasPermission("branches", "edit");
  const canDelete = hasPermission("branches", "delete");

  const token = useMemo(
    () =>
      localStorage.getItem("access") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("token") ||
      localStorage.getItem("authToken") ||
      "",
    []
  );

  const [allRows, setAllRows] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);

  const [viewOpen, setViewOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState(null);

  const fetchBranches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!token) throw new Error("No bearer token found.");
      const res = await fetch(`${API_URL}?limit=1000`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`${res.status} ${res.statusText}${body ? ` — ${body}` : ""}`);
      }
      const data = await res.json();
      const list = Array.isArray(data.results) ? data.results : Array.isArray(data) ? data : [];
      const normalized = list.map((b) => ({
        ...b,
        location_display: [b.city, b.state].filter(Boolean).join(", ") || "-",
        status_text: b.is_active !== false ? "Active" : "Inactive",
      }));
      setAllRows(normalized);
      setFilteredData(normalized);
    } catch (err) {
      setError(err.message || "Failed to load branches.");
      setAllRows([]);
      setFilteredData([]);
    } finally {
      setLoading(false);
    }
  }, [API_URL, token]);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(1);
  }, [currentPage, totalPages]);

  const stats = useMemo(() => {
    const total = allRows.length;
    const active = allRows.filter((b) => b.is_active !== false).length;
    const headOffice = allRows.filter((b) => Boolean(b.is_head_office)).length;
    const cities = new Set(allRows.map((b) => (b.city || "").trim().toLowerCase()).filter(Boolean)).size;
    return { total, active, headOffice, cities };
  }, [allRows]);

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      icon: "warning",
      title: `Delete ${row.name}?`,
      text: "This will permanently remove the branch record.",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      confirmButtonText: "Yes, Delete",
    });
    if (!result.isConfirmed) return;

    try {
      const res = await fetch(`${API_URL}${row.id}/`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error("Failed to delete branch.");
      Swal.fire({
        icon: "success",
        title: "Branch Deleted",
        timer: 1400,
        showConfirmButton: false,
      });
      fetchBranches();
    } catch (err) {
      Swal.fire({ icon: "error", title: "Delete Failed", text: err.message });
    }
  };

  const handleExportExcel = () => {
    if (filteredData.length === 0) {
      Swal.fire({ icon: "info", title: "No Data", text: "No branches available to export." });
      return;
    }
    const formatted = filteredData.map((r, idx) => ({
      "Sr. No.": idx + 1,
      "Branch Code": r.branch_code || "-",
      "Branch Name": r.name || "-",
      "Head Office": r.is_head_office ? "Yes" : "No",
      "Status": r.is_active !== false ? "Active" : "Inactive",
      "Primary Email": r.email || "-",
      "Primary Contact": r.primary_contact || "-",
      "Address": r.address || "-",
      "City": r.city || "-",
      "State": r.state || "-",
      "Pincode": r.pincode || "-",
      "State Code": r.state_code || "-",
      "GST Number": r.gst_no || "-",
      "Company PAN": r.company_pan || "-",
      "MSME Number": r.msme_number || "-",
      "Created On": r.created_at ? formatExcelDate(r.created_at) : "-",
    }));
    exportToExcel({ data: formatted, fileName: "Branches_List", sheetName: "Branches" });
  };

  const columns = [
    {
      key: "sr",
      label: "Sr.No",
      render: (_, i) => (
        <span className="text-slate-600 font-medium text-xs whitespace-nowrap block">
          {(currentPage - 1) * itemsPerPage + i + 1}
        </span>
      ),
      className: "w-12 whitespace-nowrap",
    },
    {
      key: "branch_code",
      label: "Code",
      render: (r) => (
        <span className="text-sky-700 font-mono font-semibold text-xs whitespace-nowrap block">
          {r.branch_code || "-"}
        </span>
      ),
      className: "whitespace-nowrap",
    },
    {
      key: "name",
      label: "Branch Name",
      render: (r) => (
        <div className="flex items-center justify-center gap-1.5 max-w-[180px] mx-auto" title={r.name || ""}>
          <span className="text-slate-900 font-semibold text-xs tracking-tight truncate">
            {r.name || "-"}
          </span>
          {r.is_head_office && (
            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
              HO
            </span>
          )}
        </div>
      ),
      className: "min-w-[140px] max-w-[190px]",
    },
    {
      key: "primary_contact",
      label: "Contact",
      render: (r) => (
        <span className="text-slate-700 text-xs font-medium whitespace-nowrap block">
          {r.primary_contact || "-"}
        </span>
      ),
      className: "whitespace-nowrap",
    },
    {
      key: "email",
      label: "Mail ID",
      render: (r) => (
        <div className="flex items-center justify-center gap-1.5 max-w-[200px] mx-auto" title={r.mail_sender_email || r.email || ""}>
          <span className="text-slate-600 text-xs truncate">
            {r.mail_sender_email || r.email || "-"}
          </span>
          {r.has_mail_config && (
            <span
              className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0"
              title="SMTP App Password Configured"
            >
              SMTP
            </span>
          )}
        </div>
      ),
      className: "min-w-[150px] max-w-[210px]",
    },
    {
      key: "city",
      label: "City",
      render: (r) => (
        <span className="text-slate-700 text-xs block max-w-[120px] truncate mx-auto" title={r.city || ""}>
          {r.city || "-"}
        </span>
      ),
      className: "min-w-[90px] max-w-[130px]",
    },
    {
      key: "state",
      label: "State",
      render: (r) => (
        <span
          className="text-slate-700 text-xs block max-w-[130px] truncate mx-auto"
          title={r.state ? `${r.state}${r.state_code ? ` (${r.state_code})` : ""}` : ""}
        >
          {r.state ? `${r.state}${r.state_code ? ` (${r.state_code})` : ""}` : "-"}
        </span>
      ),
      className: "min-w-[110px] max-w-[140px]",
    },
    {
      key: "gst_no",
      label: "GST No",
      render: (r) => (
        <span className="text-slate-700 text-xs font-mono whitespace-nowrap block">
          {r.gst_no || "-"}
        </span>
      ),
      className: "whitespace-nowrap",
    },
    {
      key: "status_text",
      label: "Status",
      render: (r) => (
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider whitespace-nowrap inline-block ${
            r.is_active !== false
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {r.status_text}
        </span>
      ),
      className: "whitespace-nowrap",
    },
  ];

  const actionsRenderer = useCallback(
    (row) => (
      <div className="flex items-center justify-center gap-1 whitespace-nowrap">
        <button
          onClick={() => {
            setSelectedBranch(row);
            setViewOpen(true);
          }}
          className="p-1 bg-slate-100 hover:bg-purple-100 text-slate-600 hover:text-purple-700 rounded transition-all duration-150 text-sm shadow-sm cursor-pointer"
          title="View Branch Details"
        >
          <MdZoomIn />
        </button>

        {canEdit && (
          <button
            onClick={() => {
              setEditingBranch(row);
              setShowForm(true);
            }}
            className="p-1 bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-blue-700 rounded transition-all duration-150 text-sm shadow-sm cursor-pointer"
            title="Edit Branch"
          >
            <MdEdit />
          </button>
        )}

        {canDelete && (
          <button
            onClick={() => handleDelete(row)}
            className="p-1 bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 rounded transition-all duration-150 text-sm shadow-sm cursor-pointer"
            title="Delete Branch"
          >
            <MdDelete />
          </button>
        )}
      </div>
    ),
    [canEdit, canDelete]
  );

  return (
    <Base title="">
      <div className="w-full space-y-4 font-sans antialiased text-slate-800 pt-1 sm:pt-2 px-1">
        {/* Header (matching Lead.jsx layout) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 pt-1">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="w-1.5 h-9 sm:h-10 bg-sky-600 rounded-full block shrink-0"></span>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 leading-tight">
                Branch Management
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {loading
                  ? "Synchronizing branch records..."
                  : `Total ${filteredData.length} branch${filteredData.length !== 1 ? "es" : ""} · ${stats.active} active`}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
            <div className="grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-2.5 w-full sm:w-auto">
              <button
                onClick={fetchBranches}
                className="col-span-1 w-full sm:w-auto px-2 sm:px-3.5 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                title="Refresh Branches"
              >
                <MdRefresh className={`text-slate-400 shrink-0 text-sm ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>

              <button
                onClick={() => setIsFilterOpen(true)}
                className="col-span-1 w-full sm:w-auto px-2 sm:px-4 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MdFilterList className="text-slate-400 shrink-0 text-sm" />
                <span>Filter</span>
              </button>

              <button
                onClick={handleExportExcel}
                className="col-span-1 w-full sm:w-auto px-2 sm:px-3.5 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 hover:text-emerald-700 hover:border-emerald-200 transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                title="Export Branches to Excel"
              >
                <MdDownload className="text-emerald-600 text-sm shrink-0" />
                <span>Export</span>
              </button>
            </div>

            {canCreate && (
              <button
                onClick={() => {
                  setEditingBranch(null);
                  setShowForm(true);
                }}
                className="w-full sm:w-auto px-3.5 sm:px-4 py-2 sm:py-1.5 bg-sky-600 text-white text-xs font-semibold rounded-lg hover:bg-sky-700 transition-colors shadow-2xs shadow-sky-500/10 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <MdAdd size={16} />
                <span>Add Branch</span>
              </button>
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex items-center justify-between shadow-2xs">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Branches</p>
              <p className="text-xl font-bold text-slate-900 mt-0.5">{stats.total}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex items-center justify-between shadow-2xs">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Active</p>
              <p className="text-xl font-bold text-emerald-600 mt-0.5">{stats.active}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex items-center justify-between shadow-2xs">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Head Offices</p>
              <p className="text-xl font-bold text-amber-600 mt-0.5">{stats.headOffice}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex items-center justify-between shadow-2xs">
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Cities</p>
              <p className="text-xl font-bold text-slate-900 mt-0.5">{stats.cities}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Reusable TableView */}
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <TableView
            columns={columns}
            rows={paginatedRows}
            loading={loading}
            error={error}
            page={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            pageSize={itemsPerPage}
            actions={actionsRenderer}
            emptyMessage="No branches added yet. Click '+ Add Branch' to create your first branch."
          />
        </div>
      </div>

      {/* Filter Drawer (matching Lead.jsx portal slide drawer) */}
      {typeof document !== "undefined" &&
        createPortal(
          <>
            {isFilterOpen && (
              <div
                className="fixed inset-0 w-screen h-screen bg-black/40 z-[9999]"
                onClick={() => setIsFilterOpen(false)}
              />
            )}

            <div
              className={`fixed top-0 right-0 h-screen w-full max-w-[380px] sm:w-[380px] bg-white shadow-2xl z-[10000] flex flex-col transition-transform duration-300 ease-in-out ${
                isFilterOpen ? "translate-x-0" : "translate-x-full"
              }`}
            >
              <div className="flex items-center justify-between p-5 border-b border-slate-200 flex-shrink-0">
                <h3 className="text-lg font-bold text-slate-900">Filters</h3>
                <button
                  onClick={() => setIsFilterOpen(false)}
                  className="text-slate-400 hover:text-slate-600 text-2xl font-bold p-1 cursor-pointer"
                >
                  ×
                </button>
              </div>
              <div className="p-5 overflow-y-auto flex-1">
                <AdvancedTableFilter
                  data={allRows}
                  onFilter={setFilteredData}
                  setItemsPerPage={setItemsPerPage}
                  columns={columns}
                />
              </div>
            </div>
          </>,
          document.body
        )}

      {/* Record Viewer */}
      <RecordViewer
        isOpen={viewOpen}
        onClose={() => {
          setViewOpen(false);
          setSelectedBranch(null);
        }}
        record={selectedBranch}
        title="Branch Details"
      />

      {/* Add / Edit Modal */}
      <AddBranchForm
        open={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingBranch(null);
        }}
        onSuccess={fetchBranches}
        branch={editingBranch}
        baseApi={BASE_API}
      />
    </Base>
  );
}
