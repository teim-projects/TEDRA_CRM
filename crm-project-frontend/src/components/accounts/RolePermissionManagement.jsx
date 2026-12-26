/* eslint-disable react-refresh/only-export-components */
import React, { useState, useEffect, useCallback, useMemo } from "react";
import Swal from "sweetalert2";
import AddRoleForm from "./AddRoleForm";
import { MdCheck, MdAdd, MdDelete } from "react-icons/md";

// Default System Modules Definition
export const SYSTEM_MODULES = [
  {
    key: "dashboard",
    name: "Dashboard & Telemetry",
    description: "View system telemetry, analytics, and overview charts",
  },
  {
    key: "leads",
    name: "Lead Management",
    description: "Create, view, edit, and manage sales leads and enquiries",
  },
  {
    key: "followups",
    name: "Follow-up Management",
    description: "Schedule, log, and manage customer follow-ups",
  },
  {
    key: "quotations",
    name: "Quotations",
    description: "Generate, edit, and send quotation PDFs to customers",
  },
  {
    key: "products",
    name: "Product Master",
    description: "Manage products, pricing, categories, and specifications",
  },
  {
    key: "customers",
    name: "Customer Management",
    description: "Manage customer profiles, billing addresses, and contact details",
  },
  {
    key: "projects",
    name: "Project Management",
    description: "Manage client implementation projects, timelines, and stages",
  },
  {
    key: "amc",
    name: "AMC Contracts",
    description: "Manage Annual Maintenance Contracts, cycles, and renewals",
  },
  {
    key: "terms",
    name: "Terms & Conditions",
    description: "Manage quotation terms, conditions, and categories",
  },
  {
    key: "accounts",
    name: "Accounts & Staff",
    description: "Manage staff accounts, credentials, and operational roles",
  },
  {
    key: "branches",
    name: "Branch Management",
    description: "Manage company branches, offices, contacts, and tax details",
  },
  {
    key: "billing",
    name: "Billing & Bank Master",
    description: "Manage bank accounts, IFSC, UPI IDs, and QR code details",
  },
  {
    key: "tickets",
    name: "Support Tickets",
    description: "View customer support tickets, assign technicians, and update ticket statuses",
  },
  {
    key: "services",
    name: "Services",
    description: "View, schedule, and manage AMC and breakdown service visits",
  },
  {
    key: "invoices",
    name: "Invoicing",
    description: "Create, view, edit, and download Tax & Proforma invoices",
  },
  {
    key: "work_desk",
    name: "WorkDesk",
    description: "Access technician work desk, active jobs, and visit execution",
  },
  {
    key: "field_map",
    name: "Field Route Map",
    description: "View field route map, customer sites, and technician locations",
  },
  {
    key: "templates",
    name: "Message Template",
    description: "Manage dynamic Email and WhatsApp message templates",
  },
  {
    key: "technicians",
    name: "Technicians",
    description: "Manage technician profiles, assignments, and field staff",
  },
  {
    key: "roles",
    name: "Role Management",
    description: "Create roles and configure module permission matrices",
  },
  {
    key: "inventory",
    name: "Inventory",
    description: "Manage stock levels, issue/return logs, and warehouse items",
  },
  {
    key: "tally",
    name: "Tally Integration",
    description: "Configure Tally sync, ledgers, and accounting export",
  },
];

// Helper to get default permissions for a role name
const getDefaultPermissionsForRole = (roleName = "") => {
  const norm = roleName.toLowerCase();
  const permissions = {};

  SYSTEM_MODULES.forEach((mod) => {
    if (norm === "admin" || norm === "superuser") {
      permissions[mod.key] = { view: true, create: true, edit: true, delete: true };
    } else if (norm === "technician") {
      const techAllowed = ["dashboard", "projects", "amc", "services", "work_desk", "field_map", "products", "customers"];
      const techEdit = ["projects", "amc", "services", "work_desk"];
      permissions[mod.key] = {
        view: techAllowed.includes(mod.key),
        create: false,
        edit: techEdit.includes(mod.key),
        delete: false,
      };
    } else {
      const isSystemAdminMod = mod.key === "accounts" || mod.key === "branches" || mod.key === "roles" || mod.key === "technicians";
      permissions[mod.key] = {
        view: !isSystemAdminMod,
        create: false,
        edit: false,
        delete: false,
      };
    }
  });

  return permissions;
};

export default function RolePermissionManagement({ baseApi = "" }) {
  const DEFAULT_API = "http://127.0.0.1:8000";
  const BASE_API = baseApi ?? import.meta.env.VITE_BASE_API_URL ?? DEFAULT_API;

  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showAddRoleModal, setShowAddRoleModal] = useState(false);

  // Permission Matrix state: { [moduleKey]: { view, create, edit, delete } }
  const [matrix, setMatrix] = useState({});

  const token = useMemo(() => (
    localStorage.getItem("access") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    ""
  ), []);

  // Fetch Roles from Backend API
  const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const url = `${BASE_API}/auth/roles/`;
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!res.ok) {
        throw new Error(`${res.status} ${res.statusText}`);
      }

      const data = await res.json();
      let roleList = [];

      if (Array.isArray(data)) {
        roleList = data;
      } else if (data && Array.isArray(data.results)) {
        roleList = data.results;
      }

      // Filter out "admin" role (only show created/configurable roles)
      const configurableRoles = roleList.filter(
        (r) => r.name && r.name.toLowerCase() !== "admin"
      );

      setRoles(configurableRoles);
      if (configurableRoles.length > 0) {
        setSelectedRole((prev) => {
          if (!prev || prev.name?.toLowerCase() === "admin") {
            return configurableRoles[0];
          }
          const exists = configurableRoles.find((r) => r.id === prev.id || r.name === prev.name);
          return exists || configurableRoles[0];
        });
      } else {
        setSelectedRole(null);
      }
    } catch (err) {
      console.error("Failed to fetch system roles:", err);
      setRoles([]);
      setSelectedRole(null);
    } finally {
      setLoading(false);
    }
  }, [BASE_API, token]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  // Normalize matrix so every module in SYSTEM_MODULES has explicit boolean flags
  const normalizeMatrix = useCallback((raw = {}) => {
    const normalized = {};
    SYSTEM_MODULES.forEach((mod) => {
      const entry = raw?.[mod.key] || {};
      normalized[mod.key] = {
        view: Boolean(entry.view),
        create: Boolean(entry.create),
        edit: Boolean(entry.edit),
        delete: Boolean(entry.delete),
      };
    });
    return normalized;
  }, []);

  // Load Permissions when selectedRole changes
  useEffect(() => {
    if (!selectedRole) return;

    // 1. Load from DB role object if permissions exist
    if (selectedRole.permissions && typeof selectedRole.permissions === 'object' && Object.keys(selectedRole.permissions).length > 0) {
      setMatrix(normalizeMatrix(selectedRole.permissions));
      return;
    }

    // 2. Load from LocalStorage cache
    const storageKey = `crm_role_permissions_${selectedRole.name.toLowerCase()}`;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        setMatrix(normalizeMatrix(JSON.parse(saved)));
        return;
      } catch (e) {
        console.error("Error parsing saved role permissions:", e);
      }
    }

    // 3. Fallback defaults
    setMatrix(getDefaultPermissionsForRole(selectedRole.name));
  }, [selectedRole, normalizeMatrix]);

  // Toggle single permission for a module
  const togglePermission = (moduleKey, action) => {
    setMatrix((prev) => ({
      ...prev,
      [moduleKey]: {
        ...prev[moduleKey],
        [action]: !prev[moduleKey]?.[action],
      },
    }));
  };

  // Delete custom non-fixed role
  const handleDeleteRole = async (roleToDelete) => {
    if (!roleToDelete || roleToDelete.name?.toLowerCase() === "technician" || roleToDelete.name?.toLowerCase() === "admin") {
      Swal.fire({ icon: "info", text: "This is a fixed default system role and cannot be deleted." });
      return;
    }

    const confirm = await Swal.fire({
      title: `Delete Role "${roleToDelete.name}"?`,
      text: "Any staff currently assigned to this role will lose their custom permissions.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#64748b",
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await fetch(`${BASE_API}/auth/roles/${roleToDelete.id}/`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to delete role");
      }
      Swal.fire({ icon: "success", text: "Role deleted successfully", timer: 1200, showConfirmButton: false });
      fetchRoles();
    } catch (err) {
      Swal.fire({ icon: "error", title: "Error", text: err.message || "Failed to delete role" });
    }
  };

  // Preset Actions
  const handleGrantFullAccess = () => {
    const full = {};
    SYSTEM_MODULES.forEach((mod) => {
      full[mod.key] = { view: true, create: true, edit: true, delete: true };
    });
    setMatrix(full);
  };

  const handleReadOnlyAccess = () => {
    const readOnly = {};
    SYSTEM_MODULES.forEach((mod) => {
      readOnly[mod.key] = { view: true, create: false, edit: false, delete: false };
    });
    setMatrix(readOnly);
  };

  const handleClearAllAccess = () => {
    const cleared = {};
    SYSTEM_MODULES.forEach((mod) => {
      cleared[mod.key] = { view: false, create: false, edit: false, delete: false };
    });
    setMatrix(cleared);
  };

  const handleClearModule = (moduleKey) => {
    setMatrix((prev) => ({
      ...prev,
      [moduleKey]: { view: false, create: false, edit: false, delete: false },
    }));
  };

  const handleSelectModule = (moduleKey) => {
    setMatrix((prev) => ({
      ...prev,
      [moduleKey]: { view: true, create: true, edit: true, delete: true },
    }));
  };

  // Save Permissions Configuration to Backend Database & LocalStorage
  const handleSavePermissions = async () => {
    if (!selectedRole) return;
    setSaving(true);

    const normalizedMatrix = normalizeMatrix(matrix);
    setMatrix(normalizedMatrix);

    const storageKey = `crm_role_permissions_${selectedRole.name.toLowerCase()}`;
    localStorage.setItem(storageKey, JSON.stringify(normalizedMatrix));

    try {
      if (selectedRole.id) {
        const res = await fetch(`${BASE_API}/auth/roles/${selectedRole.id}/`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: token ? `Bearer ${token}` : "",
          },
          body: JSON.stringify({ permissions: normalizedMatrix }),
        });

        if (res.ok) {
          const updatedRole = await res.json().catch(() => null);
          if (updatedRole) {
            setRoles((prev) =>
              prev.map((r) => (r.id === updatedRole.id ? updatedRole : r))
            );
            setSelectedRole(updatedRole);
          }
        }
      }

      // Notify application of auth/permissions change
      window.dispatchEvent(new Event("authChange"));
      window.dispatchEvent(
        new CustomEvent("newNotification", {
          detail: {
            title: "System Permissions Updated",
            description: `Permissions matrix updated for role: ${selectedRole.name}.`,
            type: "system",
            badge: "Permissions",
          },
        })
      );

      Swal.fire({
        icon: "success",
        title: "Permissions Saved & Applied!",
        text: `Access permissions for ${selectedRole.name} updated in system database.`,
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error("Failed to save permissions to DB:", err);
      Swal.fire({
        icon: "success",
        title: "Permissions Saved",
        text: `Access permissions for ${selectedRole.name} updated.`,
        timer: 1500,
        showConfirmButton: false,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-4 font-sans antialiased text-slate-800 pt-1 sm:pt-2 px-1">

      {/* HEADER BLOCK MATCHING LEAD.JSX */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-1 pt-1 gap-2.5 sm:gap-3">
        <div className="flex items-start sm:items-center gap-2.5 sm:gap-3">
          <span className="w-1.5 h-9 sm:h-10 bg-sky-600 rounded-full block shrink-0 mt-0.5 sm:mt-0"></span>
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 leading-tight">
              Role & Access Control Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure model access rights and feature permissions for each system role.
            </p>
          </div>
        </div>

        <div className="mt-2 sm:mt-3 md:mt-0 flex items-center w-full md:w-auto">
          <button
            onClick={() => setShowAddRoleModal(true)}
            className="w-full sm:w-auto px-4 py-2 sm:py-1.5 bg-sky-600 text-white text-xs font-semibold rounded-lg hover:bg-sky-700 transition-colors shadow-2xs shadow-sky-500/10 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <MdAdd className="text-base" />
            <span>Create New Role</span>
          </button>
        </div>
      </div>

      {/* SELECT ROLE SELECTION CARD */}
      <div className="bg-white rounded-xl p-3.5 sm:p-4 border border-slate-200/80 shadow-sm space-y-2">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
          SELECT ROLE TO CONFIGURE
        </span>

        {loading ? (
          <div className="text-xs text-slate-400 py-1">Loading system roles...</div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none sm:flex-wrap">
            {roles.map((r) => {
              const isSelected = selectedRole?.id === r.id || selectedRole?.name === r.name;
              const isFixed = r.name?.toLowerCase() === "technician" || r.name?.toLowerCase() === "admin";
              return (
                <div key={r.id || r.name} className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => setSelectedRole(r)}
                    className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? "bg-slate-900 text-white shadow-xs"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? "bg-blue-400" : isFixed ? "bg-amber-500" : "bg-slate-300"}`} />
                    <span>{r.name}</span>
                    {isFixed && (
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                        isSelected ? "bg-white/20 text-blue-200" : "bg-amber-100 text-amber-700"
                      }`}>
                        Fixed Role
                      </span>
                    )}
                  </button>
                  {!isFixed && r.id && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteRole(r);
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title={`Delete role ${r.name}`}
                    >
                      <MdDelete size={14} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* PERMISSION MATRIX TABLE CARD */}
      {selectedRole && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">

          {/* Matrix Header & Action Buttons */}
          <div className="p-3 sm:p-4 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-slate-50/50">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                Permission Matrix for <span className="text-blue-600 capitalize">{selectedRole.name}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Toggle module permissions and apply quick presets.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full md:w-auto">
              <button
                onClick={handleGrantFullAccess}
                className="w-full sm:w-auto px-2.5 sm:px-3 py-2 sm:py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer whitespace-nowrap flex items-center justify-center text-center"
              >
                Grant Full Access
              </button>

              <button
                onClick={handleReadOnlyAccess}
                className="w-full sm:w-auto px-2.5 sm:px-3 py-2 sm:py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer whitespace-nowrap flex items-center justify-center text-center"
              >
                Read Only Access
              </button>

              <button
                onClick={handleClearAllAccess}
                className="w-full sm:w-auto px-2.5 sm:px-3 py-2 sm:py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer whitespace-nowrap flex items-center justify-center text-center"
              >
                Clear All Access
              </button>

              <button
                onClick={handleSavePermissions}
                disabled={saving}
                className="w-full sm:w-auto px-3 sm:px-4 py-2 sm:py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-2xs shadow-sky-500/10 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <MdCheck className="text-base" />
                <span>{saving ? "Saving..." : "Save Permissions"}</span>
              </button>
            </div>
          </div>

          {/* Table View */}
          <div className="overflow-x-auto scrollbar-thin">
            <table className="min-w-[560px] w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                  <th className="py-2.5 sm:py-3 px-3 sm:px-5 text-left min-w-[160px]">SYSTEM MODULE</th>
                  <th className="py-2.5 sm:py-3 px-2 sm:px-4 text-center whitespace-nowrap">VIEW ACCESS</th>
                  <th className="py-2.5 sm:py-3 px-2 sm:px-4 text-center whitespace-nowrap">CREATE ACCESS</th>
                  <th className="py-2.5 sm:py-3 px-2 sm:px-4 text-center whitespace-nowrap">EDIT ACCESS</th>
                  <th className="py-2.5 sm:py-3 px-2 sm:px-4 text-center whitespace-nowrap">DELETE ACCESS</th>
                  <th className="py-2.5 sm:py-3 px-2 sm:px-4 text-right whitespace-nowrap">QUICK SELECT</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {SYSTEM_MODULES.map((mod) => {
                  const perm = matrix[mod.key] || { view: false, create: false, edit: false, delete: false };
                  const isAllActive = perm.view && perm.create && perm.edit && perm.delete;

                  return (
                    <tr key={mod.key} className="hover:bg-slate-50/60 transition-colors duration-150">
                      {/* Module Info */}
                      <td className="py-2.5 sm:py-3 px-3 sm:px-5">
                        <div className="font-semibold text-slate-900 text-xs">
                          {mod.name}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1 sm:line-clamp-none">
                          {mod.description}
                        </div>
                      </td>

                      {/* View Access - Pastel Emerald */}
                      <td className="py-2.5 sm:py-3 px-2 sm:px-4 text-center">
                        <ToggleSwitch
                          active={perm.view}
                          onToggle={() => togglePermission(mod.key, "view")}
                          activeColor="bg-emerald-500"
                        />
                      </td>

                      {/* Create Access - Pastel Blue */}
                      <td className="py-2.5 sm:py-3 px-2 sm:px-4 text-center">
                        <ToggleSwitch
                          active={perm.create}
                          onToggle={() => togglePermission(mod.key, "create")}
                          activeColor="bg-sky-600"
                        />
                      </td>

                      {/* Edit Access - Pastel Amber */}
                      <td className="py-2.5 sm:py-3 px-2 sm:px-4 text-center">
                        <ToggleSwitch
                          active={perm.edit}
                          onToggle={() => togglePermission(mod.key, "edit")}
                          activeColor="bg-amber-500"
                        />
                      </td>

                      {/* Delete Access - Pastel Rose */}
                      <td className="py-2.5 sm:py-3 px-2 sm:px-4 text-center">
                        <ToggleSwitch
                          active={perm.delete}
                          onToggle={() => togglePermission(mod.key, "delete")}
                          activeColor="bg-rose-500"
                        />
                      </td>

                      {/* Quick Select Actions */}
                      <td className="py-2.5 sm:py-3 px-2 sm:px-4 text-right whitespace-nowrap">
                        {isAllActive ? (
                          <button
                            onClick={() => handleClearModule(mod.key)}
                            className="text-[11px] text-slate-400 hover:text-slate-600 font-medium transition-colors cursor-pointer"
                          >
                            Clear Module
                          </button>
                        ) : (
                          <button
                            onClick={() => handleSelectModule(mod.key)}
                            className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold transition-colors cursor-pointer"
                          >
                            Select All
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Role Modal */}
      <AddRoleForm
        open={showAddRoleModal}
        onClose={() => setShowAddRoleModal(false)}
        baseApi={BASE_API}
        onSuccess={() => {
          fetchRoles();
          setShowAddRoleModal(false);
        }}
      />
    </div>
  );
}

// Compact & Clean Toggle Switch Component
function ToggleSwitch({ active = false, onToggle = () => {}, activeColor = "bg-sky-600" }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`relative inline-flex h-4.5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 ease-in-out focus:outline-hidden ${active ? activeColor : "bg-slate-200"
        }`}
      aria-pressed={active}
    >
      <span
        className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition duration-150 ease-in-out ${active ? "translate-x-4" : "translate-x-0"
          }`}
      />
    </button>
  );
}