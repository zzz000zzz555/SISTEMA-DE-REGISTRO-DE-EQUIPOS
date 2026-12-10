"use client";

import { useId } from "react";

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  required?: boolean;
  className?: string;
  name?: string;
};

/**
 * Combo box (input + datalist): permite elegir de la lista o escribir un valor nuevo.
 */
export function ComboInput({ value, onChange, options, placeholder, required, className, name }: Props) {
  const rawId = useId();
  const listId = `combo-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const unique = Array.from(new Set(options.map((o) => o.trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, "es")
  );

  return (
    <>
      <input
        name={name}
        list={listId}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={className}
        autoComplete="off"
      />
      <datalist id={listId}>
        {unique.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>
    </>
  );
}
