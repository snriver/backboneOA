// SmartHub OAHR — Database Seed
// Initializes: super admin, default roles, core permissions

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ─── 1. Create Super Admin User ─────────────────────
  const passwordHash = await bcrypt.hash('Admin@123456', 12);
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@smarthub.local',
      passwordHash,
      realName: 'System Admin',
      isSuperAdmin: true,
    },
  });
  console.log(`  ✅ Super admin: admin / Admin@123456 (${admin.id})`);

  // ─── 2. Create Default Roles ────────────────────────
  const roleDefs = [
    { name: 'System Admin', code: 'sys_admin', description: 'Full system access' },
    { name: 'HR Manager', code: 'hr_manager', description: 'HR module management' },
    { name: 'OA Manager', code: 'oa_manager', description: 'OA module management' },
    { name: 'Manager', code: 'manager', description: 'Department manager' },
    { name: 'Employee', code: 'employee', description: 'Basic employee access' },
  ];

  const roles: Record<string, string> = {};
  for (const def of roleDefs) {
    const role = await prisma.role.upsert({
      where: { code: def.code },
      update: {},
      create: def,
    });
    roles[def.code] = role.id;
    console.log(`  ✅ Role: ${def.name} (${def.code})`);
  }

  // ─── 3. Create Core Permissions ─────────────────────
  const resources: Record<string, string[]> = {
    user: ['create', 'read', 'update', 'delete', 'assign-role'],
    role: ['create', 'read', 'update', 'delete', 'assign-permission'],
    permission: ['create', 'read', 'update', 'delete'],
    org: ['create', 'read', 'update', 'delete'],
    employee: ['create', 'read', 'update', 'delete'],
    audit: ['read'],
    system: ['config:read', 'config:create', 'config:update', 'config:delete'],
  };

  const permissionIds: string[] = [];
  for (const [resource, actions] of Object.entries(resources)) {
    for (const action of actions) {
      const perm = await prisma.permission.upsert({
        where: { code: `${resource}:${action}` },
        update: {},
        create: {
          name: `${resource}:${action}`.replace(':', ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          code: `${resource}:${action}`,
          resource,
          action,
        },
      });
      permissionIds.push(perm.id);
    }
  }
  console.log(`  ✅ ${permissionIds.length} permissions created`);

  // ─── 4. Assign Permissions to Roles ─────────────────

  // sys_admin → all permissions
  await prisma.rolePermission.createMany({
    data: permissionIds.map((pid) => ({ roleId: roles['sys_admin'], permissionId: pid })),
    skipDuplicates: true,
  });
  console.log('  ✅ sys_admin ← all permissions');

  // hr_manager → user:read, employee:*, org:*
  const hrPerms = await prisma.permission.findMany({
    where: {
      OR: [
        { resource: 'employee' },
        { resource: 'org' },
        { code: 'user:read' },
      ],
    },
  });
  await prisma.rolePermission.createMany({
    data: hrPerms.map((p) => ({ roleId: roles['hr_manager'], permissionId: p.id })),
    skipDuplicates: true,
  });
  console.log('  ✅ hr_manager ← HR permissions');

  // employee → user:read (self), employee:read (self)
  const empPerms = await prisma.permission.findMany({
    where: { code: { in: ['user:read', 'employee:read'] } },
  });
  await prisma.rolePermission.createMany({
    data: empPerms.map((p) => ({ roleId: roles['employee'], permissionId: p.id })),
    skipDuplicates: true,
  });
  console.log('  ✅ employee ← basic permissions');

  // ─── 5. Assign sys_admin role to admin user ─────────
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: roles['sys_admin'] } },
    update: {},
    create: { userId: admin.id, roleId: roles['sys_admin'] },
  });
  console.log('  ✅ admin ← sys_admin role');

  // ─── 6. Seed Data Dictionary ────────────────────────
  const dicts = [
    { groupCode: 'gender', groupName: 'Gender', dictCode: 'male', dictValue: 'Male', sortOrder: 1 },
    { groupCode: 'gender', groupName: 'Gender', dictCode: 'female', dictValue: 'Female', sortOrder: 2 },
    { groupCode: 'emp_status', groupName: 'Employee Status', dictCode: 'active', dictValue: 'Active', sortOrder: 1 },
    { groupCode: 'emp_status', groupName: 'Employee Status', dictCode: 'probation', dictValue: 'Probation', sortOrder: 2 },
    { groupCode: 'emp_status', groupName: 'Employee Status', dictCode: 'resigned', dictValue: 'Resigned', sortOrder: 3 },
    { groupCode: 'emp_status', groupName: 'Employee Status', dictCode: 'suspended', dictValue: 'Suspended', sortOrder: 4 },
  ];

  for (const dict of dicts) {
    await prisma.dataDict.create({ data: dict });
  }
  console.log(`  ✅ ${dicts.length} data dictionary entries`);

  console.log('\n🎉 Seed complete!');
  console.log('   Login credentials: admin / Admin@123456');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
