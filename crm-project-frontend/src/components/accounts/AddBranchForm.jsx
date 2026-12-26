import React, { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import Select from "react-select";
import { State, City } from "country-state-city";
import { RxCross2 } from "react-icons/rx";
import { Building2, Eye, EyeOff, KeyRound, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";

const GST_STATE_CODES = {
  JK: "01",
  HP: "02",
  PB: "03",
  CH: "04",
  UT: "05",
  HR: "06",
  DL: "07",
  RJ: "08",
  UP: "09",
  BR: "10",
  SK: "11",
  AR: "12",
  NL: "13",
  MN: "14",
  MZ: "15",
  TR: "16",
  ML: "17",
  AS: "18",
  WB: "19",
  JH: "20",
  OR: "21",
  CT: "22",
  MP: "23",
  GJ: "24",
  DH: "26",
  MH: "27",
  KA: "29",
  GA: "30",
  LD: "31",
  KL: "32",
  TN: "33",
  PY: "34",
  AN: "35",
  TG: "36",
  AP: "37",
  LA: "38",
};

const customSelectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: "38px",
    height: "38px",
    fontSize: "0.875rem",
    borderColor: state.isFocused ? "#0284c7" : "#e2e8f0",
    boxShadow: state.isFocused ? "0 0 0 1px #0284c7" : "none",
    borderRadius: "0.5rem",
    backgroundColor: state.isDisabled ? "#f8fafc" : "#ffffff",
    "&:hover": {
      borderColor: state.isFocused ? "#0284c7" : "#cbd5e1",
    },
  }),
  valueContainer: (base) => ({
    ...base,
    padding: "0 10px",
    height: "38px",
  }),
  input: (base) => ({
    ...base,
    margin: "0px",
    padding: "0px",
  }),
  indicatorsContainer: (base) => ({
    ...base,
    height: "38px",
  }),
  menu: (base) => ({
    ...base,
    fontSize: "0.875rem",
    borderRadius: "0.5rem",
    zIndex: 9999,
  }),
};

const EMPTY_FORM = {
  name: "",
  branch_code: "",
  email: "",
  secondary_email: "",
  primary_contact: "",
  secondary_contact: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  state_code: "",
  gst_no: "",
  company_pan: "",
  msme_number: "",
  is_head_office: false,
  is_active: true,
  smtp_email: "",
  smtp_app_password: "",
  smtp_host: "smtp.gmail.com",
  smtp_port: "587",
  smtp_use_tls: true,
};

export default function AddBranchForm({
  open,
  onClose,
  onSuccess,
  branch = null,
  baseApi,
}) {
  const BASE_API = (baseApi || import.meta.env.VITE_BASE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
  const token = useMemo(
    () =>
      localStorage.getItem("access") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("token") ||
      localStorage.getItem("authToken") ||
      "",
    []
  );

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [showAppPassword, setShowAppPassword] = useState(false);
  const [clearMailPassword, setClearMailPassword] = useState(false);

  const indianStates = useMemo(
    () =>
      State.getStatesOfCountry("IN").map((s) => ({
        value: s.name,
        label: s.name,
        isoCode: s.isoCode,
        gstCode: GST_STATE_CODES[s.isoCode] || "",
      })),
    []
  );

  const cityOptions = useMemo(() => {
    if (!formData.state) return [];
    const matchedState = indianStates.find(
      (s) => s.value.toLowerCase() === formData.state.toLowerCase()
    );
    if (!matchedState) return [];
    return City.getCitiesOfState("IN", matchedState.isoCode).map((c) => ({
      value: c.name,
      label: c.name,
    }));
  }, [formData.state, indianStates]);

  useEffect(() => {
    if (!open) return;
    if (branch) {
      setFormData({
        name: branch.name || "",
        branch_code: branch.branch_code || "",
        email: branch.email || "",
        secondary_email: branch.secondary_email || "",
        primary_contact: branch.primary_contact || "",
        secondary_contact: branch.secondary_contact || "",
        address: branch.address || "",
        city: branch.city || "",
        state: branch.state || "",
        pincode: branch.pincode || "",
        state_code:
          branch.state_code ||
          indianStates.find(
            (s) => s.value.toLowerCase() === (branch.state || "").toLowerCase()
          )?.gstCode ||
          "",
        gst_no: branch.gst_no || "",
        company_pan: branch.company_pan || "",
        msme_number: branch.msme_number || "",
        is_head_office: Boolean(branch.is_head_office),
        is_active: branch.is_active !== undefined ? Boolean(branch.is_active) : true,
        smtp_email: branch.smtp_email || "",
        smtp_app_password: "",
        smtp_host: branch.smtp_host || "smtp.gmail.com",
        smtp_port: branch.smtp_port ? String(branch.smtp_port) : "587",
        smtp_use_tls: branch.smtp_use_tls !== undefined ? Boolean(branch.smtp_use_tls) : true,
      });
    } else {
      setFormData(EMPTY_FORM);
    }
    setShowAppPassword(false);
    setClearMailPassword(false);
  }, [open, branch, indianStates]);

  if (!open) return null;

  const handleTestSmtp = async () => {
    const senderEmail = (formData.smtp_email || formData.email || "").trim();
    const typedPwd = formData.smtp_app_password.trim();
    const hasSaved = Boolean(branch?.has_mail_config) && !clearMailPassword;

    if (!senderEmail) {
      Swal.fire({
        icon: "warning",
        title: "Email Required",
        text: "Please enter a Sender Email ID (or Primary Email) before testing.",
      });
      return;
    }
    if (!typedPwd && !hasSaved) {
      Swal.fire({
        icon: "warning",
        title: "App Password Required",
        text: "Please enter the App Password for this branch email.",
      });
      return;
    }

    setTestingSmtp(true);
    try {
      const res = await fetch(`${BASE_API}/api/branch/test-smtp/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          branch_id: branch?.id || null,
          smtp_email: senderEmail,
          smtp_app_password: typedPwd,
          smtp_host: formData.smtp_host.trim() || "smtp.gmail.com",
          smtp_port: parseInt(formData.smtp_port, 10) || 587,
          smtp_use_tls: Boolean(formData.smtp_use_tls),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        Swal.fire({
          icon: "success",
          title: "SMTP Connected",
          text: data.message || `Verified mail login for ${senderEmail}`,
        });
      } else {
        throw new Error(data.error || "SMTP authentication failed.");
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "SMTP Test Failed",
        text: err.message || "Could not verify email credentials.",
      });
    } finally {
      setTestingSmtp(false);
    }
  };

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Branch Name Required",
        text: "Please enter a branch name.",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        branch_code: formData.branch_code.trim() || null,
        email: formData.email.trim() || null,
        secondary_email: formData.secondary_email.trim() || null,
        primary_contact: formData.primary_contact.trim(),
        secondary_contact: formData.secondary_contact.trim() || null,
        address: formData.address.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim() || null,
        state_code: formData.state_code.trim(),
        gst_no: formData.gst_no.trim().toUpperCase() || null,
        company_pan: formData.company_pan.trim().toUpperCase() || null,
        msme_number: formData.msme_number.trim().toUpperCase() || null,
        is_head_office: Boolean(formData.is_head_office),
        is_active: Boolean(formData.is_active),
        smtp_email: formData.smtp_email.trim() || null,
        smtp_host: formData.smtp_host.trim() || "smtp.gmail.com",
        smtp_port: parseInt(formData.smtp_port, 10) || 587,
        smtp_use_tls: Boolean(formData.smtp_use_tls),
      };
      if (clearMailPassword) {
        payload.clear_mail_password = true;
      } else if (formData.smtp_app_password.trim()) {
        payload.smtp_app_password = formData.smtp_app_password.trim();
      }

      const url = branch
        ? `${BASE_API}/api/branch/${branch.id}/`
        : `${BASE_API}/api/branch/`;
      const method = branch ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          data.detail ||
          Object.entries(data)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : v}`)
            .join(" | ") ||
          "Failed to save branch";
        throw new Error(msg);
      }

      Swal.fire({
        icon: "success",
        title: branch ? "Branch Updated" : "Branch Added",
        text: `${data.name || payload.name} saved successfully.`,
        timer: 1500,
        showConfirmButton: false,
      });

      if (typeof onSuccess === "function") onSuccess(data);
      if (typeof onClose === "function") onClose();
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Save Failed",
        text: err.message || "Could not save branch.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-white rounded-xl shadow-xl border border-slate-100 mx-auto my-auto sm:my-6 relative max-h-[96vh] sm:max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-white px-4 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {branch ? "Edit Branch" : "Add New Branch"}
              </h2>
              <p className="text-[11px] text-slate-500">
                Configure branch office details, contact info, and statutory tax numbers
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 cursor-pointer"
            aria-label="Close"
          >
            <RxCross2 size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {/* Identity & Flags */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Branch Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Pune Head Office, Mumbai Branch"
                required
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Branch Code <span className="text-[11px] text-slate-400 font-normal">(Auto if blank)</span>
              </label>
              <input
                type="text"
                name="branch_code"
                value={formData.branch_code}
                onChange={handleChange}
                placeholder="e.g. BR0001 or PUN-HO"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px]"
              />
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center gap-6 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="is_head_office"
                  checked={formData.is_head_office}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-700">
                  Head Office
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-700">
                  Active Branch
                </span>
              </label>
            </div>
          </div>

          {/* Contact Information */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <Phone className="w-3.5 h-3.5 text-sky-600" />
              <span>Contact Information</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Primary Email
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="branch@tedraauto.com"
                    className="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Secondary Email
                </label>
                <input
                  type="email"
                  name="secondary_email"
                  value={formData.secondary_email}
                  onChange={handleChange}
                  placeholder="support@tedraauto.com"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Primary Contact Number
                </label>
                <input
                  type="text"
                  name="primary_contact"
                  value={formData.primary_contact}
                  onChange={handleChange}
                  placeholder="e.g. +91 98220 00000"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Secondary Contact Number
                </label>
                <input
                  type="text"
                  name="secondary_contact"
                  value={formData.secondary_contact}
                  onChange={handleChange}
                  placeholder="Alternate phone"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px]"
                />
              </div>
            </div>
          </div>

          {/* Address & Location */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              <span>Address &amp; Location</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1 md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600">
                  Address
                </label>
                <textarea
                  name="address"
                  rows={2}
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Plot / Office No., Street, MIDC / Industrial Area..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  State
                </label>
                <Select
                  options={indianStates}
                  value={
                    indianStates.find(
                      (s) => s.value.toLowerCase() === (formData.state || "").toLowerCase()
                    ) || (formData.state ? { value: formData.state, label: formData.state } : null)
                  }
                  onChange={(selected) => {
                    setFormData((prev) => ({
                      ...prev,
                      state: selected ? selected.value : "",
                      city: "",
                      state_code: selected ? selected.gstCode || "" : "",
                    }));
                  }}
                  placeholder="Search State..."
                  isClearable
                  className="text-sm"
                  styles={customSelectStyles}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  City
                </label>
                <Select
                  options={cityOptions}
                  value={
                    cityOptions.find(
                      (c) => c.value.toLowerCase() === (formData.city || "").toLowerCase()
                    ) || (formData.city ? { value: formData.city, label: formData.city } : null)
                  }
                  onChange={(selected) => {
                    setFormData((prev) => ({
                      ...prev,
                      city: selected ? selected.value : "",
                    }));
                  }}
                  isDisabled={!formData.state}
                  placeholder={!formData.state ? "Select State First" : "Search City..."}
                  isClearable
                  className="text-sm"
                  styles={customSelectStyles}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Pincode
                </label>
                <input
                  type="text"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="e.g. 411001"
                  maxLength={10}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  State Code <span className="text-[11px] text-slate-400 font-normal">(Auto from State)</span>
                </label>
                <input
                  type="text"
                  name="state_code"
                  value={formData.state_code}
                  onChange={handleChange}
                  placeholder="e.g. 27"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px]"
                />
              </div>
            </div>
          </div>

          {/* Statutory & Tax */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Tax &amp; Statutory Details</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  GST Number
                </label>
                <input
                  type="text"
                  name="gst_no"
                  value={formData.gst_no}
                  onChange={handleChange}
                  placeholder="e.g. 27AADCT1937D1ZI"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px] uppercase"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Company PAN
                </label>
                <input
                  type="text"
                  name="company_pan"
                  value={formData.company_pan}
                  onChange={handleChange}
                  placeholder="e.g. AADCT1937D"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px] uppercase"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  MSME / Udyam Number
                </label>
                <input
                  type="text"
                  name="msme_number"
                  value={formData.msme_number}
                  onChange={handleChange}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px] uppercase"
                />
              </div>
            </div>
          </div>

          {/* Branch Mail Integration (Per-Branch SMTP) */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                <span>Mail Integration (Branch SMTP)</span>
                {branch?.has_mail_config && !clearMailPassword && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 normal-case">
                    Configured ✓
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleTestSmtp}
                disabled={testingSmtp}
                className="px-3 py-1 rounded-lg text-[11px] font-semibold border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                {testingSmtp ? "Testing..." : "Verify / Test Mail"}
              </button>
            </div>

            <div className="p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/30 space-y-3">
              <p className="text-[11px] text-slate-600">
                Emails sent for Leads, Customers, Quotations, and AMCs assigned to this branch will automatically go from this branch&apos;s Mail ID.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-600">
                    Sender Mail ID{" "}
                    <span className="text-[11px] text-slate-400 font-normal">
                      (Uses Primary Email if blank)
                    </span>
                  </label>
                  <input
                    type="email"
                    name="smtp_email"
                    value={formData.smtp_email}
                    onChange={handleChange}
                    placeholder={formData.email || "e.g. pune.sales@tedraauto.com"}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px]"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-600">
                      Email App Password
                    </label>
                    {branch?.has_mail_config && !clearMailPassword && (
                      <button
                        type="button"
                        onClick={() => {
                          setClearMailPassword(true);
                          setFormData((prev) => ({ ...prev, smtp_app_password: "" }));
                        }}
                        className="text-[10px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        Clear Saved Password
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showAppPassword ? "text" : "password"}
                      name="smtp_app_password"
                      value={formData.smtp_app_password}
                      onChange={(e) => {
                        setClearMailPassword(false);
                        handleChange(e);
                      }}
                      autoComplete="new-password"
                      placeholder={
                        branch?.has_mail_config && !clearMailPassword
                          ? "Saved — leave blank to keep existing"
                          : "16-char Google / SMTP App Password"
                      }
                      className="w-full pl-3 pr-9 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[38px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAppPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      title={showAppPassword ? "Hide Password" : "Show Password"}
                    >
                      {showAppPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600">
                    SMTP Host
                  </label>
                  <input
                    type="text"
                    name="smtp_host"
                    value={formData.smtp_host}
                    onChange={handleChange}
                    placeholder="smtp.gmail.com"
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[34px]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600">
                    SMTP Port
                  </label>
                  <input
                    type="number"
                    name="smtp_port"
                    value={formData.smtp_port}
                    onChange={handleChange}
                    placeholder="587"
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-sky-500 bg-white h-[34px]"
                  />
                </div>

                <div className="flex items-end pb-1.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      name="smtp_use_tls"
                      checked={Boolean(formData.smtp_use_tls)}
                      onChange={handleChange}
                      className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                    />
                    <span className="text-xs font-semibold text-slate-700">Use TLS (Port 587)</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 px-4 sm:px-6 py-3.5 bg-slate-50/80 border-t border-slate-100 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Saving..." : branch ? "Update Branch" : "Save Branch"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
