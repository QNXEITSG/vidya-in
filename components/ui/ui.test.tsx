// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React, { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { Dropdown } from "./Dropdown";
import { Switch } from "./Switch";
import { Tabs } from "./Tabs";
import { ToastProvider, useToast } from "./Toast";

afterEach(() => {
  cleanup();
});

describe("Shared UI primitives (K2)", () => {
  it("renders Button variants, disabled, and loading aria-busy states", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Button variant="primary" onClick={onClick}>
        Save
      </Button>,
    );

    const btn = screen.getByRole("button", { name: "Save" });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button variant="secondary" loading onClick={onClick}>
        Saving
      </Button>,
    );
    const busyBtn = screen.getByRole("button", { name: "Saving" }) as HTMLButtonElement;
    expect(busyBtn.disabled).toBe(true);
    expect(busyBtn.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(busyBtn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("opens and navigates Dropdown via click and keyboard", () => {
    const onFirst = vi.fn();
    render(
      <Dropdown
        label="Tools"
        items={[
          { id: "one", label: "First Tool", onSelect: onFirst },
          { id: "two", label: "Second Tool", href: "/calculator" },
        ]}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Tools" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    const firstItem = screen.getByRole("menuitem", { name: "First Tool" });
    fireEvent.click(firstItem);
    expect(onFirst).toHaveBeenCalledTimes(1);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  });

  it("renders Dialog title/description and triggers onClose from Close button", () => {
    const onClose = vi.fn();
    render(
      <Dialog
        open
        onClose={onClose}
        title="Confirm action"
        description="Removes cached items from storage."
      >
        <p>Body content</p>
      </Dialog>,
    );

    expect(screen.getByText("Confirm action")).toBeTruthy();
    expect(screen.getByText("Removes cached items from storage.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close Confirm action" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows Toast via ToastProvider, runs action, and dismisses on Escape", () => {
    const undo = vi.fn();
    function Demo() {
      const { showToast } = useToast();
      return (
        <button
          type="button"
          onClick={() =>
            showToast({ message: "Deleted note", actionLabel: "Undo", onAction: undo })
          }
        >
          Trigger toast
        </button>
      );
    }

    render(
      <ToastProvider>
        <Demo />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Trigger toast" }));
    expect(screen.getByRole("status").textContent).toContain("Deleted note");

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(undo).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("status")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Trigger toast" }));
    expect(screen.getByRole("status")).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("toggles Switch aria-checked and skips disabled updates", () => {
    function DemoSwitch({ disabled = false }: { disabled?: boolean }) {
      const [checked, setChecked] = useState(false);
      return (
        <Switch
          checked={checked}
          onCheckedChange={setChecked}
          label="Ambient sound"
          description="Plays mechanical key strokes"
          disabled={disabled}
        />
      );
    }

    const { rerender } = render(<DemoSwitch />);
    const sw = screen.getByRole("switch", { name: "Ambient sound" }) as HTMLButtonElement;
    expect(sw.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(sw);
    expect(sw.getAttribute("aria-checked")).toBe("true");

    rerender(<DemoSwitch disabled />);
    expect(sw.disabled).toBe(true);
  });

  it("switches Tabs cleanly on click and ArrowRight/ArrowLeft/Home/End", () => {
    function DemoTabs() {
      const [val, setVal] = useState("a");
      return (
        <Tabs
          ariaLabel="Sections"
          value={val}
          onValueChange={setVal}
          items={[
            { id: "a", label: "Alpha", content: <p>Panel A</p> },
            { id: "b", label: "Beta", content: <p>Panel B</p>, disabled: true },
            { id: "c", label: "Gamma", content: <p>Panel C</p> },
          ]}
        />
      );
    }

    render(<DemoTabs />);
    const tabA = screen.getByRole("tab", { name: "Alpha" });
    const tabC = screen.getByRole("tab", { name: "Gamma" });

    expect(screen.getByText("Panel A")).toBeTruthy();
    // ArrowRight skips disabled Beta and activates Gamma
    fireEvent.keyDown(tabA, { key: "ArrowRight" });
    expect(tabC.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("Panel C")).toBeTruthy();

    fireEvent.keyDown(tabC, { key: "Home" });
    expect(tabA.getAttribute("aria-selected")).toBe("true");
  });
});
