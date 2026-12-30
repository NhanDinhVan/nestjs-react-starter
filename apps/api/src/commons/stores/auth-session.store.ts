import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type SessionRecord,
  type SessionStore as SessionStoreContract,
} from '@nestjs/authentication';
import { InjectRepository } from '@nestjs/typeorm';
import { type DeepPartial, LessThan, LessThanOrEqual, type Repository } from 'typeorm';

import { Session } from '@database/entities/auth';

@Injectable()
export class SessionStore implements SessionStoreContract {
  constructor(
    @InjectRepository(Session) private readonly sessionRepository: Repository<Session>,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const session = await this.sessionRepository.findOne({
      where: { tokenHash: id },
      relations: { user: true },
    });

    if (!session?.user) {
      return undefined;
    }

    return {
      ...this.convertSessionToSessionRecord(session),
      extra: { user: session.user },
    };
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.sessionRepository.save(this.convertSessionRecordToSession(record));

    await this.deleteExpiredSessions(record.lastActiveAt);
  }

  /** One conditional update, so it cannot bring back a Session that was just deleted. */
  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.sessionRepository.update(
      { tokenHash: id, lastActiveAt: LessThan(lastActiveAt) },
      { lastActiveAt },
    );
  }

  async deleteSession(id: string): Promise<boolean> {
    const { affected } = await this.sessionRepository.delete({ tokenHash: id });

    return affected === 1;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const sessions = await this.sessionRepository.findBy({ userId });

    return sessions.map((session) => this.convertSessionToSessionRecord(session));
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.sessionRepository.delete({ userId });
  }

  private async deleteExpiredSessions(now: Date): Promise<void> {
    await this.sessionRepository.delete({ expiresAt: LessThanOrEqual(now) });
  }

  private convertSessionRecordToSession(record: SessionRecord): DeepPartial<Session> {
    return {
      tokenHash: record.id,
      userId: record.userId,
      createdAt: record.createdAt,
      lastActiveAt: record.lastActiveAt,
      expiresAt: record.expiresAt,
      mfa: record.mfa ?? null,
      metadata: record.metadata ?? null,
    };
  }

  private convertSessionToSessionRecord(session: Session): SessionRecord {
    return {
      id: session.tokenHash,
      userId: session.userId,
      createdAt: session.createdAt,
      lastActiveAt: session.lastActiveAt,
      expiresAt: session.expiresAt,
      ...(session.mfa && { mfa: session.mfa }),
      ...(session.metadata && { metadata: session.metadata }),
    };
  }
}
