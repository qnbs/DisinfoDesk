/**
 * GitHub Pages cannot send `frame-ancestors`, so another page could put the app into a frame and lay
 * something over its buttons. The app then refuses to run; only the container and the desktop app have headers.
 */
export function isFramed({ top, self }: Pick<Window, 'top' | 'self'> = window): boolean {
  // Comparing is allowed across origins, reading is not. No exception for our own origin: it is shared (D-1).
  return top !== self;
}
