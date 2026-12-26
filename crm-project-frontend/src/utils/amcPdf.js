import Swal from "sweetalert2";

/**
 * Open an interactive HTML preview tab for an AMC contract (optionally scoped to a cycle).
 */
export async function openAmcHtmlPreview({ apiBase, amcId, cycleId = null, token = "" }) {
  const viewWindow = window.open("", "_blank");
  if (viewWindow) {
    viewWindow.document.open();
    viewWindow.document.write(`
      <!doctype html>
      <html>
        <head><title>Loading AMC Contract...</title></head>
        <body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;color:#334155;">
          <div style="text-align:center;">
            <div style="width:40px;height:40px;margin:0 auto 12px;border:4px solid #e2e8f0;border-top-color:#0b74b8;border-radius:50%;animation:spin 0.8s linear infinite;"></div>
            <div style="font-size:14px;font-weight:500;">Loading AMC contract...</div>
          </div>
          <style>@keyframes spin{to{transform:rotate(360deg)}}</style>
        </body>
      </html>
    `);
    viewWindow.document.close();
  }

  try {
    const cleanApi = String(apiBase || "").replace(/\/$/, "");
    const cycleQuery = cycleId ? `?cycle_id=${cycleId}` : "";
    const response = await fetch(`${cleanApi}/lead/amc/contracts/${amcId}/html/${cycleQuery}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: Failed to load AMC view`);
    }
    const htmlContent = await response.text();
    if (viewWindow && !viewWindow.closed) {
      viewWindow.document.open();
      viewWindow.document.write(htmlContent);
      viewWindow.document.close();
    } else {
      const blob = new Blob([htmlContent], { type: "text/html" });
      window.open(URL.createObjectURL(blob), "_blank");
    }
  } catch (err) {
    if (viewWindow && !viewWindow.closed) {
      viewWindow.close();
    }
    Swal.fire({
      icon: "error",
      title: "Error",
      text: err.message || "Failed to open AMC contract view",
    });
  }
}

/**
 * Download the AMC contract / renewal cycle report PDF (falling back to HTML preview if PDF binary unavailable).
 */
export async function downloadAmcReportPdf({
  apiBase,
  amcId,
  contractCode = "",
  cycleId = null,
  cycleNumber = null,
  token = "",
}) {
  Swal.fire({
    title: "Downloading AMC Report...",
    html: `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 12px 0;">
        <div style="width: 44px; height: 44px; border: 4px solid #e2e8f0; border-top: 4px solid #16a34a; border-radius: 50%; animation: spinAmcPdfDown 0.9s linear infinite; margin-bottom: 12px;"></div>
        <p style="font-size: 13px; color: #475569; margin: 0; font-weight: 500;">Generating AMC report PDF, please wait...</p>
      </div>
      <style>
        @keyframes spinAmcPdfDown { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      </style>
    `,
    showConfirmButton: false,
    allowOutsideClick: false,
    allowEscapeKey: false,
  });

  try {
    const cleanApi = String(apiBase || "").replace(/\/$/, "");
    const params = new URLSearchParams({ disposition: "attachment" });
    if (cycleId) params.set("cycle_id", String(cycleId));

    const response = await fetch(`${cleanApi}/lead/amc/contracts/${amcId}/pdf/?${params.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: Failed to download AMC report`);
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/pdf")) {
      const htmlContent = await response.text();
      Swal.close();
      window.open(URL.createObjectURL(new Blob([htmlContent], { type: "text/html" })), "_blank");
      return;
    }

    const blob = await response.blob();
    const fileUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeContractId = String(contractCode || amcId || "Report").replace(/[^a-zA-Z0-9_-]+/g, "_");
    const cycleSuffix = cycleNumber ? `_Cycle_${cycleNumber}` : "";
    link.href = fileUrl;
    link.download = `AMC_Report_${safeContractId}${cycleSuffix}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(fileUrl);
    Swal.close();
  } catch (err) {
    Swal.fire({
      icon: "error",
      title: "Error",
      text: err.message || "Failed to download AMC report PDF",
    });
  }
}
