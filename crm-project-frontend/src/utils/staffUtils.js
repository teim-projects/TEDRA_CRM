/**
 * Shared helpers for filtering and formatting CRM staff options.
 */

export function isTechnicianRole(user) {
  const roleName =
    user?.role?.name ||
    user?.role_name ||
    (typeof user?.role === "string" ? user.role : "") ||
    "";
  return roleName.toLowerCase().includes("technician");
}

/**
 * Excludes staff users with a Technician role and normalizes dropdown options.
 */
export function mapNonTechnicianStaffOptions(data) {
  const items = Array.isArray(data) ? data : data?.results ?? [];
  return items
    .filter((u) => !isTechnicianRole(u))
    .map((u) => ({
      id: u.id,
      name: `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email || u.mobile_no,
      email: u.email,
      mobile: u.mobile_no,
    }));
}
