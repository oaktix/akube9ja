import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { SEEDED_ACCOUNTS } from "@/lib/users";

export const { handlers, signIn, signOut, auth } = NextAuth({
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "b90261cbd908d618465c1fc8ebef52c3e742c6df8428b2aaf6ed92fef88649e1",
  trustHost: true,
  providers: [
    Credentials({
      name: "Akube9ja Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        if (!credentials?.email || !credentials?.password) return null;

        const email = (credentials.email as string).toLowerCase().trim();
        const password = credentials.password as string;

        const account = SEEDED_ACCOUNTS.find(
          (acc) => acc.email.toLowerCase() === email && acc.password === password
        );

        if (!account) return null;

        return {
          id: account.id,
          name: account.name,
          email: account.email,
          image: account.avatar,
          role: account.role,
        } as any;
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        (session.user as any).role = token.role;
      }
      return session;
    },
  },
});

