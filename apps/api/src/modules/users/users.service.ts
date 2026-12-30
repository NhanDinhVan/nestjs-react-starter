import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, LessThan, Not, type Repository } from 'typeorm';

import type { UserResponse } from '@base/contracts';
import { User } from '@database/entities/users';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly userRepository: Repository<User>) {}

  getUserById(id: string): Promise<User> {
    return this.userRepository.findOneByOrFail({ id });
  }

  findUserWithPasswordHash(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
      select: { id: true, email: true, createdAt: true, passwordHash: true },
    });
  }

  async createPendingUser(email: string): Promise<void> {
    await this.userRepository.createQueryBuilder().insert().values({ email }).orIgnore().execute();
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.userRepository.update({ id }, { passwordHash });
  }

  async deletePendingUsers(createdBefore: Date, userIdsToKeep: string[]): Promise<void> {
    await this.userRepository.delete({
      id: Not(In(userIdsToKeep)),
      passwordHash: IsNull(),
      createdAt: LessThan(createdBefore),
    });
  }

  convertUserToUserResponse(user: User): UserResponse {
    return {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
