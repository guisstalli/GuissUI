'use client';

import { Bell } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

import { useUnreadCount } from '../api/get-unread-count';

import { NotificationPanel } from './notification-panel';

export function NotificationBell() {
  const { data } = useUnreadCount();
  // Compteur inconnu (échec) : ni pastille, ni « 0 » annoncé.
  const count = data?.count;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={
            count ? `Notifications, ${count} non lues` : 'Notifications'
          }
        >
          <Bell className="size-5" />
          {count !== undefined && count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold leading-none text-white">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-auto p-0">
        <NotificationPanel />
      </PopoverContent>
    </Popover>
  );
}
