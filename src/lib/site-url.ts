export function isLocalHostname(hostname: string): boolean {
  return ['localhost', '127.0.0.1', '::1'].includes(hostname);
}

/**
 * Resolves the public site origin, preferring the configured production URL
 * and falling back to the current request when the local environment still
 * points to localhost.
 */
export function getSiteBaseUrl(requestUrl: URL): URL {
  const requestOrigin = new URL(requestUrl.origin);
  const configured = import.meta.env.PUBLIC_SITE_URL?.trim();

  if (configured) {
    try {
      const parsed = new URL(configured);
      const configuredIsLocal = isLocalHostname(parsed.hostname);
      const requestIsLocal = isLocalHostname(requestOrigin.hostname);

      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return requestOrigin;
      }

      if (configuredIsLocal && !requestIsLocal) {
        return requestOrigin;
      }

      if (parsed.protocol === 'http:' && requestOrigin.protocol === 'https:') {
        return requestOrigin;
      }

      return parsed;
    } catch {
      // Fall back to the current request origin.
    }
  }

  return requestOrigin;
}
