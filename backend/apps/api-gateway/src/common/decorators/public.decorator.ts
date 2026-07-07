import { SetMetadata } from '@nestjs/common';

/**
 * Mark a route as public — skips JWT authentication.
 * Use sparingly (login, health-check, etc.).
 */
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
