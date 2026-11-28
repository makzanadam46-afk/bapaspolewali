import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET || "bapas-polewali-secret-key-super-secure-2026",
  });

  const isAuthPage = pathname.startsWith("/login");
  const isProtectedPath =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/head") ||
    pathname.startsWith("/employee");

  // Jika belum login dan mengakses halaman yang dilindungi
  if (!token && isProtectedPath) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Jika sudah login dan mengakses halaman login atau root '/'
  if (token && (isAuthPage || pathname === "/")) {
    if (token.role === "ADMIN") {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
    if (token.role === "HEAD") {
      return NextResponse.redirect(new URL("/head", req.url));
    }
    return NextResponse.redirect(new URL("/employee", req.url));
  }

  // RBAC Access Control untuk halaman yang dilindungi
  if (token) {
    if (pathname.startsWith("/admin") && token.role !== "ADMIN") {
      const redirectPath = token.role === "HEAD" ? "/head" : "/employee";
      return NextResponse.redirect(new URL(redirectPath, req.url));
    }

    if (pathname.startsWith("/head") && token.role !== "HEAD") {
      const redirectPath = token.role === "ADMIN" ? "/admin" : "/employee";
      return NextResponse.redirect(new URL(redirectPath, req.url));
    }

    if (pathname.startsWith("/employee") && token.role !== "EMPLOYEE") {
      // Jika Admin atau Kepala ingin melihat tampilan employee, kita perbolehkan atau arahkan
      // Khusus BAPAS, jika ingin role terisolasi:
      if (token.role === "ADMIN") {
        return NextResponse.redirect(new URL("/admin", req.url));
      }
      if (token.role === "HEAD") {
        return NextResponse.redirect(new URL("/head", req.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/head/:path*",
    "/employee/:path*",
    "/login",
    "/",
  ],
};
