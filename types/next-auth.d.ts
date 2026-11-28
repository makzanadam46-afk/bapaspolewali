import { Role } from "./schema";
import { DefaultSession, DefaultUser } from "next-auth";
import { DefaultJWT } from "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      nip: string;
      role: Role;
      department?: string | null;
      photo?: string | null;
    } & DefaultSession["user"];
  }

  interface User extends DefaultUser {
    id: string;
    nip: string;
    role: Role;
    department?: string | null;
    photo?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    id: string;
    nip: string;
    role: Role;
    department?: string | null;
    photo?: string | null;
  }
}
