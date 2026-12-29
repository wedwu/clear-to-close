import { ApolloClient, ApolloLink, InMemoryCache } from "@apollo/client";
import { SchemaLink } from "@apollo/client/link/schema";
import { createLoanSchema } from "@ctc/loan-graph";
import { delay } from "rxjs";

/**
 * The schema runs in the browser, so the demo needs no server. Pointing the app at a real API
 * means replacing SchemaLink with HttpLink; no component changes.
 */
export function createClient(latencyMs = 120) {
  const wait = new ApolloLink((operation, forward) => forward(operation).pipe(delay(latencyMs)));
  return new ApolloClient({
    link: ApolloLink.from([wait, new SchemaLink({ schema: createLoanSchema() })]),
    cache: new InMemoryCache(),
  });
}
