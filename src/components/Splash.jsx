// src/components/Splash.jsx
import React from "react";

/**
 * Props:
 * - visible: boolean (show/hide)
 * - text: optional small text
 * - logo: optional JSX (logo SVG or <img />)
 * - className: extra classes for container
 */
export default function Splash({ visible = true, text = "Loading app…", logo = null, className = "" }) {
  if (!visible) return null;

  return (
    <div
      aria-hidden={!visible ? "true" : "false"}
      className={`fixed inset-0 z-[2000] grid place-items-center bg-white/95 ${className}`}
    >
      <div className="flex flex-col items-center gap-4">
        {/* logo or spinner */}
        <div className="p-4 rounded-full bg-indigo-50">
          {logo ?? (
            <svg className="w-16 h-16 text-indigo-600 animate-spin" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
            </svg>
          )}
        </div>

        <div className="text-sm text-slate-600">{text}</div>
      </div>
    </div>
  );
}
