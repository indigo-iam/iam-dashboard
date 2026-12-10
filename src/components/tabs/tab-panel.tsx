// SPDX-FileCopyrightText: 2025 Istituto Nazionale di Fisica Nucleare
//
// SPDX-License-Identifier: EUPL-1.2

"use client";

import { ReactElement, useId, useEffect, useRef, Children } from "react";

import {
  TabIndexContext,
  useTabActions,
  useTabData,
  useTabIndex,
} from "./context";
import { Panel } from "../layout";

export type TabPanelProps = {
  children: React.ReactNode;
  className?: string;
  variant?: "plain";
};

export function TabPanel(props: Readonly<TabPanelProps>) {
  const { children, variant } = props;
  const { selectedIndex } = useTabData();
  const tabIndex = useTabIndex();
  const actions = useTabActions();
  const selected = selectedIndex === tabIndex;
  const panelId = `tab-panel${useId()}`;
  const panelRef = useRef<HTMLDivElement>(null);
  const outerClassName = props.className ? ` ${props.className}` : "";

  useEffect(() => {
    const panel = panelRef.current;
    if (panel !== null) {
      actions.registerPanel(panelRef, tabIndex);
    }
    return () => {
      if (panel !== null) {
        actions.unregisterPanel(panelRef, tabIndex);
      }
    };
  }, [actions, panelRef, tabIndex]);

  return (
    <Panel
      className={"hidden data-selected:block" + outerClassName}
      variant={variant}
      tabIndex={-1}
      id={panelId}
      ref={panelRef}
      data-selected={selected || null}
      data-tab-index={tabIndex}
    >
      {children}
    </Panel>
  );
}

export type TabPanelsProps = {
  className?: string;
  children: (ReactElement<TabPanelProps> | boolean)[];
};

export function TabPanels(props: Readonly<TabPanelsProps>) {
  return (
    <div className={props.className}>
      {Children.map(props.children, (child, index) => (
        <TabIndexContext value={index}>{child}</TabIndexContext>
      ))}
    </div>
  );
}
