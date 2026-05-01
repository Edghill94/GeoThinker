// Inline script to apply theme before paint and avoid flash.
export function ThemeInit() {
  const code = `
try {
  var stored = localStorage.getItem('geothinker-theme');
  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  var theme = stored || (prefersDark ? 'dark' : 'light');
  if (theme === 'dark') document.documentElement.classList.add('dark');
} catch (e) {}
`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
