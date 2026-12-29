import { ApolloProvider } from "@apollo/client/react";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { routes } from "./app.tsx";
import { createClient } from "./lib/apollo.ts";

beforeAll(() => {
  // Not in jsdom, and Radix and Sonner call them.
  Element.prototype.setPointerCapture = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(cleanup);

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <ApolloProvider client={createClient(0)}>
      <RouterProvider router={router} />
    </ApolloProvider>,
  );
  return { router, user: userEvent.setup() };
}

describe("pipeline", () => {
  it("keeps filters in the URL and can clear them", async () => {
    const { router, user } = open("/");
    await user.type(await screen.findByRole("searchbox"), "zzz");
    expect(router.state.location.search).toBe("?q=zzz");
    await user.click(await screen.findByRole("button", { name: "Clear filters" }));
    expect(await screen.findByRole("link", { name: "Marisol Vance" })).toBeTruthy();
  });

  it("ignores a filter value it does not know", async () => {
    open("/?turn=toString");
    expect(await screen.findByText("8 loans, soonest closing first")).toBeTruthy();
  });

  it("moves focus to the new page heading", async () => {
    const { user } = open("/");
    await user.click(await screen.findByRole("link", { name: "Marisol Vance" }));
    const heading = await screen.findByRole("heading", { level: 1, name: "Marisol Vance" });
    await waitFor(() => expect(document.activeElement).toBe(heading));
  });
});

describe("document review", () => {
  it("runs from the misread income to the new condition, by keyboard", async () => {
    const { user } = open("/loans/2041/documents/paystub");
    const accept = (name: string) => screen.findByRole("button", { name: `Accept ${name}` });
    (await accept("Employee")).focus();
    await user.keyboard("{Enter}");
    await waitFor(async () => expect(document.activeElement).toBe(await accept("Employer")));
    await user.keyboard("{Enter}");
    await waitFor(async () => expect(document.activeElement).toBe(await accept("Gross pay this month")));

    await user.tab();
    await user.keyboard("{Enter}");
    const input = await screen.findByRole("textbox", { name: "Gross pay this month" });
    expect(document.activeElement).toBe(input);

    await user.keyboard("lots{Enter}");
    expect((await screen.findByRole("alert")).textContent).toContain("Enter a dollar amount");
    expect(input.getAttribute("aria-invalid")).toBe("true");

    await user.clear(input);
    await user.keyboard("9150{Enter}");
    expect(await screen.findByText("Corrected from $9,750.00")).toBeTruthy();
    expect(await screen.findByText("Debt-to-income is now 45.2%. The limit is 45%.")).toBeTruthy();
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Paystub reviewed"));

    await user.click(screen.getByRole("link", { name: "Back to checklist" }));
    expect(await screen.findByText("Approve income exception")).toBeTruthy();
    expect(screen.getByText("Over the 45% limit")).toBeTruthy();
  });

  it("returns focus to the button when a correction is cancelled", async () => {
    const { user } = open("/loans/2041/documents/paystub");
    await user.click(await screen.findByRole("button", { name: "Correct Employee" }));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Correct Employee" })));
  });
});

describe("checklist", () => {
  it("clears a condition, keeps focus, and undoes it", async () => {
    const { user } = open("/loans/2041");
    await user.click(await screen.findByRole("button", { name: "Mark cleared Search title" }));
    expect(await screen.findByRole("button", { name: "Reopen Search title" })).toBeTruthy();
    expect(document.activeElement?.textContent).toContain("Ready to work on");
    await user.click(await screen.findByRole("button", { name: "Undo" }));
    expect(await screen.findByRole("button", { name: "Mark cleared Search title" })).toBeTruthy();
  });
});

describe("path to close", () => {
  it("shows the picked condition and its action", async () => {
    const { user } = open("/loans/2041/path");
    const map = await screen.findByRole("region", { name: /Map of conditions/ });
    await user.click(within(map).getByRole("button", { name: /Search title/ }));
    await user.click(screen.getByRole("button", { name: "Mark cleared Search title" }));
    expect(await screen.findByRole("button", { name: "Reopen Search title" })).toBeTruthy();
  });
});

it.each([
  ["/loans/9999", "That loan does not exist"],
  ["/loans/2041/documents/nope", "That document does not exist"],
  ["/nope", "That page does not exist"],
])("%s explains itself", async (path, message) => {
  open(path);
  expect(await screen.findByText(message)).toBeTruthy();
});
