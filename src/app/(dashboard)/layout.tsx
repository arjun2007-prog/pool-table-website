"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Trophy, Users, Swords, BarChart3, GitBranch, Settings } from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: Trophy },
  { href: "/players", label: "Players", icon: Users },
  { href: "/matches", label: "Matches", icon: Swords },
  { href: "/standings", label: "Standings", icon: BarChart3 },
  { href: "/bracket", label: "Bracket", icon: GitBranch },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-zinc-950">
      <nav className="border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center transition-transform group-hover:scale-95">
                <Trophy className="h-4 w-4 text-zinc-950" />
              </div>
              <span className="font-semibold text-zinc-50 text-sm hidden sm:inline tracking-tight">
                Pool Tournament
              </span>
            </Link>
            <div className="flex items-center gap-0.5">
              {navItems.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-zinc-400 hover:text-zinc-50 hover:bg-zinc-800 transition-all duration-150"
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{label}</span>
                </Link>
              ))}
              <Link
                href="/admin"
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-zinc-600 hover:text-zinc-50 hover:bg-zinc-800 transition-all duration-150"
              >
                <Settings className="h-4 w-4" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            </div>
          </div>
        </div>
      </nav>
      <main key={pathname} className="max-w-7xl mx-auto px-4 py-8 animate-page-in">
        {children}
      </main>
    </div>
  );
}
