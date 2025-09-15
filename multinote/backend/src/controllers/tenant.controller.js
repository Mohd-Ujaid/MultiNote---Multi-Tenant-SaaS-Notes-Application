const TenantService = require('../services/tenant.service');

/**
 * Tenant controller for handling tenant-related operations
 */
class TenantController {
  /**
   * Get tenant information and statistics
   */
  static async getTenantInfo(req, res) {
    try {
      const tenantId = req.tenantId;
      const tenantInfo = await TenantService.getTenantInfo(tenantId);

      return res.status(200).json(tenantInfo);
    } catch (error) {
      console.error('Get tenant info error:', error);
      return res.status(500).json({ message: 'An error occurred while fetching tenant information' });
    }
  }

  /**
   * Invite a user to the tenant (ADMIN only)
   */
  static async inviteUser(req, res) {
    try {
      const { email, role = 'MEMBER' } = req.body;
      const tenantId = req.tenantId;
      const inviterRole = req.userRole;

      // Validate input
      if (!email) {
        return res.status(400).json({ message: 'Email is required' });
      }

      // Role-based restriction: Only ADMIN can invite users
      if (inviterRole !== 'ADMIN') {
        return res.status(403).json({
          message: 'Forbidden: Only administrators can invite users'
        });
      }

      // Validate role
      if (!['ADMIN', 'MEMBER'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role specified' });
      }

      const result = await TenantService.inviteUser(email, role, tenantId);

      return res.status(201).json({
        ...result,
        message: 'User invited successfully'
      });
    } catch (error) {
      console.error('Invite user error:', error);

      if (error.message === 'User already exists in this tenant') {
        return res.status(409).json({ message: 'User already exists in this tenant' });
      }

      if (error.message === 'User already exists with different tenant') {
        return res.status(409).json({ message: 'User already exists with a different organization' });
      }

      return res.status(500).json({ message: 'An error occurred while inviting user' });
    }
  }

  /**
   * Get all users in the tenant
   */
  static async getTenantUsers(req, res) {
    try {
      const tenantId = req.tenantId;
      const users = await TenantService.getTenantUsers(tenantId);

      return res.status(200).json(users);
    } catch (error) {
      console.error('Get tenant users error:', error);
      return res.status(500).json({ message: 'An error occurred while fetching users' });
    }
  }

  /**
   * Update user role (ADMIN only)
   */
  static async updateUserRole(req, res) {
    try {
      const { userId } = req.params;
      const { role } = req.body;
      const tenantId = req.tenantId;
      const currentUserRole = req.userRole;
      const currentUserId = req.user.id;

      // Role-based restriction: Only ADMIN can update roles
      if (currentUserRole !== 'ADMIN') {
        return res.status(403).json({
          message: 'Forbidden: Only administrators can update user roles'
        });
      }

      // Validate role
      if (!['ADMIN', 'MEMBER'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role specified' });
      }

      // Prevent self-demotion to avoid lockout
      if (userId === currentUserId && role === 'MEMBER') {
        return res.status(400).json({
          message: 'Cannot demote yourself from administrator role'
        });
      }

      const result = await TenantService.updateUserRole(userId, role, tenantId);

      return res.status(200).json({
        ...result,
        message: 'User role updated successfully'
      });
    } catch (error) {
      console.error('Update user role error:', error);

      if (error.message === 'User not found in tenant') {
        return res.status(404).json({ message: 'User not found in this organization' });
      }

      return res.status(500).json({ message: 'An error occurred while updating user role' });
    }
  }

  /**
   * Remove user from tenant (ADMIN only)
   */
  static async removeUser(req, res) {
    try {
      const { userId } = req.params;
      const tenantId = req.tenantId;
      const currentUserRole = req.userRole;
      const currentUserId = req.user.id;

      // Role-based restriction: Only ADMIN can remove users
      if (currentUserRole !== 'ADMIN') {
        return res.status(403).json({
          message: 'Forbidden: Only administrators can remove users'
        });
      }

      // Prevent self-removal
      if (userId === currentUserId) {
        return res.status(400).json({
          message: 'Cannot remove yourself from the organization'
        });
      }

      await TenantService.removeUser(userId, tenantId);

      return res.status(200).json({
        message: 'User removed successfully'
      });
    } catch (error) {
      console.error('Remove user error:', error);

      if (error.message === 'User not found in tenant') {
        return res.status(404).json({ message: 'User not found in this organization' });
      }

      return res.status(500).json({ message: 'An error occurred while removing user' });
    }
  }

  /**
   * Upgrade tenant plan (ADMIN only)
   */
  static async upgradePlan(req, res) {
    try {
      const { plan } = req.body;
      const tenantId = req.tenantId;
      const currentUserRole = req.userRole;

      // Role-based restriction: Only ADMIN can upgrade plans
      if (currentUserRole !== 'ADMIN') {
        return res.status(403).json({
          message: 'Forbidden: Only administrators can upgrade plans'
        });
      }

      // Validate plan
      if (!['FREE', 'PRO'].includes(plan)) {
        return res.status(400).json({ message: 'Invalid plan specified' });
      }

      const result = await TenantService.upgradePlan(tenantId, plan);

      return res.status(200).json({
        ...result,
        message: `Plan ${plan === 'PRO' ? 'upgraded to PRO' : 'downgraded to FREE'} successfully`
      });
    } catch (error) {
      console.error('Upgrade plan error:', error);
      return res.status(500).json({ message: 'An error occurred while updating plan' });
    }
  }

  /**
   * Update organization name (ADMIN only)
   */
  static async updateOrganizationName(req, res) {
    try {
      const { name } = req.body;
      const tenantId = req.tenantId;
      const currentUserRole = req.userRole;

      // Role-based restriction: Only ADMIN can update organization name
      if (currentUserRole !== 'ADMIN') {
        return res.status(403).json({
          message: 'Forbidden: Only administrators can update organization name'
        });
      }

      // Validate input
      if (!name || name.length < 2) {
        return res.status(400).json({ message: 'Organization name must be at least 2 characters long' });
      }

      const result = await TenantService.updateOrganizationName(tenantId, name);

      return res.status(200).json({
        ...result,
        message: 'Organization name updated successfully'
      });
    } catch (error) {
      console.error('Update organization name error:', error);
      return res.status(500).json({ message: 'An error occurred while updating organization name' });
    }
  }
}

module.exports = TenantController;
