"use client";

import { useState } from "react";

interface Props {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  accent?: "default" | "danger";
}

/** Accessible tag-style editor: add with Enter, remove per item. */
export default function ListEditor({ label, items, onChange, placeholder, accent = "default" }: Props) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (v && !items.includes(v)) onChange([...items, v]);
    setDraft("");
  };
  const chip =
    accent === "danger"
      ? "bg-red-50 text-red-700 border-red-200"
      : "bg-indigo-50 text-indigo-700 border-indigo-200";
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          aria-label={`${label} 추가 입력`}
        />
        <button type="button" onClick={add} className="shrink-0 rounded-lg bg-slate-800 px-3 py-2 text-sm text-white hover:bg-slate-700">
          추가
        </button>
      </div>
      {items.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {items.map((item) => (
            <li key={item} className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs ${chip}`}>
              {item}
              <button
                type="button"
                aria-label={`${item} 삭제`}
                onClick={() => onChange(items.filter((x) => x !== item))}
                className="ml-0.5 font-bold opacity-60 hover:opacity-100"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
