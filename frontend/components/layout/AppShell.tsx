"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Atom,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Home,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Sun,
  X,
} from "lucide-react";
import { QCTutorLogo } from "@/components/ui/QCTutorLogo";
import { useTheme } from "@/components/ui/ThemeProvider";
import { useAuth } from "@/components/ui/AuthProvider";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefixes: string[];
}

const PRIMARY_NAV: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: Home, matchPrefixes: ["/dashboard"] },
  { href: "/learning", label: "Learn", icon: BookOpen, matchPrefixes: ["/learning", "/playground"] },
  { href: "/studio", label: "Circuit Studio", icon: Atom, matchPrefixes: ["/studio", "/circuits"] },
  { href: "/tutor", label: "AI Tutor", icon: MessageSquare, matchPrefixes: ["/tutor"] },
  { href: "/practice", label: "Practice", icon: ClipboardCheck, matchPrefixes: ["/practice", "/quizzes", "/challenges"] },
  { href: "/progress", label: "My Progress", icon: BarChart3, matchPrefixes: ["/progress"] },
];

function isNavActive(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function AppShell({
  children,
  title,
  subtitle,
  actions,
  fullBleed = false,
}: {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  fullBleed?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const renderFooter = (isCollapsed: boolean, onNavigate?: () => void) => {
    const settingsActive = isNavActive(pathname, ["/settings"]);
    return (
      <div className="border-t border-[#E2E8F0] p-3 dark:border-slate-800 space-y-1.5">
        <Link
          href="/settings"
          onClick={onNavigate}
          title={isCollapsed ? "Settings" : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors ${
            settingsActive
              ? "bg-[#EEF2FF] text-[#4F46E5] dark:bg-indigo-500/15 dark:text-indigo-300"
              : "text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span>Settings</span>}
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          title={isCollapsed ? (theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode") : undefined}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[14px] font-medium text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4 text-amber-500 shrink-0" />
          ) : (
            <Moon className="h-4 w-4 text-[#4F46E5] shrink-0" />
          )}
          {!isCollapsed && <span>{theme === "dark" ? "Light Theme" : "Dark Theme"}</span>}
        </button>

        {user ? (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-2 dark:bg-slate-800/60 dark:border-slate-700">
            {!isCollapsed && (
              <Link href="/settings" onClick={onNavigate} className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[#0F172A] dark:text-white">
                  {user.full_name}
                </p>
                <p className="truncate text-[12px] text-[#64748B] dark:text-slate-400">
                  {user.email}
                </p>
              </Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-md p-1.5 text-[#64748B] hover:bg-red-50 hover:text-[#DC2626] dark:hover:bg-red-950/50 dark:hover:text-red-400 shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            onClick={onNavigate}
            className="flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-3 py-2 text-[14px] font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            <LogIn className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span>Sign In</span>}
          </Link>
        )}
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B1120] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-[#E2E8F0] bg-[#FFFFFF] dark:border-slate-800 dark:bg-slate-900 transition-all duration-200 shrink-0 ${
          collapsed ? "w-[72px]" : "w-60"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-3.5 dark:border-slate-800">
          <Link href="/" className="overflow-hidden">
            <QCTutorLogo showText={!collapsed} size={30} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1 p-3 overflow-y-auto">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item.matchPrefixes);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium transition-colors ${
                  active
                    ? "bg-[#EEF2FF] text-[#4F46E5] font-semibold dark:bg-indigo-500/15 dark:text-indigo-300"
                    : "text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {renderFooter(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col border-r border-[#E2E8F0] bg-[#FFFFFF] dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4 dark:border-slate-800">
              <QCTutorLogo size={30} />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="flex-1 space-y-1 p-3 overflow-y-auto">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(pathname, item.matchPrefixes);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium ${
                      active
                        ? "bg-[#EEF2FF] text-[#4F46E5] font-semibold dark:bg-indigo-500/15 dark:text-indigo-300"
                        : "text-[#64748B] dark:text-slate-300"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            {renderFooter(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {(title || actions) && (
          <header className="flex min-h-[64px] items-center justify-between gap-4 border-b border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="rounded-lg p-2 text-[#64748B] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                {title && (
                  <h1 className="truncate text-[18px] font-semibold text-[#0F172A] dark:text-white sm:text-[20px]">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="truncate text-[13px] text-[#64748B] dark:text-slate-400">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {actions}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="rounded-lg border border-[#E2E8F0] p-2 text-[#64748B] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 md:hidden"
              >
                {theme === "dark" ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </header>
        )}

        {!title && !actions && (
          <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 dark:border-slate-800 dark:bg-slate-900 md:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-2 text-[#64748B] hover:bg-slate-100 dark:text-slate-300"
            >
              <Menu className="h-5 w-5" />
            </button>
            <QCTutorLogo size={28} />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-[#E2E8F0] p-2 text-[#64748B] dark:border-slate-700"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        )}

        <main className={fullBleed ? "flex-1 min-w-0" : "flex-1 px-4 py-6 sm:px-8 sm:py-8 max-w-6xl w-full mx-auto"}>
          {children}
        </main>
      </div>
    </div>
  );
}
