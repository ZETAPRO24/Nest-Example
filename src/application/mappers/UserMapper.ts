// src/application/mappers/user.mapper.ts
import { User } from "../../domain/entities/user.entity";
import { CreateUserDto } from "../dtos/create-user.dto";

export class UserMapper {
  // Convierte DTO a entidad de dominio (para crear usuario)
  static fromDto(dto: CreateUserDto, hashedPassword: string): User {
    return new User(
      dto.email,
      dto.name,
      hashedPassword,
      new Date() // createdAt
    );
  }

  // Convierte entidad de dominio a DTO de respuesta (sin password)
  static toResponseDto(user: User) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
    };
  }

  // Opcional: Para reconstruir entidad desde la base de datos
  static toDomain(
    id: string,
    email: string,
    name: string,
    password: string,
    createdAt: Date
  ): User {
    const user = new User(email, name, password, createdAt);
    // Aquí tendrías que usar reflection o un setter privado para el id
    // Por ahora, TypeScript no permite esto sin modificar la entidad
    return user;
  }
}