import { User as PrismaUser } from '../../../../../../../generated/prisma/client.js';
import { User } from '../../../../domain/entities/index.js';
import { Role, USER_STATUS } from '../../../../domain/enums/index.js';
import { Email, PasswordHash } from '../../../../domain/value-objects/index.js';

export class UserMapper {

  //It converts a Prisma user into your domain User entity.
  public static toDomain(prismaUser: PrismaUser): User {
    return User.rehydrate({
      id: prismaUser.id,
      email: Email.create(prismaUser.email),
      passwordHash: PasswordHash.create(prismaUser.passwordHash),
      roles: prismaUser.roles.map((role) => role as Role),
      status: prismaUser.status as USER_STATUS,
      emailVerified: prismaUser.emailVerified,
      createdAt: prismaUser.createdAt,
      updatedAt: prismaUser.updatedAt,
    });
  }

  // Domain → Database
  // It does the opposite.
  public static toPersistance(user: User) {
    return {
      id: user.getId(),
      email: user.getEmail().getValue(),
      passwordHash: user.getPasswordHash().getValue(),
      roles: user.getRoles(),
      status: user.getStatus(),
      emailVerified: user.isEmailVerified(),
      createdAt: user.getCreatedAt(),
      updatedAt: user.getUpdatedAt(),
    };
  }
}
