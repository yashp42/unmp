export type NotificationType =
  | 'lore_published'
  | 'theory_cited'
  | 'submission_approved'
  | 'following_artist_updated'
  | 'connection_added'
  | 'moderation_alert'
  | 'system_announcement';

export interface Notification {
  id: string;
  recipientUserId: string;
  actorUserId?: string;
  type: NotificationType;
  title: string;
  message: string;
  targetEntityType?: string;
  targetEntityId?: string;
  actionUrl?: string;
  read: boolean;
  createdAt: string;
}

export interface CreateNotificationInput {
  recipientUserId: string;
  actorUserId?: string;
  type: NotificationType;
  title: string;
  message: string;
  targetEntityType?: string;
  targetEntityId?: string;
  actionUrl?: string;
}
