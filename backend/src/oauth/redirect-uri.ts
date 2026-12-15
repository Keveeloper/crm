/**
 * A dónde se puede devolver al usuario después de autorizar. Cualquiera puede registrar una
 * aplicación, así que esta lista evita que una página falsa se haga pasar por una de ellas.
 */
const ALLOWED_HOSTS = ['claude.ai', 'claude.com'];
/** Solo sus conectores: en otras rutas de ChatGPT responden asistentes hechos por cualquiera. */
const CHATGPT =
  /^https:\/\/chatgpt\.com\/(connector_platform_oauth_redirect|connector\/oauth\/[\w-]+)$/;
/** Gemini: Google devuelve a sus conectores por esta dirección (/r/ y /a/ con el id del conector). */
const GEMINI =
  /^https:\/\/oauth-redirect\.googleusercontent\.com\/[ar]\/[\w-]+(\/[\w-]+)*$/;
/** Programas en el computador del usuario, como Claude Code. */
const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

const isLoopback = (url: URL) =>
  url.protocol === 'http:' && LOOPBACK_HOSTS.includes(url.hostname);

export function isAllowedRedirect(uri: unknown): uri is string {
  if (typeof uri !== 'string' || uri.length > 500 || !URL.canParse(uri))
    return false;
  const url = new URL(uri);
  if (url.hash || url.username || url.password) return false;
  return (
    isLoopback(url) ||
    CHATGPT.test(uri) ||
    GEMINI.test(uri) ||
    (url.protocol === 'https:' &&
      !url.port &&
      ALLOWED_HOSTS.includes(url.hostname))
  );
}

/** Debe ser idéntica a una registrada; en el computador del usuario el puerto puede cambiar (RFC 8252). */
export function matchesRedirect(uri: string, registered: string[]): boolean {
  if (!isAllowedRedirect(uri)) return false;
  if (registered.includes(uri)) return true;
  const url = new URL(uri);
  if (!isLoopback(url)) return false;
  url.port = '';
  return registered.some((item) => {
    const other = new URL(item);
    other.port = '';
    return other.href === url.href;
  });
}
