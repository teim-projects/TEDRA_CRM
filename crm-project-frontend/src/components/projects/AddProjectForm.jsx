import { useEffect, useState, useMemo } from "react";
import Swal from "sweetalert2";
import Select from "react-select";
import AsyncSearchSelect from "../common/AsyncSearchSelect";
import { MdClose } from "react-icons/md";
import { useUserRole } from "../../hooks/useAuth";
import ProductPricingEditor, {
  computeProductItemsGstSummary,
  normalizeProductItemsForForm,
  sanitizeProductItemsForPayload,
} from "../common/ProductPricingEditor";

export default function AddProjectForm({
  open,
  onClose,
  onSuccess,
  project = null,
  initialCustomer = null,
  initialSite = null,
}) {
  const BASE_API = import.meta.env.VITE_BASE_API_URL ?? "http://127.0.0.1:8000";
  const { userInfo } = useUserRole(BASE_API);
  const isAdmin = userInfo?.is_superuser || ["admin", "sub-admin", "subadmin"].includes(userInfo?.role?.name?.toLowerCase());
  const token = useMemo(
    () =>
      localStorage.getItem("access") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("token") ||
      localStorage.getItem("authToken") ||
      "",
    []
  );

  const PROJECT_API_URL = `${BASE_API.replace(/\/$/, "")}/lead/projects/`;
  const CUSTOMER_API_URL = `${BASE_API.replace(/\/$/, "")}/lead/customer/`;
  const SITE_API_URL = `${BASE_API.replace(/\/$/, "")}/api/site/`;
  const PRODUCT_API_URL = `${BASE_API.replace(/\/$/, "")}/product/products/`;
  const STAFF_API_URL = `${BASE_API.replace(/\/$/, "")}/auth/staff/all/`;

  const stageOptions = [
    { id: "order_confirmed", name: "Order Confirmed" },
    { id: "site_survey", name: "Site Survey" },
    { id: "material_procurement", name: "Material Procurement" },
    { id: "dispatched", name: "Dispatched" },
    { id: "delivered", name: "Delivered" },
    { id: "installation", name: "Installation" },
    { id: "testing", name: "Testing" },
    { id: "handover", name: "Handover" },
  ];

  const priorityOptions = [
    { id: "critical", name: "Critical" },
    { id: "high", name: "High" },
    { id: "medium", name: "Medium" },
    { id: "low", name: "Low" },
  ];

  const [formData, setFormData] = useState({
    customer: "",
    site: "",
    start_date: "",
    expected_to_go_live: "",
    amc_start_date: "",
    amc_end_date: "",
    dlp_start_date: "",
    dlp_end_date: "",
    dlp_duration_months: "",
    project_stage: "order_confirmed",
    priority: "medium",
    project_executive: "",
    project_value: "",
    has_extra_tax: false,
    tax_type: "GST",
    tax_mode: "percentage",
    tax_value: "",
    project_scope_requirements: "",
  });

  const [productItems, setProductItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerSites, setCustomerSites] = useState([]);
  const [loadingSites, setLoadingSites] = useState(false);
  const [products, setProducts] = useState([]);
  const [staffOptions, setStaffOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch dropdown data
  useEffect(() => {
    if (!open) return;

    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    fetch(`${CUSTOMER_API_URL}?limit=100`, { headers })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data.results) ? data.results : Array.isArray(data) ? data : [];
        setCustomers(list);
      })
      .catch(() => setCustomers([]));

    fetch(`${PRODUCT_API_URL}?limit=100`, { headers })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data.results) ? data.results : Array.isArray(data) ? data : [];
        setProducts(list);
      })
      .catch(() => setProducts([]));

    fetch(STAFF_API_URL, { headers })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : data.results || [];
        setStaffOptions(list);
      })
      .catch(() => setStaffOptions([]));
  }, [open, token, CUSTOMER_API_URL, PRODUCT_API_URL, STAFF_API_URL]);

  // Fetch sites for the selected customer
  useEffect(() => {
    if (!open || !formData.customer) {
      setCustomerSites([]);
      return;
    }

    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    setLoadingSites(true);
    fetch(`${SITE_API_URL}?customer=${formData.customer}&limit=1000`, { headers })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data.results) ? data.results : Array.isArray(data) ? data : [];
        setCustomerSites(list);
      })
      .catch(() => setCustomerSites([]))
      .finally(() => setLoadingSites(false));
  }, [open, formData.customer, SITE_API_URL, token]);

  // Set initial form data
  useEffect(() => {
    if (!open) return;

    if (project) {
      setFormData({
        customer: project.customer || "",
        site: project.site ? String(project.site) : "",
        start_date: project.start_date || "",
        expected_to_go_live: project.expected_to_go_live || "",
        amc_start_date: project.amc_start_date || "",
        amc_end_date: project.amc_end_date || "",
        dlp_start_date: project.dlp_start_date || "",
        dlp_end_date: project.dlp_end_date || "",
        dlp_duration_months: project.dlp_duration_months ? String(project.dlp_duration_months) : "",
        project_stage: project.project_stage || "order_confirmed",
        priority: project.priority || "medium",
        project_executive: project.project_executive || "",
        project_value: project.project_value ? String(project.project_value) : "",
        gst_type: project.gst_type || "CGST_SGST",
        project_scope_requirements: project.project_scope_requirements || "",
      });

      setProductItems(
        normalizeProductItemsForForm(project.product_items, project.product, products, {
          includeGst: true,
        })
      );
    } else if (initialSite) {
      const parentCust = initialSite.customer || initialCustomer?.id || "";
      const initSiteItems = normalizeProductItemsForForm(
        initialSite.product_items,
        initialSite.products,
        products,
        { includeGst: true }
      );
      const { grandTotal: initSiteGstTotal } = computeProductItemsGstSummary(
        initSiteItems,
        "CGST_SGST"
      );
      setFormData({
        customer: parentCust ? String(parentCust) : "",
        site: String(initialSite.id),
        start_date: "",
        expected_to_go_live: "",
        amc_start_date: "",
        amc_end_date: "",
        dlp_start_date: "",
        dlp_end_date: "",
        dlp_duration_months: "",
        project_stage: "order_confirmed",
        priority: "medium",
        project_executive: initialCustomer?.sales_executive || initialCustomer?.sales_executive_details?.id || (!isAdmin && userInfo?.id ? userInfo.id : ""),
        project_value: initSiteGstTotal > 0 ? String(initSiteGstTotal) : (initialSite.amount ? String(initialSite.amount) : ""),
        gst_type: "CGST_SGST",
        project_scope_requirements: `Deployment & installation for site: ${initialSite.name}. Address: ${[initialSite.address, initialSite.city, initialSite.state, initialSite.pincode].filter(Boolean).join(", ")}`,
      });
      setProductItems(initSiteItems);
    } else if (initialCustomer) {
      setFormData({
        customer: initialCustomer.id || "",
        site: "",
        start_date: "",
        expected_to_go_live: "",
        amc_start_date: "",
        amc_end_date: "",
        dlp_start_date: "",
        dlp_end_date: "",
        dlp_duration_months: "",
        project_stage: "order_confirmed",
        priority: "medium",
        project_executive: initialCustomer.sales_executive || initialCustomer.sales_executive_details?.id || (!isAdmin && userInfo?.id ? userInfo.id : ""),
        project_value: initialCustomer.project_value !== undefined && initialCustomer.project_value !== null ? String(initialCustomer.project_value) : "",
        gst_type: "CGST_SGST",
        project_scope_requirements: initialCustomer.remarks || initialCustomer.requirement_details || "",
      });
      const custProds = initialCustomer.product_purchased || initialCustomer.product_purchased_list || [];
      setProductItems(
        normalizeProductItemsForForm([], custProds, products, { includeGst: true })
      );
    } else {
      setFormData({
        customer: "",
        site: "",
        start_date: "",
        expected_to_go_live: "",
        amc_start_date: "",
        amc_end_date: "",
        dlp_start_date: "",
        dlp_end_date: "",
        dlp_duration_months: "",
        project_stage: "order_confirmed",
        priority: "medium",
        project_executive: !isAdmin && userInfo?.id ? userInfo.id : "",
        project_value: "",
        gst_type: "CGST_SGST",
        project_scope_requirements: "",
      });
      setProductItems([]);
    }
  }, [open, project, initialSite, initialCustomer, isAdmin, userInfo]);

  const selectedSiteObj = useMemo(() => {
    if (!formData.site) return null;
    return (
      customerSites.find((s) => String(s.id) === String(formData.site)) ||
      (initialSite && String(initialSite.id) === String(formData.site) ? initialSite : null)
    );
  }, [formData.site, customerSites, initialSite]);

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    const nextVal = type === "checkbox" ? checked : value;

    // If customer dropdown is changed manually, auto-populate matching customer data
    if (name === "customer" && nextVal) {
      const foundCustomer = customers.find((c) => String(c.id) === String(nextVal));
      if (foundCustomer) {
        setFormData((prev) => ({
          ...prev,
          customer: nextVal,
          site: "",
          project_executive: prev.project_executive || foundCustomer.sales_executive || foundCustomer.sales_executive_details?.id || "",
          project_value: prev.project_value || (foundCustomer.project_value ? String(foundCustomer.project_value) : ""),
          project_scope_requirements: prev.project_scope_requirements || foundCustomer.remarks || foundCustomer.requirement_details || "",
        }));
        if (productItems.length === 0 && (foundCustomer.product_purchased || foundCustomer.product_purchased_list)) {
          const prods = foundCustomer.product_purchased || foundCustomer.product_purchased_list;
          setProductItems(normalizeProductItemsForForm([], prods, products, { includeGst: true }));
        }
        return;
      }
    }

    setFormData((prev) => ({ ...prev, [name]: nextVal }));
  };

  const handleGstTypeChange = (nextGstType) => {
    setFormData((prev) => {
      const { subtotal, grandTotal } = computeProductItemsGstSummary(productItems, nextGstType);
      return {
        ...prev,
        gst_type: nextGstType,
        project_value: subtotal > 0 ? String(grandTotal) : prev.project_value,
      };
    });
  };

  const handleProductItemsChange = (nextItems) => {
    setProductItems(nextItems);
    setFormData((prev) => {
      const { subtotal, grandTotal } = computeProductItemsGstSummary(
        nextItems,
        prev.gst_type
      );
      return {
        ...prev,
        project_value: subtotal > 0 || grandTotal > 0 ? String(grandTotal) : prev.project_value,
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.customer) {
      Swal.fire("Required", "Please select a Customer.", "warning");
      return;
    }

    setLoading(true);

    try {
      const cleanItems = sanitizeProductItemsForPayload(productItems, {
        includeGst: true,
        gstType: formData.gst_type,
      });
      const productNames = cleanItems.map((it) => it.name);
      const dlpStarts = cleanItems.map((it) => it.dlp_start_date).filter(Boolean).sort();
      const dlpEnds = cleanItems.map((it) => it.dlp_end_date).filter(Boolean).sort();
      const dlpDurations = [...new Set(cleanItems.map((it) => it.dlp_duration_months).filter(Boolean))];
      const { gstTotal } = computeProductItemsGstSummary(cleanItems, formData.gst_type);
      const payload = {
        ...formData,
        customer: parseInt(formData.customer, 10),
        site: formData.site ? parseInt(formData.site, 10) : null,
        project_executive: formData.project_executive ? parseInt(formData.project_executive, 10) : null,
        product: productNames,
        product_items: cleanItems,
        gst_type: formData.gst_type || "CGST_SGST",
        tax_amount: gstTotal,
        project_value: formData.project_value ? parseFloat(formData.project_value) : 0.0,
        start_date: formData.start_date || null,
        expected_to_go_live: formData.expected_to_go_live || null,
        amc_start_date: formData.amc_start_date || null,
        amc_end_date: formData.amc_end_date || null,
        dlp_start_date: dlpStarts.length > 0 ? dlpStarts[0] : null,
        dlp_end_date: dlpEnds.length > 0 ? dlpEnds[dlpEnds.length - 1] : null,
        dlp_duration_months: dlpDurations.length === 1 ? dlpDurations[0] : null,
      };

      const isEdit = !!project?.id;
      const url = isEdit ? `${PROJECT_API_URL}${project.id}/` : PROJECT_API_URL;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        let errorMsg = "Failed to save project.";
        if (typeof errorData === "object") {
          errorMsg = Object.entries(errorData)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
            .join("\n");
        }
        throw new Error(errorMsg);
      }

      const savedData = await res.json();
      Swal.fire("Success", `Project ${isEdit ? "updated" : "created"} successfully!`, "success");

      if (onSuccess) onSuccess(savedData);
      onClose();
    } catch (err) {
      console.error("Save project error:", err);
      Swal.fire("Error", err.message || "Failed to save project.", "error");
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-4 font-sans">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full my-auto sm:my-8 max-h-[96vh] sm:max-h-[90vh] overflow-y-auto p-4 sm:p-6 relative border border-slate-100">
        <button
          onClick={onClose}
          className="absolute top-3.5 sm:top-4 right-3.5 sm:right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
        >
          <MdClose size={22} />
        </button>

        <div className="mb-5 sm:mb-6 border-b border-slate-100 pb-3.5 sm:pb-4 pr-8">
          <h2 className="text-lg sm:text-xl font-bold text-slate-800">
            {project ? "Edit Project" : "Create New Project"}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {initialCustomer
              ? `Creating project for customer: ${initialCustomer.company_name || initialCustomer.name}`
              : "Enter details to create or update project assignment."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Row 1: Customer & Site */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Customer <span className="text-rose-500">*</span>
              </label>
              <AsyncSearchSelect
                name="customer"
                endpoint={CUSTOMER_API_URL}
                token={token}
                value={formData.customer}
                initialOptions={customers}
                mapOption={(c) => ({
                  value: c.id,
                  label: `${c.company_name || c.name} (${c.customer_code || `#${c.id}`})`,
                  raw: c,
                })}
                selectedOptionFallback={
                  initialCustomer && String(initialCustomer.id) === String(formData.customer)
                    ? {
                      value: initialCustomer.id,
                      label: `${initialCustomer.company_name || initialCustomer.name} (${initialCustomer.customer_code || `#${initialCustomer.id}`
                        })`,
                      raw: initialCustomer,
                    }
                    : project?.customer_details &&
                      String(project.customer_details.id) === String(formData.customer)
                      ? {
                        value: project.customer_details.id,
                        label: `${project.customer_details.company_name || project.customer_details.name} (${project.customer_details.customer_code || `#${project.customer_details.id}`
                          })`,
                        raw: project.customer_details,
                      }
                      : null
                }
                onChange={(opt) => {
                  const val = opt ? opt.value : "";
                  const foundCustomer =
                    opt?.raw || customers.find((c) => String(c.id) === String(val));
                  if (val && foundCustomer) {
                    const isCustomerChanging = String(formData.customer) !== String(val);
                    setFormData((prev) => ({
                      ...prev,
                      customer: val,
                      site: "",
                      project_executive:
                        prev.project_executive ||
                        foundCustomer.sales_executive ||
                        foundCustomer.sales_executive_details?.id ||
                        "",
                      project_value: isCustomerChanging
                        ? ""
                        : prev.project_value || "",
                      project_scope_requirements: isCustomerChanging
                        ? foundCustomer.remarks || foundCustomer.requirement_details || ""
                        : prev.project_scope_requirements ||
                          foundCustomer.remarks ||
                          foundCustomer.requirement_details ||
                          "",
                    }));
                    if (isCustomerChanging) {
                      setProductItems([]);
                    }
                  } else {
                    setFormData((prev) => ({ ...prev, customer: val, site: "" }));
                    if (!project) setProductItems([]);
                  }
                }}
                isDisabled={!!initialCustomer || !!initialSite}
                placeholder="Search & select customer..."
                isClearable={!initialCustomer && !initialSite}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Customer Site <span className="text-slate-400 font-normal text-[11px]">(Link to parking site)</span>
              </label>
              <select
                name="site"
                value={formData.site}
                onChange={(e) => {
                  const sId = e.target.value;
                  const chosenSite = customerSites.find((s) => String(s.id) === String(sId));
                  if (chosenSite) {
                    const fullSiteAddress = [
                      chosenSite.address,
                      chosenSite.city,
                      chosenSite.state,
                      chosenSite.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ");
                    const siteItems = normalizeProductItemsForForm(
                      chosenSite.product_items,
                      chosenSite.products,
                      products,
                      { includeGst: true }
                    );
                    const { grandTotal: siteGrandTotal } = computeProductItemsGstSummary(
                      siteItems,
                      formData.gst_type
                    );
                    const nextVal = siteGrandTotal > 0
                      ? String(siteGrandTotal)
                      : chosenSite.amount && parseFloat(chosenSite.amount) > 0
                      ? String(chosenSite.amount)
                      : "";
                    setFormData((prev) => {
                      const wasAutoScope =
                        !prev.project_scope_requirements ||
                        prev.project_scope_requirements.startsWith("Deployment & installation for site:");
                      return {
                        ...prev,
                        site: sId,
                        project_value: !project ? nextVal : (prev.project_value || nextVal),
                        project_scope_requirements: wasAutoScope
                          ? `Deployment & installation for site: ${chosenSite.name}. Address: ${fullSiteAddress}`
                          : prev.project_scope_requirements,
                      };
                    });
                    setProductItems(siteItems);
                  } else {
                    setFormData((prev) => ({ ...prev, site: sId }));
                    if (!project) setProductItems([]);
                  }
                }}
                disabled={!formData.customer || loadingSites || !!initialSite}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white h-[38px] disabled:bg-slate-50 cursor-pointer"
              >
                <option value="">
                  {loadingSites
                    ? "Loading sites..."
                    : customerSites.length > 0
                      ? "Select Site (Optional)"
                      : formData.customer
                        ? "No sites registered for customer"
                        : "Select a customer first"}
                </option>
                {customerSites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.site_shortcut ? `(${s.site_shortcut})` : ""} {s.city ? `· ${s.city}` : ""} {s.amount ? `· ₹${parseFloat(s.amount).toLocaleString("en-IN")}` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected Site Physical / Installation Address Banner */}
          {selectedSiteObj && (
            <div className="p-3 sm:p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs space-y-2">
              <div className="flex items-center justify-between text-slate-800 font-semibold flex-wrap gap-1.5">
                <span className="flex items-center gap-1.5 text-cyan-800 flex-wrap min-w-0">
                  <span className="shrink-0">📍</span>
                  <span className="font-bold truncate">{selectedSiteObj.name}</span>
                  {selectedSiteObj.site_shortcut && (
                    <span className="text-[10px] font-mono font-semibold text-cyan-700 bg-cyan-100/60 px-1.5 py-0.2 rounded border border-cyan-200 shrink-0">
                      {selectedSiteObj.site_shortcut}
                    </span>
                  )}
                </span>
                {selectedSiteObj.amount && (
                  <span className="text-emerald-700 font-bold text-xs shrink-0 ml-auto sm:ml-0">
                    ₹{parseFloat(selectedSiteObj.amount).toLocaleString("en-IN")}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-600 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-1.5 pt-1.5 border-t border-slate-200/60">
                <span className="font-semibold text-slate-500 shrink-0">Physical / Installation Address:</span>
                <span className="font-medium text-slate-800 break-words leading-relaxed">
                  {[selectedSiteObj.address, selectedSiteObj.city, selectedSiteObj.state, selectedSiteObj.pincode]
                    .filter(Boolean)
                    .join(", ") || "No physical address specified"}
                </span>
              </div>
            </div>
          )}

          {/* Row 2: Project Executive & Product */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Project Executive
                {!isAdmin && (
                  <span className="text-[11px] text-blue-600 font-normal ml-1.5">(Auto-mapped to your logged-in account)</span>
                )}
              </label>
              <select
                name="project_executive"
                value={formData.project_executive}
                onChange={handleChange}
                disabled={!isAdmin && Boolean(formData.project_executive)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white h-[38px] disabled:bg-slate-50 disabled:text-slate-600 cursor-pointer disabled:cursor-not-allowed"
              >
                <option value="">Select Executive</option>
                {staffOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name || s.full_name || s.username || s.email}
                  </option>
                ))}
                {!isAdmin && userInfo?.id && !staffOptions.some(s => String(s.id) === String(userInfo.id)) && (
                  <option value={userInfo.id}>
                    {userInfo.full_name || userInfo.first_name || userInfo.email || "My Account"}
                  </option>
                )}
              </select>
            </div>

            <div className="md:col-span-2">
              <ProductPricingEditor
                catalogProducts={products}
                value={productItems}
                onChange={handleProductItemsChange}
                label="Products & Pricing"
                showDlp={true}
                defaultDlpStartDate={formData.expected_to_go_live || formData.start_date || ""}
                showGst={true}
                gstType={formData.gst_type}
                onGstTypeChange={handleGstTypeChange}
              />
            </div>
          </div>

          {/* Row 4: Dates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Start Date
              </label>
              <input
                type="date"
                name="start_date"
                value={formData.start_date}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Expected to Go Live
              </label>
              <input
                type="date"
                name="expected_to_go_live"
                value={formData.expected_to_go_live}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>
          </div>

          {/* Row 5: AMC Dates Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                AMC Start Date
              </label>
              <input
                type="date"
                name="amc_start_date"
                value={formData.amc_start_date}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                AMC End Date
              </label>
              <input
                type="date"
                name="amc_end_date"
                value={formData.amc_end_date}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>
          </div>

          {/* Row 6: Stage & Priority */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Current Stage
              </label>
              <select
                name="project_stage"
                value={formData.project_stage}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white h-[38px]"
              >
                {stageOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600">
                Priority
              </label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white h-[38px]"
              >
                {priorityOptions.map((pr) => (
                  <option key={pr.id} value={pr.id}>
                    {pr.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 7: Value */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-600">
              Project Value (₹)
            </label>
            <input
              type="number"
              step="0.01"
              name="project_value"
              value={formData.project_value}
              onChange={handleChange}
              placeholder="0.00"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          {/* Row 6: Scope / Requirements */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-600">
              Project Scope / Requirements
            </label>
            <textarea
              name="project_scope_requirements"
              value={formData.project_scope_requirements}
              onChange={handleChange}
              rows={3}
              placeholder="Enter project scope, key deliverables, or requirements..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors text-center cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-5 py-2.5 sm:py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-md shadow-blue-600/20 disabled:opacity-50 text-center cursor-pointer"
            >
              {loading ? "Saving..." : project ? "Update Project" : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
