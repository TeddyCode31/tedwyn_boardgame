import { cn } from "@/lib/utils";

export function Paperclip({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 76"
      aria-hidden="true"
      className={cn("drop-shadow-[0_3px_2px_rgba(0,0,0,0.35)]", className)}
      fill="none"
    >
      <path
        d="M9 60V16a8 8 0 0 1 16 0v40a6 6 0 0 1-12 0V24"
        stroke="url(#paperclip-brass)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="paperclip-brass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E3B75F" />
          <stop offset="45%" stopColor="#C08A2E" />
          <stop offset="100%" stopColor="#8A6118" />
        </linearGradient>
      </defs>
    </svg>
  );
}
