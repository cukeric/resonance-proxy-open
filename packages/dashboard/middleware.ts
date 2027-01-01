export { auth as middleware } from "@/lib/auth";

export const config = {
  matcher: [
    "/overview/:path*",
    "/batches/:path*",
    "/audit/:path*",
    "/api/((?!auth).*)",
  ],
};
