const express = require('express');
const TenantController = require('../controllers/tenant.controller');
const {
  authenticate,
  authorize,
  ensureTenantIsolation,
  validateTenantResource
} = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * All tenant routes require authentication and tenant isolation
 */
router.use(authenticate);
router.use(ensureTenantIsolation);

/**
 * Get tenant information and statistics
 * Available to all authenticated users in the tenant
 */
router.get('/info', TenantController.getTenantInfo);

/**
 * Get all users in the tenant
 * Available to all authenticated users in the tenant
 */
router.get('/users', TenantController.getTenantUsers);

/**
 * Invite a user to the tenant
 * Only available to ADMIN users
 */
router.post('/users/invite', authorize(['ADMIN']), TenantController.inviteUser);

/**
 * Update user role
 * Only available to ADMIN users
 */
router.put('/users/:userId/role',
  authorize(['ADMIN']),
  validateTenantResource('user'),
  TenantController.updateUserRole
);

/**
 * Remove user from tenant
 * Only available to ADMIN users
 */
router.delete('/users/:userId',
  authorize(['ADMIN']),
  validateTenantResource('user'),
  TenantController.removeUser
);

/**
 * Upgrade/downgrade tenant plan
 * Only available to ADMIN users
 */
router.put('/plan', authorize(['ADMIN']), TenantController.upgradePlan);

/**
 * Update organization name
 * Only available to ADMIN users
 */
router.put('/organization/name', authorize(['ADMIN']), TenantController.updateOrganizationName);

module.exports = router;
