# Clean Architecture

![Texto alternativo](https://blog.cleancoder.com/uncle-bob/images/2012-08-13-the-clean-architecture/CleanArchitecture.jpg)

## Estructura del Proyecto

```
src/
├── domain/              🔵 Núcleo (código puro TypeScript)
│   ├── entities/        → Entidades del negocio (User, Product, Order, etc.)
│   ├── enums/          → Enumeraciones del dominio (Status, Role, Type, etc.)
│   └── exceptions/     → Excepciones personalizadas del negocio
│
├── application/         🟢 Casos de uso
│   ├── use-cases/      → Operaciones del sistema y implementa las interfaces de input
│   ├── dtos/           → Contratos de entrada/salida (CreateUserDto, etc.)
│   ├── mappers/        → Conversión entre DTOs y Entidades
│   └── ports/         → Interfaces (contratos) que definen la comunicación
│       ├── input/     → Contratos que usan controllers y implementa los Casos de Uso
│       └── output/    → Contratos que usan los Casos de Uso y que implementan Infra
│
└── infrastructure/      🟡 Detalles técnicos (NestJS + Prisma)
    ├── controllers/     → Endpoints HTTP (UserController, ProductController, etc.)
    ├── prisma/         → Servicio de base de datos (PrismaService)
    ├── adapters/        → Implementaciones de Puertos (StripeAdapter, etc.)
    │   ├── repositories/    → Implementaciones con Prisma (PrismaUserRepository, etc.)
    │   └── messaging/      → Eventos y mensajería asíncrona
    │     ├── consumers/  → Escuchar eventos
    │     └── producers/  → Publicar eventos
    └── module/         → Módulos de NestJS por feature (UserModule, ProductModule, etc.)
```

💡 Nota:

Según las necesidades de cada microservicio, se pueden agregar otras carpetas dentro de infrastructure o incluso en niveles superiores.

**Por ejemplo:**

```
auth/ → para la configuración de autenticación y autorización.
config/ → para la carga de variables de entorno y configuración global.
```

## 🎯 Regla de Dependencias

```
Infrastructure → Application → Domain
    🟡              🟢            🔵
```

**Normas:**

- `Infrastructure` puede depender de `Application` y `Domain`.
- `Application` puede depender **solo** de `Domain`.
- `Domain` no depende de ninguna otra capa.

---

## 🔵 Domain - El Corazón del Negocio

**REGLA:** Código puro TypeScript. **SIN decoradores de NestJS, Prisma o frameworks.**

### Entidad (`domain/entities/`)

**¿Para qué sirve?** Representa un concepto del negocio con sus reglas y validaciones. Encapsula el estado y comportamiento del dominio.

**Ejemplo - User:**

```typescript
// domain/entities/User.ts
export class User {
  private _id: string;
  private _email: string;
  private _name: string;
  private _createdAt: Date;

  constructor(email: string, name: string, createdAt: Date) {
    this._email = email;
    this._name = name;
    this._createdAt = createdAt;
  }
  /*getter necesarios*/
  get id(): string {
    return this._id;
  }
}
```

---

## 🟢 Application - Orquestación

**REGLA:** Depende SOLO de Domain. Coordina el flujo sin conocer detalles técnicos.

### DTO (`application/dtos/`)

**¿Para qué sirve?** Define el contrato de datos de entrada/salida. Valida que los datos recibidos sean correctos antes de procesarlos.

**Ejemplo - CreateUserDto:**

```typescript
// application/dtos/CreateUserDto.ts
export class CreateUserDto {
  @IsEmail({}, { message: "Email inválido" })
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEnum(UserRole)
  role: UserRole;

  @IsString()
  @IsNotEmpty()
  password: string;
}
```

### Mapper (`application/mappers/`)

**¿Para qué sirve?** Transforma datos entre diferentes formatos. Convierte DTOs en Entidades y viceversa. Centraliza la lógica de conversión.

**Ejemplo - UserMapper:**

```typescript
// application/mappers/UserMapper.ts
export class UserMapper {
  static fromCreateDto(dto: CreateUserDto): User {
    return new User(dto.email, dto.name, new Date());
  }

  static toResponseDto(user: User) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
    };
  }
}
```

### Puerto de Salida (`application/ports/output`)

**¿Por qué interfaz?** Define interfaces (contratos) para operaciones de infraestructura que la aplicación necesita invocar (ej. publicar eventos, enviar emails). Esto invierte la dependencia: la aplicación define el "qué" y la infraestructura implementa el "cómo".

**Ejemplos - IUserRepositoryPort, IEventsPublisherPort:**

```typescript
// application/ports/output/IUserRepositoryAdapter.ts
export interface IUserRepositoryPort {
  save(user: User): Promise<void>;
  findById(id: string): Promise<User | void>;
}

// application/ports/output/IUserCreatedEventPort.ts
export interface IEventsPublisherPort {
  publishUserCreated(id: string, email: string, name: string): Promise<void>;
}
```

### Puerto de Salida (`application/ports/input`)

**¿Para qué sirve?** Define las interfaces (contratos) que exponen los Casos de Uso. Son la "puerta de entrada" oficial a la lógica de la aplicación. Definen cómo el mundo exterior puede invocar una operación del sistema.
**Ejemplo - ICreateUserPort, :**

```typescript
export interface ICreateUserPort {
  execute(data: CreateUserDto): Promise<void>;
}
```

### Caso de Uso (`application/use-cases/`)

**¿Para qué sirve?** Es la implementación concreta de un Puerto de Entrada (Input Port). Su función es orquestar toda la operación y contener la Lógica de Aplicación.

Implementa el flujo completo de una tarea: recibe datos (en forma de DTO) desde el Puerto de Entrada, ejecuta la lógica de coordinación, llama al repositorio y a otros puertos de salida para realizar la logica de negocio, y usa un mapper para convertir datos entre DTOs y Entidades.

💡 ¿Qué es (y qué NO es) un Caso de Uso?

- **SÍ es un Caso de Uso:** El orquestador. Es la lógica que no pertenece a la entidad pura, pero que tampoco es un detalle de infraestructura.

  - Lógica de Acceso a Datos: (ej. prisma.user.create(...)). Esto va en la implementación del Repositorio (infrastructure/persistence/repositories/).

  - Ejemplos: CreateUserUseCase, UpdateProductStockUseCase, ProcessPaymentUseCase.

- **NO es un Caso de Uso (y dónde va):**

  - Lógica de Acceso a Datos: El código específico para hablar con Prisma (ej. prisma.user.create(...)). Esto va en la implementación del Repositorio (infrastructure/repositories/).

  - Lógica de Infraestructura: El código para enviar un email o conectarse a una API externa. Esto va en un Adaptador (infrastructure/adapters/) que implementa un Puerto (application/ports/output).

**Ejemplo - CreateUserUseCase:**

```typescript
// application/use-cases/CreateUserUseCase.ts
@Injectable()
export class CreateUserUseCase implements ICreateUserPort {
  constructor(
    @Inject("IUserRepository")
    private readonly repo: IUserRepositoryPort,
    @Inject("IEventsPublisherPort")
    private readonly eventsPublisher: IEventsPublisherPort
  ) {}

  async execute(dto: CreateUserDto): Promise<void> {
    const existing = await this.repo.findByEmail(dto.email);
    if (existing) {
      throw new EmailAlreadyExistsException(dto.email);
    }
    user = UserMapper.fromCreateDto(dto);
    await this.repo.save(user);
    await this.eventsPublisher.publishUserCreated({
      id: user.id,
      email: user.email,
      name: user.name,
    });
  }
}
```

---

## 🟡 Infrastructure - Detalles Técnicos

**REGLA:** Implementa interfaces de Domain. Usa frameworks (NestJS, Prisma).

### Controller (`infrastructure/controllers/`)

**¿Para qué sirve?** Es el punto de entrada de cosas externas al sistema (por ejemplo, peticiones HTTP o API).

Su única responsabilidad es inyectar y llamar a los Puertos de Entrada (Input Ports), delegando la ejecución a los Casos de Uso sin conocer la lógica de negocio.

**Ejemplo - UserController:**

```typescript
// infrastructure/controllers/User.controller.ts
@Controller("user")
export class UserController {
  constructor(
    @Inject("ICreateUserPort")
    private readonly createUserUseCase: ICreateUserPort,
    @Inject("IFindUserByIdPort")
    private readonly findUserByIdUseCase: IFindUserByIdPort
  ) {}

  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.createUser.execute(dto);
  }

  @Get(":id")
  findById(@Param("id") id: string) {
    return this.findUserById.execute(id);
  }
}
```

**Responsabilidad:** Solo recibir request HTTP y delegar al caso de uso.

### Repositorio (`infrastructure/adapters/repositories/`)

**¿Para qué sirve?** Implementa la interfaz del IUserRepositoryPort. Maneja la persistencia de datos (guardar, buscar, actualizar, eliminar) usando Prisma. Convierte entre Entidad y modelo de BD.

**Ejemplo - PrismaUserRepository:**

```typescript
// infrastructure/repositories/PrismaUserRepositoryAdapter.repository.ts
@Injectable()
export class PrismaUserRepositoryAdapter implements IUserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async save(user: User): Promise<void> {
    await this.prisma.user.create({
      data: {
        id: user.id ?? randomUUID(),
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
      },
    });
  }

  async findById(id: string): Promise<User | void> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    if (!row) return;

    // Convertir modelo de Prisma → Entidad de Dominio
    const user = new User(row.email, row.name, row.createdAt);
    user.id = row.id;
    return user;
  }
}
```

### Messaging (`infrastructure/adapters/messaging/`)

**¿Para qué sirve?** Gestiona comunicación asíncrona entre microservicios usando colas de mensajes. Implementa las interfaces de puertos de la capa de Aplicación.

#### Producer (Emisor de Eventos)

**Ejemplo - KafkaEventsPublisher:**

```typescript
// infrastructure/adapters/messaging/consumers/KafkaEventsPublisherAdapter.ts
@Injectable()
export class KafkaEventsPublisherAdapter implements IEventsPublisherPort {
  /*Codigo*/
}
```

#### Consumer (Receptor de Eventos)

**Ejemplo - OrderCreatedConsumer:**

```typescript
// infrastructure/adapters/messaging/consumers/OrderCreatedConsumerAdapter.ts
@Injectable()
export class OrderCreatedConsumerAdapter implements IOrderCreatedConsumerPort {
  /*Codigo*/
}
```

---

### Módulo (`infrastructure/module/`)

**¿Para qué sirve?** Organiza y conecta todas las piezas del sistema. Registra controllers, casos de uso y repositorios. Configura la inyección de dependencias de NestJS usando tokens.

**Ejemplo - UserModule:**

```typescript
// infrastructure/module/User.module.ts
@Module({
  // 1. Adaptadores de Entrada (Controllers, Consumers)
  controllers: [UserController, OrderCreatedConsumer],

  // 2. Servicios, Casos de Uso y Adaptadores
  providers: [
    PrismaService,
    {
      provide: "ICreateUser",
      useClass: ICreateUser,
    },
    {
      provide: "IFindUserById",
      useClass: ICreateUser,
    },
    {
      provide: "IUserRepositoryPort",
      useClass: PrismaUserRepository,
    },
    {
      provide: "IEventPublisherPort",
      useClass: KafkaEventsPublisher,
    },
  ],
})
export class UserModule {}
```

---

### App Module Principal (`app.module.ts`)

**¿Para qué sirve?** Es el módulo raíz de la aplicación NestJS. Importa todos los módulos de funcionalidades (User, Product, Order, etc.).

**Ejemplo:**

```typescript
// src/app.module.ts
@Module({
  imports: [
    // Importar módulos de funcionalidades
    UserModule,
    // ProductModule,
    // OrderModule,
  ],
})
export class AppModule {}
```

**¿Qué NO va en AppModule?**

- ❌ Controllers específicos de dominio → Van en cada módulo (UserModule, ProductModule)
- ❌ Repositorios → Van en cada módulo
- ❌ Use Cases → Van en cada módulo

**Solo importa módulos, no declares componentes individuales.**

---

## Flujo Completo (Ejemplo: Crear Usuario)

```
POST /users (HTTP Request)
    ↓
UserController.create(dto)         [Infrastructure]
    ↓
(Llama al Puerto de Entrada 'ICreateUser')
    ↓
CreateUserUseCase.execute(dto)     [Application]
    ↓
User.create(dto.email, dto.name)   [Domain]
    ↓
repository.save(user)              [Application]
    ↓
(Llama al Puerto de salida 'PrismaUserRepositoryPort')
    ↓
PrismaUserRepositoryAdapter.save(user)    [Infrastructure]
    ↓
prisma.user.create({...})          [Infrastructure]
    ↓
Base de Datos PostgreSQL           [Externo]
    ↓
(Paralelamente, el UseCase...)
    ↓
eventsPublisher.publish(user)      [Application]
    ↓
(Llama al Puerto de Salida 'IEventPublisherPort')
    ↓
KafkaEventsPublisher.publish(user) [Infrastructure]

```

---

## Cómo Agregar Nueva Funcionalidad

**Ejemplo: Agregar "Actualizar Usuario"**

### 1. Agregar método en interfaz del Repositorio (Domain)

```typescript
// application/ports/output/UserRepositoryPort
export interface UserRepositoryPort {
  // ...
  update(user: User): Promise<void>; // ← Agregar
}
```

### 2. Agregar lógica de negocio en la Entidad (Domain)

```typescript
// domain/entities/User.ts
public updateProfile(name?: string, email?: string): void {
  // ... lógica de validación ...
  if (name) this._name = name;
  if (email) this._email = email;
}
```

### 3. Crear DTO (Application)

```typescript
// application/dtos/UpdateUserDto.ts
export class UpdateUserDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  email?: string;
}
```

### 4. Crear interfaces (port/input)

```typescript
// application/ports/input/IUpdateUserPort.ts
export interface IUpdateUserPort {
  execute(id: string, dto: UpdateUserDto);
}
```

### 5. Crear UseCase (Application)

```typescript
// application/use-cases/UpdateUserUseCase.ts
@Injectable()
export class UpdateUserUseCase implements IUpdateUserPort {
  constructor(
    @Inject("IUserRepository")
    private readonly repo: IUserRepository
  ) {}

  async execute(id: string, dto: UpdateUserDto) {
    const user = await this.repo.findById(id);
    if (!user) throw new Error("Usuario no encontrado");
    user.updateProfile(dto.name, dto.email);
    await this.repo.update(user);
  }
}
```

### 6. Implementar en Repositorio (Infrastructure)

```typescript
// infrastructure/repositories/PrismaUserRepositoryAdapter.repository.ts
async update(user: User): Promise<void> {
  await this.prisma.user.update({
    where: { id: user.id },
    data: { name: user.name, email: user.email },
  });
}
```

### 7. Agregar Endpoint en Controller (Infrastructure)

```typescript
// infrastructure/controllers/User.controller.ts
@Put(':id')
update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
  return this.updateUserUseCase.execute(id, dto);
}
```

### 8. Registrar en Módulo (Infrastructure)

```typescript
// infrastructure/module/User.module.ts, providers:
providers: [
  // ... otros providers
  {
    provide: "IUpdateUserPort", // ← Agregar
    useClass: UpdateUserUseCase, // ← Agregar
  },
];
```

---

## ⚠️ Errores Comunes

### ❌ Importar frameworks en Domain

```typescript
// ❌ NUNCA
import { Injectable } from "@nestjs/common";
export class CertificadoTemplate {}

// ✅ CORRECTO
export class CertificadoTemplate {}
```

### ❌ Lógica de negocio en Controller

```typescript
// ❌ NO
@Post()
create(@Body() dto: CreateCertificateDto) {
  if (dto.certificate.length < 3) throw new Error();
  // ...
}

// ✅ SÍ
@Post()
create(@Body() dto: CreateCertificateDto) {
  return this.createUseCase.save(dto);
}
```

### ❌ No usar DTOs

```typescript
// ❌ NO
create(@Body() entity: CertificadoTemplate) {}

// ✅ SÍ
create(@Body() dto: CreateCertificateDto) {}
```

---

## Reglas Fundamentales

1. **Domain** = Código puro, sin frameworks
2. **Application** = Depende solo de Domain
3. **Puerto de Entrada (Input Port)** = Interfaz en Application. Es el contrato que usa controllers (ej. IUpdateUserPort) y implementa el Caso de Uso.
4. **Puerto de Salida (Output Port):** = : Interfaz en Application. Es el contrato que usa el Caso de Uso (ej. IUserRepositoryPort) y se implemente en adapter.
5. **Infrastructure** = Implementa interfaces de Application (Output Port)
6. **Controller** = Solo delega, sin lógica
7. **UseCase** = Orquesta usando interfaces
8. **Repository** = Implementa con Prisma
