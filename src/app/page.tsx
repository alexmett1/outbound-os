import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <Image
        src="/images/outbound-dashboard.png"
        alt="OutboundOS Dashboard"
        width={1200}
        height={400}
        className="rounded-xl shadow-2xl border border-zinc-800 mb-12 max-w-5xl w-full"
      />
      <div className="max-w-2xl text-center">
        <h1 className="text-5xl font-bold tracking-tight">OutboundOS</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Revenue infrastructure for B2B outbound teams.
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <Link href="/dashboard">
            <Button size="lg">Open App</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
