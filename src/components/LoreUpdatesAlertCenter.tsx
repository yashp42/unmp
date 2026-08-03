import React, { useState } from 'react';
import { Bell, Check, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface LoreNotification {
  id: string;
  title: string;
  message: string;
  created_at: string;
  read: boolean;
  targetEntityType?: string;
  targetEntityId?: string;
  actionUrl?: string;
}

export const LoreUpdatesAlertCenter: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<LoreNotification[]>([
    {
      id: 'notif-1',
      title: 'New Lore on Madvillainy',
      message: 'Archivist @ivy.archivist attached primary citation for "All Caps" sample chop.',
      created_at: '10 mins ago',
      read: false,
      targetEntityType: 'lore',
      actionUrl: '/connections'
    },
    {
      id: 'notif-2',
      title: 'Vault Update: Burial Discography',
      message: 'New verified citation regarding 1990s vinyl pressings added to your saved Vault.',
      created_at: '1 hour ago',
      read: false,
      targetEntityType: 'citation',
      actionUrl: '/connections'
    },
    {
      id: 'notif-3',
      title: 'Sample Lineage Verified',
      message: 'Community approved Cortex sample source on MF DOOM catalog.',
      created_at: '1 day ago',
      read: true,
      targetEntityType: 'citation',
      actionUrl: '/explore'
    }
  ]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleToggleRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="brutal-btn sm relative flex items-center gap-1 font-bold bg-white text-[var(--ink)]"
        title="Lore Updates Alert Center"
        aria-label="Lore Updates Alert Center"
      >
        <Bell size={14} className="text-[var(--ink)]" />
        {unreadCount > 0 && (
          <span className="w-2 h-2 rounded-full bg-[var(--ink)] animate-ping absolute top-1 right-1" />
        )}
        {unreadCount > 0 && (
          <span className="text-[10px] bg-[var(--ink)] text-[var(--parchment)] font-extrabold px-1 py-0.2 font-mono">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 md:w-96 bg-white border-2 border-[var(--ink)] shadow-[6px_6px_0_0_var(--ink)] z-50 overflow-hidden font-display">
          {/* Header */}
          <div className="p-3 bg-[var(--parchment)] border-b-2 border-[var(--ink)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h4 className="font-display font-bold text-xs text-[var(--ink)] uppercase tracking-wider">
                LORE UPDATES ALERT CENTER
              </h4>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="meta-ink hover:underline flex items-center gap-1 text-[10px]"
              >
                <Check className="w-3 h-3" /> MARK ALL READ
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto divide-y-2 divide-[var(--ink)]">
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleToggleRead(n.id)}
                className={`p-3.5 transition-colors cursor-pointer hover:bg-[var(--parchment)] ${
                  !n.read ? 'bg-[var(--parchment-deep)] border-l-4 border-[var(--ink)]' : 'bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display font-bold text-sm text-[var(--ink)]">{n.title}</span>
                  <span className="meta shrink-0">{n.created_at}</span>
                </div>
                <p className="font-editorial italic text-xs text-[var(--ink-soft)] mt-1 leading-snug">{n.message}</p>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <Link
                    to={n.actionUrl || '/connections'}
                    onClick={() => setIsOpen(false)}
                    className="meta-ink hover:underline flex items-center gap-1 font-bold"
                  >
                    INSPECT VAULT LINEAGE <ArrowRight className="w-3 h-3" />
                  </Link>
                  {!n.read && (
                    <span className="tag-chip font-bold text-[9px] bg-white">
                      NEW LORE
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-[var(--parchment)] border-t-2 border-[var(--ink)] text-center meta text-[10px]">
            VAULT ALERTS AUTO-SYNC WITH SAVED LINEAGES
          </div>
        </div>
      )}
    </div>
  );
};
