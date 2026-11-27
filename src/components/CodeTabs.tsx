"use client";

import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodeBlock } from "./CodeBlock";

export interface CodeTabItem {
  label: string;
  language?: string;
  filename?: string;
  code: string;
  showLineNumbers?: boolean;
}

export function CodeTabs({ tabs }: { tabs: CodeTabItem[] }) {
  if (tabs.length === 0) return null;

  return (
    <Tabs defaultValue={tabs[0].label} className="my-5">
      <TabsList>
        {tabs.map((tab) => (
          <TabsTrigger key={tab.label} value={tab.label}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.label} value={tab.label}>
          <CodeBlock
            code={tab.code}
            language={tab.language}
            filename={tab.filename}
            showLineNumbers={tab.showLineNumbers}
          />
        </TabsContent>
      ))}
    </Tabs>
  );
}
