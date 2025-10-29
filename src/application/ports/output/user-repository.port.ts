// src/application/ports/output/user-repository.port.ts
import { User } from "../../../domain/entities/user.entity";

export interface IUserRepositoryPort {
  save(user: User): Promise<void>;
  findByEmail(email: string): Promise<User | null>;
}
