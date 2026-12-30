import { cn } from "@/lib/utils";

export function ComingSoonTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full bg-orange-100 px-2.5 py-0.5 font-sans text-xs font-medium text-orange-700",
        className,
      )}
    >
      Coming soon
    </span>
  );
}
