import { inject, injectable } from 'tsyringe';
import { IUserRepository } from '../../../domain/repositories/index.js';
import { InfrastructureTokens } from '../../../../../infrastructure/container/index.js';
import { User } from '../../../domain/entities/index.js';
import { UserMapper } from './mappers/index.js';
import { Email } from '../../../domain/value-objects/email.vo.js';
import type { PrismaExecutor } from '../../../../../infrastructure/database/prisma-client.type.js';

@injectable()
export class UserRepository implements IUserRepository {
  constructor(
    @inject(InfrastructureTokens.PrismaClient)
    private readonly prisma: PrismaExecutor,
  ) {}

  async create(user: User): Promise<User> {
    const data = UserMapper.toPersistance(user);

    const createdUser = await this.prisma.user.create({
      data,
    });

    return UserMapper.toDomain(createdUser);
  }

  async findById(id: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({
      where: {
        id,
      },
    });

    if (!user) return null;

    return UserMapper.toDomain(user);
  }

  async findByEmail(email: Email): Promise<User | null> {
    const user = await this.prisma.user.findUnique({
      where: {
        email: email.getValue(),
      },
    });
    if (!user) return null;
    return UserMapper.toDomain(user);
  }

  async existsByEmail(email: Email): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: {
        email: email.getValue(),
      },
    });
    if (!user) return false;
    return true;
  }

  async udpate(user: User): Promise<User> {
    const data = UserMapper.toPersistance(user);

    const updatedUser = await this.prisma.user.update({
      where: {
        id: user.getId(),
      },
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        roles: data.roles,
        status: data.status,
        emailVerified: data.emailVerified,
      },
    });

    return UserMapper.toDomain(updatedUser);
  }
}
