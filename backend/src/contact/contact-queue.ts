import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Injectable, Logger, type OnApplicationShutdown, ServiceUnavailableException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { ContactDto } from './contact.dto.js'

export interface MailAttachment {
  name: string
  type: string
  data: Uint8Array
}

export interface QueuedContact {
  id: string
  name: string
  email: string
  message: string
  attempts: number
  quote?: { attachment?: MailAttachment }
}

interface StoredQuote {
  file_name: string | null
  file_type: string | null
  file_data: Uint8Array | null
}

@Injectable()
export class ContactQueue implements OnApplicationShutdown {
  private readonly logger = new Logger(ContactQueue.name)
  private readonly database: DatabaseSync

  constructor(config: ConfigService) {
    const path = resolve(config.get<string>('CONTACT_DB_PATH')?.trim() || 'data/contact.sqlite')
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
    this.database = new DatabaseSync(path)
    this.database.exec(`
      PRAGMA busy_timeout = 1500;
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = FULL;

      CREATE TABLE IF NOT EXISTS contact_messages (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        next_attempt_at INTEGER NOT NULL,
        lease_until INTEGER NOT NULL DEFAULT 0,
        attempts INTEGER NOT NULL DEFAULT 0,
        accepted_at INTEGER,
        last_error TEXT
      ) STRICT;

      CREATE INDEX IF NOT EXISTS contact_messages_pending
        ON contact_messages (next_attempt_at, created_at)
        WHERE accepted_at IS NULL;

      CREATE TABLE IF NOT EXISTS quote_submissions (
        id TEXT PRIMARY KEY REFERENCES contact_messages (id),
        file_name TEXT,
        file_type TEXT,
        file_data BLOB
      ) STRICT;
    `)
  }

  enqueue({ requestId, name, email, message }: ContactDto, quote?: QueuedContact['quote']) {
    const id = requestId ?? randomUUID()
    const now = Date.now()

    try {
      this.database.exec('BEGIN IMMEDIATE')
      const result = this.database.prepare(`
        INSERT INTO contact_messages (id, name, email, message, created_at, next_attempt_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO NOTHING
      `).run(id, name, email, message, now, now)

      if (result.changes && quote) {
        const file = quote.attachment
        this.database.prepare(`
          INSERT INTO quote_submissions (id, file_name, file_type, file_data) VALUES (?, ?, ?, ?)
        `).run(id, file?.name ?? null, file?.type ?? null, file?.data ?? null)
      }

      const received = Boolean(result.changes) || this.matchesSubmission(id, name, email, message, quote)
      this.database.exec('COMMIT')
      return received
    } catch {
      if (this.database.isTransaction) this.database.exec('ROLLBACK')
      this.logger.error('Could not save a submission')
      throw new ServiceUnavailableException('Could not save the submission')
    }
  }

  private matchesSubmission(id: string, name: string, email: string, message: string, quote?: QueuedContact['quote']) {
    const existing = this.database.prepare(`
      SELECT name, email, message FROM contact_messages WHERE id = ?
    `).get(id)
    if (existing?.name !== name || existing.email !== email || existing.message !== message) return false

    const stored = this.findQuote(id)
    if (!stored || !quote) return !stored && !quote

    const file = quote.attachment
    if (!file) return stored.file_data === null
    return stored.file_name === file.name && stored.file_type === file.type
      && stored.file_data !== null && Buffer.from(stored.file_data).equals(file.data)
  }

  private findQuote(id: string) {
    return this.database.prepare(`
      SELECT file_name, file_type, file_data FROM quote_submissions WHERE id = ?
    `).get(id) as StoredQuote | undefined
  }

  claim(now: number, leaseUntil: number) {
    const submission = this.database.prepare(`
      UPDATE contact_messages
      SET attempts = attempts + 1, lease_until = ?
      WHERE id = (
        SELECT id FROM contact_messages
        WHERE accepted_at IS NULL AND next_attempt_at <= ? AND lease_until <= ?
        ORDER BY next_attempt_at, created_at
        LIMIT 1
      )
      RETURNING id, name, email, message, attempts
    `).get(leaseUntil, now, now) as QueuedContact | undefined
    if (!submission) return

    const quote = this.findQuote(submission.id)
    if (quote) {
      const attachment = quote.file_data && quote.file_name
        ? { name: quote.file_name, type: quote.file_type || 'application/octet-stream', data: quote.file_data }
        : undefined
      submission.quote = { attachment }
    }
    return submission
  }

  markAccepted({ id, attempts }: QueuedContact) {
    this.database.prepare(`
      UPDATE contact_messages
      SET accepted_at = ?, lease_until = 0, last_error = NULL
      WHERE id = ? AND attempts = ? AND accepted_at IS NULL
    `).run(Date.now(), id, attempts)
  }

  reschedule({ id, attempts }: QueuedContact, nextAttemptAt: number, reason: string) {
    this.database.prepare(`
      UPDATE contact_messages
      SET next_attempt_at = ?, lease_until = 0, last_error = ?
      WHERE id = ? AND attempts = ? AND accepted_at IS NULL
    `).run(nextAttemptAt, reason, id, attempts)
  }

  onApplicationShutdown() {
    this.database.close()
  }
}
