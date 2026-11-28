import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { Role } from "@/types/schema";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 hari
  },
  pages: {
    signIn: "/login",
    error: "/login",
    // You can add other custom pages if needed
  },
  providers: [
    CredentialsProvider({
      name: "NIP / Email & Password",
      credentials: {
        identifier: { label: "NIP atau Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.identifier || !credentials?.password) {
          throw new Error("NIP/Email dan Password wajib diisi");
        }

        const identifier = credentials.identifier.trim();

        // Cari berdasarkan NIP atau Email
        const user = await prisma.user.findFirst({
          where: {
            OR: [
              { nip: identifier },
              { email: identifier },
            ],
          },
        });

        if (!user) {
          throw new Error("Akun dengan NIP/Email tersebut tidak ditemukan");
        }

        const isValidPassword = await bcrypt.compare(
          credentials.password,
          user.password
        );

        if (!isValidPassword) {
          throw new Error("Password yang Anda masukkan salah");
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          nip: user.nip,
          role: user.role as Role,
          department: user.department,
          photo: user.photo,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.nip = user.nip;
        token.role = user.role as Role;
        token.department = user.department;
        token.photo = (user as any).photo;
      }
      if (trigger === "update" && session?.photo !== undefined) {
        token.photo = session.photo;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.nip = token.nip as string;
        session.user.role = token.role as Role;
        session.user.department = token.department as string | null | undefined;
        session.user.photo = token.photo as string | null | undefined;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET || "bapas-polewali-secret-key-super-secure-2026",
};
