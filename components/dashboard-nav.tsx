"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { usePathname } from "next/navigation";

export default function DashboardNav() {
  const { data: session } = useSession();
  const pathname = usePathname();

    const navItems = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/dashboard/tenders", label: "All Tenders" },
    { href: "/dashboard/tenders/new", label: "New Tender" },
    { href: "/dashboard/archive", label: "Archive" },   
    { href: "/dashboard/audit", label: "Audit Log" },
  ];


  // pick only the most specific matching route
  const activeHref = useMemo(() => {
    let best: string | null = null;
    let bestLength = 0;

    for (const item of navItems) {
      if (pathname === item.href || pathname.startsWith(item.href + "/")) {
        if (item.href.length > bestLength) {
          best = item.href;
          bestLength = item.href.length;
        }
      }
    }

    return best;
  }, [pathname]);

  const name = session?.user?.name || "User";
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  // base + state classes computed clearly (no multiline template with weird spacing)
  const base = "px-4 py-2 rounded-md text-sm font-medium transition";
  const activeClass = "bg-slate-800 text-white";
  const inactiveClass = "text-gray-600 hover:bg-gray-100";

  return (
    <header className="bg-white border-b">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex h-16 items-center justify-between">
          {/* Left */}
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-md bg-slate-800 text-white flex items-center justify-center font-semibold">
                TM
              </div>
              <span className="text-lg font-semibold">Tender Management</span>
            </Link>

            <nav className="hidden md:flex items-center gap-2">
              {navItems.map((item) => {
                const isActive = activeHref === item.href;
                // explicit style fallback to white text in case some other rule is overriding Tailwind
                const style = isActive ? { color: "#ffffff" } : undefined;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    // aria-current helps accessibility and also lets you target active links in CSS if needed
                    aria-current={isActive ? "page" : undefined}
                    className={`${base} ${isActive ? activeClass : inactiveClass}`}
                    style={style}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right */}
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col text-right text-xs">
              <div className="text-gray-600">Signed in as</div>
              <div className="font-medium text-gray-800">{name}</div>
            </div>

            <button
              onClick={() => signOut({ callbackUrl: "/auth/login" })}
              className="hidden sm:inline-block px-3 py-1 border rounded text-sm"
            >
              Sign out
            </button>

            <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center font-medium">
              {initials}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
