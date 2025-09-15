const { PrismaClient } = require('@prisma/client');

// Initialize Prisma client with better error handling
const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
  errorFormat: 'pretty',
});

/**
 * Database service for handling database operations
 */
class DbService {
  /**
   * Get the Prisma client instance
   * @returns {PrismaClient} Prisma client
   */
  static getClient() {
    return prisma;
  }

  /**
   * Test database connection
   * @returns {Promise<boolean>}
   */
  static async testConnection() {
    try {
      await prisma.$connect();
      console.log('✅ Database connected successfully');
      return true;
    } catch (error) {
      console.error('❌ Database connection failed:', error.message);
      return false;
    }
  }

  /**
   * Disconnect from the database
   * @returns {Promise<void>}
   */
  static async disconnect() {
    await prisma.$disconnect();
  }

  /**
   * Connect to the database
   * @returns {Promise<void>}
   */
  static async connect() {
    await prisma.$connect();
  }
}

module.exports = DbService;