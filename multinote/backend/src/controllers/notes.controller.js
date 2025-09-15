const NotesService = require('../services/notes.service');

/**
 * Notes controller for handling note requests with tenant isolation
 */
class NotesController {
  /**
   * Create a new note (with plan limit enforcement)
   */
  static async createNote(req, res) {
    try {
      const { title, content } = req.body;
      const userId = req.user.id;
      const tenantId = req.tenantId; // From ensureTenantIsolation middleware

      // Validate input
      if (!title || !content) {
        return res.status(400).json({ message: 'Title and content are required' });
      }

      // Note limit check is handled by enforcePlanLimits middleware
      const note = await NotesService.createNote({ title, content }, userId, tenantId);
      
      return res.status(201).json({
        ...note,
        message: 'Note created successfully'
      });
    } catch (error) {
      console.error('Create note error:', error);
      return res.status(500).json({ message: 'An error occurred while creating note' });
    }
  }

  /**
   * Get all notes for the current tenant only
   */
  static async getNotes(req, res) {
    try {
      const tenantId = req.tenantId;
      const canAccessAll = req.canAccessAll; // Set by authorizeBulkOperations middleware
      const userFilter = req.userFilter; // Set by authorizeBulkOperations for non-admins

      // Get notes with role-based filtering
      let notes;
      if (canAccessAll) {
        // Admin: Get all notes in the organization
        notes = await NotesService.getNotes(tenantId);
      } else {
        // Member: Get only their own notes
        notes = await NotesService.getUserNotes(tenantId, req.user.id);
      }

      return res.status(200).json({
        success: true,
        data: notes,
        total: notes.length,
        userRole: req.user.role,
        canAccessAll
      });
    } catch (error) {
      console.error('Get notes error:', error);
      return res.status(500).json({
        success: false,
        message: 'An error occurred while fetching notes'
      });
    }
  }

  /**
   * Get notes statistics (Admin only)
   */
  static async getNotesStats(req, res) {
    try {
      const tenantId = req.tenantId;

      const stats = await NotesService.getNoteStats(tenantId);

      return res.status(200).json({
        success: true,
        data: stats,
        message: 'Notes statistics retrieved successfully'
      });
    } catch (error) {
      console.error('Get notes stats error:', error);
      return res.status(500).json({
        success: false,
        message: 'An error occurred while fetching notes statistics'
      });
    }
  }

  /**
   * Bulk delete notes (Admin only)
   */
  static async bulkDeleteNotes(req, res) {
    try {
      const tenantId = req.tenantId;
      const { noteIds } = req.body;

      if (!noteIds || !Array.isArray(noteIds) || noteIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Note IDs array is required'
        });
      }

      const result = await NotesService.bulkDeleteNotes(noteIds, tenantId);

      return res.status(200).json({
        success: true,
        data: result,
        message: `Successfully deleted ${result.deletedCount} notes`
      });
    } catch (error) {
      console.error('Bulk delete notes error:', error);
      return res.status(500).json({
        success: false,
        message: 'An error occurred while deleting notes'
      });
    }
  }

  /**
   * Get a specific note (with tenant validation)
   */
  static async getNoteById(req, res) {
    try {
      const { id } = req.params;
      const tenantId = req.tenantId;

      // Resource validation is handled by validateTenantResource middleware
      const note = await NotesService.getNoteById(id, tenantId);
      
      if (!note) {
        return res.status(404).json({ message: 'Note not found' });
      }

      return res.status(200).json(note);
    } catch (error) {
      console.error('Get note error:', error);
      return res.status(500).json({ message: 'An error occurred while fetching note' });
    }
  }

  /**
   * Update a note (with tenant validation)
   */
  static async updateNote(req, res) {
    try {
      const { id } = req.params;
      const { title, content } = req.body;
      const tenantId = req.tenantId;

      // Validate input
      if (!title || !content) {
        return res.status(400).json({ message: 'Title and content are required' });
      }

      // Resource validation is handled by validateTenantResource middleware
      const note = await NotesService.updateNote(id, { title, content }, tenantId);
      
      return res.status(200).json({
        ...note,
        message: 'Note updated successfully'
      });
    } catch (error) {
      console.error('Update note error:', error);
      return res.status(500).json({ message: 'An error occurred while updating note' });
    }
  }

  /**
   * Delete a note (with tenant validation)
   */
  static async deleteNote(req, res) {
    try {
      const { id } = req.params;
      const tenantId = req.tenantId;

      // Resource validation is handled by validateTenantResource middleware
      await NotesService.deleteNote(id, tenantId);
      
      return res.status(200).json({
        message: 'Note deleted successfully'
      });
    } catch (error) {
      console.error('Delete note error:', error);
      return res.status(500).json({ message: 'An error occurred while deleting note' });
    }
  }
}

module.exports = NotesController;