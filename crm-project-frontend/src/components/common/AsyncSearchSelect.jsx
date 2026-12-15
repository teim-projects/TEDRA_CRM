import React, { useState, useEffect, useRef, useMemo } from "react";
import Select from "react-select";
import { getValidAccessToken } from "../../utils/authUtils";

const defaultSelectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: "38px",
    fontSize: "0.875rem",
    borderColor: state.isFocused ? "#3b82f6" : "#e2e8f0",
    boxShadow: state.isFocused ? "0 0 0 1px #3b82f6" : "none",
    borderRadius: "0.5rem",
    backgroundColor: state.isDisabled ? "#f8fafc" : "#ffffff",
    "&:hover": {
      borderColor: state.isFocused ? "#3b82f6" : "#cbd5e1",
    },
  }),
  menu: (base) => ({
    ...base,
    fontSize: "0.875rem",
    borderRadius: "0.5rem",
    zIndex: 9999,
  }),
  menuPortal: (base) => ({
    ...base,
    zIndex: 10050,
  }),
};

/**
 * Reusable searchable server-backed react-select component.
 * Preserves typed input text, debounces searches (250ms), cancels stale requests
 * with AbortController, and fetches lightweight pages (?search=...&limit=50).
 */
export default function AsyncSearchSelect({
  endpoint,
  value = "",
  onChange,
  mapOption,
  initialOptions = [],
  selectedOptionFallback = null,
  queryParams = {},
  placeholder = "Search and select...",
  isDisabled = false,
  isClearable = true,
  required = false,
  debounceMs = 250,
  searchLimit = 50,
  token: explicitToken = "",
  styles = defaultSelectStyles,
  className = "text-sm",
  noOptionsMessage,
  name,
  menuPortalTarget = null,
}) {
  const [inputValue, setInputValue] = useState("");
  const [searchedOptions, setSearchedOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCache, setSelectedCache] = useState(null);
  const abortRef = useRef(null);

  const authToken = explicitToken || getValidAccessToken() || "";
  const queryParamsKey = JSON.stringify(queryParams || {});

  const mappedInitial = useMemo(() => {
    if (!Array.isArray(initialOptions)) return [];
    return initialOptions.map((item) =>
      typeof mapOption === "function"
        ? mapOption(item)
        : { value: item.id, label: item.name || String(item.id), raw: item }
    );
  }, [initialOptions, mapOption]);

  // Debounced server-side search whenever user types
  useEffect(() => {
    const trimmed = inputValue.trim();
    if (!endpoint) return;
    if (!trimmed) {
      if (abortRef.current) abortRef.current.abort();
      setSearchedOptions([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);

      try {
        const parsedParams = JSON.parse(queryParamsKey || "{}");
        const params = new URLSearchParams({
          search: trimmed,
          limit: String(searchLimit),
        });
        Object.entries(parsedParams).forEach(([k, v]) => {
          if (v !== undefined && v !== null && String(v) !== "") {
            params.set(k, String(v));
          }
        });

        const sep = endpoint.includes("?") ? "&" : "?";
        const res = await fetch(`${endpoint}${sep}${params.toString()}`, {
          headers: {
            "Content-Type": "application/json",
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          signal: controller.signal,
        });

        if (!res.ok) {
          setSearchedOptions([]);
          return;
        }
        const data = await res.json();
        const items = Array.isArray(data) ? data : data.results || [];
        const mapped = items.map((item) =>
          typeof mapOption === "function"
            ? mapOption(item)
            : { value: item.id, label: item.name || String(item.id), raw: item }
        );
        setSearchedOptions(mapped);
      } catch (err) {
        if (err?.name !== "AbortError") {
          setSearchedOptions([]);
        }
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
        }
      }
    }, debounceMs);

    return () => {
      clearTimeout(timer);
    };
  }, [inputValue, endpoint, authToken, debounceMs, searchLimit, queryParamsKey, mapOption]);

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const mergedOptions = useMemo(() => {
    const base = inputValue.trim() ? searchedOptions : mappedInitial;
    const map = new Map();
    if (selectedOptionFallback && selectedOptionFallback.value !== undefined && selectedOptionFallback.value !== "") {
      map.set(String(selectedOptionFallback.value), selectedOptionFallback);
    }
    if (selectedCache && selectedCache.value !== undefined && selectedCache.value !== "") {
      map.set(String(selectedCache.value), selectedCache);
    }
    base.forEach((opt) => {
      if (opt && opt.value !== undefined && opt.value !== null) {
        map.set(String(opt.value), opt);
      }
    });
    return Array.from(map.values());
  }, [inputValue, searchedOptions, mappedInitial, selectedOptionFallback, selectedCache]);

  const currentOption = useMemo(() => {
    if (value === "" || value === null || value === undefined) return null;
    const match = mergedOptions.find((o) => String(o.value) === String(value));
    if (match) return match;
    if (selectedOptionFallback && String(selectedOptionFallback.value) === String(value)) {
      return selectedOptionFallback;
    }
    return { value, label: `#${value}`, raw: null };
  }, [value, mergedOptions, selectedOptionFallback]);

  return (
    <div className="relative">
      <Select
        name={name}
        options={mergedOptions}
        value={currentOption}
        inputValue={inputValue}
        onInputChange={(newVal, meta) => {
          if (meta.action === "input-change") {
            setInputValue(newVal);
          } else if (meta.action === "set-value") {
            setInputValue("");
          }
        }}
        onChange={(opt) => {
          setSelectedCache(opt || null);
          setInputValue("");
          if (onChange) onChange(opt || null);
        }}
        filterOption={() => true}
        isLoading={loading}
        isDisabled={isDisabled}
        isClearable={isClearable}
        placeholder={placeholder}
        className={className}
        styles={styles}
        menuPortalTarget={menuPortalTarget}
        menuPosition={menuPortalTarget ? "fixed" : "absolute"}
        noOptionsMessage={
          noOptionsMessage ||
          (({ inputValue: q }) =>
            loading
              ? "Searching..."
              : q && q.trim()
              ? `No results for "${q}"`
              : "Type to search...")
        }
      />
      {required && (
        <input
          tabIndex={-1}
          autoComplete="off"
          style={{
            opacity: 0,
            width: "100%",
            height: 0,
            position: "absolute",
            bottom: 0,
            left: 0,
            pointerEvents: "none",
          }}
          value={value ? String(value) : ""}
          onChange={() => {}}
          required={required}
        />
      )}
    </div>
  );
}
