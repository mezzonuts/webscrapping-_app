import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create test users
  const testPassword = await bcrypt.hash('password123', 10);
  
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: testPassword,
      name: 'Admin User',
      role: 'ADMIN',
      isActive: true,
    },
  });

  const testUser = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      password: testPassword,
      name: 'Test User',
      role: 'USER',
      isActive: true,
    },
  });

  // Create some sample keywords
  const keywords = [
    { value: 'smartphone', category: 'Electronics' },
    { value: 'laptop', category: 'Electronics' },
    { value: 'fashion', category: 'Clothing' },
    { value: 'home decor', category: 'Home' },
  ];

  for (const keyword of keywords) {
    await prisma.keyword.upsert({
      where: { value: keyword.value },
      update: {},
      create: {
        value: keyword.value,
        category: keyword.category,
        description: `Sample keyword for ${keyword.value}`,
        createdBy: adminUser.id,
      },
    });
  }

  console.log('✅ Database seeded successfully!');
  console.log('Admin user created:');
  console.log(`- Email: admin@example.com`);
  console.log(`- Password: password123`);
  console.log('\nTest user created:');
  console.log(`- Email: user@example.com`);
  console.log(`- Password: password123`);
  console.log('\nPlease change these passwords after first login.');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
