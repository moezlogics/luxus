import "./globals.css";

/**
 * Fallback for URLs outside the localized routes. Localized 404s are handled
 * by app/[locale]/not-found.tsx inside the site layout.
 */
export default function RootNotFound() {
  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center bg-white font-sans text-ink">
        <main className="mx-auto max-w-lg px-6 py-16">
          <p className="text-[56px] font-semibold leading-none text-line">404</p>
          <h1 className="mt-4 text-[28px] font-semibold">This page isn’t here</h1>
          <p className="mt-3 text-[16px] leading-7 text-steel">The link may be old or mistyped.</p>
          <p className="mt-6 flex gap-6 text-[15px] font-semibold">
            <a href="/" className="underline underline-offset-4">
              Homepage
            </a>
            <a href="/cars" className="underline underline-offset-4">
              All cars
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
