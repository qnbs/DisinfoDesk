/* global window, document */
/* Apply the saved preference before the stylesheet and application bundle render. */
(() => {
  const key = 'disinfodesk:appearance-preference';
  const fallback = 'dark';
  let preference = fallback;

  try {
    const stored = window.localStorage.getItem(key);
    if (stored === 'dark' || stored === 'light' || stored === 'system') preference = stored;
  } catch {
    // Storage can be blocked; the established dark appearance remains available.
  }

  const systemPrefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  const appearance = preference === 'system' ? (systemPrefersDark ? 'dark' : 'light') : preference;
  document.documentElement.dataset.appearance = appearance;

  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = appearance === 'dark' ? '#020617' : '#f5f7fb';
})();
