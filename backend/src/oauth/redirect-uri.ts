/**
 * A dónde se puede devolver al usuario después de autorizar. Cualquiera puede registrar una
 * aplicación, así que esta lista evita que una página falsa se haga pasar por Claude.
 */
const ALLOWED_HOSTS = ['claude.ai', 'claude.com'];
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
