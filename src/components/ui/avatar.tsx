import Image from "next/image";
import { cn, getInitials } from "@/lib/utils";

export function Avatar({
  src,
  name,
  size = 40,
  className,
}: {
  src?: string | null;
  name?: string | null;
  size?: number;
  className?: string;
}) {
  if (src) {
    return (
      <Image
        src={src}
        alt={name || "Avatar"}
        width={size}
        height={size}
        className={cn("object-cover bg-surface-elevated border border-border [clip-path:polygon(22%_0,100%_0,100%_78%,78%_100%,0_100%,0_22%)]", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className={cn(
"inline-flex items-center justify-center bg-[#1a1d14] text-primary border border-primary/30 font-bold shrink-0 [clip-path:polygon(22%_0,100%_0,100%_78%,78%_100%,0_100%,0_22%)]",
        className
      )}
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.38) }}
      aria-label={name || "Avatar"}
    >
      {getInitials(name)}
    </div>
  );
}
