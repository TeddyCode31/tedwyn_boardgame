import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Paperclip } from "@/components/design/paperclip";

type Tilt = "none" | "left" | "right";

const tiltClasses: Record<Tilt, string> = {
  none: "",
  left: "-rotate-[0.7deg] hover:rotate-0",
  right: "rotate-[0.6deg] hover:rotate-0",
};

type PaperCardProps = {
  children: ReactNode;
  className?: string;
  /** Slight tilt, like a card resting on the table. */
  tilt?: Tilt;
  /** Brass paperclip in the top right corner. */
  paperclip?: boolean;
  /** Corner marks of the double-rule frame. */
  cornerMarks?: boolean;
  /** Root HTML element (article by default). */
  as?: ElementType;
};

export function PaperCard({
  children,
  className,
  tilt = "none",
  paperclip = false,
  cornerMarks = true,
  as: Tag = "article",
}: PaperCardProps) {
  return (
    <Tag
      className={cn(
        "paper-sheet paper-inner-rule rounded-[3px] transition-transform duration-300 motion-reduce:transition-none",
        tiltClasses[tilt],
        className,
      )}
    >
      {paperclip ? (
        <Paperclip className="absolute -top-5 right-6 z-10 h-16 w-6 rotate-[7deg] sm:-top-6 sm:right-9 sm:h-20 sm:w-7" />
      ) : null}
      {cornerMarks ? (
        <span aria-hidden="true" className="pointer-events-none absolute inset-[9px] z-0">
          <span className="border-brass-dark/45 absolute top-0 left-0 size-3 border-t border-l" />
          <span className="border-brass-dark/45 absolute top-0 right-0 size-3 border-t border-r" />
          <span className="border-brass-dark/45 absolute bottom-0 left-0 size-3 border-b border-l" />
          <span className="border-brass-dark/45 absolute right-0 bottom-0 size-3 border-r border-b" />
        </span>
      ) : null}
      <div className="relative z-[1]">{children}</div>
    </Tag>
  );
}
