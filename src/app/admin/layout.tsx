import { requireRole } from "@/lib/data";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("editor");
  return <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6">{children}</div>;
}
