import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

/**
 * The artwork is 1075 x 245. The design shows it 154 wide on phones and 176 wide from sm up.
 * Width comes from `className` so the header can change it per breakpoint.
 */
export function Logo({
  className,
  priority = false,
  href = "/",
}: {
  className?: string;
  priority?: boolean;
  href?: string;
}) {
  return (
    <Link href={href} aria-label="EveryEvent home" className="block">
      <Image
        src="/logo.png"
        alt="EveryEvent"
        width={176}
        height={40}
        priority={priority}
        className={cn("block h-auto w-[154px] sm:w-[176px]", className)}
      />
    </Link>
  );
}
