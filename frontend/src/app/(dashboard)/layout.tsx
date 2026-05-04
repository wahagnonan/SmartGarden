export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 border-r bg-zinc-50 p-4">
        <nav className="flex flex-col gap-2">
          <a href="/dashboard" className="p-2 hover:bg-zinc-100">Dashboard</a>
          <a href="/dashboard/sensors" className="p-2 hover:bg-zinc-100">Sensors</a>
          <a href="/dashboard/irrigation" className="p-2 hover:bg-zinc-100">Irrigation</a>
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}