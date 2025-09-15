const DbService = require('./db.service');

/**
 * Organization service for handling multi-organization functionality
 */
class OrganizationService {
  /**
   * Create a new organization
   */
  static async createOrganization(userId, organizationName) {
    const prisma = DbService.getClient();

    // Generate unique tenant slug
    const baseSlug = organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .trim('-');
    const timestamp = Date.now().toString().slice(-6);
    const tenantSlug = `${baseSlug}-${timestamp}`;

    // Create the organization
    const tenant = await prisma.tenant.create({
      data: {
        name: organizationName,
        slug: tenantSlug,
        plan: 'FREE'
      }
    });

    // Create user-organization relationship with ADMIN role
    await prisma.userOrganization.create({
      data: {
        userId,
        tenantId: tenant.id,
        role: 'ADMIN'
      }
    });

    return tenant;
  }

  /**
   * Get all organizations for a user
   */
  static async getUserOrganizations(userId) {
    const prisma = DbService.getClient();

    const userOrgs = await prisma.userOrganization.findMany({
      where: { userId },
      include: {
        tenant: {
          include: {
            _count: {
              select: {
                users: true,
                notes: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return userOrgs.map(userOrg => ({
      ...userOrg.tenant,
      userRole: userOrg.role,
      userCount: userOrg.tenant._count.users,
      noteCount: userOrg.tenant._count.notes
    }));
  }

  /**
   * Switch user's active organization
   */
  static async switchOrganization(userId, tenantId) {
    const prisma = DbService.getClient();

    // Verify user has access to this organization
    const userOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId
        }
      },
      include: { tenant: true }
    });

    if (!userOrg) {
      throw new Error('Access denied to this organization');
    }

    // Update user's current tenant
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { tenantId },
      include: { tenant: true }
    });

    return {
      user: updatedUser,
      role: userOrg.role
    };
  }

  /**
   * Invite user to organization
   */
  static async inviteUserToOrganization(adminUserId, tenantId, email, role = 'MEMBER') {
    const prisma = DbService.getClient();

    // Verify admin has permission
    const adminUserOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId: adminUserId,
          tenantId
        }
      }
    });

    if (!adminUserOrg || adminUserOrg.role !== 'ADMIN') {
      throw new Error('Only administrators can invite users');
    }

    // Check if user exists
    let user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      throw new Error('User not found. They need to sign up first.');
    }

    // Check if user is already in this organization
    const existingUserOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId: user.id,
          tenantId
        }
      }
    });

    if (existingUserOrg) {
      throw new Error('User is already a member of this organization');
    }

    // Add user to organization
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

    return { success: true, message: 'User invited successfully' };
  }

  /**
   * Remove user from organization
   */
  static async removeUserFromOrganization(adminUserId, tenantId, userIdToRemove) {
    const prisma = DbService.getClient();

    // Verify admin has permission
    const adminUserOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId: adminUserId,
          tenantId
        }
      }
    });

    if (!adminUserOrg || adminUserOrg.role !== 'ADMIN') {
      throw new Error('Only administrators can remove users');
    }

    // Can't remove yourself if you're the only admin
    if (adminUserId === userIdToRemove) {
      const adminCount = await prisma.userOrganization.count({
        where: {
          tenantId,
          role: 'ADMIN'
        }
      });

      if (adminCount === 1) {
        throw new Error('Cannot remove the last administrator from organization');
      }
    }

    // Remove user from organization
    await prisma.userOrganization.delete({
      where: {
        userId_tenantId: {
          userId: userIdToRemove,
          tenantId
        }
      }
    });

    return { success: true, message: 'User removed successfully' };
  }

  /**
   * Get organization members
   */
  static async getOrganizationMembers(userId, tenantId) {
    const prisma = DbService.getClient();

    // Verify user has access to this organization
    const userOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId
        }
      }
    });

    if (!userOrg) {
      throw new Error('Access denied to this organization');
    }

    const members = await prisma.userOrganization.findMany({
      where: { tenantId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            createdAt: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    return members.map(member => ({
      ...member.user,
      role: member.role,
      joinedAt: member.createdAt
    }));
  }

  /**
   * Update user role in organization
   */
  static async updateUserRole(adminUserId, tenantId, userIdToUpdate, newRole) {
    const prisma = DbService.getClient();

    // Verify admin has permission
    const adminUserOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId: adminUserId,
          tenantId
        }
      }
    });

    if (!adminUserOrg || adminUserOrg.role !== 'ADMIN') {
      throw new Error('Only administrators can update user roles');
    }

    // Can't demote yourself if you're the only admin
    if (adminUserId === userIdToUpdate && newRole !== 'ADMIN') {
      const adminCount = await prisma.userOrganization.count({
        where: {
          tenantId,
          role: 'ADMIN'
        }
      });

      if (adminCount === 1) {
        throw new Error('Cannot demote the last administrator');
      }
    }

    // Update user role
    await prisma.userOrganization.update({
      where: {
        userId_tenantId: {
          userId: userIdToUpdate,
          tenantId
        }
      },
      data: { role: newRole }
    });

    return { success: true, message: 'User role updated successfully' };
  }

  /**
   * Update organization settings
   */
  static async updateOrganizationSettings(tenantId, settings) {
    const prisma = DbService.getClient();

    const updatedTenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        name: settings.name,
        // Add description field if it exists in your schema
        updatedAt: new Date()
      },
      include: {
        _count: {
          select: {
            userOrganizations: true,
            notes: true
          }
        }
      }
    });

    return updatedTenant;
  }

  /**
   * Delete organization
   */
  static async deleteOrganization(tenantId, userId) {
    const prisma = DbService.getClient();

    // Check if user is admin
    const userOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId
        }
      }
    });

    if (!userOrg || userOrg.role !== 'ADMIN') {
      throw new Error('Only administrators can delete organizations');
    }

    // Check if there are other members
    const memberCount = await prisma.userOrganization.count({
      where: { tenantId }
    });

    if (memberCount > 1) {
      throw new Error('Cannot delete organization with other members. Remove all members first.');
    }

    // Delete all related data
    await prisma.$transaction(async (tx) => {
      // Delete notes
      await tx.note.deleteMany({
        where: { tenantId }
      });

      // Delete user-organization relationships
      await tx.userOrganization.deleteMany({
        where: { tenantId }
      });

      // Update users to remove tenantId reference
      await tx.user.updateMany({
        where: { tenantId },
        data: { tenantId: null }
      });

      // Delete the tenant
      await tx.tenant.delete({
        where: { id: tenantId }
      });
    });

    return { message: 'Organization deleted successfully' };
  }

  /**
   * Get user's role in organization
   */
  static async getUserRole(userId, tenantId) {
    const prisma = DbService.getClient();

    const userOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId
        }
      }
    });

    return userOrg?.role || 'MEMBER';
  }

  /**
   * Get organization statistics
   */
  static async getOrganizationStats(tenantId) {
    const prisma = DbService.getClient();

    const [
      memberCount,
      noteCount,
      adminCount,
      recentNotes
    ] = await Promise.all([
      prisma.userOrganization.count({
        where: { tenantId }
      }),
      prisma.note.count({
        where: { tenantId }
      }),
      prisma.userOrganization.count({
        where: { tenantId, role: 'ADMIN' }
      }),
      prisma.note.findMany({
        where: { tenantId },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { email: true }
          }
        }
      })
    ]);

    // Get notes per user
    const notesPerUser = await prisma.note.groupBy({
      by: ['userId'],
      where: { tenantId },
      _count: { id: true }
    });

    return {
      totalMembers: memberCount,
      totalNotes: noteCount,
      totalAdmins: adminCount,
      totalRegularMembers: memberCount - adminCount,
      notesPerUser,
      recentNotes,
      averageNotesPerUser: memberCount > 0 ? Math.round(noteCount / memberCount * 10) / 10 : 0
    };
  }
}

module.exports = OrganizationService;
