"use client";
import type React from "react";
import { Tabs } from "@base-ui/react/tabs";
import { useRouter } from "next/navigation";

const tabs = [
  ["gallery", "Admin Gallery", "/admin"],
  ["submissions", "Gallery Submissions", "/admin?tab=submissions"],
  ["blob", "Private Blob", "/admin/files?source=blob"],
  ["sandbox", "Sandbox", "/admin/files?source=sandbox"],
  ["runs", "Previous Runs", "/admin?tab=runs"],
] as const;

export function AdminTabs(props: {
  children: React.ReactNode;
  value: (typeof tabs)[number][0];
}) {
  const router = useRouter();
  return (
    <Tabs.Root
      onValueChange={(value) => {
        const tab = tabs.find(([key]) => key === value);
        if (tab) router.push(tab[2], { scroll: false });
      }}
      value={props.value}
    >
      <Tabs.List
        aria-label="Admin"
        className="flex flex-wrap gap-x-4 border-be border-border"
      >
        {tabs.map(([key, label]) => (
          <Tabs.Tab
            className="cursor-pointer border-be-2 border-transparent py-3 text-sm text-muted-foreground hover:text-foreground aria-selected:border-foreground aria-selected:font-semibold aria-selected:text-foreground"
            key={key}
            value={key}
          >
            {label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {tabs.map(([key]) => (
        <Tabs.Panel key={key} value={key}>
          {key === props.value && (
            <div className="grid grid-cols-1 gap-6 pbs-6">{props.children}</div>
          )}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
export type AdminTabs = typeof AdminTabs;
