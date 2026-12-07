"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";

export type AuthState = { error?: string } | undefined;

export async function authenticate(
  callbackUrl: string,
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  try {
    await signIn("credentials", {
      username: formData.get("username"),
      password: formData.get("password"),
      redirectTo: callbackUrl,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Invalid username or password" };
    }
    throw error;
  }
}
