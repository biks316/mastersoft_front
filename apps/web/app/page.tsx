import { AppShell } from "@/components/AppShell";

export default function Home() {
  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-2xl font-bold">Architect</h1>
      <div className="mt-6">
        <AppShell />
      </div>
    </main>
  );
}
