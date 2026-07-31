import { batchImporter, BatchItemInput, BatchImportSummary, ItemImportResult } from '../batch/batchImporter.js';

export interface ImportJobProgress {
  jobId: string;
  status: 'idle' | 'running' | 'completed' | 'failed' | 'cancelled';
  totalItems: number;
  processedItems: number;
  successfulItems: number;
  failedItems: number;
  skippedItems: number;
  currentItem?: string;
  startedAt?: string;
  completedAt?: string;
  logs: string[];
  summary?: BatchImportSummary;
}

export class ImportOrchestrator {
  private activeJobs: Map<string, ImportJobProgress> = new Map();
  private cancellationTokens: Map<string, boolean> = new Map();
  private jobHistory: BatchImportSummary[] = [];

  /**
   * Start a new asynchronous or synchronous batch import job
   */
  public async startImportJob(items: BatchItemInput[]): Promise<ImportJobProgress> {
    const jobId = `job-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const startedAt = new Date().toISOString();

    const initialProgress: ImportJobProgress = {
      jobId,
      status: 'running',
      totalItems: items.length,
      processedItems: 0,
      successfulItems: 0,
      failedItems: 0,
      skippedItems: 0,
      startedAt,
      logs: [`[${new Date().toLocaleTimeString()}] Starting ingestion job ${jobId} with ${items.length} items.`]
    };

    this.activeJobs.set(jobId, initialProgress);
    this.cancellationTokens.set(jobId, false);

    // Run execution asynchronously without blocking caller response
    this.runJobAsync(jobId, items).catch((err) => {
      const job = this.activeJobs.get(jobId);
      if (job) {
        job.status = 'failed';
        job.logs.push(`[${new Date().toLocaleTimeString()}] Fatal Orchestrator Error: ${err.message}`);
      }
    });

    return initialProgress;
  }

  private async runJobAsync(jobId: string, items: BatchItemInput[]): Promise<void> {
    const job = this.activeJobs.get(jobId);
    if (!job) return;

    const summary = await batchImporter.executeBatch(items, (processed, total, currentResult) => {
      // Check cancellation request
      if (this.cancellationTokens.get(jobId)) {
        job.status = 'cancelled';
        job.logs.push(`[${new Date().toLocaleTimeString()}] Job cancelled by administrator.`);
        return;
      }

      job.processedItems = processed;
      job.currentItem = `${currentResult.artistName}${currentResult.albumTitle ? ' - ' + currentResult.albumTitle : ''}`;

      if (currentResult.status === 'created' || currentResult.status === 'updated') {
        job.successfulItems++;
        job.logs.push(
          `[${new Date().toLocaleTimeString()}] Ingested [${currentResult.status.toUpperCase()}]: ${job.currentItem} (${currentResult.tracksIngested} tracks, ${currentResult.loreIngested} lore entries)`
        );
      } else if (currentResult.status === 'skipped') {
        job.skippedItems++;
        job.logs.push(`[${new Date().toLocaleTimeString()}] Skipped (Already exists): ${job.currentItem}`);
      } else {
        job.failedItems++;
        job.logs.push(`[${new Date().toLocaleTimeString()}] Failed: ${job.currentItem} - Error: ${currentResult.error}`);
      }
    });

    if (job.status !== 'cancelled') {
      job.status = 'completed';
      job.completedAt = new Date().toISOString();
      job.summary = summary;
      job.logs.push(`[${new Date().toLocaleTimeString()}] Job ${jobId} completed successfully.`);
      this.jobHistory.unshift(summary);
    }
  }

  /**
   * Cancel a running job
   */
  public cancelJob(jobId: string): boolean {
    if (this.activeJobs.has(jobId)) {
      this.cancellationTokens.set(jobId, true);
      const job = this.activeJobs.get(jobId);
      if (job) {
        job.status = 'cancelled';
        job.logs.push(`[${new Date().toLocaleTimeString()}] Cancellation signal sent.`);
      }
      return true;
    }
    return false;
  }

  /**
   * Get current progress status of a job
   */
  public getJobStatus(jobId: string): ImportJobProgress | null {
    return this.activeJobs.get(jobId) || null;
  }

  /**
   * List all active and recent jobs
   */
  public listJobs(): ImportJobProgress[] {
    return Array.from(this.activeJobs.values());
  }

  /**
   * Get overall historical batch summaries
   */
  public getJobHistory(): BatchImportSummary[] {
    return this.jobHistory;
  }
}

export const importOrchestrator = new ImportOrchestrator();
