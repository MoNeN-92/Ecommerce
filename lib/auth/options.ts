import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { compare } from "bcryptjs";
import CredentialsProvider from "next-auth/providers/credentials";
import type { NextAuthOptions } from "next-auth";
import { prisma } from "@/lib/db/prisma";
import { getRequestIp, rateLimit } from "@/lib/rate-limit";
import { signInSchema } from "@/lib/validators/auth";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt"
  },
  pages: {
    signIn: "/auth/sign-in"
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials, req) {
        const parsed = signInSchema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        // Brute-force protection: per IP and per account, 10 attempts / 15 minutes.
        const ip = getRequestIp(req?.headers);
        const email = parsed.data.email.trim().toLowerCase();
        const window = 15 * 60_000;
        if (!rateLimit(`signin-ip:${ip}`, 30, window).success || !rateLimit(`signin-email:${email}`, 10, window).success) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email }
        });

        if (!user?.password) {
          return null;
        }

        const isValid = await compare(parsed.data.password, user.password);

        if (!isValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.roleCheckedAt = Date.now();
        return token;
      }

      // Re-check the role every 5 minutes so a removed admin (or deleted user) loses access quickly,
      // instead of keeping it for the whole 30-day session.
      const checkedAt = typeof token.roleCheckedAt === "number" ? token.roleCheckedAt : 0;
      if (token.id && Date.now() - checkedAt > 5 * 60_000) {
        try {
          const dbUser = await prisma.user.findUnique({ where: { id: token.id }, select: { role: true } });
          if (!dbUser) {
            token.role = "USER";
            token.id = "";
          } else {
            token.role = dbUser.role;
          }
          token.roleCheckedAt = Date.now();
        } catch {
          // DB hiccup: keep the current role and try again on the next request.
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? "";
        session.user.role = token.role ?? "USER";
      }

      return session;
    }
  },
  secret: process.env.NEXTAUTH_SECRET
};
