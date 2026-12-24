import { DomainError } from "./domain.error.js";

export class InvalidCredentialError extends DomainError {
  constructor() {
    super("Invalid credentials");
  }
}
