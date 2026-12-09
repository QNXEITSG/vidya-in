"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import {
  AppLink,
  Banner,
  Button,
  Card,
  Dialog,
  Dropdown,
  EmptyState,
  ErrorState,
  Input,
  ProgressBar,
  Select,
  Skeleton,
  Switch,
  Tabs,
  Textarea,
  Tooltip,
  useToast,
} from "@/components/ui";
import StatusBadge from "@/components/StatusBadge";
import { BADGE_ORDER, BADGES } from "@/data/badges";

const COLOR_TOKENS = [
  { name: "bg", varName: "--bg" },
  { name: "surface", varName: "--surface" },
  { name: "surface-raised", varName: "--surface-raised" },
  { name: "border", varName: "--border" },
  { name: "text", varName: "--text" },
  { name: "text-muted", varName: "--text-muted" },
  { name: "accent", varName: "--accent" },
  { name: "accent-hover", varName: "--accent-hover" },
  { name: "success", varName: "--success" },
  { name: "warning", varName: "--warning" },
  { name: "danger", varName: "--danger" },
  { name: "focus-ring", varName: "--focus-ring" },
];

export default function DesignShowcase() {
  const [checked, setChecked] = useState(true);
  const [tab, setTab] = useState("one");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [inputVal, setInputVal] = useState("");
  const [selectVal, setSelectVal] = useState("inter");
  const { showToast } = useToast();

  return (
    <section className="px-6 py-20 md:px-12">
      <div className="mx-auto max-w-content space-y-12">
        <header>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-text-s">
            VIDYA Style Reference · Noindex
          </p>
          <h1 className="fluid-h1 mt-2 font-bold text-charcoal">
            Design Tokens &amp; Primitives
          </h1>
          <p className="mt-3 max-w-prose text-base text-text-s">
            Hidden engineering reference route showing canonical tokens, badges,
            and shared accessible components across both themes.
          </p>
        </header>

        {/* Tokens */}
        <section aria-labelledby="tokens-heading">
          <h2 id="tokens-heading" className="text-2xl font-semibold text-charcoal">
            Color Tokens
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {COLOR_TOKENS.map((t) => (
              <Card key={t.name} className="p-3">
                <div
                  className="h-10 w-full rounded-md border border-brdr"
                  style={{ backgroundColor: `var(${t.varName})` }}
                />
                <p className="mt-2 font-mono text-xs font-semibold text-charcoal">
                  {t.name}
                </p>
                <p className="font-mono text-[11px] text-text-s">{t.varName}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Badges */}
        <section aria-labelledby="badges-heading">
          <h2 id="badges-heading" className="text-2xl font-semibold text-charcoal">
            Canonical Badge System
          </h2>
          <div className="mt-4 flex flex-wrap gap-4">
            {BADGE_ORDER.map((key) => (
              <Card key={key} className="flex items-center gap-3 px-4 py-3">
                <StatusBadge kind={key} />
                <span className="text-xs text-text-s">{BADGES[key].meaning}</span>
              </Card>
            ))}
          </div>
        </section>

        {/* Buttons & Dropdown */}
        <section aria-labelledby="buttons-heading" className="space-y-4">
          <h2 id="buttons-heading" className="text-2xl font-semibold text-charcoal">
            Buttons, Links &amp; Menus
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="primary" loading>
              Loading
            </Button>
            <Button variant="secondary" disabled>
              Disabled
            </Button>
            <Tooltip content="Trigger toast sample">
              <Button
                variant="icon"
                aria-label="Trigger sample notification"
                onClick={() =>
                  showToast({
                    message: "Design token toast verified.",
                    actionLabel: "Undo",
                    onAction: () => undefined,
                  })
                }
              >
                <Sparkles size={16} aria-hidden />
              </Button>
            </Tooltip>
            <Dropdown
              label="Sample menu"
              items={[
                { id: "a", label: "First action", onSelect: () => undefined },
                { id: "b", label: "Open Home", href: "/" },
              ]}
            />
            <Button variant="secondary" onClick={() => setDialogOpen(true)}>
              Open Dialog
            </Button>
            <AppLink href="/">Inline AppLink</AppLink>
          </div>
        </section>

        {/* Form Controls */}
        <section aria-labelledby="forms-heading">
          <h2 id="forms-heading" className="text-2xl font-semibold text-charcoal">
            Form Controls
          </h2>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <Input
              label="Standard Input"
              hint="Helpful hint below the field"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Type here"
            />
            <Input
              label="Error Input"
              value="Invalid"
              onChange={() => undefined}
              error="Specific validation error message."
            />
            <Textarea
              label="Notes Area"
              maxLength={140}
              showCounter
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Write something"
            />
            <div className="space-y-4">
              <Select
                label="Font Family"
                value={selectVal}
                onChange={(e) => setSelectVal(e.target.value)}
              >
                <option value="inter">Inter Sans</option>
                <option value="courier">Courier Prime</option>
                <option value="script">Dancing Script</option>
              </Select>
              <Switch
                label="Tactile Feedback"
                description="Synthesize soft carriage audio"
                checked={checked}
                onCheckedChange={setChecked}
              />
            </div>
          </div>
        </section>

        {/* Tabs & Feedback */}
        <section aria-labelledby="feedback-heading" className="space-y-4">
          <h2 id="feedback-heading" className="text-2xl font-semibold text-charcoal">
            Tabs &amp; Feedback States
          </h2>
          <Tabs
            ariaLabel="Sample tabs"
            value={tab}
            onValueChange={setTab}
            items={[
              {
                id: "one",
                label: "Banners & Progress",
                content: (
                  <div className="space-y-3">
                    <Banner tone="info" title="Info banner">
                      Informational notice token.
                    </Banner>
                    <Banner tone="success" title="Success banner">
                      Saved locally on this device.
                    </Banner>
                    <Banner tone="warning" title="Warning banner">
                      Offline mode active.
                    </Banner>
                    <ErrorState
                      message="Sample recoverable error banner."
                      onRetry={() => undefined}
                    />
                    <ProgressBar value={68} label="Sample completion" />
                  </div>
                ),
              },
              {
                id: "two",
                label: "Skeleton & Empty",
                content: (
                  <div className="space-y-4">
                    <Card className="space-y-2 p-4">
                      <Skeleton className="h-5 w-1/3" />
                      <Skeleton className="h-4 w-2/3" />
                    </Card>
                    <EmptyState
                      title="Nothing saved yet"
                      description="Empty state component with clear action slot."
                      action={<Button variant="secondary">Create item</Button>}
                    />
                  </div>
                ),
              },
            ]}
          />
        </section>

        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Sample Accessible Dialog"
          description="Uses native <dialog> with Escape key, focus containment, and backdrop click."
        >
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setDialogOpen(false)}>
              Confirm
            </Button>
          </div>
        </Dialog>
      </div>
    </section>
  );
}
