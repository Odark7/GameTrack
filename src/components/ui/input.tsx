import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <label className="block space-y-1.5">
        {label && <span className="block text-sm font-medium text-[#d7dbe0]">{label}</span>}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            "flex h-11 w-full border border-border bg-[#121318] px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:border-primary/70 disabled:cursor-not-allowed disabled:opacity-50 [clip-path:polygon(10px_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%,0_10px)]",
            error && "border-danger/60 focus-visible:ring-danger/40",
            className
          )}
          {...props}
        />
        {error && <span className="block text-xs text-[#ff8a93]">{error}</span>}
        {hint && !error && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </label>
    );
  }
);
Input.displayName = "Input";
