import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type EmailTokenPurpose,
  type EmailTokenRecord,
  type EmailTokenStore as EmailTokenStoreContract,
} from '@nestjs/authentication';
import { InjectRepository } from '@nestjs/typeorm';
import { type DeepPartial, LessThanOrEqual, MoreThan, type Repository } from 'typeorm';

import { EmailToken } from '@database/entities/auth';

interface EmailTokenRow {
  token_hash: string;
  purpose: EmailTokenPurpose;
  user_id: string;
  email: string;
  fingerprint: string | null;
  created_at: Date;
  expires_at: Date;
}

@Injectable()
export class EmailTokenStore implements EmailTokenStoreContract {
  constructor(
    @InjectRepository(EmailToken) private readonly emailTokenRepository: Repository<EmailToken>,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ emailTokens: this });
  }

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    await this.emailTokenRepository.save(this.convertEmailTokenRecordToEmailToken(record));

    await this.deleteExpiredEmailTokens(record.createdAt);
  }

  async consumeEmailToken(
    id: string,
    purpose: EmailTokenPurpose,
  ): Promise<EmailTokenRecord | undefined> {
    const row = await this.deleteAndReturnRow(id, purpose);

    return row && this.convertEmailTokenRowToEmailTokenRecord(row);
  }

  async listUserIdsWithValidToken(): Promise<string[]> {
    const tokens = await this.emailTokenRepository.find({
      select: { id: true, userId: true },
      where: { expiresAt: MoreThan(new Date()) },
    });

    return tokens.map((token) => token.userId);
  }

  async deleteUserEmailTokens(userId: string, purpose: EmailTokenPurpose): Promise<void> {
    await this.emailTokenRepository.delete({ userId, purpose });
  }

  /** Reads and deletes in one statement, so a link works once however many requests use it. */
  private async deleteAndReturnRow(
    tokenHash: string,
    purpose: EmailTokenPurpose,
  ): Promise<EmailTokenRow | undefined> {
    const result = await this.emailTokenRepository
      .createQueryBuilder()
      .delete()
      .where({ tokenHash, purpose })
      .returning('*')
      .execute();

    const rows = result.raw as EmailTokenRow[];

    return rows[0];
  }

  private async deleteExpiredEmailTokens(now: Date): Promise<void> {
    await this.emailTokenRepository.delete({ expiresAt: LessThanOrEqual(now) });
  }

  private convertEmailTokenRecordToEmailToken(record: EmailTokenRecord): DeepPartial<EmailToken> {
    return {
      tokenHash: record.id,
      userId: record.userId,
      purpose: record.purpose,
      email: record.email,
      fingerprint: record.fingerprint ?? null,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
    };
  }

  private convertEmailTokenRowToEmailTokenRecord(row: EmailTokenRow): EmailTokenRecord {
    return {
      id: row.token_hash,
      userId: row.user_id,
      purpose: row.purpose,
      email: row.email,
      ...(row.fingerprint && { fingerprint: row.fingerprint }),
      createdAt: row.created_at,
      expiresAt: row.expires_at,
    };
  }
}
