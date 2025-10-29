// src/domain/entities/user.entity.ts
export class User {
  private _id: string;
  private _email: string;
  private _name: string;
  private _password: string;
  private _createdAt: Date;

  constructor(email: string, name: string, password: string, createdAt: Date) {
    this._email = email;
    this._name = name;
    this._password = password;
    this._createdAt = createdAt;
  }

  get id(): string {
    return this._id;
  }

  get email(): string {
    return this._email;
  }

  get name(): string {
    return this._name;
  }

  get password(): string {
    return this._password;
  }

  get createdAt(): Date {
    return this._createdAt;
  }
}