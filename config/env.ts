export function getEnv() {
  return {
    // shortcut: Vercel /tmp is temporary when no remote database is configured.
    databaseUrl:
      process.env.DATABASE_URL ??
      process.env.TURSO_DATABASE_URL ??
      (process.env.VERCEL ? "file:/tmp/ajaia.db" : "file:./data/ajaia.db"),
    databaseAuthToken: process.env.TURSO_AUTH_TOKEN,
    authSecret:
      process.env.AUTH_SECRET ??
      "ajaia-docs-local-dev-secret-change-in-production",
    isProduction: process.env.NODE_ENV === "production",
  }
}
