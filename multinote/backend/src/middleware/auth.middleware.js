const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const DbService = require('../services/db.service');

const prisma = new PrismaClient();

/**
 * Authentication middleware to validate JWT tokens and add user context to requests
 */
const authMiddleware = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access token required. Please provide a valid Authorization header.'
      });
    }

    // Extract token from "Bearer <token>"
    const token = authHeader.substring(7);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token format'
      });
    }

    // Verify JWT token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Validate that decoded token has required fields
      if (!decoded || !decoded.userId) {
        return res.status(401).json({
          success: false,
          message: 'Invalid token structure. Please log in again.'
        });
      }
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token has expired. Please log in again.'
        });
      } else if (jwtError.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token. Please log in again.'
        });
      } else {
        return res.status(401).json({
          success: false,
          message: 'Token verification failed'
        });
      }
    }

    // Validate userId format (should be UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(decoded.userId)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid user ID format. Please log in again.'
      });
    }

    // Get user from database with current tenant info
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        tenant: true,
        userOrganizations: {
          include: {
            tenant: true
          }
        }
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found. Please log in again.'
      });
    }

    // Get user's role in current organization (prioritize organization-specific role)
    let userRole = user.role; // Start with direct user role as fallback
    if (user.tenantId) {
      const userOrg = await prisma.userOrganization.findUnique({
        where: {
          userId_tenantId: {
            userId: user.id,
            tenantId: user.tenantId
          }
        }
      });
      // Use organization-specific role if available, otherwise fall back to user's direct role
      userRole = userOrg?.role || user.role;
    }

    // Add user context to request object
    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      tenantId: user.tenantId,
      tenant: user.tenant,
      role: userRole, // This now uses the prioritized role logic
      directRole: user.role, // Also include the direct role for reference
      organizations: user.userOrganizations
    };

    // Continue to next middleware/route handler
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication service error'
    });
  }
};

/**
 * Middleware to authorize requests based on user role
 * @param {String[]} roles - Array of allowed roles
 */
const authorize = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'Forbidden: Insufficient permissions',
        required: roles,
        current: req.user.role
      });
    }

    next();
  };
};

/**
 * Role-based resource access control
 * Allows users to access their own resources, admins can access all
 */
const authorizeResourceAccess = (resourceType = 'note') => {
  return async (req, res, next) => {
    try {
      const prisma = DbService.getClient();
      const resourceId = req.params.id;
      const userId = req.user.id;
      const userRole = req.user.role;
      const tenantId = req.tenantId;

      if (!resourceId || !tenantId) {
        return res.status(400).json({ message: 'Invalid request parameters' });
      }

      let resource;
      switch (resourceType) {
        case 'note':
          resource = await prisma.note.findUnique({
            where: { id: resourceId }
          });
          break;
        case 'user':
          resource = await prisma.user.findUnique({
            where: { id: resourceId }
          });
          break;
        default:
          return res.status(400).json({ message: 'Invalid resource type' });
      }

      if (!resource) {
        return res.status(404).json({ message: `${resourceType} not found` });
      }

      // Check tenant isolation
      if (resource.tenantId !== tenantId) {
        return res.status(403).json({ message: 'Access denied: Resource belongs to different organization' });
      }

      // Role-based access control
      const isAdmin = userRole === 'ADMIN';
      const isOwner = resource.userId === userId;

      // Admins can access all resources, members can only access their own
      if (!isAdmin && !isOwner) {
        return res.status(403).json({ 
          message: 'Access denied: You can only access your own resources or need admin privileges',
          resourceOwner: resource.userId,
          currentUser: userId,
          userRole: userRole
        });
      }

      req.resource = resource;
      req.isAdmin = isAdmin;
      req.isOwner = isOwner;
      next();
    } catch (error) {
      console.error('Resource access authorization error:', error);
      return res.status(500).json({ message: 'Internal server error' });
    }
  };
};

/**
 * Admin-only resource management
 * For operations that only admins should perform
 */
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  if (req.user.role !== 'ADMIN') {
    return res.status(403).json({ 
      message: 'Admin privileges required for this operation',
      currentRole: req.user.role
    });
  }

  next();
};

/**
 * Check if user can perform bulk operations
 * Members can only perform operations on their own resources
 */
const authorizeBulkOperations = (req, res, next) => {
  const isAdmin = req.user.role === 'ADMIN';
  
  // If not admin, add user filter to query
  if (!isAdmin) {
    req.userFilter = { userId: req.user.id };
  }
  
  req.canAccessAll = isAdmin;
  next();
};

/**
 * Middleware to ensure tenant isolation
 * Validates that the user can only access resources within their tenant
 */
const ensureTenantIsolation = async (req, res, next) => {
  try {
    const prisma = DbService.getClient();

    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // User info is already loaded in authMiddleware, use it
    req.tenantId = req.user.tenantId;
    req.tenant = req.user.tenant;
    req.userRole = req.user.role; // This comes from authMiddleware

    next();
  } catch (error) {
    console.error('Tenant isolation error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Middleware to validate resource belongs to tenant
 * For routes with resource IDs (notes, users, etc.)
 */
const validateTenantResource = (resourceType) => {
  return async (req, res, next) => {
    try {
      const prisma = DbService.getClient();
      const resourceId = req.params.id;
      const tenantId = req.tenantId;

      if (!resourceId || !tenantId) {
        return res.status(400).json({ message: 'Invalid request' });
      }

      let resource;
      switch (resourceType) {
        case 'note':
          resource = await prisma.note.findUnique({
            where: { id: resourceId }
          });
          break;
        case 'user':
          resource = await prisma.user.findUnique({
            where: { id: resourceId }
          });
          break;
        default:
          return res.status(400).json({ message: 'Invalid resource type' });
      }

      if (!resource) {
        return res.status(404).json({ message: `${resourceType} not found` });
      }

      if (resource.tenantId !== tenantId) {
        return res.status(403).json({ message: 'Access denied: Resource belongs to different tenant' });
      }

      req.resource = resource;
      next();
    } catch (error) {
      console.error('Tenant resource validation error:', error);
      return res.status(500).json({ message: 'Internal server error' });
    }
  };
};

/**
 * Middleware to enforce plan limits (specifically for FREE plan note creation)
 */
const enforcePlanLimits = async (req, res, next) => {
  try {
    const prisma = DbService.getClient();
    const tenantId = req.tenantId;
    const tenant = req.tenant;

    // Only enforce limits for FREE plan
    if (tenant.plan !== 'FREE') {
      return next();
    }

    // Count existing notes for this tenant
    const noteCount = await prisma.note.count({
      where: { tenantId }
    });

    // Free plan limit: 5 notes
    const FREE_PLAN_NOTE_LIMIT = 5;

    if (noteCount >= FREE_PLAN_NOTE_LIMIT) {
      return res.status(403).json({
        message: 'Note limit reached for FREE plan. Upgrade to PRO to create unlimited notes.',
        currentCount: noteCount,
        limit: FREE_PLAN_NOTE_LIMIT,
        plan: tenant.plan
      });
    }

    next();
  } catch (error) {
    console.error('Plan limits enforcement error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  authMiddleware,
  authenticate: authMiddleware, // alias for consistency
  authorize,
  ensureTenantIsolation,
  validateTenantResource,
  enforcePlanLimits,
  authorizeResourceAccess,
  requireAdmin,
  authorizeBulkOperations
};
