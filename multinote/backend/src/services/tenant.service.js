const DbService = require('./db.service');
const { hashPassword } = require('../utils/password');

/**
 * Tenant service for handling tenant-related operations
 */
class TenantService {
  /**
   * Get tenant information with statistics
   */
  static async getTenantInfo(tenantId) {
    const prisma = DbService.getClient();
    
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        userOrganizations: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                createdAt: true
              }
            }
          }
        },
        _count: {
          select: {
            users: true,
            notes: true
          }
        }
      }
    });

    if (!tenant) {
      throw new Error('Tenant not found');
    }

    // Transform userOrganizations to include role information
    const users = tenant.userOrganizations.map(userOrg => ({
      id: userOrg.user.id,
      email: userOrg.user.email,
      role: userOrg.role, // Get role from UserOrganization junction table
      createdAt: userOrg.user.createdAt
    }));

    // Calculate plan limits and usage
    const planLimits = {
      FREE: { notes: 5, users: 10 },
      PRO: { notes: -1, users: -1 } // -1 means unlimited
    };

    const currentLimits = planLimits[tenant.plan];
    const usage = {
      notes: tenant._count.notes,
      users: tenant._count.users,
      notesRemaining: currentLimits.notes === -1 ? -1 : Math.max(0, currentLimits.notes - tenant._count.notes),
      usersRemaining: currentLimits.users === -1 ? -1 : Math.max(0, currentLimits.users - tenant._count.users)
    };

    return {
      ...tenant,
      users, // Use the transformed users array with correct role information
      usage,
      limits: currentLimits
    };
  }

  /**
   * Invite a user to the tenant
   */
  static async inviteUser(email, role, tenantId) {
    const prisma = DbService.getClient();

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
      include: { tenant: true }
    });

    if (existingUser) {
      // Check if user is already in this organization
      const existingUserOrg = await prisma.userOrganization.findUnique({
        where: {
          userId_tenantId: {
            userId: existingUser.id,
            tenantId
          }
        }
      });

      if (existingUserOrg) {
        throw new Error('User already exists in this organization');
      }
    }

    // Check tenant user limits for FREE plan
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { _count: { select: { userOrganizations: true } } }
    });

    if (tenant.plan === 'FREE' && tenant._count.userOrganizations >= 10) {
      throw new Error('User limit reached for FREE plan. Upgrade to PRO to invite more users.');
    }

    let user = existingUser;
    let tempPassword = null;

    // If user doesn't exist, create them with appropriate role
    if (!existingUser) {
      // Generate temporary password (in real app, send invitation email)
      tempPassword = Math.random().toString(36).slice(-8);
      const hashedPassword = await hashPassword(tempPassword);

      user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          role: role // Set direct role field on user creation
        },
        include: { tenant: true }
      });
    }

    // Create user-organization relationship
    await prisma.userOrganization.create({
      data: {
        userId: user.id,
        tenantId,
        role
      }
    });

    // Update user's direct role if they're being promoted to admin
    // and don't already have a higher role
    if (role === 'ADMIN' && user.role !== 'ADMIN') {
      await prisma.user.update({
        where: { id: user.id },
        data: { role: 'ADMIN' }
      });
    }

    const { password: _, ...userData } = user;
    return {
      user: userData,
      tempPassword, // In real app, this would be sent via email
      message: 'User invited successfully.' + (tempPassword ? ' Temporary password generated.' : '')
    };
  }

  /**
   * Get all users in a tenant
   */
  static async getTenantUsers(tenantId) {
    const prisma = DbService.getClient();

    const userOrganizations = await prisma.userOrganization.findMany({
      where: { tenantId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            createdAt: true,
            _count: {
              select: { notes: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Transform to include role information
    const users = userOrganizations.map(userOrg => ({
      id: userOrg.user.id,
      email: userOrg.user.email,
      role: userOrg.role, // Get role from UserOrganization junction table
      createdAt: userOrg.user.createdAt,
      _count: userOrg.user._count
    }));

    return users;
  }

  /**
   * Update user role within tenant
   */
  static async updateUserRole(userId, role, tenantId) {
    const prisma = DbService.getClient();

    // Verify user belongs to tenant through UserOrganization
    const userOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId
        }
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            createdAt: true
          }
        }
      }
    });

    if (!userOrg) {
      throw new Error('User not found in organization');
    }

    // Update role in UserOrganization table
    const updatedUserOrg = await prisma.userOrganization.update({
      where: {
        userId_tenantId: {
          userId,
          tenantId
        }
      },
      data: { role },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            createdAt: true
          }
        }
      }
    });

    return {
      id: updatedUserOrg.user.id,
      email: updatedUserOrg.user.email,
      role: updatedUserOrg.role,
      createdAt: updatedUserOrg.user.createdAt
    };
  }

  /**
   * Remove user from tenant
   */
  static async removeUser(userId, tenantId) {
    const prisma = DbService.getClient();

    // Verify user belongs to tenant through UserOrganization
    const userOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId
        }
      }
    });

    if (!userOrg) {
      throw new Error('User not found in organization');
    }

    // Remove user-organization relationship
    await prisma.userOrganization.delete({
      where: {
        userId_tenantId: {
          userId,
          tenantId
        }
      }
    });

    // If user has no other organizations, delete their notes for this tenant
    await prisma.note.deleteMany({
      where: {
        userId,
        tenantId
      }
    });

    return { message: 'User removed from organization successfully' };
  }

  /**
   * Upgrade/downgrade tenant plan
   */
  static async upgradePlan(tenantId, plan) {
    const prisma = DbService.getClient();

    const updatedTenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: { plan },
      include: {
        _count: {
          select: {
            users: true,
            notes: true
          }
        }
      }
    });

    return updatedTenant;
  }

  /**
   * Update organization name
   */
  static async updateOrganizationName(tenantId, name) {
    const prisma = DbService.getClient();

    // Generate new slug based on the new name
    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .trim('-');
    const timestamp = Date.now().toString().slice(-6);
    const newSlug = `${baseSlug}-${timestamp}`;

    const updatedTenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        name,
        slug: newSlug
      },
      include: {
        _count: {
          select: {
            users: true,
            notes: true
          }
        }
      }
    });

    return updatedTenant;
  }
}

module.exports = TenantService;