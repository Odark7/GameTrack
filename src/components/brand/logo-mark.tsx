import { cn } from "@/lib/utils";

/**
 * Marca do GameTrack: controle verde oficial do projeto.
 * O PNG já inclui o fundo arredondado, então não precisa de caixa extra.
 */
export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/logo-controller.png"
      alt="GameTrack"
      width={size}
      height={size}
      className={cn("shrink-0 select-none object-contain", className)}
      draggable={false}
    />
  );
}
