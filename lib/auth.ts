import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { authConfig } from "@/lib/auth.config";

/** Sign-ins are logged here; activity-log imports this module, so write directly. */
async function logSignIn(action: string, username: string) {
  await prisma.activityLog
    .create({ data: { userName: username.slice(0, 100), action, details: "" } })
    .catch((error) => console.error("Could not write the activity log", error));
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.id = user.id;
        token.username = user.username;
        token.passwordStamp = user.passwordStamp;
        return token;
      }
      // Ends the session if the account is gone or its password has changed since sign-in.
      const account = await prisma.user.findUnique({
        where: { id: token.id as string },
        select: { passwordChangedAt: true },
      });
      const stamp = account?.passwordChangedAt?.getTime() ?? 0;
      return account && stamp === (token.passwordStamp ?? 0) ? token : null;
    },
  },
  providers: [
    Credentials({
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const username = credentials?.username as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!username || !password) return null;

        const user = await prisma.user.findUnique({ where: { username } });
        if (!user) {
          await logSignIn("Failed sign-in", username);
          return null;
        }

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
          await logSignIn("Failed sign-in", username);
          return null;
        }
        await logSignIn("Signed in", user.username);

        return {
          id: user.id,
          name: user.name,
          username: user.username,
          role: user.role,
          passwordStamp: user.passwordChangedAt?.getTime() ?? 0,
        };
      },
    }),
  ],
});
