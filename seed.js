const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function seedUsers() {
  console.log('🌱 Seeding users...')

  try {
    // Create test users
    const users = [
      {
        username: 'Travis Taylor',
        email: 'travis@example.com',
        isOnline: true,
        status: 'available'
      },
      {
        username: 'Alex Johnson',
        email: 'alex@example.com',
        isOnline: true,
        status: 'available'
      },
      {
        username: 'Sarah Wilson',
        email: 'sarah@example.com',
        isOnline: true,
        status: 'available'
      },
      {
        username: 'Mike Chen',
        email: 'mike@example.com',
        isOnline: false,
        status: 'away'
      },
      {
        username: 'Emma Davis',
        email: 'emma@example.com',
        isOnline: true,
        status: 'available'
      }
    ]

    // Delete existing users to start fresh
    await prisma.message.deleteMany({})
    await prisma.conversationMember.deleteMany({})
    await prisma.conversation.deleteMany({})
    await prisma.user.deleteMany({})

    // Create users
    for (const userData of users) {
      const user = await prisma.user.create({
        data: userData
      })
      console.log(`✅ Created user: ${user.username} (${user.id})`)
    }

    console.log('🎉 Database seeded successfully!')

  } catch (error) {
    console.error('❌ Error seeding database:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

seedUsers()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
