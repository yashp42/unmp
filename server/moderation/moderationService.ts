import { doc, getDoc, setDoc, collection, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { getDb, handleFirestoreError, OperationType } from '../firestoreService.js';
import { db as memoryDb, saveDb } from '../db.js';
import type {
  ContentReport,
  AuditLogEntry,
  SoftDeleteRecord,
  ReportReason,
  ReportStatus,
  ModeratorActionType
} from './moderationTypes.js';

if (!(memoryDb as any).content_reports) {
  (memoryDb as any).content_reports = [];
}
if (!(memoryDb as any).audit_logs) {
  (memoryDb as any).audit_logs = [];
}
if (!(memoryDb as any).soft_deleted_entities) {
  (memoryDb as any).soft_deleted_entities = [];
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

export class ModerationService {
  private get reportsStore(): ContentReport[] {
    if (!(memoryDb as any).content_reports) {
      (memoryDb as any).content_reports = [];
    }
    return (memoryDb as any).content_reports;
  }

  private get auditStore(): AuditLogEntry[] {
    if (!(memoryDb as any).audit_logs) {
      (memoryDb as any).audit_logs = [];
    }
    return (memoryDb as any).audit_logs;
  }

  private get softDeletedStore(): SoftDeleteRecord[] {
    if (!(memoryDb as any).soft_deleted_entities) {
      (memoryDb as any).soft_deleted_entities = [];
    }
    return (memoryDb as any).soft_deleted_entities;
  }

  /**
   * Log an administrative or moderator audit trail entry
   */
  public async logAudit(
    actorUserId: string,
    actorRole: string,
    action: ModeratorActionType | string,
    targetEntityType: string,
    targetEntityId: string,
    details?: Record<string, any>,
    reason?: string
  ): Promise<AuditLogEntry> {
    const entry: AuditLogEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      actorUserId,
      actorRole,
      action,
      targetEntityType,
      targetEntityId,
      details: details || {},
      reason,
      timestamp: new Date().toISOString()
    };

    this.auditStore.unshift(entry);
    saveDb();

    const fDb = getDb();
    if (fDb) {
      try {
        const docRef = doc(fDb, 'audit_logs', entry.id);
        await setDoc(docRef, sanitizeForFirestore(entry), { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `audit_logs/${entry.id}`);
      }
    }

    return entry;
  }

  /**
   * Submit a content report
   */
  public async createReport(
    reporterUserId: string,
    reporterEmail: string | undefined,
    targetEntityType: ContentReport['targetEntityType'],
    targetEntityId: string,
    reason: ReportReason,
    details?: string
  ): Promise<ContentReport> {
    const report: ContentReport = {
      id: `report-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      reporterUserId,
      reporterEmail,
      targetEntityType,
      targetEntityId,
      reason,
      details,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.reportsStore.unshift(report);
    saveDb();

    const fDb = getDb();
    if (fDb) {
      try {
        const docRef = doc(fDb, 'content_reports', report.id);
        await setDoc(docRef, sanitizeForFirestore(report), { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `content_reports/${report.id}`);
      }
    }

    // Record audit entry for flag creation
    await this.logAudit(
      reporterUserId,
      'user',
      'create_report',
      targetEntityType,
      targetEntityId,
      { reason, reportId: report.id },
      details
    );

    return report;
  }

  /**
   * List reports with filtering
   */
  public async listReports(
    status?: ReportStatus,
    targetEntityType?: string,
    limit: number = 50
  ): Promise<ContentReport[]> {
    let list = [...this.reportsStore];

    if (status) {
      list = list.filter((r) => r.status === status);
    }

    if (targetEntityType) {
      list = list.filter((r) => r.targetEntityType === targetEntityType);
    }

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return list.slice(0, limit);
  }

  /**
   * Get single report by ID
   */
  public async getReportById(id: string): Promise<ContentReport | null> {
    const report = this.reportsStore.find((r) => r.id === id);
    if (report) return report;

    const fDb = getDb();
    if (fDb) {
      try {
        const docRef = doc(fDb, 'content_reports', id);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          return snap.data() as ContentReport;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `content_reports/${id}`);
      }
    }

    return null;
  }

  /**
   * Resolve or dismiss a content report with moderator action
   */
  public async resolveReport(
    reportId: string,
    moderatorUserId: string,
    actionTaken: ModeratorActionType,
    resolutionNotes?: string
  ): Promise<ContentReport> {
    const report = await this.getReportById(reportId);
    if (!report) {
      throw new Error(`Report with ID ${reportId} not found.`);
    }

    report.status = actionTaken === 'dismiss_report' ? 'dismissed' : 'resolved';
    report.resolvedBy = moderatorUserId;
    report.resolvedAt = new Date().toISOString();
    report.updatedAt = report.resolvedAt;
    report.actionTaken = actionTaken;
    report.resolutionNotes = resolutionNotes;

    saveDb();

    const fDb = getDb();
    if (fDb) {
      try {
        const docRef = doc(fDb, 'content_reports', reportId);
        await updateDoc(docRef, {
          status: report.status,
          resolvedBy: moderatorUserId,
          resolvedAt: report.resolvedAt,
          updatedAt: report.updatedAt,
          actionTaken,
          resolutionNotes: resolutionNotes || ''
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `content_reports/${reportId}`);
      }
    }

    // Log in audit trail
    await this.logAudit(
      moderatorUserId,
      'moderator',
      actionTaken,
      report.targetEntityType,
      report.targetEntityId,
      { reportId, resolutionNotes },
      `Resolved report ${reportId} with action ${actionTaken}`
    );

    return report;
  }

  /**
   * Soft delete an entity across memory & Firestore
   */
  public async softDeleteEntity(
    entityType: string,
    entityId: string,
    moderatorUserId: string,
    reason?: string
  ): Promise<boolean> {
    let snapshotData: any = null;

    // 1. Locate entity in memory db and mark is_deleted / soft_deleted
    const colName =
      entityType === 'artist'
        ? 'artists'
        : entityType === 'album'
        ? 'albums'
        : entityType === 'track'
        ? 'tracks'
        : entityType === 'lore'
        ? 'lore'
        : entityType === 'theory'
        ? 'theories'
        : 'comments';

    const targetList = (memoryDb as any)[colName];
    if (Array.isArray(targetList)) {
      const item = targetList.find((i: any) => i.id === entityId);
      if (item) {
        snapshotData = { ...item };
        item.is_deleted = true;
        item.deleted_at = new Date().toISOString();
        item.deleted_by = moderatorUserId;
      }
    }

    // Record in soft_deleted_entities table
    const record: SoftDeleteRecord = {
      entityType,
      entityId,
      deletedBy: moderatorUserId,
      deletedAt: new Date().toISOString(),
      reason,
      snapshotData
    };

    this.softDeletedStore.unshift(record);
    saveDb();

    const fDb = getDb();
    if (fDb) {
      try {
        const docRef = doc(fDb, colName, entityId);
        await updateDoc(docRef, {
          is_deleted: true,
          deleted_at: record.deletedAt,
          deleted_by: moderatorUserId
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `${colName}/${entityId}`);
      }
    }

    await this.logAudit(
      moderatorUserId,
      'moderator',
      'soft_delete',
      entityType,
      entityId,
      { reason },
      `Soft deleted ${entityType} ${entityId}`
    );

    return true;
  }

  /**
   * Restore a soft-deleted entity
   */
  public async restoreEntity(
    entityType: string,
    entityId: string,
    moderatorUserId: string,
    reason?: string
  ): Promise<boolean> {
    const colName =
      entityType === 'artist'
        ? 'artists'
        : entityType === 'album'
        ? 'albums'
        : entityType === 'track'
        ? 'tracks'
        : entityType === 'lore'
        ? 'lore'
        : entityType === 'theory'
        ? 'theories'
        : 'comments';

    const targetList = (memoryDb as any)[colName];
    if (Array.isArray(targetList)) {
      const item = targetList.find((i: any) => i.id === entityId);
      if (item) {
        delete item.is_deleted;
        delete item.deleted_at;
        delete item.deleted_by;
      }
    }

    // Remove from soft_deleted_entities
    const list = this.softDeletedStore;
    const idx = list.findIndex((s) => s.entityType === entityType && s.entityId === entityId);
    if (idx >= 0) {
      list.splice(idx, 1);
    }
    saveDb();

    const fDb = getDb();
    if (fDb) {
      try {
        const docRef = doc(fDb, colName, entityId);
        await updateDoc(docRef, {
          is_deleted: false,
          restored_at: new Date().toISOString(),
          restored_by: moderatorUserId
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `${colName}/${entityId}`);
      }
    }

    await this.logAudit(
      moderatorUserId,
      'moderator',
      'restore',
      entityType,
      entityId,
      { reason },
      `Restored ${entityType} ${entityId}`
    );

    return true;
  }

  /**
   * Retrieve audit logs with filtering
   */
  public async getAuditLogs(
    actorUserId?: string,
    action?: string,
    limit: number = 50
  ): Promise<AuditLogEntry[]> {
    let list = [...this.auditStore];

    if (actorUserId) {
      list = list.filter((a) => a.actorUserId === actorUserId);
    }
    if (action) {
      list = list.filter((a) => a.action === action);
    }

    list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return list.slice(0, limit);
  }
}

export const moderationService = new ModerationService();
