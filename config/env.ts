export function getEnv() {
  return {
    databaseUrl: process.env.DATABASE_URL ?? "file:./data/ajaia.db",
    authSecret:
      process.env.AUTH_SECRET ??
      "ajaia-docs-local-dev-secret-change-in-production",
    isProduction: process.env.NODE_ENV === "production",
  }
}
