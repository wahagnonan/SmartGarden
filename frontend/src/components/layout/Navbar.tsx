"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/shared/hooks/useAuth";

interface NavbarProps {
  onMenuToggle?: () => void;
}

export function Navbar({ onMenuToggle }: NavbarProps) {
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <div className="navbar bg-base-100 border-b border-base-200 sticky top-0 z-50">
      <div className="flex-1">
        <button className="btn btn-ghost btn-square lg:hidden" onClick={onMenuToggle}>
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <Link href="/" className="btn btn-ghost text-xl">
          <span className="text-primary">Smart</span>Garden
        </Link>
      </div>
      
      <div className="flex-none">
        <button className="btn btn-ghost btn-circle">
          <div className="indicator">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5m-1.5-9.5V5a2 2 0 00-2-2h-4.5a2 2 0 00-2 2v1.5" />
            </svg>
          </div>
        </button>
        
        <div className="dropdown dropdown-end">
          <button
            tabIndex={0}
            className="btn btn-ghost btn-circle avatar online"
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            <div className="w-10 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-primary font-bold">
                {user?.username?.charAt(0).toUpperCase() || "U"}
              </span>
            </div>
          </button>
          <ul tabIndex={0} className="dropdown-content menu p-2 shadow-lg bg-base-100 rounded-box w-52 border border-base-200 mt-2">
            <li className="menu-title px-2 py-1">
              <span className="text-base-content/60">{user?.email}</span>
            </li>
            <li>
              <Link href="/dashboard">Dashboard</Link>
            </li>
            <li>
              <Link href="/settings">Settings</Link>
            </li>
            <li>
              <button onClick={logout}>Logout</button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}