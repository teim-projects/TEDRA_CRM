/* eslint-disable react-refresh/only-export-components */
import React, { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  Table as TableIcon,
  FileText,
  AlertCircle,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  List,
  Bold,
  Info,
  MoreVertical,
} from "lucide-react";

// Global compulsory technical blocks included in every quotation and standard template
export const COMPULSORY_TECHNICAL_BLOCKS = [
  {
    id: 103,
    type: "bullets",
    listStyle: "number",
    title: "CONTROL SYSTEMS - Main Control Panel & Operating Panel",
    bullets: [
      {
        text: "**Main Control Panel:** Comprises of Inverter & PLC. Uses a computerized system controlling lateral & vertical movements, positioning of cars, automatic recall of pallets, and self-diagnostic error messages.",
        subPoints: [
          "Over / under voltage protection",
          "Over current protection and overload protection",
          "Error detection",
        ],
      },
      {
        text: "**Operating Panel:** Located outside the parking system. Comprises ten-key recall buttons / touch screen, key switch for supply on-off control, and emergency stop switch.",
        subPoints: [],
      },
    ],
  },
  {
    id: 104,
    type: "bullets",
    listStyle: "number",
    title: "SAFETY DEVICES:",
    intro: "The system is provided with the safety devices mentioned below",
    bullets: [
      "**Photo Sensor** - Mounted on front structural pillars; detects incomplete entry or obstruction and sounds warning buzzer.",
      "**Over-travel Limit Switches** - Fitted on top and bottom levels to prevent over-travel of lift in vertical movement.",
      "**Emergency Stop switch** - Installed inside operating panel to cut off power to main motor in emergency.",
      "**Parking guidance lamp** - Mounted in entrance room to guide parking on the pallet in the right position.",
      "**Impact softening device** - Mounted in the pit to take care of free fall of car lift impact.",
    ],
  },
  {
    id: 105,
    type: "bullets",
    listStyle: "bullet",
    title: "MAINTENANCE COST",
    bullets: [
      "Due to rigid design, the life of the equipment is conservatively expected to be at least 20 years.",
      "Noise pollution level depends on location and structure and is below 85 db.",
      "Self-diagnostic features in the computerised control panel make fault location easy and minimize downtime.",
      "One year warranty / Free Maintenance; thereafter Annual Maintenance Contract (AMC) shall be entered into.",
    ],
  },
];

const COMPULSORY_BLOCK_KEYS = ["control systems", "safety devices", "maintenance cost"];

export const ensureCompulsoryTechnicalSections = (sections = []) => {
  const safeSections = Array.isArray(sections) ? sections : [];
  const existingTitles = safeSections
    .flatMap((sec) => (Array.isArray(sec?.blocks) ? sec.blocks : []))
    .map((blk) => String(blk?.title || "").trim().toLowerCase());

  const missingBlocks = COMPULSORY_TECHNICAL_BLOCKS.filter((compBlk, idx) => {
    const key = COMPULSORY_BLOCK_KEYS[idx];
    return !existingTitles.some((t) => t.startsWith(key));
  }).map((blk, idx) => ({
    ...JSON.parse(JSON.stringify(blk)),
    id: Date.now() + idx + 1,
  }));

  if (missingBlocks.length === 0) {
    return safeSections;
  }

  if (safeSections.length === 0) {
    return [
      {
        id: Date.now(),
        title: "TECHNICAL DETAILS & SYSTEM SPECIFICATIONS",
        description: "",
        blocks: missingBlocks,
      },
    ];
  }

  return safeSections.map((sec, idx) =>
    idx === 0
      ? {
          ...sec,
          blocks: [...(Array.isArray(sec?.blocks) ? sec.blocks : []), ...missingBlocks],
        }
      : sec
  );
};

// Standard TEDRA Proposal Template pre-configured with Technical Details & System Specifications
export const STANDARD_DS_AQUA_PROPOSAL_SECTIONS = [
  {
    id: 1,
    title: "TECHNICAL DETAILS & SYSTEM SPECIFICATIONS",
    description: "",
    blocks: [
      {
        id: 101,
        type: "table",
        title: "Technical Details & System Specifications",
        headers: ["NO", "PART NAME", "CONTENTS"],
        rows: [
          ["1", "MODEL", "_________________________"],
          ["2", "QUANTITY", "________________________"],
          [
            "3",
            "CAR DIMENSIONS",
            {
              subRows: [
                ["LENGTH", "4900 MM"],
                ["WIDTH", "2100 MM"],
                ["HEIGHT", "2000 MM/1700 MM"],
                ["WEIGHT", "2000 KG"],
              ],
            },
          ],
          [
            "4",
            "LIFTING SYSTEM",
            {
              subRows: [
                ["TYPE", "WIRE ROPE"],
                ["MOTOR", "30 KW"],
                ["SPEED", "60-90M/MIN"],
                ["DRIVE", "GEARED MOTOR WITH BRAKE"],
              ],
            },
          ],
          [
            "5",
            "SLIDING SYSTEM",
            {
              subRows: [
                ["MOTOR", "1.5 KW/2 HP"],
                ["SPEED", "9M/MIN"],
                ["DRIVE", "GEARED MOTOR WITH BRAKE"],
              ],
            },
          ],
          [
            "6",
            "POWER SUPPLY",
            {
              subRows: [
                ["MAIN", "AC 415V, 3 PH, 50 Hz"],
                ["LIGHTING", "AC 220V, 1 PH, 50 Hz"],
              ],
            },
          ],
          ["7", "OPERATION", "TOUCH SCREEN"],
          ["8", "CONTROL", "PLC"],
          ["9", "PALLET THICKNESS", "4.5MM - CHECKER SHEET"],
          [
            "10",
            "SAFETY DEVICES",
            {
              subRows: [
                ["PARKING GUIDANCE LAMP WHICH WILL SOUND AN ALARM IF THE DOOR IS OPENED OR CAR IS NOT PARKED IN PROPER POSITION."],
                ["EMERGENCY STOP SWITCH"],
                ["IMPACT SOFTENING DEVICE"],
                ["PHOTO SENSORS"],
              ],
            },
          ],
          ["11", "FINISHING", "FIRE RETARDANT PAINT"],
          ["12", "COLOR CODE", "FIROZA BLUE"],
        ],
      },
      {
        id: 102,
        type: "note",
        content: "NOTE: The above specifications are indicative and subject to change.",
      },
      ...JSON.parse(JSON.stringify(COMPULSORY_TECHNICAL_BLOCKS)),
    ],
  },
];

const formatWithUnit = (val, unit) => {
  if (val === undefined || val === null) return "";
  const str = String(val).trim();
  if (!str) return "";
  return /[a-zA-Z]/.test(str) ? str : `${str} ${unit}`;
};

const getProductSpecPreset = (productName = "") => {
  const lower = String(productName).toLowerCase();
  if (lower.includes("puzzle")) {
    return {
      liftingType: "CHAIN / WIRE ROPE",
      liftingMotor: "2.2 KW / 3 HP",
      liftingSpeed: "4-6 M/MIN",
      liftingDrive: "GEARED MOTOR WITH BRAKE",
      slidingMotor: "0.75 KW / 1 HP",
      slidingSpeed: "7-10 M/MIN",
      slidingDrive: "GEARED MOTOR WITH BRAKE",
      powerMain: "AC 415V, 3 PH, 50 Hz",
      powerLighting: "AC 220V, 1 PH, 50 Hz",
      operation: "RFID / KEYPAD / TOUCH SCREEN",
      control: "PLC",
      palletThickness: "3.5MM – CHECKER SHEET",
      finishing: "FIRE RETARDANT PAINT",
      colorCode: "FIROZA BLUE",
      defaultLength: "5000 MM",
      defaultWidth: "2100 MM",
      defaultHeight: "2000 MM/1700 MM",
      defaultWeight: "2000 KG",
    };
  }
  if (lower.includes("stack") || lower.includes("hydraulic") || lower.includes("2-post") || lower.includes("two-post")) {
    return {
      liftingType: "HYDRAULIC CYLINDER & CHAIN",
      liftingMotor: "2.2 KW / 3 HP",
      liftingSpeed: "4-5 M/MIN",
      liftingDrive: "HYDRAULIC POWER PACK",
      slidingMotor: "N/A",
      slidingSpeed: "N/A",
      slidingDrive: "N/A",
      powerMain: "AC 415V, 3 PH, 50 Hz",
      powerLighting: "AC 220V, 1 PH, 50 Hz",
      operation: "PUSH BUTTON / KEY SWITCH",
      control: "RELAY / PLC",
      palletThickness: "3.5MM – CHECKER SHEET",
      finishing: "POWDER COATED / FIRE RETARDANT PAINT",
      colorCode: "FIROZA BLUE",
      defaultLength: "4900 MM",
      defaultWidth: "2100 MM",
      defaultHeight: "2000 MM/1700 MM",
      defaultWeight: "2000 KG",
    };
  }
  // Default: Tower Type Car Parking System
  return {
    liftingType: "WIRE ROPE",
    liftingMotor: "30 KW",
    liftingSpeed: "60-90M/MIN",
    liftingDrive: "GEARED MOTOR WITH BRAKE",
    slidingMotor: "1.5 KW/2 HP",
    slidingSpeed: "9M/MIN",
    slidingDrive: "GEARED MOTOR WITH BRAKE",
    powerMain: "AC 415V, 3 PH, 50 Hz",
    powerLighting: "AC 220V, 1 PH, 50 Hz",
    operation: "TOUCH SCREEN",
    control: "PLC",
    palletThickness: "4.5MM – CHECKER SHEET",
    finishing: "FIRE RETARDANT PAINT",
    colorCode: "FIROZA BLUE",
    defaultLength: "4900 MM",
    defaultWidth: "2100 MM",
    defaultHeight: "2000 MM/1700 MM",
    defaultWeight: "2000 KG",
  };
};

const buildStandardTechnicalSections = ({ leadModelDetails, selectedItems = [], availableProducts = [] }) => {
  const primaryItem = selectedItems[0] || null;
  const matchedProduct = primaryItem
    ? availableProducts.find(
      (p) =>
        (primaryItem.product_id && String(p.id) === String(primaryItem.product_id)) ||
        (primaryItem.product_name && p.name?.toLowerCase() === primaryItem.product_name.toLowerCase())
    )
    : null;

  const productName = primaryItem?.product_name || matchedProduct?.name || leadModelDetails?.model || "";
  const preset = getProductSpecPreset(productName);

  const modelValue =
    (leadModelDetails?.model && String(leadModelDetails.model).trim()) ||
    productName ||
    "_________________________";

  const totalQty = selectedItems.reduce((sum, it) => sum + (parseFloat(it.quantity) || 0), 0);
  const qtyValue =
    (leadModelDetails?.capacity_cars && `${leadModelDetails.capacity_cars} Cars`) ||
    (totalQty > 0 ? `${totalQty} Cars` : "________________________");

  const lengthVal =
    formatWithUnit(leadModelDetails?.length, "MM") ||
    formatWithUnit(matchedProduct?.length, "MM") ||
    preset.defaultLength;
  const widthVal =
    formatWithUnit(leadModelDetails?.width, "MM") ||
    formatWithUnit(matchedProduct?.width, "MM") ||
    preset.defaultWidth;
  const heightVal =
    formatWithUnit(leadModelDetails?.height, "MM") ||
    preset.defaultHeight;
  const weightVal =
    formatWithUnit(leadModelDetails?.weight, "KG") ||
    formatWithUnit(matchedProduct?.weight, "KG") ||
    preset.defaultWeight;

  const carDimSubRows = [
    ["LENGTH", lengthVal],
    ["WIDTH", widthVal],
    ["HEIGHT", heightVal],
    ["WEIGHT", weightVal],
  ];
  if (leadModelDetails?.pit_depth && String(leadModelDetails.pit_depth).trim()) {
    carDimSubRows.push(["PIT DEPTH", formatWithUnit(leadModelDetails.pit_depth, "MM")]);
  }
  if (leadModelDetails?.types_of_car && String(leadModelDetails.types_of_car).trim()) {
    carDimSubRows.push(["TYPES OF CAR", String(leadModelDetails.types_of_car).trim()]);
  }

  const rows = [
    ["1", "MODEL", modelValue],
    ["2", "QUANTITY", qtyValue],
    ["3", "CAR DIMENSIONS", { subRows: carDimSubRows }],
    [
      "4",
      "LIFTING SYSTEM",
      {
        subRows: [
          ["TYPE", preset.liftingType],
          ["MOTOR", preset.liftingMotor],
          ["SPEED", preset.liftingSpeed],
          ["DRIVE", preset.liftingDrive],
        ],
      },
    ],
    [
      "5",
      "SLIDING SYSTEM",
      {
        subRows: [
          ["MOTOR", preset.slidingMotor],
          ["SPEED", preset.slidingSpeed],
          ["DRIVE", preset.slidingDrive],
        ],
      },
    ],
    [
      "6",
      "POWER SUPPLY",
      {
        subRows: [
          ["MAIN", preset.powerMain],
          ["LIGHTING", preset.powerLighting],
        ],
      },
    ],
    ["7", "OPERATION", preset.operation],
    ["8", "CONTROL", preset.control],
    ["9", "PALLET THICKNESS", preset.palletThickness],
    [
      "10",
      "SAFETY DEVICES",
      {
        subRows: [
          ["PARKING GUIDANCE LAMP WHICH WILL SOUND AN ALARM IF THE DOOR IS OPENED OR CAR IS NOT PARKED IN PROPER POSITION."],
          ["EMERGENCY STOP SWITCH"],
          ["IMPACT SOFTENING DEVICE"],
          ["PHOTO SENSORS"],
        ],
      },
    ],
    ["11", "FINISHING", preset.finishing],
    ["12", "COLOR CODE", preset.colorCode],
  ];

  if (leadModelDetails?.remark && String(leadModelDetails.remark).trim()) {
    rows.push(["13", "REMARK", String(leadModelDetails.remark).trim()]);
  }

  const base = JSON.parse(JSON.stringify(STANDARD_DS_AQUA_PROPOSAL_SECTIONS));
  base[0].blocks[0].rows = rows;
  return base;
};

export default function DynamicSectionBuilder({
  sections = [],
  onChange,
  leadModelDetails = null,
  selectedItems = [],
  availableProducts = [],
}) {
  const [collapsedSections, setCollapsedSections] = useState({});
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

  const toggleCollapse = (secId) => {
    setCollapsedSections((prev) => ({ ...prev, [secId]: !prev[secId] }));
  };

  const handleLoadStandardTemplate = () => {
    if (sections && sections.length > 0) {
      if (!window.confirm("Replace current sections with the standard TEDRA Technical Proposal template?")) {
        return;
      }
    }
    setCollapsedSections({});
    onChange(
      buildStandardTechnicalSections({
        leadModelDetails,
        selectedItems,
        availableProducts,
      })
    );
  };

  const handleAddSection = () => {
    const nextNumber = sections.length + 2;
    const newSec = {
      id: Date.now(),
      title: `${nextNumber}. NEW PROPOSAL SECTION`,
      description: "",
      blocks: [],
    };
    onChange([...sections, newSec]);
  };

  const handleDeleteSection = (secIndex) => {
    const updated = sections.filter((_, i) => i !== secIndex);
    onChange(updated);
  };

  const handleMoveSection = (secIndex, direction) => {
    const targetIndex = secIndex + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    const updated = [...sections];
    const [moved] = updated.splice(secIndex, 1);
    updated.splice(targetIndex, 0, moved);
    onChange(updated);
  };

  const handleUpdateSection = (secIndex, field, value) => {
    const updated = [...sections];
    updated[secIndex] = { ...updated[secIndex], [field]: value };
    onChange(updated);
  };

  // Block management
  const handleAddBlock = (secIndex, type) => {
    const updated = [...sections];
    const targetSec = { ...updated[secIndex] };
    const currentBlocks = targetSec.blocks || [];

    let newBlock = { id: Date.now(), type };
    if (type === "table") {
      newBlock = {
        ...newBlock,
        title: "Included Scope / Specifications",
        headers: ["Parameter / Item", "Description / Value"],
        rows: [["1", "Specification details here..."]],
      };
    } else if (type === "bold") {
      newBlock = {
        ...newBlock,
        content: "Important highlight or process flow sequence...",
      };
    } else if (type === "note") {
      newBlock = {
        ...newBlock,
        content: "Please note: Final civil pit/slab measurements and site readiness are required before dispatch.",
      };
    } else if (type === "bullets") {
      newBlock = {
        ...newBlock,
        listStyle: "bullet",
        title: "Key Notes & Checklist",
        bullets: [
          { text: "Point 1...", subPoints: [] },
          { text: "Point 2...", subPoints: [] },
        ],
      };
    } else if (type === "paragraph") {
      newBlock = {
        ...newBlock,
        title: "",
        content: "",
      };
    } else if (type === "line_break") {
      newBlock = {
        ...newBlock,
      };
    }

    targetSec.blocks = [...currentBlocks, newBlock];
    updated[secIndex] = targetSec;
    onChange(updated);
  };

  const handleDeleteBlock = (secIndex, blockIndex) => {
    const updated = [...sections];
    const targetSec = { ...updated[secIndex] };
    targetSec.blocks = targetSec.blocks.filter((_, i) => i !== blockIndex);
    updated[secIndex] = targetSec;
    onChange(updated);
  };

  const handleUpdateBlock = (secIndex, blockIndex, field, value) => {
    const updated = [...sections];
    const targetSec = { ...updated[secIndex] };
    const targetBlock = { ...targetSec.blocks[blockIndex], [field]: value };
    targetSec.blocks[blockIndex] = targetBlock;
    updated[secIndex] = targetSec;
    onChange(updated);
  };

  // Table Column & Row operations
  const handleAddTableColumn = (secIndex, blockIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const headers = [...(block.headers || [])];
    const newColNum = headers.length + 1;
    headers.push(`Column ${newColNum}`);

    const rows = (block.rows || []).map((r) => [...r, ""]);
    block.headers = headers;
    block.rows = rows;

    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleDeleteTableColumn = (secIndex, blockIndex, colIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    if (block.headers.length <= 1) return;

    block.headers = block.headers.filter((_, i) => i !== colIndex);
    block.rows = (block.rows || []).map((r) => r.filter((_, i) => i !== colIndex));

    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleUpdateTableHeader = (secIndex, blockIndex, colIndex, val) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const headers = [...block.headers];
    headers[colIndex] = val;
    block.headers = headers;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleAddTableRow = (secIndex, blockIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const colCount = block.headers ? block.headers.length : 2;
    const newRow = Array(colCount).fill("");
    block.rows = [...(block.rows || []), newRow];
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleDeleteTableRow = (secIndex, blockIndex, rowIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    block.rows = block.rows.filter((_, i) => i !== rowIndex);
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const getCellColspan = (cell) =>
    cell && typeof cell === "object" && Number(cell.colspan) > 1 ? Number(cell.colspan) : 1;

  const getCellText = (cell) => {
    if (typeof cell === "string") return cell;
    if (cell && typeof cell === "object" && typeof cell.text === "string") return cell.text;
    return "";
  };

  const handleUpdateTableCell = (secIndex, blockIndex, rowIndex, colIndex, val) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const rows = block.rows.map((r, rIdx) => {
      if (rIdx === rowIndex) {
        const rowCopy = [...r];
        const span = getCellColspan(rowCopy[colIndex]);
        rowCopy[colIndex] = span > 1 ? { text: val, colspan: span } : val;
        return rowCopy;
      }
      return r;
    });
    block.rows = rows;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleMergeCellWithNeighbor = (secIndex, blockIndex, rowIndex, colIndex, direction) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const rows = block.rows.map((r, rIdx) => {
      if (rIdx !== rowIndex) return r;
      const rowCopy = [...r];
      const targetIdx = direction === "left" ? colIndex - 1 : colIndex;
      const absorbIdx = targetIdx + 1;
      if (targetIdx < 0 || absorbIdx >= rowCopy.length) return r;

      const leftCell = rowCopy[targetIdx];
      const rightCell = rowCopy[absorbIdx];
      const combinedSpan = getCellColspan(leftCell) + getCellColspan(rightCell);

      if (isSplitCell(leftCell)) {
        rowCopy[targetIdx] = { ...leftCell, colspan: combinedSpan };
      } else if (isSplitCell(rightCell)) {
        rowCopy[targetIdx] = { ...rightCell, colspan: combinedSpan };
      } else {
        const t1 = getCellText(leftCell).trim();
        const t2 = getCellText(rightCell).trim();
        const mergedText = [t1, t2].filter(Boolean).join(" ");
        rowCopy[targetIdx] = { text: mergedText, colspan: combinedSpan };
      }
      rowCopy.splice(absorbIdx, 1);
      return rowCopy;
    });
    block.rows = rows;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleUnmergeCellColspan = (secIndex, blockIndex, rowIndex, colIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const rows = block.rows.map((r, rIdx) => {
      if (rIdx !== rowIndex) return r;
      const rowCopy = [...r];
      const cell = rowCopy[colIndex];
      const span = getCellColspan(cell);
      if (span <= 1) return r;
      const firstCell = isSplitCell(cell) ? { subRows: cell.subRows } : getCellText(cell);
      const replacements = [firstCell, ...Array(span - 1).fill("")];
      rowCopy.splice(colIndex, 1, ...replacements);
      return rowCopy;
    });
    block.rows = rows;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  // Nested Split-Cell (Sub-Rows & Sub-Columns inside one cell) operations
  const isSplitCell = (cell) => cell && typeof cell === "object" && Array.isArray(cell.subRows);

  const handleSplitCell = (secIndex, blockIndex, rowIndex, colIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const rows = block.rows.map((r, rIdx) => {
      if (rIdx !== rowIndex) return r;
      const rowCopy = [...r];
      const currentVal = typeof rowCopy[colIndex] === "string" ? rowCopy[colIndex] : "";
      rowCopy[colIndex] = { subRows: [[currentVal, ""]] };
      return rowCopy;
    });
    block.rows = rows;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleMergeCell = (secIndex, blockIndex, rowIndex, colIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const rows = block.rows.map((r, rIdx) => {
      if (rIdx !== rowIndex) return r;
      const rowCopy = [...r];
      const cell = rowCopy[colIndex];
      if (isSplitCell(cell)) {
        const flat = cell.subRows
          .map((sr) => sr.filter((x) => x && x.trim()).join(": "))
          .filter(Boolean)
          .join(" | ");
        rowCopy[colIndex] = flat;
      }
      return rowCopy;
    });
    block.rows = rows;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleAddSubRow = (secIndex, blockIndex, rowIndex, colIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const rows = block.rows.map((r, rIdx) => {
      if (rIdx !== rowIndex) return r;
      const rowCopy = [...r];
      const cell = rowCopy[colIndex];
      if (!isSplitCell(cell)) return r;
      const subColCount = cell.subRows[0]?.length || 2;
      rowCopy[colIndex] = {
        ...cell,
        subRows: [...cell.subRows, Array(subColCount).fill("")],
      };
      return rowCopy;
    });
    block.rows = rows;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleDeleteSubRow = (secIndex, blockIndex, rowIndex, colIndex, subRowIdx) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const rows = block.rows.map((r, rIdx) => {
      if (rIdx !== rowIndex) return r;
      const rowCopy = [...r];
      const cell = rowCopy[colIndex];
      if (!isSplitCell(cell)) return r;
      if (cell.subRows.length <= 1) {
        rowCopy[colIndex] = cell.subRows[0]?.[0] || "";
      } else {
        rowCopy[colIndex] = {
          ...cell,
          subRows: cell.subRows.filter((_, i) => i !== subRowIdx),
        };
      }
      return rowCopy;
    });
    block.rows = rows;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleAddSubColumn = (secIndex, blockIndex, rowIndex, colIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const rows = block.rows.map((r, rIdx) => {
      if (rIdx !== rowIndex) return r;
      const rowCopy = [...r];
      const cell = rowCopy[colIndex];
      if (!isSplitCell(cell)) return r;
      rowCopy[colIndex] = {
        ...cell,
        subRows: cell.subRows.map((sr) => [...sr, ""]),
      };
      return rowCopy;
    });
    block.rows = rows;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleDeleteSubColumn = (secIndex, blockIndex, rowIndex, colIndex, subColIdx) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const rows = block.rows.map((r, rIdx) => {
      if (rIdx !== rowIndex) return r;
      const rowCopy = [...r];
      const cell = rowCopy[colIndex];
      if (!isSplitCell(cell) || (cell.subRows[0]?.length || 0) <= 1) return r;
      rowCopy[colIndex] = {
        ...cell,
        subRows: cell.subRows.map((sr) => sr.filter((_, i) => i !== subColIdx)),
      };
      return rowCopy;
    });
    block.rows = rows;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleUpdateSubCell = (secIndex, blockIndex, rowIndex, colIndex, subRowIdx, subColIdx, val) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const rows = block.rows.map((r, rIdx) => {
      if (rIdx !== rowIndex) return r;
      const rowCopy = [...r];
      const cell = rowCopy[colIndex];
      if (!isSplitCell(cell)) return r;
      rowCopy[colIndex] = {
        ...cell,
        subRows: cell.subRows.map((sr, srIdx) =>
          srIdx === subRowIdx ? sr.map((sv, scIdx) => (scIdx === subColIdx ? val : sv)) : sr
        ),
      };
      return rowCopy;
    });
    block.rows = rows;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  // Bullet Point & Sub-Point operations
  const normalizeBullet = (b) =>
    typeof b === "string" ? { text: b, subPoints: [] } : { text: b?.text || "", subPoints: Array.isArray(b?.subPoints) ? b.subPoints : [] };

  const handleAddBullet = (secIndex, blockIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    block.bullets = [...(block.bullets || []), { text: "", subPoints: [] }];
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleDeleteBullet = (secIndex, blockIndex, bulletIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    block.bullets = block.bullets.filter((_, i) => i !== bulletIndex);
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleUpdateBullet = (secIndex, blockIndex, bulletIndex, val) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const bullets = [...block.bullets];
    const current = normalizeBullet(bullets[bulletIndex]);
    bullets[bulletIndex] = { ...current, text: val };
    block.bullets = bullets;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleAddSubPoint = (secIndex, blockIndex, bulletIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const bullets = [...block.bullets];
    const current = normalizeBullet(bullets[bulletIndex]);
    bullets[bulletIndex] = {
      ...current,
      subPoints: [...current.subPoints, ""],
    };
    block.bullets = bullets;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleUpdateSubPoint = (secIndex, blockIndex, bulletIndex, subIndex, val) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const bullets = [...block.bullets];
    const current = normalizeBullet(bullets[bulletIndex]);
    const subPoints = [...current.subPoints];
    subPoints[subIndex] = val;
    bullets[bulletIndex] = { ...current, subPoints };
    block.bullets = bullets;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  const handleDeleteSubPoint = (secIndex, blockIndex, bulletIndex, subIndex) => {
    const updated = [...sections];
    const block = { ...updated[secIndex].blocks[blockIndex] };
    const bullets = [...block.bullets];
    const current = normalizeBullet(bullets[bulletIndex]);
    bullets[bulletIndex] = {
      ...current,
      subPoints: current.subPoints.filter((_, i) => i !== subIndex),
    };
    block.bullets = bullets;
    updated[secIndex].blocks[blockIndex] = block;
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      {/* Top Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 to-sky-50/40 p-3.5 sm:p-4 rounded-xl border border-slate-200/90 shadow-2xs">
        <div className="min-w-0 flex-1">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-sky-600 shrink-0" />
            <span className="truncate">Dynamic Proposal Scope &amp; Sections Builder</span>
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
            Add custom headings, paragraphs, tables, bullet points with sub-points, notes, and line breaks.
          </p>
          <p className="text-[11px] text-sky-700 mt-1 bg-sky-50/80 border border-sky-200/80 rounded-md px-2.5 py-1 inline-block">
            <strong>Tip:</strong> Put <code className="bg-white px-1 rounded border border-sky-200 font-bold text-sky-800">**</code> before &amp; after text for <strong>bold</strong> (<code className="bg-white px-1 rounded border border-sky-200 text-slate-700">**Main Control Panel**</code>), press <code className="bg-white px-1 rounded border border-sky-200 font-semibold text-sky-800">Enter</code> or type <code className="bg-white px-1 rounded border border-sky-200 font-bold text-sky-800">[br]</code> for a line break, and click <code className="bg-white px-1 rounded border border-sky-200 font-bold text-emerald-700">&#10003;</code> or type <code className="bg-white px-1 rounded border border-sky-200 font-bold text-sky-800">[tick]</code> for &#10003;.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full lg:w-auto">
          <button
            type="button"
            onClick={handleLoadStandardTemplate}
            className="w-full sm:w-auto px-3.5 py-2 sm:py-1.5 bg-white text-sky-700 hover:bg-sky-50 border border-sky-200 hover:border-sky-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-2xs whitespace-nowrap"
            title="Pre-populate with standard technical scope, process flow, and responsibility matrix"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
            <span>Load Standard Template</span>
          </button>
          <button
            type="button"
            onClick={handleAddSection}
            className="w-full sm:w-auto px-3.5 py-2 sm:py-1.5 bg-sky-600 text-white hover:bg-sky-700 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-2xs shadow-sky-500/15 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Add Section</span>
          </button>
        </div>
      </div>

      {/* Sections List */}
      {(!sections || sections.length === 0) ? (
        <div className="py-10 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50 p-6">
          <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs font-medium text-slate-600">No dynamic proposal sections added yet.</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Click <strong>&ldquo;Load Standard Template&rdquo;</strong> to load pre-configured technical sections, or <strong>&ldquo;Add Section&rdquo;</strong> to create a custom heading.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((sec, sIdx) => {
            const isCollapsed = Boolean(collapsedSections[sec.id]);

            return (
              <div
                key={sec.id || sIdx}
                className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden transition-all"
              >
                {/* Section Header */}
                <div className="bg-slate-50/80 px-3 sm:px-4 py-2.5 flex items-center justify-between border-b border-slate-200/80 gap-2">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0 mr-1 sm:mr-2">
                    <button
                      type="button"
                      onClick={() => toggleCollapse(sec.id)}
                      className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer shrink-0"
                    >
                      {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                    </button>
                    <input
                      type="text"
                      value={sec.title}
                      onChange={(e) => handleUpdateSection(sIdx, "title", e.target.value)}
                      placeholder="e.g. 2. PROJECT SCOPE & DESIGN BASIS"
                      className="w-full min-w-0 text-xs font-bold text-slate-800 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-sky-500 focus:bg-white px-1.5 py-0.5 rounded focus:outline-hidden transition-colors"
                    />
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={sIdx === 0}
                      onClick={() => handleMoveSection(sIdx, -1)}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={sIdx === sections.length - 1}
                      onClick={() => handleMoveSection(sIdx, 1)}
                      className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSection(sIdx)}
                      className="p-1 rounded text-rose-500 hover:bg-rose-50 cursor-pointer ml-0.5 sm:ml-1"
                      title="Delete Section"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Section Content */}
                {!isCollapsed && (
                  <div className="p-3 sm:p-4 space-y-4">
                    {/* Section Description */}
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-500">
                        Section Description / Overview Text (Optional)
                      </label>
                      <textarea
                        rows={2}
                        value={sec.description || ""}
                        onChange={(e) => handleUpdateSection(sIdx, "description", e.target.value)}
                        placeholder="Introductory text or engineering overview for this section..."
                        className="w-full text-xs p-2.5 border border-slate-200 rounded-lg focus:ring-1 focus:ring-sky-500 focus:border-sky-500 bg-white"
                      />
                    </div>

                    {/* Content Blocks inside Section */}
                    {sec.blocks && sec.blocks.length > 0 && (
                      <div className="space-y-3.5 pt-2 border-t border-slate-100">
                        {sec.blocks.map((blk, bIdx) => (
                          <div
                            key={blk.id || bIdx}
                            className="p-3 sm:p-3.5 rounded-lg border border-slate-200/90 bg-slate-50/40 relative space-y-2.5"
                          >
                            {/* Block Header Bar */}
                            <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/60">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                {blk.type === "table" && <TableIcon className="w-3.5 h-3.5 text-sky-600" />}
                                {blk.type === "bold" && <Bold className="w-3.5 h-3.5 text-blue-600" />}
                                {blk.type === "note" && <Info className="w-3.5 h-3.5 text-amber-600" />}
                                {blk.type === "bullets" && <List className="w-3.5 h-3.5 text-emerald-600" />}
                                <span>{blk.type.toUpperCase()} BLOCK</span>
                              </span>

                              <button
                                type="button"
                                onClick={() => handleDeleteBlock(sIdx, bIdx)}
                                className="text-rose-500 hover:text-rose-700 p-1 rounded hover:bg-rose-50 cursor-pointer text-xs flex items-center gap-1"
                                title="Remove Block"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span className="text-[10px] font-medium">Remove</span>
                              </button>
                            </div>

                            {/* TYPE: TABLE */}
                            {blk.type === "table" && (
                              <div className="space-y-2">
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                  <input
                                    type="text"
                                    value={blk.title || ""}
                                    onChange={(e) => handleUpdateBlock(sIdx, bIdx, "title", e.target.value)}
                                    placeholder="Table Heading (e.g. Included scope (proposed))"
                                    className="flex-1 min-w-0 w-full text-xs font-semibold px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:border-sky-500"
                                  />
                                  <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleAddTableColumn(sIdx, bIdx)}
                                      className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-medium text-sky-700 rounded-lg cursor-pointer whitespace-nowrap"
                                    >
                                      + Add Column
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleAddTableRow(sIdx, bIdx)}
                                      className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-medium text-emerald-700 rounded-lg cursor-pointer whitespace-nowrap"
                                    >
                                      + Add Row
                                    </button>
                                  </div>
                                </div>

                                <div className="overflow-x-auto scrollbar-thin border border-slate-800 rounded-lg bg-white">
                                  <table className="w-full min-w-[540px] text-xs text-left border-collapse">
                                    <thead>
                                      <tr className="bg-[#0070c0] text-white">
                                        {(blk.headers || []).map((h, cIdx) => (
                                          <th key={cIdx} className="p-2 border border-slate-800">
                                            <div className="flex items-center justify-between gap-1">
                                              <input
                                                type="text"
                                                value={h}
                                                onChange={(e) =>
                                                  handleUpdateTableHeader(sIdx, bIdx, cIdx, e.target.value)
                                                }
                                                className="bg-transparent text-white font-bold text-xs border-b border-transparent hover:border-sky-300 focus:border-white focus:outline-hidden w-full"
                                              />
                                              {blk.headers.length > 1 && (
                                                <button
                                                  type="button"
                                                  onClick={() => handleDeleteTableColumn(sIdx, bIdx, cIdx)}
                                                  className="text-sky-100 hover:text-white p-0.5 cursor-pointer"
                                                  title="Delete column"
                                                >
                                                  &times;
                                                </button>
                                              )}
                                            </div>
                                          </th>
                                        ))}
                                        <th className="w-8 p-1 text-center border border-slate-800"></th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {(blk.rows || []).map((r, rIdx) => (
                                        <tr key={rIdx} className={rIdx % 2 === 0 ? "bg-[#d9e2f3]" : "bg-[#b4c6e7]"}>
                                          {r.map((cell, cIdx) => {
                                            const cellSpan = getCellColspan(cell);
                                            const cellTextVal = getCellText(cell);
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
                                                                  onChange={(e) =>
                                                                    handleUpdateSubCell(sIdx, bIdx, rIdx, cIdx, srIdx, scIdx, e.target.value)
                                                                  }
                                                                  placeholder="..."
                                                                  className="w-full px-1.5 py-0.5 text-xs text-slate-900 border border-transparent hover:border-slate-500 focus:border-sky-600 focus:bg-white rounded focus:outline-hidden bg-transparent"
                                                                />
                                                                {srIdx === 0 && sr.length > 1 && (
                                                                  <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteSubColumn(sIdx, bIdx, rIdx, cIdx, scIdx)}
                                                                    className="text-slate-500 hover:text-rose-600 px-0.5 text-[11px] cursor-pointer shrink-0"
                                                                    title="Remove sub-column"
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
                                                              onClick={() => handleDeleteSubRow(sIdx, bIdx, rIdx, cIdx, srIdx)}
                                                              className="text-slate-500 hover:text-rose-600 text-xs cursor-pointer"
                                                              title="Delete sub-row"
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
                                                      onClick={() => handleAddSubColumn(sIdx, bIdx, rIdx, cIdx)}
                                                      className="px-1.5 py-0.5 bg-white border border-slate-300 hover:border-sky-500 text-sky-700 font-semibold rounded cursor-pointer"
                                                    >
                                                      + Sub-Col
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => handleAddSubRow(sIdx, bIdx, rIdx, cIdx)}
                                                      className="px-1.5 py-0.5 bg-white border border-slate-300 hover:border-emerald-500 text-emerald-700 font-semibold rounded cursor-pointer"
                                                    >
                                                      + Sub-Row
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => handleMergeCell(sIdx, bIdx, rIdx, cIdx)}
                                                      className="px-1.5 py-0.5 bg-white border border-slate-300 hover:border-rose-400 text-slate-600 hover:text-rose-600 font-medium rounded cursor-pointer"
                                                      title="Merge back to single cell"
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
                                                    onChange={(e) =>
                                                      handleUpdateTableCell(sIdx, bIdx, rIdx, cIdx, e.target.value)
                                                    }
                                                    placeholder="..."
                                                    className="flex-1 min-w-0 w-full px-2 py-1 text-xs text-slate-900 border border-transparent hover:border-slate-500 focus:border-sky-600 focus:bg-white rounded focus:outline-hidden bg-transparent"
                                                  />
                                                  {(() => {
                                                    const cellKey = `${sIdx}-${bIdx}-${rIdx}-${cIdx}`;
                                                    const isMenuOpen = openCellMenu?.key === cellKey;
                                                    return (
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
                                                                handleUpdateTableCell(sIdx, bIdx, rIdx, cIdx, nextVal);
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
                                                                  handleMergeCellWithNeighbor(sIdx, bIdx, rIdx, cIdx, "left");
                                                                  setOpenCellMenu(null);
                                                                }}
                                                                className="w-full px-3 py-1.5 text-left hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2 cursor-pointer font-medium"
                                                              >
                                                                <span className="text-indigo-600 font-bold">&larr;</span>
                                                                <span>Merge Left</span>
                                                              </button>
                                                            )}
                                                            {cIdx < r.length - 1 && (
                                                              <button
                                                                type="button"
                                                                onClick={() => {
                                                                  handleMergeCellWithNeighbor(sIdx, bIdx, rIdx, cIdx, "right");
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
                                                                  handleUnmergeCellColspan(sIdx, bIdx, rIdx, cIdx);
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
                                                                handleSplitCell(sIdx, bIdx, rIdx, cIdx);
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
                                                    );
                                                  })()}
                                                </div>
                                              )}
                                            </td>
                                          );})}
                                          <td className="p-1 text-center border border-slate-800">
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteTableRow(sIdx, bIdx, rIdx)}
                                              className="text-slate-600 hover:text-rose-600 p-1 cursor-pointer font-bold"
                                              title="Delete row"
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

                            {/* TYPE: BOLD / HIGHLIGHT BOX */}
                            {blk.type === "bold" && (
                              <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold text-sky-800">
                                  Bold Highlight Box / Process Sequence Text
                                </label>
                                <textarea
                                  rows={2}
                                  value={blk.content || ""}
                                  onChange={(e) => handleUpdateBlock(sIdx, bIdx, "content", e.target.value)}
                                  placeholder="e.g. Important highlight or process sequence..."
                                  className="w-full text-xs p-2.5 border border-sky-300 rounded-lg bg-sky-50/60 font-semibold text-sky-950 focus:ring-1 focus:ring-sky-500 focus:border-sky-500"
                                />
                              </div>
                            )}

                            {/* TYPE: NOTE CALLOUT */}
                            {blk.type === "note" && (
                              <div className="space-y-1.5">
                                <label className="block text-[11px] font-semibold text-amber-800 flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                                  Note / Warning / Disclaimer Callout
                                </label>
                                <textarea
                                  rows={2}
                                  value={blk.content || ""}
                                  onChange={(e) => handleUpdateBlock(sIdx, bIdx, "content", e.target.value)}
                                  placeholder="e.g. Smooth operation depends on stable 3-phase power supply and clean pit drainage..."
                                  className="w-full text-xs p-2.5 border border-amber-300 rounded-lg bg-amber-50/60 text-amber-950 focus:ring-1 focus:ring-amber-500 focus:border-amber-500"
                                />
                              </div>
                            )}

                            {/* TYPE: PARAGRAPH */}
                            {blk.type === "paragraph" && (
                              <div className="space-y-1.5">
                                <input
                                  type="text"
                                  value={blk.title || ""}
                                  onChange={(e) => handleUpdateBlock(sIdx, bIdx, "title", e.target.value)}
                                  placeholder="Paragraph heading (optional, e.g. 1. Main Control Panel)"
                                  className="w-full text-xs font-semibold px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:border-sky-500"
                                />
                                <textarea
                                  rows={3}
                                  value={blk.content || ""}
                                  onChange={(e) => handleUpdateBlock(sIdx, bIdx, "content", e.target.value)}
                                  placeholder="Write paragraph text here... (use **text** to make words bold)"
                                  className="w-full text-xs p-2.5 border border-slate-200 rounded-lg bg-white text-slate-800 focus:ring-1 focus:ring-sky-500 focus:border-sky-500"
                                />
                              </div>
                            )}

                            {/* TYPE: LINE BREAK */}
                            {(blk.type === "line_break" || blk.type === "page_break") && (
                              <div className="flex items-center justify-center py-1.5 px-3 bg-slate-100 border border-dashed border-slate-300 rounded-lg text-[11px] font-semibold text-slate-500">
                                --- Line Break (Adds vertical spacing) ---
                              </div>
                            )}

                            {/* TYPE: BULLETS / CHECKLIST */}
                            {blk.type === "bullets" && (
                              <div className="space-y-2">
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                  <input
                                    type="text"
                                    value={blk.title || ""}
                                    onChange={(e) => handleUpdateBlock(sIdx, bIdx, "title", e.target.value)}
                                    placeholder="Sub-heading (e.g. Design and safety notes / Installation sequence)"
                                    className="flex-1 min-w-0 w-full text-xs font-semibold px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:border-emerald-500"
                                  />
                                  <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                                    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]">
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateBlock(sIdx, bIdx, "listStyle", "bullet")}
                                        className={`px-2 py-0.5 rounded-md font-medium cursor-pointer transition-colors ${(blk.listStyle || "bullet") === "bullet"
                                          ? "bg-emerald-600 text-white"
                                          : "text-slate-600 hover:bg-slate-100"
                                          }`}
                                      >
                                        &bull; Bullets
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateBlock(sIdx, bIdx, "listStyle", "number")}
                                        className={`px-2 py-0.5 rounded-md font-medium cursor-pointer transition-colors ${blk.listStyle === "number"
                                          ? "bg-emerald-600 text-white"
                                          : "text-slate-600 hover:bg-slate-100"
                                          }`}
                                      >
                                        1. Numbered
                                      </button>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleAddBullet(sIdx, bIdx)}
                                      className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-medium text-emerald-700 rounded-lg cursor-pointer whitespace-nowrap"
                                    >
                                      + Add Point
                                    </button>
                                  </div>
                                </div>

                                <div className="space-y-2">
                                  {(blk.bullets || []).map((rawB, bItemIdx) => {
                                    const bObj = normalizeBullet(rawB);
                                    return (
                                      <div key={bItemIdx} className="space-y-1.5 bg-white/80 p-2 rounded-lg border border-slate-200/70">
                                        <div className="flex items-start gap-2">
                                          <span className="text-slate-500 text-xs font-semibold shrink-0 mt-1.5 min-w-[16px]">
                                            {blk.listStyle === "number" ? `${bItemIdx + 1}.` : "•"}
                                          </span>
                                          <textarea
                                            rows={2}
                                            value={bObj.text}
                                            onChange={(e) =>
                                              handleUpdateBullet(sIdx, bIdx, bItemIdx, e.target.value)
                                            }
                                            placeholder="Point / paragraph text... (use **text** for bold)"
                                            className="flex-1 min-w-0 text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:border-emerald-500 resize-y"
                                          />
                                          <div className="flex flex-col gap-1 shrink-0">
                                            <button
                                              type="button"
                                              onClick={() => handleAddSubPoint(sIdx, bIdx, bItemIdx)}
                                              className="px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[10px] font-semibold cursor-pointer whitespace-nowrap"
                                              title="Add sub-point under this point"
                                            >
                                              + Sub-Point
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteBullet(sIdx, bIdx, bItemIdx)}
                                              className="text-slate-400 hover:text-rose-500 p-0.5 cursor-pointer text-xs text-center"
                                              title="Remove point"
                                            >
                                              &times;
                                            </button>
                                          </div>
                                        </div>

                                        {bObj.subPoints && bObj.subPoints.length > 0 && (
                                          <div className="pl-6 space-y-1 border-l-2 border-emerald-200 ml-2">
                                            {bObj.subPoints.map((sp, spIdx) => (
                                              <div key={spIdx} className="flex items-center gap-1.5">
                                                <span className="text-emerald-500 text-xs shrink-0">-</span>
                                                <input
                                                  type="text"
                                                  value={sp}
                                                  onChange={(e) =>
                                                    handleUpdateSubPoint(sIdx, bIdx, bItemIdx, spIdx, e.target.value)
                                                  }
                                                  placeholder="Sub-point text... (use **text** for bold)"
                                                  className="flex-1 min-w-0 text-xs px-2 py-1 border border-slate-200 rounded bg-white focus:outline-hidden focus:border-emerald-500"
                                                />
                                                <button
                                                  type="button"
                                                  onClick={() => handleDeleteSubPoint(sIdx, bIdx, bItemIdx, spIdx)}
                                                  className="text-slate-300 hover:text-rose-500 p-1 cursor-pointer shrink-0"
                                                  title="Remove sub-point"
                                                >
                                                  &times;
                                                </button>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Content Block Buttons */}
                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-2">
                      <span className="text-[11px] font-semibold text-slate-500 shrink-0">Add to this section:</span>
                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => handleAddBlock(sIdx, "paragraph")}
                          className="px-2.5 py-1.5 sm:py-1 bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-700 rounded-lg text-xs font-medium text-slate-700 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span>+ Paragraph</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddBlock(sIdx, "table")}
                          className="px-2.5 py-1.5 sm:py-1 bg-white border border-slate-200 hover:border-sky-300 hover:text-sky-700 rounded-lg text-xs font-medium text-slate-700 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          <TableIcon className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          <span>+ Table</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddBlock(sIdx, "bold")}
                          className="px-2.5 py-1.5 sm:py-1 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 rounded-lg text-xs font-medium text-slate-700 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          <Bold className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>+ Flow Box</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddBlock(sIdx, "note")}
                          className="px-2.5 py-1.5 sm:py-1 bg-white border border-slate-200 hover:border-amber-300 hover:text-amber-700 rounded-lg text-xs font-medium text-slate-700 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>+ Note</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddBlock(sIdx, "bullets")}
                          className="px-2.5 py-1.5 sm:py-1 bg-white border border-slate-200 hover:border-emerald-300 hover:text-emerald-700 rounded-lg text-xs font-medium text-slate-700 flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          <List className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>+ Bullets</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

