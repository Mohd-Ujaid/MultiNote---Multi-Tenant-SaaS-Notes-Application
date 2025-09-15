const DbService = require('./db.service');
const { hashPassword, comparePassword } = require('../utils/password');
const { generateToken } = require('../utils/jwt');

/**
 * Authentication service for handling user authentication
 */
class AuthService {
  /**
   * Login a user
   */
  static async login(email, password) {
    const prisma = DbService.getClient();
    
    const user = await prisma.user.findUnique({
      where: { email },
      include: { tenant: true }
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    const token = generateToken(user);
    const { password: _, ...userData } = user;
    return { user: userData, token };
  }

  /**
   * Get user by ID
   */
  static async getUserById(id) {
    const prisma = DbService.getClient();
    
    const user = await prisma.user.findUnique({
      where: { id },
      include: { tenant: true }
    });

    if (!user) {
      throw new Error('User not found');
    }

    const { password: _, ...userData } = user;
    return userData;
  }

  /**
   * Signup a new user with organization name
   */
  static async signup(email, password, organizationName) {
    const prisma = DbService.getClient();

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      const error = new Error('User already exists');
      error.code = 'P2002';
      throw error;
    }

    const hashedPassword = await hashPassword(password);

    // Create a new tenant with the provided organization name
    // Generate unique tenant slug based on organization name and timestamp
    const baseSlug = organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .trim('-');
    const timestamp = Date.now().toString().slice(-6);
    const tenantSlug = `${baseSlug}-${timestamp}`;

    const tenant = await prisma.tenant.create({
      data: {
        name: organizationName,
        slug: tenantSlug,
        plan: 'FREE'
      }
    });

    // Create user with ADMIN role (since they're creating the organization)
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role: 'ADMIN', // Set direct role field - organization creator becomes admin
        tenantId: tenant.id // Set as active organization
      },
      include: { tenant: true }
    });

    // Create user-organization relationship with ADMIN role
    await prisma.userOrganization.create({
      data: {
        userId: user.id,
        tenantId: tenant.id,
        role: 'ADMIN'
      }
    });

    const token = generateToken(user);
    const { password: _, ...userData } = user;
    return { user: userData, token };
  }

  /**
   * Update user profile
   */
  static async updateProfile(userId, profileData) {
    const prisma = DbService.getClient();

    // Check if email already exists (excluding current user)
    if (profileData.email) {
      const existingUser = await prisma.user.findFirst({
        where: {
          email: profileData.email,
          NOT: { id: userId }
        }
      });

      if (existingUser) {
        throw new Error('Email already exists');
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: profileData,
      include: { tenant: true }
    });

    const { password: _, ...userData } = user;
    return userData;
  }

  /**
   * Change user password
   */
  static async changePassword(userId, currentPassword, newPassword) {
    const prisma = DbService.getClient();

    // Get current user with password
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await comparePassword(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // Hash new password
    const hashedNewPassword = await hashPassword(newPassword);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedNewPassword }
    });
  }

  /**
   * Delete user account with multi-tenant considerations
   */
  static async deleteAccount(userId, tenantId) {
    const prisma = DbService.getClient();

    // Check if user is the last admin in the current tenant
    const adminCount = await prisma.userOrganization.count({
      where: {
        tenantId,
        role: 'ADMIN'
      }
    });

    const currentUserOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId
        }
      }
    });

    if (currentUserOrg?.role === 'ADMIN' && adminCount === 1) {
      throw new Error('Cannot delete the last administrator');
    }

    // Delete user's notes first (cascade)
    await prisma.note.deleteMany({
      where: { userId }
    });

    // Delete user-organization relationships
    await prisma.userOrganization.deleteMany({
      where: { userId }
    });

    // Delete user
    await prisma.user.delete({
      where: { id: userId }
    });

    return { message: 'Account deleted successfully' };
  }
}

module.exports = AuthService;