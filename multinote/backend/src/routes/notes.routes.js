const express = require('express');
const NotesController = require('../controllers/notes.controller');
const {
  authenticate,
  ensureTenantIsolation,
  enforcePlanLimits,
  authorizeResourceAccess,
  requireAdmin,
  authorizeBulkOperations
} = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * All notes routes require authentication and tenant isolation
 */
router.use(authenticate);
router.use(ensureTenantIsolation);

/**
 * Create a new note
 * - All authenticated users can create notes
 * - Enforces plan limits for FREE tier users
 */
router.post('/', enforcePlanLimits, NotesController.createNote);

/**
 * Get all notes for the current tenant
 * - Members see only their own notes
 * - Admins see all notes in the organization
 */
router.get('/', authorizeBulkOperations, NotesController.getNotes);

/**
 * Get a specific note by ID
 * - Members can only access their own notes
 * - Admins can access any note in the organization
 */
router.get('/:id', authorizeResourceAccess('note'), NotesController.getNoteById);

/**
 * Update a specific note
 * - Members can only update their own notes
 * - Admins can update any note in the organization
 */
router.put('/:id', authorizeResourceAccess('note'), NotesController.updateNote);

/**
 * Delete a specific note
 * - Members can only delete their own notes
 * - Admins can delete any note in the organization
 */
router.delete('/:id', authorizeResourceAccess('note'), NotesController.deleteNote);

/**
 * Admin-only routes
 */

/**
 * Get notes statistics (Admin only)
 * - Only admins can view organization-wide statistics
 */
router.get('/admin/stats', requireAdmin, NotesController.getNotesStats);

/**
 * Bulk delete notes (Admin only)
 * - Only admins can perform bulk operations
 */
router.delete('/admin/bulk-delete', requireAdmin, NotesController.bulkDeleteNotes);

module.exports = router;