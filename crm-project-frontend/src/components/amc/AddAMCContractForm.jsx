import { useEffect, useState, useMemo } from "react";
import Swal from "sweetalert2";
import CreatableSelect from "react-select/creatable";
import { RxCross2 } from "react-icons/rx";
import { MapPin, ExternalLink, ChevronDown, ChevronRight, CheckCircle2, Plus, Trash2, Sparkles } from "lucide-react";
import { useUserRole } from "../../hooks/useAuth";
import LocationPickerModal from "../common/LocationPickerModal";
import AsyncSearchSelect from "../common/AsyncSearchSelect";
import ExtraTaxSection from "../common/ExtraTaxSection";
import ProductPricingEditor, {
  calculateProductItemsTotal,
  computeProductItemsGstSummary,
  computeTaxSummary,
  normalizeProductItemsForForm,
  sanitizeProductItemsForPayload,
} from "../common/ProductPricingEditor";

export default function AddAMCContractForm({
  open,
  onClose,
  onSuccess,
  amcContract = null,
  initialProject = null,
  initialCustomer = null,
}) {
  const BASE_API = import.meta.env.VITE_BASE_API_URL ?? "http://127.0.0.1:8000";
  const { userInfo } = useUserRole(BASE_API);
  const isAdmin =
    userInfo?.is_superuser ||
    ["admin", "sub-admin", "subadmin"].includes(userInfo?.role?.name?.toLowerCase());

  const token = useMemo(
    () =>
      localStorage.getItem("access") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("token") ||
      localStorage.getItem("authToken") ||
      "",
    []
  );

  const API_URL = `${BASE_API.replace(/\/$/, "")}/lead/amc/contracts/`;
  const CUSTOMER_API_URL = `${BASE_API.replace(/\/$/, "")}/lead/customer/`;
  const SITE_API_URL = `${BASE_API.replace(/\/$/, "")}/api/site/`;
  const PRODUCT_API_URL = `${BASE_API.replace(/\/$/, "")}/product/products/`;
  const STAFF_API_URL = `${BASE_API.replace(/\/$/, "")}/auth/staff/all/`;

  const amcTypeOptions = [
    { id: "comprehensive", name: "Comprehensive" },
    { id: "non_comprehensive", name: "Non-Comprehensive" },
  ];

  const paymentFrequencyOptions = [
    { id: "annual", name: "Annual" },
    { id: "quarterly", name: "Quarterly" },
    { id: "monthly", name: "Monthly" },
    { id: "half_yearly", name: "Half-Yearly" },
  ];

  const serviceFrequencyOptions = [
    { id: "quarterly", name: "Quarterly (4 visits/year)", defaultVisits: 4 },
    { id: "monthly", name: "Monthly (12 visits/year)", defaultVisits: 12 },
    { id: "bi_monthly", name: "Bi-Monthly (6 visits/year)", defaultVisits: 6 },
    { id: "half_yearly", name: "Half-Yearly (2 visits/year)", defaultVisits: 2 },
    { id: "annual", name: "Annual (1 visit/year)", defaultVisits: 1 },
    { id: "as_needed", name: "As Needed / Breakdown Only", defaultVisits: 0 },
    { id: "custom", name: "Custom / As Agreed", defaultVisits: null },
  ];

  const [formData, setFormData] = useState({
    contract_id: "",
    customer: "",
    site: "",
    product: "",
    gst_type: "CGST_SGST",
    amc_type: "comprehensive",
    has_extra_tax: false,
    show_price_breakdown: false,
    tax_type: "",
    tax_mode: "percentage",
    tax_value: "",
    start_date: "",
    end_date: "",
    annual_value: "0",
    payment_frequency: "quarterly",
    service_frequency: "quarterly",
    no_of_visits: 4,
    site_address: "",
    latitude: null,
    longitude: null,
    location_url: "",
    support_coordinator: "",
    scope_of_support: "",
  });

  const [step, setStep] = useState(1);
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const AMC_STANDARD_SCHEDULE_TEMPLATE = useMemo(
    () => [
      {
        section_key: "page1_notes",
        placement: "page1",
        title: "Page 1 — Commercial & Renewal Notes",
        content: [
          "This AMC agreement is valid subject to commercial clearance fifteen days in advance as per the above dates mentioned of renewals for every year.",
          "",
          "The service charges will be revised suitably annually for inflation.",
          "",
          "Interest @15% per annum will be applicable for delay in payment.",
        ].join("\n"),
      },
      {
        section_key: "schedule_header",
        placement: "schedule_meta",
        title: "Schedule",
        content: "Operating & Safety Instructions for Car Parking Systems",
      },
      {
        placement: "schedule",
        title: "1   PROCEDURE FOR PARKING 'IN' AND PARKING 'OUT' OF THE VEHICLES:",
        content: [
          "-- Ensure that Car Parker is NOT in operation while parking the car on any platform.",
          "-- Park the vehicle only when the desired platform is in the correct parking position.",
          "-- Remove any roof racks and fixed antennas if they are crossing the limit of maximum allowable height. Push in retractable antennas.",
          "-- Park only roadworthy and standard vehicle, which are suitable for the system, dimensions.",
          "-- Park the vehicle always in forward direction and drive until front LH wheel touches the wheel stopper.",
          "-- Always ensure that wheel stopper is adjusted to your vehicle and securely fastened.",
          "-- Give your attention to the limited headroom while coming out from the system.",
          "-- Ensure to adjust the wheel stopper in such a way that no part of vehicle is fouling with system structural members.",
          '-- When vehicle is parked on platform, PUT THE HAND BRAKE ON and switch your vehicle IN FIRST GEAR. If you have an automatic transmission, set the gearshift lever in "PARK" (P) position.',
        ].join("\n"),
      },
      {
        title: "2   CAR PARKING OPERATION PROCEDURE:",
        content: [
          "-- Trained person should only operate Car Parking Systems. In case of new operators, please ensure that they undergo parking in, Parking out and system operation training.",
          "-- Ensure that there is no person, animal or any object inside the system before it is operated.",
          "-- Car parking Systems to be operated in Auto mode only.",
          "-- Make sure that your feet and or other parts of your body are well away from potentially dangerous parts of the platform.",
          "-- In case of abnormality such as heavy noise in system, tilting of platform, smoke from cables, panels, JBs, Operators boxes, entry of persons or animals from side, press the Emergency stop Push button mounted on Operator box.",
          "-- Full concentration is necessary while parking the car in the parker equipment.",
          "-- Reverse parking is not safe.",
          "-- Only TEDRA Service person is authorized to handle the system in manual mode.",
          "-- If the fault code on operator box is not being reset, inform TEDRA Service representative.",
          "-- The platform of parking system should be fully secured top end position to get it locked. Risk of falling if the platform is not locked. Never stand under UN secured raised platform.",
        ].join("\n"),
      },
      {
        title: "3   DO'S:",
        content: [
          "-- Keep persons, animals and baggage away from the potentially dangerous areas of platform.",
          "-- Close the door of control panel in normal time to avoid risk of shock and to prevent entry of dust particles.",
          "-- Keep the Emergency Stop push button on operator panel in pressed position when machine is not in operation.",
          "-- While parking your vehicle on the Car parker platform – Always Use Hand brake and put the vehicle in FIRST gear.",
          "-- Approach the parker with very slow speed to avoid damage to the wheel stopper & platform assembly.",
          "-- Allow the operation cycle of parker equipment to complete before you drive your car into the system.",
        ].join("\n"),
      },
      {
        title: "4   DONT'S:",
        content: [
          "-- Do NOT operate the system if people or animals are inside the system.",
          "-- Do NOT enter into car parking pit unless it is authorized by parking shift in-charge through work permit.",
          "-- Do NOT enter in car parking systems from any sides when it is in operation.",
          "-- Do NOT RELEASE / LEAVE the KEY when the system is in operation. In case, there is any abnormality, JUST PRESS the Emergency Stop button.",
          "-- Do NOT drive OVER the wheel stop while parking the car on to the platform.",
          "-- Never let the passengers and pets get in or out of vehicle while it is on the platform.",
          "-- Never make any repairs to the vehicles when those are on the system platform.",
          "-- Do NOT allow any person to sit or sleep in the vehicle when it is parked in the system.",
          "-- Do NOT attempt to perform any work on the parking system on yourself.",
          "-- Never load or unload the vehicle when it is parked onto the system platform.",
          "-- Do NOT drive into the parker while using / speaking over the cell phone.",
          "-- Never reach the platform outlines.",
          "-- Do NOT wash the vehicle while it is on the parker platform.",
        ].join("\n"),
      },
      {
        title: "5   OTHER PRECAUTIONS:",
        content: [
          "-- Safety fences are to be provided in order to provide protection for the park pits from the entry of persons, animals from any other sides except front side.",
          "-- Lighting, ventilation, fire extinguishers and fire alarm systems.",
          "-- In order to ensure the safety for human and equipment, the proper & reliable earthing has to be made for machine as specified in approved drawings.",
          "-- Except from entry side no other access are allowed in the system.",
          "-- Maintain the machine area and machine platforms clean and dust free.",
          "-- Restrict the cars of more than 2000 kg weight to enter into mechanized car parking systems.",
          "-- Enter into AMC for the planned preventive maintenance of the systems.",
          "-- Prevent the entry of rainwater into the pits and dripping of water on system parts.",
          "-- To arrange the training to valets and operators at a regular interval.",
          "-- Display this information & circulate for information to ALL users & operators.",
          "-- Take steps to prevent unattended pet animals, rats, other rodents from going into the Car parking equipment areas.",
        ].join("\n"),
      },
    ],
    []
  );

  const [customSections, setCustomSections] = useState([]);
  const [termCategories, setTermCategories] = useState([]);
  const [loadingTerms, setLoadingTerms] = useState(false);
  const [selectedTerms, setSelectedTerms] = useState([]);
  const [openCategories, setOpenCategories] = useState({});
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
    setStep(1);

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

    // Fetch Term Categories & Terms (just like Quotation)
    setLoadingTerms(true);
    fetch(`${BASE_API.replace(/\/$/, "")}/quotation/term-categories/`, { headers })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const cats = Array.isArray(data) ? data : data?.results || [];
        setTermCategories(cats);
        setOpenCategories({});

        const hasExistingTerms =
          Array.isArray(amcContract?.terms_and_conditions) &&
          amcContract.terms_and_conditions.length > 0;

        if (hasExistingTerms) {
          setSelectedTerms(amcContract.terms_and_conditions);
        } else {
          const defaults = [];
          cats.forEach((cat) => {
            if (Array.isArray(cat.terms)) {
              cat.terms.forEach((term) => {
                const isDefAmc =
                  term.is_default_amc === true ||
                  term.is_default_amc === "true" ||
                  term.is_default_amc == 1;
                if (isDefAmc && term.is_active !== false) {
                  defaults.push({
                    id: term.id,
                    category_id: cat.id,
                    category_name: cat.name,
                    name: term.name,
                    description: term.description,
                    table_data: term.table_data || null,
                  });
                }
              });
            }
          });
          setSelectedTerms(defaults);
        }
      })
      .catch(() => setTermCategories([]))
      .finally(() => setLoadingTerms(false));
  }, [open, token, BASE_API, CUSTOMER_API_URL, PRODUCT_API_URL, STAFF_API_URL, amcContract]);

  // Fetch sites for the selected customer
  useEffect(() => {
    if (!open || !formData.customer) {
      setCustomerSites([]);
      return;
    }

    const custId =
      typeof formData.customer === "object"
        ? formData.customer?.id
        : formData.customer;

    if (!custId) {
      setCustomerSites([]);
      return;
    }

    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    setLoadingSites(true);
    fetch(`${SITE_API_URL}?customer=${custId}&limit=1000`, { headers })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data.results) ? data.results : Array.isArray(data) ? data : [];
        setCustomerSites(list);

        // If a site is selected (e.g. from initialProject), sync its physical address!
        if (formData.site && list.length > 0) {
          const matchedSite = list.find((s) => String(s.id) === String(formData.site));
          if (matchedSite) {
            const fullSiteAddr = [
              matchedSite.address,
              matchedSite.city,
              matchedSite.state,
              matchedSite.pincode,
            ]
              .filter(Boolean)
              .join(", ");
            if (fullSiteAddr) {
              setFormData((prev) => {
                const needsPhysicalAddr =
                  !prev.site_address ||
                  (matchedSite.address && !prev.site_address.includes(matchedSite.address));
                return needsPhysicalAddr
                  ? {
                    ...prev,
                    site_address: fullSiteAddr,
                    latitude: matchedSite.latitude || prev.latitude,
                    longitude: matchedSite.longitude || prev.longitude,
                    location_url: matchedSite.location_url || prev.location_url,
                  }
                  : prev;
              });
            }
          }
        }
      })
      .catch(() => setCustomerSites([]))
      .finally(() => setLoadingSites(false));
  }, [open, formData.customer, formData.site, SITE_API_URL, token]);

  // Set initial form data
  useEffect(() => {
    if (!open) return;
    setStep(1);
    if (!amcContract) {
      setCustomSections(AMC_STANDARD_SCHEDULE_TEMPLATE);
    }

    if (amcContract) {
      if (Array.isArray(amcContract.custom_sections) && amcContract.custom_sections.length > 0) {
        setCustomSections(amcContract.custom_sections);
      } else {
        setCustomSections(AMC_STANDARD_SCHEDULE_TEMPLATE);
      }
      if (Array.isArray(amcContract.terms_and_conditions)) {
        setSelectedTerms(amcContract.terms_and_conditions);
      }
      const siteIdVal = amcContract.site
        ? String(typeof amcContract.site === "object" ? amcContract.site.id : amcContract.site)
        : "";
      setFormData({
        contract_id: amcContract.contract_id || "",
        customer: amcContract.customer || amcContract.customer_details?.id || "",
        site: siteIdVal,
        product: amcContract.product || "",
        gst_type: amcContract.gst_type || "CGST_SGST",
        amc_type: amcContract.amc_type || "comprehensive",
        has_extra_tax: Boolean(
          amcContract.has_extra_tax ||
          amcContract.tax_type ||
          Number(amcContract.tax_value || 0) > 0 ||
          Number(amcContract.tax_amount || 0) > 0
        ),
        show_price_breakdown: Boolean(amcContract.show_price_breakdown),
        tax_type: amcContract.tax_type || "",
        tax_mode: amcContract.tax_mode || "percentage",
        tax_value:
          amcContract.tax_value !== undefined &&
            amcContract.tax_value !== null &&
            Number(amcContract.tax_value) > 0
            ? String(amcContract.tax_value)
            : "",
        start_date: amcContract.start_date || "",
        end_date: amcContract.end_date || "",
        annual_value: amcContract.annual_value ? String(amcContract.annual_value) : "0",
        payment_frequency: amcContract.payment_frequency || "quarterly",
        service_frequency: amcContract.service_frequency || "quarterly",
        no_of_visits:
          amcContract.no_of_visits !== undefined && amcContract.no_of_visits !== null
            ? amcContract.no_of_visits
            : 4,
        site_address: amcContract.site_address || "",
        latitude: amcContract.latitude || null,
        longitude: amcContract.longitude || null,
        location_url: amcContract.location_url || "",
        support_coordinator:
          amcContract.support_coordinator || amcContract.support_coordinator_details?.id || "",
        scope_of_support: amcContract.scope_of_support || "",
      });
      setProductItems(
        normalizeProductItemsForForm(
          amcContract.product_items,
          amcContract.product,
          products,
          { includeGst: true }
        )
      );
    } else if (initialProject) {
      let prodName = Array.isArray(initialProject.product)
        ? initialProject.product[0] || ""
        : typeof initialProject.product === "string"
          ? initialProject.product
          : "";
      prodName = String(prodName || "").trim();
      if (/^\d+$/.test(prodName) && products.length > 0) {
        const foundP = products.find((p) => String(p.id) === prodName);
        if (foundP) prodName = foundP.name || foundP.product_name || "";
        else prodName = "";
      } else if (/^\d+$/.test(prodName) || prodName.toLowerCase() === "product") {
        prodName = "";
      }

      const projSiteVal = initialProject.site
        ? String(typeof initialProject.site === "object" ? initialProject.site.id : initialProject.site)
        : "";

      // Resolve site physical installation address first, followed by city and state
      const siteDetails =
        initialProject.site_details ||
        (typeof initialProject.site === "object" ? initialProject.site : null);

      let initialAddr = "";
      if (siteDetails) {
        initialAddr = [
          siteDetails.address,
          siteDetails.city,
          siteDetails.state,
          siteDetails.pincode,
        ]
          .filter(Boolean)
          .join(", ");
      }

      if (!initialAddr && projSiteVal && customerSites.length > 0) {
        const foundSite = customerSites.find((s) => String(s.id) === String(projSiteVal));
        if (foundSite) {
          initialAddr = [
            foundSite.address,
            foundSite.city,
            foundSite.state,
            foundSite.pincode,
          ]
            .filter(Boolean)
            .join(", ");
        }
      }

      if (!initialAddr) {
        initialAddr = [
          initialProject.customer_details?.billing_address ||
          initialProject.customer_details?.address,
          initialProject.customer_details?.city,
          initialProject.customer_details?.state,
          initialProject.customer_details?.pin_code ||
          initialProject.customer_details?.pincode,
        ]
          .filter(Boolean)
          .join(", ");
      }

      setFormData({
        contract_id: "Auto Generated",
        customer: initialProject.customer || initialProject.customer_details?.id || "",
        site: projSiteVal,
        product: prodName,
        gst_type: initialProject.gst_type || "CGST_SGST",
        amc_type: "comprehensive",
        has_extra_tax: false,
        show_price_breakdown: false,
        tax_type: "",
        tax_mode: "percentage",
        tax_value: "",
        start_date: initialProject.amc_start_date || initialProject.start_date || "",
        end_date: initialProject.amc_end_date || "",
        annual_value: initialProject.project_value ? String(initialProject.project_value) : "0",
        payment_frequency: "quarterly",
        service_frequency: "quarterly",
        no_of_visits: 4,
        site_address: initialAddr || "",
        support_coordinator:
          initialProject.project_executive ||
          initialProject.project_executive_details?.id ||
          "",
        scope_of_support: initialProject.project_scope_requirements || "",
      });
      setProductItems(
        normalizeProductItemsForForm(
          initialProject.product_items,
          initialProject.product,
          products,
          { includeGst: true }
        )
      );
    } else if (initialCustomer) {
      let firstProd = Array.isArray(initialCustomer.product_purchased)
        ? typeof initialCustomer.product_purchased[0] === "object"
          ? initialCustomer.product_purchased[0]?.product
          : initialCustomer.product_purchased[0]
        : "";
      firstProd = String(firstProd || "").trim();
      if (/^\d+$/.test(firstProd) && products.length > 0) {
        const foundP = products.find((p) => String(p.id) === firstProd);
        if (foundP) firstProd = foundP.name || foundP.product_name || "";
        else firstProd = "";
      } else if (/^\d+$/.test(firstProd) || firstProd.toLowerCase() === "product") {
        firstProd = "";
      }

      setFormData({
        contract_id: "Auto Generated",
        customer: initialCustomer.id || "",
        site: "",
        product: firstProd || "",
        gst_type: "CGST_SGST",
        amc_type: "comprehensive",
        has_extra_tax: false,
        show_price_breakdown: false,
        tax_type: "",
        tax_mode: "percentage",
        tax_value: "",
        start_date: initialCustomer.amc_start_date || "",
        end_date: initialCustomer.amc_end_date || "",
        annual_value: initialCustomer.project_value ? String(initialCustomer.project_value) : "0",
        payment_frequency: "quarterly",
        service_frequency: "quarterly",
        no_of_visits: 4,
        site_address:
          [
            initialCustomer.billing_address || initialCustomer.address,
            initialCustomer.city,
            initialCustomer.state,
            initialCustomer.pin_code || initialCustomer.pincode,
          ]
            .filter(Boolean)
            .join(", ") || "",
        support_coordinator:
          initialCustomer.sales_executive ||
          initialCustomer.sales_executive_details?.id ||
          (!isAdmin && userInfo?.id ? userInfo.id : ""),
        scope_of_support: "",
      });
      const custProds =
        initialCustomer.product_purchased ||
        initialCustomer.product_purchased_list ||
        [];
      setProductItems(
        normalizeProductItemsForForm([], custProds, products, { includeGst: true })
      );
    } else {
      setFormData({
        contract_id: "Auto Generated",
        customer: "",
        site: "",
        product: "",
        gst_type: "CGST_SGST",
        amc_type: "comprehensive",
        has_extra_tax: false,
        show_price_breakdown: false,
        tax_type: "",
        tax_mode: "percentage",
        tax_value: "",
        start_date: "",
        end_date: "",
        annual_value: "0",
        payment_frequency: "quarterly",
        service_frequency: "quarterly",
        no_of_visits: 4,
        site_address: "",
        support_coordinator: !isAdmin && userInfo?.id ? userInfo.id : "",
        scope_of_support: "",
      });
      setProductItems([]);
    }
  }, [open, amcContract, initialProject, initialCustomer, isAdmin, userInfo, products]);

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    const nextVal = type === "checkbox" ? checked : value;

    if (name === "customer" && nextVal) {
      const foundCust = customers.find((c) => String(c.id) === String(value));
      if (foundCust) {
        setFormData((prev) => ({
          ...prev,
          customer: value,
          site: "",
          support_coordinator:
            prev.support_coordinator ||
            foundCust.sales_executive ||
            foundCust.sales_executive_details?.id ||
            "",
          annual_value:
            prev.annual_value !== "0"
              ? prev.annual_value
              : foundCust.project_value
                ? String(foundCust.project_value)
                : "0",
          start_date: prev.start_date || foundCust.amc_start_date || "",
          end_date: prev.end_date || foundCust.amc_end_date || "",
          site_address:
            prev.site_address ||
            [
              foundCust.billing_address || foundCust.address,
              foundCust.city,
              foundCust.state,
              foundCust.pin_code || foundCust.pincode,
            ]
              .filter(Boolean)
              .join(", ") ||
            "",
        }));
        return;
      }
    }

    setFormData((prev) => {
      const updated = { ...prev, [name]: nextVal };
      if (name === "has_extra_tax" || name === "tax_mode" || name === "tax_value") {
        const { gstTotal, subtotal } = computeProductItemsGstSummary(
          productItems,
          updated.gst_type
        );
        const { taxAmount: extraAmt } = computeTaxSummary(
          productItems,
          Boolean(updated.has_extra_tax),
          updated.tax_mode || "percentage",
          updated.tax_value || 0
        );
        const nextTotal = Math.round((subtotal + gstTotal + extraAmt) * 100) / 100;
        if (subtotal > 0 || gstTotal > 0 || extraAmt > 0) {
          updated.annual_value = String(nextTotal);
        }
      }
      return updated;
    });
  };

  const handleGstTypeChange = (nextGstType) => {
    setFormData((prev) => {
      const { subtotal, gstTotal } = computeProductItemsGstSummary(
        productItems,
        nextGstType
      );
      const { taxAmount: extraAmt } = computeTaxSummary(
        productItems,
        Boolean(prev.has_extra_tax),
        prev.tax_mode || "percentage",
        prev.tax_value || 0
      );
      const nextTotal = Math.round((subtotal + gstTotal + extraAmt) * 100) / 100;
      return {
        ...prev,
        gst_type: nextGstType,
        annual_value:
          subtotal > 0 || gstTotal > 0 || extraAmt > 0
            ? String(nextTotal)
            : prev.annual_value,
      };
    });
  };

  const handleSiteChange = (e) => {
    const sId = e.target.value;
    const chosenSite = customerSites.find((s) => String(s.id) === String(sId));
    if (chosenSite) {
      const fullSiteAddr = [chosenSite.address, chosenSite.city, chosenSite.state, chosenSite.pincode]
        .filter(Boolean)
        .join(", ");
      const hasSiteProducts =
        (Array.isArray(chosenSite.product_items) && chosenSite.product_items.length > 0) ||
        (Array.isArray(chosenSite.products) && chosenSite.products.length > 0);
      const normalizedSiteItems =
        hasSiteProducts && productItems.length === 0
          ? normalizeProductItemsForForm(
              chosenSite.product_items,
              chosenSite.products,
              products,
              { includeGst: true }
            )
          : [];
      const { subtotal: siteSub, gstTotal: siteGst } = computeProductItemsGstSummary(
        normalizedSiteItems,
        formData.gst_type
      );
      setFormData((prev) => ({
        ...prev,
        site: sId,
        site_address: fullSiteAddr || prev.site_address,
        latitude: chosenSite.latitude || prev.latitude,
        longitude: chosenSite.longitude || prev.longitude,
        location_url: chosenSite.location_url || prev.location_url,
        product:
          normalizedSiteItems.length > 0
            ? normalizedSiteItems.map((it) => it.name).join(", ")
            : prev.product,
        annual_value:
          normalizedSiteItems.length > 0 && prev.annual_value === "0"
            ? String(Math.round((siteSub + siteGst) * 100) / 100)
            : chosenSite.amount && prev.annual_value === "0"
              ? String(chosenSite.amount)
              : prev.annual_value,
        scope_of_support:
          prev.scope_of_support ||
          `Routine preventive maintenance and inspection for site: ${chosenSite.name}${chosenSite.site_shortcut ? ` (${chosenSite.site_shortcut})` : ""
          }. Parking System: ${chosenSite.site_type || "N/A"}. Supervisor: ${chosenSite.owner_name || "N/A"
          } (${chosenSite.owner_contact || "N/A"}).`,
      }));

      if (normalizedSiteItems.length > 0) {
        setProductItems(normalizedSiteItems);
      }
    } else {
      setFormData((prev) => ({ ...prev, site: sId }));
    }
  };

  const handleServiceFrequencyChange = (e) => {
    const val = e.target.value;
    const opt = serviceFrequencyOptions.find((o) => o.id === val);
    setFormData((prev) => ({
      ...prev,
      service_frequency: val,
      no_of_visits:
        opt?.defaultVisits !== null && opt?.defaultVisits !== undefined
          ? opt.defaultVisits
          : prev.no_of_visits,
    }));
  };

  const handleProductItemsChange = (nextItems) => {
    setProductItems(nextItems);
    const names = nextItems.map((it) => it.name).filter(Boolean).join(", ");
    setFormData((prev) => {
      const { subtotal, gstTotal } = computeProductItemsGstSummary(
        nextItems,
        prev.gst_type
      );
      const { taxAmount: extraAmt } = computeTaxSummary(
        nextItems,
        prev.has_extra_tax,
        prev.tax_mode,
        prev.tax_value
      );
      const combined = Math.round((subtotal + gstTotal + extraAmt) * 100) / 100;
      return {
        ...prev,
        product: names,
        annual_value:
          subtotal > 0 || gstTotal > 0 || extraAmt > 0 ? String(combined) : prev.annual_value,
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.customer) {
      Swal.fire("Required", "Please select a Customer.", "warning");
      return;
    }

    const cleanItems = sanitizeProductItemsForPayload(productItems, {
      includeGst: true,
      gstType: formData.gst_type,
    });
    if (cleanItems.length === 0 && !formData.product) {
      Swal.fire("Required", "Please specify at least one Product.", "warning");
      return;
    }

    if (!formData.start_date || !formData.end_date) {
      Swal.fire("Required", "Please enter Start Date and End Date.", "warning");
      return;
    }

    setLoading(true);

    try {
      const custId =
        typeof formData.customer === "object"
          ? formData.customer?.id
          : parseInt(formData.customer, 10);
      const coordId =
        typeof formData.support_coordinator === "object"
          ? formData.support_coordinator?.id
          : formData.support_coordinator
            ? parseInt(formData.support_coordinator, 10)
            : null;

      let finalProduct =
        cleanItems.map((it) => it.name).join(", ") ||
        (typeof formData.product === "object"
          ? formData.product?.name || formData.product?.value || ""
          : String(formData.product || ""));
      finalProduct = finalProduct.trim();
      if (/^\d+$/.test(finalProduct) && products.length > 0) {
        const found = products.find((p) => String(p.id) === finalProduct);
        if (found) finalProduct = found.name || found.product_name || "";
      }
      if (/^\d+$/.test(finalProduct) || finalProduct.toLowerCase() === "product") {
        finalProduct = "";
      }

      const { gstTotal } = computeProductItemsGstSummary(cleanItems, formData.gst_type);
      const { taxAmount: extraTaxAmt } = computeTaxSummary(
        cleanItems,
        formData.has_extra_tax,
        formData.tax_mode,
        formData.tax_value
      );
      const combinedTaxAmount = Math.round((gstTotal + (formData.has_extra_tax ? extraTaxAmt : 0)) * 100) / 100;

      const payload = {
        customer: custId,
        site: formData.site ? parseInt(formData.site, 10) : null,
        project: initialProject?.id ? parseInt(initialProject.id, 10) : null,
        product: finalProduct,
        product_items: cleanItems,
        gst_type: formData.gst_type || "CGST_SGST",
        amc_type: formData.amc_type,
        has_extra_tax: Boolean(formData.has_extra_tax),
        show_price_breakdown: Boolean(formData.show_price_breakdown),
        tax_type: formData.has_extra_tax ? (formData.tax_type || "").trim() : "",
        tax_mode: formData.has_extra_tax ? formData.tax_mode || "percentage" : "percentage",
        tax_value: formData.has_extra_tax ? Math.max(0, parseFloat(formData.tax_value) || 0) : 0,
        tax_amount: combinedTaxAmount,
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
        annual_value: formData.annual_value ? parseFloat(formData.annual_value) : 0.0,
        payment_frequency: formData.payment_frequency,
        service_frequency: formData.service_frequency || "quarterly",
        no_of_visits:
          formData.no_of_visits !== "" && formData.no_of_visits !== null
            ? parseInt(formData.no_of_visits, 10)
            : 4,
        site_address: formData.site_address || "",
        latitude: formData.latitude || null,
        longitude: formData.longitude || null,
        location_url: formData.location_url || "",
        support_coordinator: coordId,
        scope_of_support: formData.scope_of_support || "",
        custom_sections: customSections,
        terms_and_conditions: selectedTerms,
      };

      const isEdit = !!amcContract?.id;
      const url = isEdit ? `${API_URL}${amcContract.id}/` : API_URL;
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
        let errorMsg = "Failed to save AMC contract.";
        if (typeof errorData === "object") {
          errorMsg = Object.entries(errorData)
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
            .join("\n");
        }
        throw new Error(errorMsg);
      }

      const savedData = await res.json();

      // Dispatch custom notification for real-time drawer update
      const customNotif = {
        id: `custom_amc_${savedData.id || Date.now()}`,
        title: isEdit ? "AMC Contract Updated" : "New AMC Contract Created",
        description: `AMC contract ${savedData.contract_id || `#${savedData.id}`} created for client.`,
        type: "amc",
        amcId: savedData.id,
        targetUrl: `/amc?amcId=${savedData.id}`,
        time: "Just now",
        timestamp: Date.now(),
        read: false,
        priority: "high",
        badge: isEdit ? "AMC Edit" : "New AMC",
      };

      const existingNotifs = JSON.parse(localStorage.getItem("crm_custom_notifs") || "[]");
      localStorage.setItem("crm_custom_notifs", JSON.stringify([customNotif, ...existingNotifs]));
      window.dispatchEvent(new Event("crm_notification_updated"));

      Swal.fire("Success", `AMC Contract ${isEdit ? "updated" : "created"} successfully!`, "success");

      if (onSuccess) onSuccess(savedData);
      onClose();
    } catch (err) {
      console.error("Save AMC contract error:", err);
      Swal.fire("Error", err.message || "Failed to save AMC contract.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadStandardSchedule = () => {
    setCustomSections(AMC_STANDARD_SCHEDULE_TEMPLATE);
  };

  const handleAddCustomSection = (placement = "schedule") => {
    setCustomSections((prev) => [
      ...prev,
      { placement, title: "", content: "" },
    ]);
  };

  const handleUpdateCustomSection = (index, field, value) => {
    setCustomSections((prev) =>
      prev.map((sec, idx) => (idx === index ? { ...sec, [field]: value } : sec))
    );
  };

  const handleRemoveCustomSection = (index) => {
    setCustomSections((prev) => prev.filter((_, idx) => idx !== index));
  };

  const toggleCategoryAccordion = (catId) => {
    setOpenCategories((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  const isTermSelected = (termId, catName, termName) =>
    selectedTerms.some(
      (st) =>
        st.id === termId ||
        (st.category_name === catName && st.name === termName)
    );

  const toggleTerm = (term, cat) => {
    const exists = isTermSelected(term.id, cat.name, term.name);
    if (exists) {
      setSelectedTerms((prev) =>
        prev.filter(
          (st) =>
            st.id !== term.id &&
            !(st.category_name === cat.name && st.name === term.name)
        )
      );
    } else {
      setSelectedTerms((prev) => [
        ...prev,
        {
          id: term.id,
          category_id: cat.id,
          category_name: cat.name,
          name: term.name,
          description: term.description,
          table_data: term.table_data || null,
        },
      ]);
    }
  };

  const toggleAllCategoryTerms = (cat) => {
    const activeCatTerms = (cat.terms || []).filter((t) => t.is_active !== false);
    const allSelected =
      activeCatTerms.length > 0 &&
      activeCatTerms.every((t) => isTermSelected(t.id, cat.name, t.name));

    if (allSelected) {
      setSelectedTerms((prev) =>
        prev.filter((st) => st.category_id !== cat.id && st.category_name !== cat.name)
      );
    } else {
      const existingOther = selectedTerms.filter(
        (st) => st.category_id !== cat.id && st.category_name !== cat.name
      );
      const newCatTerms = activeCatTerms.map((t) => ({
        id: t.id,
        category_id: cat.id,
        category_name: cat.name,
        name: t.name,
        description: t.description,
        table_data: t.table_data || null,
      }));
      setSelectedTerms([...existingOther, ...newCatTerms]);
    }
  };

  const handleTermDescriptionChange = (term, cat, newDesc) => {
    setSelectedTerms((prev) =>
      prev.map((st) =>
        st.id === term.id || (st.category_name === cat.name && st.name === term.name)
          ? { ...st, description: newDesc }
          : st
      )
    );
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in font-sans">
      <div className="bg-white rounded-xl shadow-xl border border-slate-100 max-w-2xl w-full mx-auto my-8 relative max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header Bar (Matching AddLeadForm) */}
        <div className="bg-white px-6 pt-6 pb-2 flex justify-between items-start">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              {amcContract ? "Edit AMC Contract" : "New AMC Contract"}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Manage contract parameters, visit frequency, and customer coverage
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-50 cursor-pointer"
            aria-label="Close"
          >
            <RxCross2 size={18} />
          </button>
        </div>

        {/* 3-Step Wizard Navigation Pill Bar */}
        <div className="px-3 sm:px-6 py-2 sm:py-2.5 bg-slate-50/80 border-y border-slate-100 flex items-center justify-between text-xs shrink-0 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap shrink-0">
            {[
              { num: 1, label: "Basic Details", count: 0 },
              { num: 2, label: "Page 1 & Schedule", count: customSections.length },
              { num: 3, label: "Terms & Conditions", count: selectedTerms.length },
            ].map((item, idx) => (
              <div key={item.num} className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {idx > 0 && <span className="text-slate-300 shrink-0">›</span>}
                <button
                  type="button"
                  onClick={() => setStep(item.num)}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    step === item.num
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      step === item.num ? "bg-white/20" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {item.num}
                  </span>
                  <span>{item.label}</span>
                  {item.count > 0 && (
                    <span
                      className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        step === item.num ? "bg-white/20 text-white" : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Form Main Body (Matching AddLeadForm) */}
        <div className="p-6 overflow-y-auto flex-1 scrollbar-thin">
          <form className="space-y-4 text-slate-800" onSubmit={handleSubmit}>

            {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* Contract ID */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Contract ID
                </label>
                <input
                  type="text"
                  name="contract_id"
                  value={formData.contract_id || "Auto Generated"}
                  disabled
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-500 font-medium h-[38px] cursor-not-allowed"
                />
              </div>

              {/* Customer */}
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
                      : amcContract?.customer_details &&
                        String(amcContract.customer_details.id) === String(formData.customer)
                        ? {
                          value: amcContract.customer_details.id,
                          label: `${amcContract.customer_details.company_name || amcContract.customer_details.name} (${amcContract.customer_details.customer_code || `#${amcContract.customer_details.id}`
                            })`,
                          raw: amcContract.customer_details,
                        }
                        : null
                  }
                  onChange={(opt) => {
                    const val = opt ? opt.value : "";
                    const foundCust =
                      opt?.raw || customers.find((c) => String(c.id) === String(val));
                    if (val && foundCust) {
                      setFormData((prev) => ({
                        ...prev,
                        customer: val,
                        site: "",
                        support_coordinator:
                          prev.support_coordinator ||
                          foundCust.sales_executive ||
                          foundCust.sales_executive_details?.id ||
                          "",
                        annual_value:
                          prev.annual_value !== "0"
                            ? prev.annual_value
                            : foundCust.project_value
                              ? String(foundCust.project_value)
                              : "0",
                        start_date: prev.start_date || foundCust.amc_start_date || "",
                        end_date: prev.end_date || foundCust.amc_end_date || "",
                        site_address:
                          prev.site_address ||
                          [
                            foundCust.billing_address || foundCust.address,
                            foundCust.city,
                            foundCust.state,
                            foundCust.pin_code || foundCust.pincode,
                          ]
                            .filter(Boolean)
                            .join(", "),
                      }));
                    } else {
                      setFormData((prev) => ({ ...prev, customer: val, site: "" }));
                    }
                  }}
                  placeholder="Search & select customer..."
                  required
                />
              </div>

              {/* Customer Site */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Customer Site <span className="text-slate-400 font-normal text-[11px]">(Link to parking site)</span>
                </label>
                <select
                  name="site"
                  value={formData.site}
                  onChange={handleSiteChange}
                  disabled={!formData.customer || loadingSites}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white h-[38px] disabled:bg-slate-50 cursor-pointer"
                >
                  <option value="">
                    {loadingSites
                      ? "Loading sites..."
                      : customerSites.length > 0
                        ? "Select Site (Auto-fills Address)"
                        : formData.customer
                          ? "No sites registered for customer"
                          : "Select a customer first"}
                  </option>
                  {customerSites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.site_shortcut ? `(${s.site_shortcut})` : ""} {s.city ? `· ${s.city}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* Products & Pricing */}
              <div className="md:col-span-2">
                <ProductPricingEditor
                  catalogProducts={products}
                  value={productItems}
                  onChange={handleProductItemsChange}
                  label="Products & Pricing"
                  required
                  showGst={true}
                  gstType={formData.gst_type}
                  onGstTypeChange={handleGstTypeChange}
                />

                {/* PDF Product Price Breakdown Option */}
                <div className="mt-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      name="show_price_breakdown"
                      checked={Boolean(formData.show_price_breakdown)}
                      onChange={handleChange}
                      className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <div>
                      <span className="block text-xs font-bold text-slate-800">
                        Show Product Price Breakdown (in AMC PDF)
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        {formData.show_price_breakdown
                          ? "Checked: AMC PDF will show individual per-product prices along with the Total Price."
                          : "Unchecked: AMC PDF will show only the combined Total Price across products (individual product prices hidden)."}
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* AMC Type */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  AMC Type
                </label>
                <select
                  name="amc_type"
                  value={formData.amc_type}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white h-[38px] cursor-pointer"
                >
                  {amcTypeOptions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Extra Taxes Option (Applies to Comprehensive & Non-Comprehensive AMCs) */}
              <ExtraTaxSection
                amcType={formData.amc_type}
                hasExtraTax={formData.has_extra_tax}
                taxType={formData.tax_type}
                taxMode={formData.tax_mode}
                taxValue={formData.tax_value}
                productItems={productItems}
                gstAmount={computeProductItemsGstSummary(productItems, formData.gst_type).gstTotal}
                onChange={handleChange}
                entityLabel="AMC"
                datalistId="amc-tax-type-suggestions"
              />

              {/* Start Date */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Start Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  name="start_date"
                  value={formData.start_date}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white h-[38px]"
                />
              </div>

              {/* End Date */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  End Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  name="end_date"
                  value={formData.end_date}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white h-[38px]"
                />
              </div>

              {/* Annual Value */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Annual Value (₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  name="annual_value"
                  value={formData.annual_value}
                  onChange={handleChange}
                  placeholder="0"
                  min="0"
                  step="any"
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white h-[38px]"
                />
              </div>

              {/* Payment Frequency */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Payment Frequency
                </label>
                <select
                  name="payment_frequency"
                  value={formData.payment_frequency}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white h-[38px] cursor-pointer"
                >
                  {paymentFrequencyOptions.map((pf) => (
                    <option key={pf.id} value={pf.id}>
                      {pf.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Site Maintenance & Routine Visits Block */}
              <div className="space-y-2 md:col-span-2 p-3.5 bg-slate-50/70 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between pb-1 border-b border-slate-200/80">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                    Site Maintenance & Routine Visits
                  </span>
                  <span className="text-[11px] text-blue-600 font-medium">Site-specific scheduling</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      Site Visit Frequency <span className="text-rose-500">*</span>
                    </label>
                    <select
                      name="service_frequency"
                      value={formData.service_frequency}
                      onChange={handleServiceFrequencyChange}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white h-[38px] cursor-pointer"
                    >
                      {serviceFrequencyOptions.map((sf) => (
                        <option key={sf.id} value={sf.id}>
                          {sf.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-600 flex items-center justify-between">
                      <span>
                        No. of Visits for this Site <span className="text-rose-500">*</span>
                      </span>
                      <span className="text-[10px] text-slate-400 font-normal">Annual / cycle total</span>
                    </label>
                    <input
                      type="number"
                      name="no_of_visits"
                      value={formData.no_of_visits}
                      onChange={handleChange}
                      placeholder="4"
                      min="0"
                      step="1"
                      required
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white h-[38px]"
                    />
                  </div>
                </div>
              </div>

              {/* Support Coordinator (Matching Assigned Executive from AddLeadForm) */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-600">
                  Support Coordinator
                  {!isAdmin && (
                    <span className="text-[11px] text-blue-600 font-normal ml-1.5">
                      (Auto-mapped to your logged-in account)
                    </span>
                  )}
                </label>
                <select
                  name="support_coordinator"
                  value={formData.support_coordinator}
                  onChange={handleChange}
                  disabled={!isAdmin && Boolean(formData.support_coordinator)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white h-[38px] disabled:bg-slate-50 disabled:text-slate-600 cursor-pointer disabled:cursor-not-allowed"
                >
                  <option value="">Select Executive</option>
                  {staffOptions.map((s) => {
                    const name =
                      s.name || `${s.first_name || ""} ${s.last_name || ""}`.trim() || s.username;
                    const email = s.email ? `(${s.email})` : "";
                    return (
                      <option key={s.id} value={s.id}>
                        {name} {email}
                      </option>
                    );
                  })}
                  {!isAdmin &&
                    userInfo?.id &&
                    !staffOptions.some((s) => String(s.id) === String(userInfo.id)) && (
                      <option value={userInfo.id}>
                        {userInfo.full_name || userInfo.first_name || userInfo.email || "My Account"}
                      </option>
                    )}
                </select>
              </div>

              {/* Site Address / Location */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-600">
                    Site Address / Location
                  </label>
                  <button
                    type="button"
                    onClick={() => setLocationModalOpen(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-600 hover:text-cyan-800 transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{formData.latitude && formData.longitude ? "Change Pin" : "📍 Pin on Map"}</span>
                  </button>
                </div>
                <input
                  type="text"
                  name="site_address"
                  value={formData.site_address}
                  onChange={handleChange}
                  placeholder="Site location for technician visits..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white h-[38px]"
                />
                {formData.latitude && formData.longitude && (
                  <div className="mt-1 flex items-center justify-between bg-cyan-50/80 border border-cyan-200/80 rounded-lg px-2.5 py-1 text-[11px] text-cyan-900">
                    <div className="flex items-center gap-1.5 font-medium truncate">
                      <MapPin className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                      <span>GPS: {Number(formData.latitude).toFixed(4)}, {Number(formData.longitude).toFixed(4)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`https://www.google.com/maps?q=${formData.latitude},${formData.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] font-bold text-cyan-700 hover:underline flex items-center gap-0.5"
                      >
                        <span>Preview</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, latitude: null, longitude: null, location_url: "" }))}
                        className="text-[10px] text-slate-400 hover:text-rose-600"
                        title="Remove coordinates"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Scope of Support */}
              <div className="space-y-1 md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600">
                  Scope of Support
                </label>
                <textarea
                  name="scope_of_support"
                  value={formData.scope_of_support}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Describe what is covered under this AMC — modules, support hours, on-site visits..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white leading-relaxed"
                />
              </div>

            </div>
            )}

            {step === 2 && (() => {
              const indexedSections = customSections.map((sec, idx) => ({ sec, idx }));
              const scheduleHeaderEntry = indexedSections.find(
                ({ sec }) => sec.section_key === "schedule_header" || sec.placement === "schedule_meta"
              );
              const page1Sections = indexedSections.filter(
                ({ sec }) =>
                  sec.placement === "page1" ||
                  sec.section_key === "page1_notes" ||
                  (sec.title || "").toLowerCase().startsWith("page 1")
              );
              const scheduleSections = indexedSections.filter(
                ({ sec }) =>
                  sec.section_key !== "schedule_header" &&
                  sec.placement !== "schedule_meta" &&
                  sec.placement !== "page1" &&
                  sec.section_key !== "page1_notes" &&
                  !(sec.title || "").toLowerCase().startsWith("page 1")
              );

              const updateScheduleHeader = (field, val) => {
                if (scheduleHeaderEntry) {
                  handleUpdateCustomSection(scheduleHeaderEntry.idx, field, val);
                } else {
                  setCustomSections((prev) => [
                    ...prev,
                    {
                      section_key: "schedule_header",
                      placement: "schedule_meta",
                      title: field === "title" ? val : "Schedule",
                      content:
                        field === "content"
                          ? val
                          : "Operating & Safety Instructions for Car Parking Systems",
                    },
                  ]);
                }
              };

              return (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div>
                      <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        2. Page 1 &amp; Schedule Template
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Maintain Page 1 notes and Schedule operating instructions for the AMC Agreement PDF
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleLoadStandardSchedule}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold hover:bg-blue-100 transition-colors cursor-pointer shrink-0"
                    >
                      <Sparkles size={13} />
                      <span>Load Standard Template</span>
                    </button>
                  </div>

                  {/* PAGE 1 SECTIONS */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Page 1
                        </span>
                        <span className="text-xs font-bold text-slate-700">
                          Agreement &amp; Commercial Notes ({page1Sections.length})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddCustomSection("page1")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-white text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <Plus size={12} />
                        <span>Add Page 1 Section</span>
                      </button>
                    </div>

                    {page1Sections.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                        No Page 1 sections added. Default Page 1 notes will be used.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {page1Sections.map(({ sec, idx }, pIdx) => (
                          <div key={idx} className="border border-slate-200 rounded-lg p-3.5 bg-white space-y-2.5 shadow-2xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-indigo-600 uppercase">
                                {sec.section_key === "page1_notes"
                                  ? "Page 1 — Default Commercial Notes"
                                  : `Page 1 — Section ${pIdx + 1}`}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveCustomSection(idx)}
                                className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Remove Section"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            {sec.section_key !== "page1_notes" && (
                              <input
                                type="text"
                                value={sec.title || ""}
                                onChange={(e) => handleUpdateCustomSection(idx, "title", e.target.value)}
                                placeholder="Page 1 Section Heading (optional)"
                                className="w-full px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white"
                              />
                            )}
                            <textarea
                              value={sec.content || ""}
                              onChange={(e) => handleUpdateCustomSection(idx, "content", e.target.value)}
                              rows={sec.section_key === "page1_notes" ? 5 : 3}
                              placeholder="Enter Page 1 notes (use -- for bullets, [br] for line breaks)..."
                              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white leading-relaxed"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* SCHEDULE SECTIONS */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-200">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-sky-50 text-sky-700 border border-sky-200">
                          {scheduleHeaderEntry?.sec?.title || "Schedule"}
                        </span>
                        <span className="text-xs font-bold text-slate-700">
                          {scheduleHeaderEntry?.sec?.content || "Operating & Safety Instructions"} ({scheduleSections.length})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddCustomSection("schedule")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-white text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <Plus size={12} />
                        <span>Add Schedule Section</span>
                      </button>
                    </div>

                    {/* Editable Schedule Heading & Subtitle */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-sky-50/40 border border-sky-100 rounded-lg">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-slate-600">
                          Schedule Heading
                        </label>
                        <input
                          type="text"
                          value={scheduleHeaderEntry?.sec?.title ?? "Schedule"}
                          onChange={(e) => updateScheduleHeader("title", e.target.value)}
                          placeholder="e.g. Schedule or Schedules"
                          className="w-full px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-slate-600">
                          Schedule Subtitle
                        </label>
                        <input
                          type="text"
                          value={
                            scheduleHeaderEntry?.sec?.content ??
                            "Operating & Safety Instructions for Car Parking Systems"
                          }
                          onChange={(e) => updateScheduleHeader("content", e.target.value)}
                          placeholder="Subtitle below Schedule heading"
                          className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white"
                        />
                      </div>
                    </div>

                    {scheduleSections.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                        No Schedule sections added. Default PDF Schedule will be used, or click &ldquo;Load Standard Template&rdquo;.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {scheduleSections.map(({ sec, idx }, sIdx) => (
                          <div key={idx} className="border border-slate-200 rounded-lg p-3.5 bg-white space-y-2.5 shadow-2xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-slate-400 uppercase">
                                Schedule — Section {sIdx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveCustomSection(idx)}
                                className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Remove Section"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <input
                              type="text"
                              value={sec.title || ""}
                              onChange={(e) => handleUpdateCustomSection(idx, "title", e.target.value)}
                              placeholder="Section Heading (e.g. 1 PROCEDURE FOR PARKING...)"
                              className="w-full px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white"
                            />
                            <textarea
                              value={sec.content || ""}
                              onChange={(e) => handleUpdateCustomSection(idx, "content", e.target.value)}
                              rows={4}
                              placeholder="Use -- at start of line for bullet points, [br] for line breaks..."
                              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white leading-relaxed"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {step === 3 && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      3. Commercial Terms &amp; Conditions Categories
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Select applicable categories and customize standard contractual terms for this AMC
                    </p>
                  </div>
                  <span className="self-start sm:self-auto text-xs font-semibold px-2.5 py-0.5 bg-blue-100 text-blue-700 rounded-full flex items-center gap-1 shrink-0">
                    <CheckCircle2 size={13} /> {selectedTerms.length} Selected
                  </span>
                </div>

                {loadingTerms ? (
                  <div className="py-12 text-center text-slate-400 text-xs animate-pulse">
                    Loading Terms Categories...
                  </div>
                ) : termCategories.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-lg">
                    No Terms &amp; Conditions categories found.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {termCategories.map((cat) => {
                      const activeCatTerms = (cat.terms || []).filter((t) => t.is_active !== false);
                      const selectedInCat = selectedTerms.filter(
                        (t) => t.category_id === cat.id || t.category_name === cat.name
                      );
                      const allSelected =
                        activeCatTerms.length > 0 &&
                        activeCatTerms.every((t) => isTermSelected(t.id, cat.name, t.name));
                      const isOpen = !!openCategories[cat.id];

                      return (
                        <div
                          key={cat.id}
                          className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-2xs"
                        >
                          <div
                            onClick={() => toggleCategoryAccordion(cat.id)}
                            className="bg-slate-50/80 hover:bg-slate-100/80 px-3 sm:px-4 py-2.5 flex flex-wrap sm:flex-nowrap justify-between items-center gap-2 cursor-pointer select-none transition-colors"
                          >
                            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                              {isOpen ? (
                                <ChevronDown size={16} className="text-slate-500 shrink-0" />
                              ) : (
                                <ChevronRight size={16} className="text-slate-500 shrink-0" />
                              )}
                              <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider truncate">
                                {cat.name}
                              </h5>
                            </div>
                            <div
                              className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="text-[10px] font-medium text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                                {selectedInCat.length} / {activeCatTerms.length} Selected
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleAllCategoryTerms(cat)}
                                className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold px-2 py-0.5 rounded hover:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap"
                              >
                                {allSelected ? "Deselect All" : "Select All"}
                              </button>
                            </div>
                          </div>

                          {isOpen && (
                            <div className="p-3 sm:p-4 space-y-3 divide-y divide-slate-100 border-t border-slate-200">
                              {activeCatTerms.length === 0 ? (
                                <p className="text-xs text-slate-400 italic">No terms in this category.</p>
                              ) : (
                                activeCatTerms.map((term) => {
                                  const selected = isTermSelected(term.id, cat.name, term.name);
                                  const selectedItem = selectedTerms.find(
                                    (st) =>
                                      st.id === term.id ||
                                      (st.category_name === cat.name && st.name === term.name)
                                  );

                                  return (
                                    <div key={term.id} className="pt-3 first:pt-0 flex items-start gap-2.5 sm:gap-3">
                                      <input
                                        type="checkbox"
                                        id={`amc-term-${term.id}`}
                                        checked={selected}
                                        onChange={() => toggleTerm(term, cat)}
                                        className="mt-1 h-4 w-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer shrink-0"
                                      />
                                      <div className="flex-1 min-w-0 space-y-1">
                                        <label
                                          htmlFor={`amc-term-${term.id}`}
                                          className="text-xs font-semibold text-slate-800 cursor-pointer flex items-center gap-2 flex-wrap"
                                        >
                                          <span className="break-words">{term.name}</span>
                                          {term.is_default_amc && (
                                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                              Auto-AMC
                                            </span>
                                          )}
                                        </label>
                                        {selected ? (
                                          <textarea
                                            value={selectedItem?.description ?? term.description ?? ""}
                                            onChange={(e) => handleTermDescriptionChange(term, cat, e.target.value)}
                                            rows={3}
                                            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-blue-500 bg-white leading-relaxed"
                                          />
                                        ) : (
                                          <p className="text-[11px] text-slate-400 line-clamp-2">
                                            {term.description}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons Panel (Matching AddLeadForm) */}
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 mt-6">
              <div>
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => Math.max(1, s - 1))}
                    className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-colors shadow-xs cursor-pointer"
                  >
                    Previous
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-colors shadow-xs cursor-pointer"
                >
                  Cancel
                </button>

                {step < 3 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => Math.min(3, s + 1))}
                    className="px-4 py-2 border border-blue-200 text-blue-600 bg-blue-50 rounded-lg text-xs font-semibold hover:bg-blue-100 transition-colors cursor-pointer"
                  >
                    Next
                  </button>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors shadow-sm shadow-blue-500/10 cursor-pointer disabled:opacity-50"
                >
                  {loading ? "Saving..." : amcContract ? "Update Contract" : "Save Contract"}
                </button>
              </div>
            </div>

          </form>
        </div>

      </div>

      <LocationPickerModal
        isOpen={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        initialLat={formData.latitude}
        initialLng={formData.longitude}
        initialAddress={formData.site_address}
        title="Pin AMC Site Location"
        onSelectLocation={({ latitude, longitude, address, location_url }) => {
          setFormData((prev) => ({
            ...prev,
            latitude,
            longitude,
            location_url,
            site_address: address || prev.site_address,
          }));
        }}
      />
    </div>
  );
}
