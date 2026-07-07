import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { LoginDto, RegisterDto, ChangePasswordDto } from './dto/auth.dto';
import { JwtPayload } from './strategies/jwt.strategy';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  // ─── LOGIN ───────────────────────────────────────────

  async login(dto: LoginDto, ip: string, userAgent: string) {
    // Find user by username OR email
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ username: dto.username }, { email: dto.username }],
      },
    });

    if (!user) {
      await this.logLogin(null, dto.username, ip, userAgent, false, 'User not found');
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status === 0) {
      throw new UnauthorizedException('Account is disabled');
    }
    if (user.status === 2) {
      throw new UnauthorizedException('Account is locked');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      await this.logLogin(user.id, user.username, ip, userAgent, false, 'Wrong password');
      throw new UnauthorizedException('Invalid credentials');
    }

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), lastLoginIp: ip },
    });

    await this.logLogin(user.id, user.username, ip, userAgent, true);

    const tokens = await this.generateTokens(user.id, user.username, user.isSuperAdmin);

    this.logger.log(`User "${user.username}" logged in from ${ip}`);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        realName: user.realName,
        avatar: user.avatar,
        isSuperAdmin: user.isSuperAdmin,
      },
    };
  }

  // ─── REGISTER ────────────────────────────────────────

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [{ username: dto.username }, { email: dto.email }],
      },
    });

    if (existing) {
      throw new ConflictException('Username or email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        username: dto.username,
        email: dto.email,
        phone: dto.phone,
        realName: dto.realName,
        passwordHash,
      },
      select: {
        id: true,
        username: true,
        email: true,
        realName: true,
        avatar: true,
        createdAt: true,
      },
    });

    this.logger.log(`New user registered: "${user.username}" (${user.id})`);
    return user;
  }

  // ─── REFRESH TOKEN ───────────────────────────────────

  async refreshToken(refreshTokenStr: string, ip: string) {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: refreshTokenStr },
      include: { user: true },
    });

    if (!stored || stored.isRevoked || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (stored.user.status !== 1) {
      throw new UnauthorizedException('Account is disabled or locked');
    }

    // Rotate: revoke old, issue new
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { isRevoked: true },
    });

    // Update last login
    await this.prisma.user.update({
      where: { id: stored.user.id },
      data: { lastLoginAt: new Date(), lastLoginIp: ip },
    });

    const tokens = await this.generateTokens(
      stored.user.id,
      stored.user.username,
      stored.user.isSuperAdmin,
    );

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.expiresIn,
      user: {
        id: stored.user.id,
        username: stored.user.username,
        email: stored.user.email,
        realName: stored.user.realName,
        avatar: stored.user.avatar,
        isSuperAdmin: stored.user.isSuperAdmin,
      },
    };
  }

  // ─── LOGOUT ──────────────────────────────────────────

  async logout(userId: string, refreshTokenStr?: string) {
    if (refreshTokenStr) {
      await this.prisma.refreshToken.updateMany({
        where: { userId, token: refreshTokenStr },
        data: { isRevoked: true },
      });
    } else {
      // Revoke all user tokens
      await this.prisma.refreshToken.updateMany({
        where: { userId, isRevoked: false },
        data: { isRevoked: true },
      });
    }
    return { message: 'Logged out successfully' };
  }

  // ─── CHANGE PASSWORD ─────────────────────────────────

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');

    const isValid = await bcrypt.compare(dto.oldPassword, user.passwordHash);
    if (!isValid) throw new BadRequestException('Current password is incorrect');

    const newHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    // Revoke all refresh tokens for security
    await this.prisma.refreshToken.updateMany({
      where: { userId, isRevoked: false },
      data: { isRevoked: true },
    });

    return { message: 'Password changed successfully' };
  }

  // ─── GET CURRENT USER PROFILE ────────────────────────

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        phone: true,
        realName: true,
        avatar: true,
        status: true,
        isSuperAdmin: true,
        lastLoginAt: true,
        createdAt: true,
        roles: {
          select: {
            role: {
              select: {
                id: true,
                name: true,
                code: true,
                permissions: {
                  select: {
                    permission: {
                      select: { id: true, code: true, name: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) throw new UnauthorizedException('User not found');

    // Flatten permissions
    const permissions: string[] = [];
    if (user.isSuperAdmin) {
      permissions.push('*:*'); // wildcard for super admin
    } else {
      for (const ur of user.roles) {
        for (const rp of ur.role.permissions) {
          permissions.push(rp.permission.code);
        }
      }
    }

    return {
      ...user,
      permissions,
      roles: user.roles.map((ur) => ({ id: ur.role.id, name: ur.role.name, code: ur.role.code })),
    };
  }

  // ─── PRIVATE HELPERS ─────────────────────────────────

  private async generateTokens(
    userId: string,
    username: string,
    isSuperAdmin: boolean,
  ) {
    const payload: JwtPayload = { sub: userId, username, isSuperAdmin };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_ACCESS_SECRET', 'smarthub-jwt-secret-dev'),
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRES', '30m'),
    });

    const refreshToken = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');

    const refreshExpiresDays = this.configService.get<number>('JWT_REFRESH_EXPIRES_DAYS', 7);
    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId,
        expiresAt: new Date(Date.now() + refreshExpiresDays * 24 * 3600 * 1000),
      },
    });

    const expiresIn = this.configService.get<string>('JWT_ACCESS_EXPIRES', '30m');
    return { accessToken, refreshToken, expiresIn };
  }

  private async logLogin(
    userId: string | null,
    username: string,
    ip: string,
    userAgent: string,
    success: boolean,
    failReason?: string,
  ) {
    await this.prisma.loginLog.create({
      data: {
        userId: userId ?? '',
        loginType: 'password',
        ip,
        userAgent,
        success,
        failReason,
      },
    });
  }
}
