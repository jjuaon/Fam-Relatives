// No awaiting here: a layout that awaits holds up the page's loading skeleton.
// Each admin page checks the role itself (requireRole), which is also the safer place for it.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6">{children}</div>;
}
