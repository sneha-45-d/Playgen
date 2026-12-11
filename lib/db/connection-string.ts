const legacySSLModeAliases = new Set(["prefer", "require", "verify-ca"])

export function normalizePostgresConnectionString(connectionString: string) {
  const url = new URL(connectionString)
  const sslMode = url.searchParams.get("sslmode")?.toLowerCase()
  const usesLibpqCompatibility =
    url.searchParams.get("uselibpqcompat")?.toLowerCase() === "true"

  if (!usesLibpqCompatibility && sslMode && legacySSLModeAliases.has(sslMode)) {
    url.searchParams.set("sslmode", "verify-full")
    return url.toString()
  }

  return connectionString
}
