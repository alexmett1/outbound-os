import { NextResponse } from "next/server"

// Outbound-OS is retired. Every request, including server actions that call the
// OpenAI API, gets 410 Gone before any app code runs.
export function middleware() {
  return new NextResponse("Outbound-OS has been retired and is no longer available.", {
    status: 410,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  })
}

export const config = {
  matcher: "/:path*",
}
