// src/application/use-cases/create-user.usecase.ts
import { Injectable, Inject } from "@nestjs/common";
import type { IUserRepositoryPort } from "../ports/output/user-repository.port"; // 👈

@Injectable()
export class CreateUserUseCase {
  constructor(
    @Inject("IUserRepositoryPort")
    private readonly userRepo: IUserRepositoryPort
  ) {}
}
