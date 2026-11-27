"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CircleUserRound, House, Library } from "lucide-react";

const items = [
  { href: "/today", label: "Today", icon: House },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/vocabulary", label: "Vocabulary", icon: Library },
  { href: "/profile", label: "Profile", icon: CircleUserRound },
];

export function BottomNav() {
  const pathname = usePathname();
  if (
    pathname === "/" ||
    pathname === "/auth" ||
    pathname.startsWith("/lesson/")
  ) {
    return null;
  }

  return (
    <nav
      aria-label="Primary navigation"
      className="bottom-nav fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-lg justify-around border-t px-2 pb-[max(.55rem,env(safe-area-inset-bottom))] pt-2"
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`nav-item ${active ? "nav-item-active" : ""}`}
          >
            <Icon aria-hidden size={22} strokeWidth={active ? 2.6 : 2} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
