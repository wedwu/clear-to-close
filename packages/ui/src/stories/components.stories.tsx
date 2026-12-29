import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArrowRightIcon } from "lucide-react";
import { Badge } from "@ctc/ui/components/badge";
import { Button } from "@ctc/ui/components/button";
import { FormField } from "@ctc/ui/components/form-field";
import { LimitMeter } from "@ctc/ui/components/limit-meter";
import { PartyFlag, parties, type Party } from "@ctc/ui/components/party-flag";
import { Progress } from "@ctc/ui/components/progress";
import { StatusMark } from "@ctc/ui/components/status-mark";
import { ToggleGroup, ToggleGroupItem } from "@ctc/ui/components/toggle-group";

const meta: Meta = { title: "Components" };
export default meta;
type Story = StoryObj;

export const PartyFlags: Story = {
  render: () => (
    <div className="grid gap-2">
      {(Object.keys(parties) as Party[]).map((p) => (
        <PartyFlag key={p} party={p} />
      ))}
    </div>
  ),
};

export const StatusMarks: Story = {
  render: () => (
    <div className="flex gap-6">
      <StatusMark status="READY" />
      <StatusMark status="BLOCKED" />
      <StatusMark status="CLEARED" />
    </div>
  ),
};

export const LimitMeters: Story = {
  render: () => (
    <div className="grid max-w-72 gap-6">
      <LimitMeter label="Debt-to-income" actual={42.4} limit={45} isMaximum unit="%" passed />
      <LimitMeter label="Debt-to-income" actual={45.2} limit={45} isMaximum unit="%" passed={false} />
      <LimitMeter label="Reserves after closing" actual={1.1} limit={2} isMaximum={false} unit=" mo" passed={false} />
    </div>
  ),
};

export const FormFields: Story = {
  render: () => (
    <div className="grid max-w-72 gap-6">
      <FormField label="Gross pay" hint="Type it as printed." defaultValue="$9,150.00" />
      <FormField label="Gross pay" error="Enter a dollar amount above zero, such as 9,150.00." defaultValue="lots" />
      <FormField label="Gross pay" disabled defaultValue="$9,150.00" />
    </div>
  ),
};

export const Buttons: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Accept</Button>
      <Button variant="outline">Correct</Button>
      <Button variant="secondary">Cancel</Button>
      <Button variant="ghost">Undo</Button>
      <Button variant="destructive">Withdraw loan</Button>
      <Button size="sm">
        Next document <ArrowRightIcon aria-hidden />
      </Button>
      <Button disabled>Accept</Button>
    </div>
  ),
};

export const Misc: Story = {
  render: () => (
    <div className="grid max-w-sm gap-6">
      <div className="flex gap-2">
        <Badge>Default</Badge>
        <Badge variant="secondary">Secondary</Badge>
        <Badge variant="outline">Outline</Badge>
      </div>
      <Progress value={40} aria-label="Conditions cleared" />
      <ToggleGroup type="single" variant="outline" defaultValue="all" aria-label="Whose turn">
        <ToggleGroupItem value="all">Everyone</ToggleGroupItem>
        <ToggleGroupItem value="mine">Mine</ToggleGroupItem>
      </ToggleGroup>
    </div>
  ),
};
