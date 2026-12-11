import type { User } from '../users/user.entity.js';

// Le dice a @nestjs/authentication qué tipo de usuario devuelve
// `@CurrentUser()` y `AuthenticationContext.user`.
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
    refreshTokens: false;
  }
}
