import { ApolloProvider } from "@apollo/client/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, RouterProvider } from "react-router";
import "@ctc/ui/styles.css";
import { routes } from "./app.tsx";
import { createClient } from "./lib/apollo.ts";
import { initTheme } from "./lib/theme.ts";

initTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ApolloProvider client={createClient()}>
      {/* Hash routes, because GitHub Pages cannot rewrite deep links to index.html. */}
      <RouterProvider router={createHashRouter(routes)} />
    </ApolloProvider>
  </StrictMode>,
);
