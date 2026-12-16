"use client";

import type { CSSProperties } from "react";
import type { ChatSession, DashboardTab } from "../_lib/types";
import {
  ActivityIcon,
  ChatIcon,
  LinkIcon,
  PlusIcon,
  SettingsIcon,
  TrashIcon,
} from "./Icons";

const TABS: DashboardTab[] = ["Chat", "Links", "Activity"];

interface LeftSidebarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  sessions: ChatSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string) => void;
  onOpenSettings: () => void;
  activeLinksCount: number;
  inDrawer?: boolean;
}

function TabGlyph({ tab, size = 19 }: { tab: DashboardTab; size?: number }) {
  if (tab === "Chat") return <ChatIcon size={size} />;
  if (tab === "Links") return <LinkIcon size={size} />;
  return <ActivityIcon size={size} />;
}

export function LeftSidebar({
  activeTab,
  onSelectTab,
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onOpenSettings,
  activeLinksCount,
  inDrawer = false,
}: LeftSidebarProps) {
  const activeIndex = Math.max(0, TABS.indexOf(activeTab));
  const populatedSessions = sessions.filter((s) => s.messages.length > 0);

  return (
    <aside
      className={inDrawer ? undefined : "sw-left"}
      style={
        inDrawer
          ? { display: "flex", flexDirection: "column", height: "100%" }
          : undefined
      }
      aria-label="Dashboard navigation"
    >
      <button type="button" className="sw-new-chat-btn" onClick={onNewChat}>
        <PlusIcon size={17} />
        <span>New chat</span>
      </button>

      <nav
        className="sw-nav-group"
        aria-label="Primary sections"
        style={{ "--active-index": activeIndex } as CSSProperties}
      >
        <div className="sw-nav-glider" aria-hidden="true" />
        {TABS.map((tab) => {
          const isCurrent = tab === activeTab;
          return (
            <button
              key={tab}
              type="button"
              className="sw-nav-item"
              aria-current={isCurrent ? "page" : undefined}
              onClick={() => onSelectTab(tab)}
            >
              <span className="sw-nav-icon">
                <TabGlyph tab={tab} />
              </span>
              <span>{tab}</span>
              {tab === "Links" && activeLinksCount > 0 && (
                <span className="sw-nav-badge sw-tabular">
                  {activeLinksCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sw-left-divider" role="separator" />

      <div className="sw-recent-section">
        <div className="sw-section-kicker">Recent chats</div>
        <div className="sw-recent-list">
          {populatedSessions.length === 0 ? (
            <div className="sw-recent-empty">
              Conversations appear here once you ask Swiftlet to pay, send, or
              create a claim link.
            </div>
          ) : (
            populatedSessions.map((session) => {
              const active =
                activeTab === "Chat" && session.id === activeSessionId;
              return (
                <div
                  key={session.id}
                  className="sw-recent-row"
                  data-active={active}
                >
                  <button
                    type="button"
                    className="sw-recent-btn"
                    title={session.title}
                    onClick={() => onSelectSession(session.id)}
                  >
                    {session.title}
                  </button>
                  <button
                    type="button"
                    className="sw-recent-del"
                    aria-label={`Delete chat ${session.title}`}
                    onClick={() => onDeleteSession(session.id)}
                  >
                    <TrashIcon size={13} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <button
        type="button"
        className="sw-settings-btn"
        onClick={onOpenSettings}
      >
        <SettingsIcon size={19} />
        <span>Settings</span>
      </button>
    </aside>
  );
}

export function MobileBottomDock({
  activeTab,
  onSelectTab,
}: {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
}) {
  const activeIndex = Math.max(0, TABS.indexOf(activeTab));

  return (
    <div className="sw-mobile-dock">
      <nav
        className="sw-dock-track"
        aria-label="Mobile sections"
        style={{ "--active-index": activeIndex } as CSSProperties}
      >
        <div className="sw-dock-glider" aria-hidden="true" />
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className="sw-dock-btn"
            aria-current={tab === activeTab ? "page" : undefined}
            onClick={() => onSelectTab(tab)}
          >
            <TabGlyph tab={tab} size={20} />
            <span>{tab}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
