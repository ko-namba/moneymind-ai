"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLedgerHref } from "@/components/useLedgerHref";
import type { LedgerPath } from "@/lib/expenses/year-month";

const navItems: { href: LedgerPath; label: string }[] = [
  { href: "/", label: "ホーム" },
  { href: "/expenses", label: "支出一覧" },
  { href: "/chat", label: "家計相談" },
];

export function HeaderNav() {
  const pathname = usePathname();
  const hrefFor = useLedgerHref();

  return (
    <nav className="hidden gap-1.5 sm:flex sm:gap-2">
      {navItems.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={hrefFor(item.href)}
            className={`mm-nav-link ${isActive ? "mm-nav-link-active" : ""}`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
