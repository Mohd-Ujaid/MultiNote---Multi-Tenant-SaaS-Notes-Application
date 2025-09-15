const express = require('express');
const OrganizationController = require('../controllers/organization.controller');
const {
  authMiddleware,
  requireAdmin
} = require('../middleware/auth.middleware');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

/**
 * Organization management routes
 * - All authenticated users can create organizations
 * - All users can view their organizations
 * - All users can switch between their organizations
 */
router.post('/create', OrganizationController.createOrganization);
router.get('/my-organizations', OrganizationController.getUserOrganizations);
router.post('/switch', OrganizationController.switchOrganization);

/**
 * Member management routes (Admin only)
 * - Only admins can invite users
 * - Only admins can view organization members
 * - Only admins can remove users
 * - Only admins can update user roles
 */
router.post('/invite', requireAdmin, OrganizationController.inviteUser);
router.get('/members', requireAdmin, OrganizationController.getOrganizationMembers);
router.delete('/members/:userId', requireAdmin, OrganizationController.removeUser);
router.put('/members/:userId/role', requireAdmin, OrganizationController.updateUserRole);

/**
 * Organization settings (Admin only)
 * - Only admins can update organization settings
 * - Only admins can delete organizations
 */
router.put('/settings', requireAdmin, OrganizationController.updateOrganizationSettings);
router.delete('/delete', requireAdmin, OrganizationController.deleteOrganization);

/**
 * Role-specific routes
 */

/**
 * Get current user's role in organization
 * - All authenticated users can check their role
 */
router.get('/my-role', OrganizationController.getCurrentUserRole);

/**
 * Get organization statistics (Admin only)
 * - Only admins can view detailed organization statistics
 */
router.get('/stats', requireAdmin, OrganizationController.getOrganizationStats);

module.exports = router;
