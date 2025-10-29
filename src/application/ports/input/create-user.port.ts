// src/application/ports/input/create-user.port.ts
import { CreateUserDto } from "../../dtos/create-user.dto";

export interface ICreateUserPort {
  execute(dto: CreateUserDto): Promise<void>;
}
