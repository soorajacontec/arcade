/**
 * Server actions called directly as event handlers (not via <form action>) need
 * to let Next.js's redirect() throw propagate instead of being swallowed as an error.
 */
export function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}
