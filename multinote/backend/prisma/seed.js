const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  // Create tenants
  const acme = await prisma.tenant.upsert({
    where: { slug: 'acme' },
    update: {},
    create: {
      name: 'Acme',
      slug: 'acme',
      plan: 'FREE',
    },
  });
  const globex = await prisma.tenant.upsert({
    where: { slug: 'globex' },
    update: {},
    create: {
      name: 'Globex',
      slug: 'globex',
      plan: 'FREE',
    },
  });

  // Password hash
  const passwordHash = await bcrypt.hash('password', 10);

  // Create users for Acme
  await prisma.user.upsert({
    where: { email: 'admin@acme.test' },
    update: {},
    create: {
      email: 'admin@acme.test',
      password: passwordHash,
      role: 'ADMIN',
      tenantId: acme.id,
    },
  });
  await prisma.user.upsert({
    where: { email: 'user@acme.test' },
    update: {},
    create: {
      email: 'user@acme.test',
      password: passwordHash,
      role: 'MEMBER',
      tenantId: acme.id,
    },
  });

  // Create users for Globex
  await prisma.user.upsert({
    where: { email: 'admin@globex.test' },
    update: {},
    create: {
      email: 'admin@globex.test',
      password: passwordHash,
      role: 'ADMIN',
      tenantId: globex.id,
    },
  });
  await prisma.user.upsert({
    where: { email: 'user@globex.test' },
    update: {},
    create: {
      email: 'user@globex.test',
      password: passwordHash,
      role: 'MEMBER',
      tenantId: globex.id,
    },
  });

  console.log('Seeded test tenants and users!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

