"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopySqlButton({ sql }: { sql: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(sql);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = sql;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }
  return <Button type="button" onClick={copy} variant="secondary">{copied ? "SQL copiado!" : "Copiar SQL"}</Button>;
}
