// Popup icons in the same style as the "Industries we serve" icons:
// navy outline, pale blue fill, small blue diamond.
import type { SVGProps } from "react";

const base = {
  viewBox: "0 0 32 32",
  width: 38,
  height: 38,
  fill: "none",
  stroke: "#0A1230",
  strokeWidth: 1.8,
  strokeLinejoin: "round",
  strokeLinecap: "round",
  "aria-hidden": true,
} as const;

export const CallIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...props}>
    <circle cx="16" cy="17" r="11" fill="#CFE6F8" />
    <path d="M13 3h6M16 3v3M25 7l2 2M16 11v6h5" />
    <path d="M11 19.500l2.500 2.500-2.500 2.500-2.500-2.500z" fill="#1E96D8" stroke="none" />
  </svg>
);

export const BlueprintIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...props}>
    <path d="M13 8.500h5M8.500 13v5M13 23.500h5" />
    <path d="M4 4h9v9H4zM4 18h9v10H4zM18 19h10v9H18z" fill="#CFE6F8" />
    <path d="M23 2.500l6 6-6 6-6-6z" fill="#1E96D8" stroke="none" />
  </svg>
);

export const NoLockIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...props}>
    <rect x="6" y="14" width="20" height="15" rx="2" fill="#CFE6F8" />
    <path d="M11 14V9a5 5 0 0 1 9.700-1.700" />
    <path d="M16 18l3.500 3.500L16 25l-3.500-3.500z" fill="#1E96D8" stroke="none" />
  </svg>
);
