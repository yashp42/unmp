import { Router, Request, Response } from 'express';
import { notificationService } from '../notifications/notificationService.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

/**
 * GET /api/notifications
 * Fetch notifications for authenticated user
 */
router.get('/notifications', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { limit, unreadOnly } = req.query;

  try {
    const list = await notificationService.getUserNotifications(
      userId,
      limit ? parseInt(String(limit), 10) : 30,
      unreadOnly === 'true'
    );
    const unreadCount = await notificationService.getUnreadCount(userId);

    return res.json({ notifications: list, unreadCount });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch notifications', details: err.message });
  }
});

/**
 * GET /api/notifications/unread-count
 * Quick badge count
 */
router.get('/notifications/unread-count', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;

  try {
    const unreadCount = await notificationService.getUnreadCount(userId);
    return res.json({ unreadCount });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to count unread notifications', details: err.message });
  }
});

/**
 * POST /api/notifications/:id/read
 * Mark notification as read
 */
router.post('/notifications/:id/read', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  try {
    const success = await notificationService.markAsRead(id, userId);
    if (!success) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    return res.json({ message: 'Notification marked as read', id });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to mark notification as read', details: err.message });
  }
});

/**
 * POST /api/notifications/read-all
 * Mark all user notifications as read
 */
router.post('/notifications/read-all', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;

  try {
    const updatedCount = await notificationService.markAllAsRead(userId);
    return res.json({ message: 'All notifications marked as read', updatedCount });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to mark all notifications as read', details: err.message });
  }
});

/**
 * DELETE /api/notifications/:id
 * Delete a notification
 */
router.delete('/notifications/:id', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { id } = req.params;

  try {
    const success = await notificationService.deleteNotification(id, userId);
    if (!success) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    return res.json({ message: 'Notification deleted', id });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to delete notification', details: err.message });
  }
});

/**
 * POST /api/notifications/test
 * Dev helper to trigger sample notifications for demonstration
 */
router.post('/notifications/test', requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const { sampleType } = req.body;

  try {
    let created;
    switch (sampleType) {
      case 'lore':
        created = await notificationService.createNotification({
          recipientUserId: userId,
          type: 'lore_published',
          title: 'New lore on Madvillainy',
          message: 'An archivist added a deep-dive essay on the samples used in All Caps.',
          targetEntityType: 'lore',
          targetEntityId: 'lore-madvillainy-1',
          actionUrl: '/explore'
        });
        break;
      case 'citation':
        created = await notificationService.createNotification({
          recipientUserId: userId,
          type: 'theory_cited',
          title: 'Someone cited your theory',
          message: 'User @soundwise cited your theory regarding MF DOOM\'s production lineage.',
          targetEntityType: 'theory',
          actionUrl: '/profile'
        });
        break;
      case 'approval':
        created = await notificationService.createNotification({
          recipientUserId: userId,
          type: 'submission_approved',
          title: 'Your submission was approved',
          message: 'Your album addition "Bohren & der Club of Gore - Sunset Mission" was verified.',
          targetEntityType: 'album',
          actionUrl: '/explore'
        });
        break;
      case 'artist':
        created = await notificationService.createNotification({
          recipientUserId: userId,
          type: 'following_artist_updated',
          title: "Artist you're following updated",
          message: 'Burial updated discography metadata with 2 new unreleased vinyl pressings.',
          targetEntityType: 'artist',
          actionUrl: '/explore'
        });
        break;
      default:
        created = await notificationService.createNotification({
          recipientUserId: userId,
          type: 'connection_added',
          title: 'New connection added',
          message: 'A "samples" connection was established between Track A and Track B.',
          targetEntityType: 'graph_edge',
          actionUrl: '/explore'
        });
        break;
    }

    return res.status(201).json({ message: 'Sample notification generated', notification: created });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to create sample notification', details: err.message });
  }
});

export default router;
