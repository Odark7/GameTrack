"use client";

import { useRouter } from "next/navigation";

export function YearSelect({
  username,
  selectedYear,
  years,
}: {
  username: string;
  selectedYear: number;
  years: number[];
}) {
  const router = useRouter();
  return (
    <select
      value={String(selectedYear)}
      onChange={(e) => router.push(`/perfil/${username}?tab=ano&year=${e.target.value}`)}
      className="h-10 rounded-lg border border-border bg-[#0f1217] px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
    >
      {years.map((y) => (
        <option key={y} value={y}>
          {y}{y === new Date().getFullYear() ? " (atual)" : ""}
        </option>
      ))}
    </select>
  );
}
