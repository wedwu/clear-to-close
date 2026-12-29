import { Button } from "@ctc/ui/components/button";
import { Toaster } from "@ctc/ui/components/sonner";
import { MoonIcon, SunIcon } from "lucide-react";
import { Link, Outlet, type RouteObject } from "react-router";
import { setTheme, useTheme } from "./lib/theme.ts";
import { usePageFocus } from "./lib/use-page-focus.ts";
import { Checklist } from "./pages/checklist.tsx";
import { DocumentReview } from "./pages/document-review.tsx";
import { LoanLayout } from "./pages/loan-layout.tsx";
import { PathToClose } from "./pages/path-to-close.tsx";
import { Pipeline } from "./pages/pipeline.tsx";

function Shell() {
  const theme = useTheme();
  const other = theme === "dark" ? "light" : "dark";
  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-16 sm:px-8">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        onClick={(e) => {
          // The router owns the hash, so move focus directly.
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="flex items-center justify-between py-4">
        <Link to="/" className="flex items-center gap-2.5 rounded-sm text-sm font-bold [font-stretch:116%]">
          <span
            aria-hidden
            className="h-4 w-6 bg-flag-borrower [clip-path:polygon(0_0,65%_0,100%_50%,65%_100%,0_100%)]"
          />
          Clear to Close
        </Link>
        <Button variant="ghost" size="icon" aria-label={`Switch to ${other} theme`} onClick={() => setTheme(other)}>
          {theme === "dark" ? <SunIcon aria-hidden /> : <MoonIcon aria-hidden />}
        </Button>
      </header>
      <main id="main" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <Toaster theme={theme} position="bottom-right" />
    </div>
  );
}

export function NotFound({ what = "page" }: { what?: string }) {
  const heading = usePageFocus<HTMLHeadingElement>();
  return (
    <div className="grid justify-items-start gap-4 py-16">
      <title>Not found | Clear to Close</title>
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none">
        That {what} does not exist
      </h1>
      <Button asChild>
        <Link to="/">Go to the pipeline</Link>
      </Button>
    </div>
  );
}

export const routes: RouteObject[] = [
  {
    element: <Shell />,
    children: [
      { path: "/", element: <Pipeline /> },
      {
        path: "/loans/:loanId",
        element: <LoanLayout />,
        children: [
          { index: true, element: <Checklist /> },
          { path: "path", element: <PathToClose /> },
          { path: "documents/:documentKey", element: <DocumentReview /> },
        ],
      },
      { path: "*", element: <NotFound /> },
    ],
  },
];
