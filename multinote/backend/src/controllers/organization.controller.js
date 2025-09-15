const OrganizationService = require('../services/organization.service');

/**
 * Organization controller for handling multi-organization API endpoints
 */
class OrganizationController {
  /**
   * Create a new organization
   */
  static async createOrganization(req, res) {
    try {
      const { organizationName } = req.body;
      const userId = req.user?.id;

      // Enhanced parameter validation
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'User authentication required'
        });
      }

      if (!organizationName || typeof organizationName !== 'string' || !organizationName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Organization name is required and must be a valid string'
        });
      }

      if (organizationName.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Organization name must be at least 2 characters long'
        });
      }

      if (organizationName.trim().length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Organization name cannot exceed 100 characters'
        });
      }

      const organization = await OrganizationService.createOrganization(userId, organizationName.trim());

      res.status(201).json({
        success: true,
        message: 'Organization created successfully',
        data: organization
      });
    } catch (error) {
      console.error('Error creating organization:', error);

      // Handle specific errors
      if (error.message.includes('already exists') || error.code === 'P2002') {
        return res.status(409).json({
          success: false,
          message: 'An organization with this name already exists'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to create organization',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get user's organizations
   */
  static async getUserOrganizations(req, res) {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'User authentication required'
        });
      }

      const organizations = await OrganizationService.getUserOrganizations(userId);

      res.json({
        success: true,
        data: organizations || []
      });
    } catch (error) {
      console.error('Error fetching user organizations:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch organizations',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Switch active organization
   */
  static async switchOrganization(req, res) {
    try {
      const { tenantId } = req.body;
      const userId = req.user?.id;

      // Enhanced parameter validation
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'User authentication required'
        });
      }

      if (!tenantId || typeof tenantId !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Organization ID is required and must be a valid string'
        });
      }

      // Validate UUID format (basic check)
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(tenantId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid organization ID format'
        });
      }

      const result = await OrganizationService.switchOrganization(userId, tenantId);

      res.json({
        success: true,
        message: 'Organization switched successfully',
        data: result
      });
    } catch (error) {
      console.error('Error switching organization:', error);

      if (error.message.includes('Access denied') || error.message.includes('not found')) {
        return res.status(403).json({
          success: false,
          message: 'You do not have access to this organization'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to switch organization',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Invite user to organization
   */
  static async inviteUser(req, res) {
    try {
      const { email, role = 'MEMBER' } = req.body;
      const tenantId = req.user?.tenantId;
      const adminUserId = req.user?.id;

      // Enhanced parameter validation
      if (!adminUserId || !tenantId) {
        return res.status(401).json({
          success: false,
          message: 'User authentication and organization context required'
        });
      }

      if (!email || typeof email !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Email is required and must be a valid string'
        });
      }

      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid email address'
        });
      }

      if (!['ADMIN', 'MEMBER'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Role must be either ADMIN or MEMBER'
        });
      }

      const result = await OrganizationService.inviteUserToOrganization(adminUserId, tenantId, email.toLowerCase().trim(), role);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      console.error('Error inviting user:', error);

      if (error.message.includes('Only administrators')) {
        return res.status(403).json({
          success: false,
          message: 'Only administrators can invite users'
        });
      }

      if (error.message.includes('already a member')) {
        return res.status(409).json({
          success: false,
          message: 'User is already a member of this organization'
        });
      }

      if (error.message.includes('not found')) {
        return res.status(404).json({
          success: false,
          message: 'User not found. They need to sign up first.'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to invite user',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Remove user from organization
   */
  static async removeUser(req, res) {
    try {
      const { userId: userIdToRemove } = req.params;
      const tenantId = req.user?.tenantId;
      const adminUserId = req.user?.id;

      // Enhanced parameter validation
      if (!adminUserId || !tenantId) {
        return res.status(401).json({
          success: false,
          message: 'User authentication and organization context required'
        });
      }

      if (!userIdToRemove || typeof userIdToRemove !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'User ID is required and must be a valid string'
        });
      }

      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(userIdToRemove)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid user ID format'
        });
      }

      const result = await OrganizationService.removeUserFromOrganization(adminUserId, tenantId, userIdToRemove);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      console.error('Error removing user:', error);

      if (error.message.includes('Only administrators')) {
        return res.status(403).json({
          success: false,
          message: 'Only administrators can remove users'
        });
      }

      if (error.message.includes('last administrator')) {
        return res.status(400).json({
          success: false,
          message: 'Cannot remove the last administrator from the organization'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to remove user',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get organization members
   */
  static async getOrganizationMembers(req, res) {
    try {
      const userId = req.user?.id;
      const tenantId = req.user?.tenantId;

      if (!userId || !tenantId) {
        return res.status(401).json({
          success: false,
          message: 'User authentication and organization context required'
        });
      }

      const members = await OrganizationService.getOrganizationMembers(userId, tenantId);

      res.json({
        success: true,
        data: members || []
      });
    } catch (error) {
      console.error('Error fetching organization members:', error);

      if (error.message.includes('Access denied')) {
        return res.status(403).json({
          success: false,
          message: 'You do not have access to view organization members'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to fetch organization members',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Update user role in organization
   */
  static async updateUserRole(req, res) {
    try {
      const { userId: userIdToUpdate } = req.params;
      const { role } = req.body;
      const tenantId = req.user?.tenantId;
      const adminUserId = req.user?.id;

      // Enhanced parameter validation
      if (!adminUserId || !tenantId) {
        return res.status(401).json({
          success: false,
          message: 'User authentication and organization context required'
        });
      }

      if (!userIdToUpdate || typeof userIdToUpdate !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'User ID is required and must be a valid string'
        });
      }

      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(userIdToUpdate)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid user ID format'
        });
      }

      if (!role || !['ADMIN', 'MEMBER'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Valid role is required (ADMIN or MEMBER)'
        });
      }

      const result = await OrganizationService.updateUserRole(adminUserId, tenantId, userIdToUpdate, role);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      console.error('Error updating user role:', error);

      if (error.message.includes('Only administrators')) {
        return res.status(403).json({
          success: false,
          message: 'Only administrators can update user roles'
        });
      }

      if (error.message.includes('last administrator')) {
        return res.status(400).json({
          success: false,
          message: 'Cannot demote the last administrator'
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to update user role',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Update organization settings (Admin only)
   */
  static async updateOrganizationSettings(req, res) {
    try {
      const { name, description } = req.body;
      const tenantId = req.user?.tenantId;
      const userId = req.user?.id;

      if (!userId || !tenantId) {
        return res.status(401).json({
          success: false,
          message: 'User authentication and organization context required'
        });
      }

      if (!name || typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Organization name is required'
        });
      }

      const result = await OrganizationService.updateOrganizationSettings(tenantId, { name: name.trim(), description });

      res.json({
        success: true,
        message: 'Organization settings updated successfully',
        data: result
      });
    } catch (error) {
      console.error('Error updating organization settings:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update organization settings',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Delete organization (Admin only)
   */
  static async deleteOrganization(req, res) {
    try {
      const tenantId = req.user?.tenantId;
      const userId = req.user?.id;

      if (!userId || !tenantId) {
        return res.status(401).json({
          success: false,
          message: 'User authentication and organization context required'
        });
      }

      await OrganizationService.deleteOrganization(tenantId, userId);

      res.json({
        success: true,
        message: 'Organization deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting organization:', error);

      if (error.message.includes('Cannot delete')) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      res.status(500).json({
        success: false,
        message: 'Failed to delete organization',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get current user's role in organization
   */
  static async getCurrentUserRole(req, res) {
    try {
      const userId = req.user?.id;
      const tenantId = req.user?.tenantId;

      if (!userId || !tenantId) {
        return res.status(401).json({
          success: false,
          message: 'User authentication and organization context required'
        });
      }

      const userRole = await OrganizationService.getUserRole(userId, tenantId);

      res.json({
        success: true,
        data: {
          userId,
          tenantId,
          role: userRole,
          isAdmin: userRole === 'ADMIN'
        }
      });
    } catch (error) {
      console.error('Error getting user role:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user role',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get organization statistics (Admin only)
   */
  static async getOrganizationStats(req, res) {
    try {
      const tenantId = req.user?.tenantId;
      const userId = req.user?.id;

      if (!userId || !tenantId) {
        return res.status(401).json({
          success: false,
          message: 'User authentication and organization context required'
        });
      }

      const stats = await OrganizationService.getOrganizationStats(tenantId);

      res.json({
        success: true,
        data: stats,
        message: 'Organization statistics retrieved successfully'
      });
    } catch (error) {
      console.error('Error getting organization stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get organization statistics',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = OrganizationController;
