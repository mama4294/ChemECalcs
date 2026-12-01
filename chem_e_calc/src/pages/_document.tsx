import { Html, Head, Main, NextScript } from 'next/document'

//Runs before the page paints: applies the saved theme, or the system setting if none is saved,
//so the page never flashes the wrong theme. data-theme drives daisyUI; the "dark" class drives Tailwind's dark:.
const setInitialTheme = `(function () {
  try {
    var saved = localStorage.getItem('theme');
    var theme = saved === 'light' || saved === 'dark'
      ? saved
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme === 'dark');
  } catch (e) {}
})();`

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <script dangerouslySetInnerHTML={{ __html: setInitialTheme }} />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
