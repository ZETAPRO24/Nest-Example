// src/infrastructure/adapters/repositories/PrismaUserRepositoryAdapter.ts
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/Prisma.service";
import { User } from "../../../domain/entities/user.entity";
import { IUserRepositoryPort } from "../../../application/ports/output/user-repository.port";

@Injectable()
export class PrismaUserRepositoryAdapter implements IUserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async save(user: User): Promise<void> {
    await this.prisma.user.create({
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        password: user.password, // 👈 agregado
        createdAt: user.createdAt,
      },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    const record = await this.prisma.user.findUnique({ where: { email } });
    if (!record) return null;

    // 👇 Pasamos los 4 parámetros que espera el constructor
    return new User(record.email, record.name, record.password, record.createdAt);
  }
}
