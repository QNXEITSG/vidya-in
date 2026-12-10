// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GiniChat from "./GiniChat";

beforeEach(() => {
  window.localStorage.clear();
  Element.prototype.scrollTo = vi.fn();
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("GiniChat states and offline fallback (K2)", () => {
  it("transitions cleanly to Offline when backend reports offline-fastpath and computes exact arithmetic offline", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "degraded",
          backend: "offline-fastpath",
          model: "anna-1",
          localDocsCount: 0,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<GiniChat />);

    await waitFor(() => {
      expect(screen.getAllByText(/Offline/i).length).toBeGreaterThan(0);
    });

    const textarea = screen.getByLabelText(/Ask GINI anything/i) as HTMLTextAreaElement;
    expect(textarea.disabled).toBe(true);
    expect(textarea.placeholder).toMatch(/disabled offline/i);

    fireEvent.click(screen.getByRole("button", { name: "Calculate (128 * 45) / 12 + 37" }));

    await waitFor(() => {
      expect(screen.getAllByText(/517/).length).toBeGreaterThan(0);
      expect(screen.getByText("Offline answer")).toBeTruthy();
    });
  });

  it("shows Online status when a live backend responds healthy", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "healthy",
          backend: "gini-server",
          model: "anna-1",
          localDocsCount: 3,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(<GiniChat />);

    await waitFor(() => {
      expect(screen.getByText(/Online · anna-1/i)).toBeTruthy();
    });
  });
});
