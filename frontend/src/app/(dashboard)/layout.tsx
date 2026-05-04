import Link from "next/link";
import { UserMenu } from "@/features/auth/components/UserMenu";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 border-r bg-zinc-50 p-4 flex flex-col">
        <div className="mb-6">
          <Link href="/" className="text-lg font-bold">SmartGarden</Link>
        </div>
        <nav className="flex flex-col gap-2 flex-1">
          <Link href="/dashboard" className="p-2 hover:bg-zinc-100 rounded">
            Dashboard
          </Link>
          <Link href="/dashboard/sensors" className="p-2 hover:bg-zinc-100 rounded">
            Capteurs
          </Link>
          <Link href="/dashboard/irrigation" className="p-2 hover:bg-zinc-100 rounded">
            Irrigation
          </Link>
        </nav>
        <div className="pt-4 border-t">
          <UserMenu />
        </div>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}