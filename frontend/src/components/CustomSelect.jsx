import React, { useEffect, useMemo, useRef, useState } from "react";

export default function CustomSelect({ label, value, options, onChange, id }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const selected = useMemo(
    () => options.find((option) => option.value === value) || options[0],
    [options, value]
  );

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!rootRef.current) {
        return;
      }
      if (!rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  return (
    <div className="custom-select" ref={rootRef}>
      {label ? (
        <label className="custom-select__label" htmlFor={id}>
          {label}
        </label>
      ) : null}

      <button
        id={id}
        type="button"
        className={`custom-select__trigger ${open ? "is-open" : ""}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span>{selected?.label || ""}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open ? (
        <ul className="custom-select__menu" role="listbox" aria-labelledby={id}>
          {options.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                className={`custom-select__item ${option.value === value ? "is-selected" : ""}`}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                role="option"
                aria-selected={option.value === value}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
