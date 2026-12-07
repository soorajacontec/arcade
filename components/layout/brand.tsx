import { Boxes } from "lucide-react";

export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Boxes className="size-4" />
      </span>
      <p className="text-base font-bold tracking-tight">Arcade</p>
    </div>
  );
}
