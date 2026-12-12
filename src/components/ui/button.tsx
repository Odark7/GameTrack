"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold tracking-wide transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 disabled:pointer-events-none disabled:opacity-50 [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]",
          {
            "bg-primary text-[#111] hover:bg-primary-hover shadow-[0_0_0_1px_rgba(180,255,57,0.35),0_8px_24px_rgba(180,255,57,0.12)]": variant === "primary",
            "bg-surface-elevated text-foreground hover:bg-[#20232b] border border-border": variant === "secondary",
            "bg-transparent text-muted hover:text-foreground hover:bg-surface-hover [clip-path:none] rounded-lg": variant === "ghost",
            "bg-danger/15 text-[#ff9aa3] hover:bg-danger/25 border border-danger/30": variant === "danger",
            "bg-transparent border border-border-strong text-foreground hover:bg-surface-hover hover:border-primary/40": variant === "outline",
            "h-9 px-3 text-xs": size === "sm",
            "h-10 px-5 text-sm": size === "md",
            "h-12 px-7 text-sm": size === "lg",
            "h-10 w-10 p-0 [clip-path:none] rounded-lg": size === "icon",
          },
          className
        )}
        {...props}
      >
        {loading && (
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
