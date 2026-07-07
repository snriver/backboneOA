import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { PrismaService } from '../../modules/database/prisma.service';

/**
 * Route-level permission guard.
 * Checks that the authenticated user has all required permissions
 * via their assigned roles. Super admins bypass all checks.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No permissions required → allow
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) return false;

    // Super admin bypasses all permission checks
    if (user.isSuperAdmin) return true;

    // Fetch user's permissions through their roles
    const userPermissions = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!userPermissions) return false;

    // Flatten all permission codes
    const permissionCodes = new Set<string>();
    for (const userRole of userPermissions.roles) {
      for (const rp of userRole.role.permissions) {
        permissionCodes.add(rp.permission.code);
      }
    }

    // Check every required permission
    return requiredPermissions.every((perm) => permissionCodes.has(perm));
  }
}
