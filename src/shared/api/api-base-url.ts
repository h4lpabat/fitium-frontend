const API_PORT = 3000;

type ApiBaseUrlOptions = {
  configuredUrl?: string;
  isDevelopment: boolean;
  pageHostname: string;
};

/**
 * In development the server runs on the computer that serves the page, so a
 * phone that opens the page by the computer's address finds it there too.
 */
export function resolveApiBaseUrl({
  configuredUrl,
  isDevelopment,
  pageHostname,
}: ApiBaseUrlOptions): string {
  if (configuredUrl) return configuredUrl;
  return `http://${isDevelopment ? pageHostname : "localhost"}:${API_PORT}`;
}
