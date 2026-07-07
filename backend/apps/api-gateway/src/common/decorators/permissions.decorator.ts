import { SetMetadata } from '@nestjs/common';

/**
 * Require specific permissions for a route.
 * Usage: @Permissions('user:create', 'user:update')
 */
export const PERMISSIONS_KEY = 'permissions';
export const Permissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
