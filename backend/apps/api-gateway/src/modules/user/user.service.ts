import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateUserDto, UpdateUserDto, QueryUserDto } from './dto/user.dto';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ username: dto.username }, { email: dto.email || '' }] },
    });
    if (existing) {
      throw new ConflictException('Username or email already exists');
    }

    const passwordHash = dto.password
      ? await bcrypt.hash(dto.password, 12)
      : await bcrypt.hash('SmartHub@123', 12); // default password

    return this.prisma.user.create({
      data: {
        username: dto.username,
        email: dto.email,
        phone: dto.phone,
        realName: dto.realName,
        passwordHash,
        status: dto.status ?? 1,
      },
      select: this.userSelect(),
    });
  }

  async findAll(query: QueryUserDto) {
    const { page = 1, pageSize = 20, keyword, status } = query;
    const where: any = {};

    if (keyword) {
      where.OR = [
        { username: { contains: keyword } },
        { realName: { contains: keyword } },
        { email: { contains: keyword } },
      ];
    }
    if (status !== undefined) where.status = status;

    const [list, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: this.userSelect(),
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { list, total, page, pageSize };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: this.userSelect(),
      // also include roles
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id); // ensure exists

    const data: any = { ...dto };
    if (dto.password) {
      data.passwordHash = await bcrypt.hash(dto.password, 12);
      delete data.password;
    }

    return this.prisma.user.update({
      where: { id },
      data,
      select: this.userSelect(),
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    // Soft delete
    await this.prisma.user.update({
      where: { id },
      data: { status: 0, deletedAt: new Date() },
    });
    return { message: 'User deleted' };
  }

  async assignRoles(userId: string, roleIds: string[]) {
    await this.findOne(userId);

    // Remove existing user-role mappings
    await this.prisma.userRole.deleteMany({ where: { userId } });

    // Create new mappings
    if (roleIds.length > 0) {
      await this.prisma.userRole.createMany({
        data: roleIds.map((roleId) => ({ userId, roleId })),
      });
    }

    return this.findOne(userId);
  }

  // ─── private ─────────────────────────────────────────

  private userSelect() {
    return {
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
      updatedAt: true,
    } as const;
  }
}
