import { doc, getDoc, setDoc, collection, query, where, getDocs, updateDoc, deleteDoc } from 'firebase/firestore';
import { getDb, handleFirestoreError, OperationType } from '../firestoreService.js';
import { db as memoryDb, saveDb } from '../db.js';
import type { Notification, CreateNotificationInput, NotificationType } from './notificationTypes.js';

if (!(memoryDb as any).notifications) {
  (memoryDb as any).notifications = [];
}

function sanitizeForFirestore(obj: any): any {
  if (obj === null || obj === undefined) return null;
  if (Array.isArray(obj)) {
    return obj.map(sanitizeForFirestore);
  }
  if (typeof obj === 'object') {
    const clean: Record<string, any> = {};
    for (const key of Object.keys(obj)) {
      if (obj[key] !== undefined) {
        clean[key] = sanitizeForFirestore(obj[key]);
      }
    }
    return clean;
  }
  return obj;
}

export class NotificationService {
  private get memoryStore(): Notification[] {
    if (!(memoryDb as any).notifications) {
      (memoryDb as any).notifications = [];
    }
    return (memoryDb as any).notifications;
  }

  /**
   * Create and deliver a notification
   */
  public async createNotification(input: CreateNotificationInput): Promise<Notification> {
    const notification: Notification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      recipientUserId: input.recipientUserId,
      actorUserId: input.actorUserId,
      type: input.type,
      title: input.title,
      message: input.message,
      targetEntityType: input.targetEntityType,
      targetEntityId: input.targetEntityId,
      actionUrl: input.actionUrl,
      read: false,
      createdAt: new Date().toISOString()
    };

    this.memoryStore.unshift(notification);
    saveDb();

    const fDb = getDb();
    if (fDb) {
      try {
        const docRef = doc(fDb, 'notifications', notification.id);
        await setDoc(docRef, sanitizeForFirestore(notification), { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `notifications/${notification.id}`);
      }
    }

    return notification;
  }

  /**
   * Get notifications for a specific user
   */
  public async getUserNotifications(
    userId: string,
    limit: number = 30,
    unreadOnly: boolean = false
  ): Promise<Notification[]> {
    let list = this.memoryStore.filter((n) => n.recipientUserId === userId);

    if (unreadOnly) {
      list = list.filter((n) => !n.read);
    }

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return list.slice(0, limit);
  }

  /**
   * Get unread notification count
   */
  public async getUnreadCount(userId: string): Promise<number> {
    const unread = this.memoryStore.filter((n) => n.recipientUserId === userId && !n.read);
    return unread.length;
  }

  /**
   * Mark a notification as read
   */
  public async markAsRead(notificationId: string, userId: string): Promise<boolean> {
    const item = this.memoryStore.find((n) => n.id === notificationId && n.recipientUserId === userId);
    if (!item) return false;

    item.read = true;
    saveDb();

    const fDb = getDb();
    if (fDb) {
      try {
        const docRef = doc(fDb, 'notifications', notificationId);
        await updateDoc(docRef, { read: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `notifications/${notificationId}`);
      }
    }

    return true;
  }

  /**
   * Mark all notifications for a user as read
   */
  public async markAllAsRead(userId: string): Promise<number> {
    let updatedCount = 0;
    for (const item of this.memoryStore) {
      if (item.recipientUserId === userId && !item.read) {
        item.read = true;
        updatedCount++;
      }
    }

    if (updatedCount > 0) {
      saveDb();
    }

    return updatedCount;
  }

  /**
   * Delete a notification
   */
  public async deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    const list = this.memoryStore;
    const idx = list.findIndex((n) => n.id === notificationId && n.recipientUserId === userId);
    if (idx >= 0) {
      list.splice(idx, 1);
      saveDb();

      const fDb = getDb();
      if (fDb) {
        try {
          const docRef = doc(fDb, 'notifications', notificationId);
          await deleteDoc(docRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `notifications/${notificationId}`);
        }
      }

      return true;
    }
    return false;
  }

  // --- SPECIFIC EVENT BROADCAST HELPERS ---

  public async notifyLorePublished(
    targetEntityId: string,
    entityName: string,
    loreTitle: string,
    recipientUserIds: string[]
  ): Promise<void> {
    for (const recipientUserId of recipientUserIds) {
      await this.createNotification({
        recipientUserId,
        type: 'lore_published',
        title: `New lore on ${entityName}`,
        message: `A new lore entry "${loreTitle}" was published for ${entityName}.`,
        targetEntityType: 'lore',
        targetEntityId: targetEntityId,
        actionUrl: `/explore?search=${encodeURIComponent(entityName)}`
      });
    }
  }

  public async notifyTheoryCited(
    authorUserId: string,
    theoryTitle: string,
    citingUserName: string,
    citingTitle: string
  ): Promise<void> {
    await this.createNotification({
      recipientUserId: authorUserId,
      type: 'theory_cited',
      title: 'Someone cited your theory',
      message: `${citingUserName} cited your theory "${theoryTitle}" in "${citingTitle}".`,
      targetEntityType: 'theory',
      actionUrl: `/profile`
    });
  }

  public async notifySubmissionApproved(
    authorUserId: string,
    submissionTitle: string,
    entityType: string
  ): Promise<void> {
    await this.createNotification({
      recipientUserId: authorUserId,
      type: 'submission_approved',
      title: 'Your submission was approved',
      message: `Your submitted ${entityType} "${submissionTitle}" was verified and published to Unmapped.`,
      targetEntityType: entityType,
      actionUrl: `/explore`
    });
  }

  public async notifyArtistUpdated(
    artistId: string,
    artistName: string,
    followerUserIds: string[],
    updateSummary: string
  ): Promise<void> {
    for (const recipientUserId of followerUserIds) {
      await this.createNotification({
        recipientUserId,
        type: 'following_artist_updated',
        title: `${artistName} updated`,
        message: updateSummary || `${artistName} has new discography updates in Unmapped catalog.`,
        targetEntityType: 'artist',
        targetEntityId: artistId,
        actionUrl: `/explore?artist=${artistId}`
      });
    }
  }

  public async notifyConnectionAdded(
    recipientUserId: string,
    entityName: string,
    relationType: string,
    targetName: string
  ): Promise<void> {
    await this.createNotification({
      recipientUserId,
      type: 'connection_added',
      title: 'New connection added',
      message: `A new ${relationType} connection was added between ${entityName} and ${targetName}.`,
      targetEntityType: 'graph_edge',
      actionUrl: `/explore`
    });
  }
}

export const notificationService = new NotificationService();
