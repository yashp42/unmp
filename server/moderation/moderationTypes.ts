export type ReportReason =
  | 'spam'
  | 'inappropriate'
  | 'factually_incorrect'
  | 'copyright'
  | 'harassment'
  | 'low_quality'
  | 'other';

export type ReportStatus = 'pending' | 'under_review' | 'resolved' | 'dismissed';

export type ModeratorActionType =
  | 'soft_delete'
  | 'restore'
  | 'resolve_report'
  | 'dismiss_report'
  | 'warn_user'
  | 'ban_user'
  | 'change_user_role';

export interface ContentReport {
  id: string;
  reporterUserId: string;
  reporterEmail?: string;
  targetEntityType: 'lore' | 'theory' | 'comment' | 'graph_edge' | 'artist' | 'album' | 'track';
  targetEntityId: string;
  reason: ReportReason;
  details?: string;
  status: ReportStatus;
  resolvedBy?: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  actionTaken?: ModeratorActionType;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string;
  actorRole: string;
  action: ModeratorActionType | string;
  targetEntityType: string;
  targetEntityId: string;
  details?: Record<string, any>;
  reason?: string;
  timestamp: string;
}

export interface SoftDeleteRecord {
  entityType: string;
  entityId: string;
  deletedBy: string;
  deletedAt: string;
  reason?: string;
  snapshotData?: any;
}
