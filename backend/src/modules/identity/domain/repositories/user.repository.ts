import { User } from '../entities/index.js';
import { Email } from '../value-objects/index.js';

export interface IUserRepository {
  create(user: User): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: Email): Promise<User | null>;
  existsByEmail(email: Email): Promise<boolean>;
  update(user: User): Promise<User>;
  
}
