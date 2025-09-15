const DbService = require('./db.service');

/**
 * Notes service with enhanced tenant isolation and statistics
 */
class NotesService {
  /**
   * Create a new note with tenant isolation
   */
  static async createNote(noteData, userId, tenantId) {
    const prisma = DbService.getClient();
    
    // Note limit validation is handled by middleware
    const note = await prisma.note.create({
      data: {
        title: noteData.title,
        content: noteData.content,
        userId,
        tenantId
      },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    // Get user's role in the current tenant
    const userOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId
        }
      }
    });

    return {
      ...note,
      user: {
        ...note.user,
        role: userOrg?.role || 'MEMBER'
      }
    };
  }

  /**
   * Get all notes for a specific tenant only
   */
  static async getNotes(tenantId) {
    const prisma = DbService.getClient();
    
    const notes = await prisma.note.findMany({
      where: { tenantId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    // Enhance notes with user roles
    return await Promise.all(notes.map(async (note) => {
      const userOrg = await prisma.userOrganization.findUnique({
        where: {
          userId_tenantId: {
            userId: note.userId,
            tenantId
          }
        }
      });

      return {
        ...note,
        user: {
          ...note.user,
          role: userOrg?.role || 'MEMBER'
        }
      };
    }));
  }

  /**
   * Get a specific note with tenant validation
   */
  static async getNoteById(noteId, tenantId) {
    const prisma = DbService.getClient();
    
    const note = await prisma.note.findFirst({
      where: {
        id: noteId,
        tenantId // Ensures tenant isolation
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    if (!note) return null;

    // Get user's role in the current tenant
    const userOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId: note.userId,
          tenantId
        }
      }
    });

    return {
      ...note,
      user: {
        ...note.user,
        role: userOrg?.role || 'MEMBER'
      }
    };
  }

  /**
   * Update a note with tenant validation
   */
  static async updateNote(noteId, noteData, tenantId) {
    const prisma = DbService.getClient();
    
    // First verify the note belongs to the tenant
    const existingNote = await prisma.note.findFirst({
      where: {
        id: noteId,
        tenantId
      }
    });

    if (!existingNote) {
      throw new Error('Note not found or access denied');
    }

    const note = await prisma.note.update({
      where: { id: noteId },
      data: {
        title: noteData.title,
        content: noteData.content,
        updatedAt: new Date()
      },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    return note;
  }

  /**
   * Delete a note with tenant validation
   */
  static async deleteNote(noteId, tenantId) {
    const prisma = DbService.getClient();
    
    // First verify the note belongs to the tenant
    const existingNote = await prisma.note.findFirst({
      where: {
        id: noteId,
        tenantId
      }
    });

    if (!existingNote) {
      throw new Error('Note not found or access denied');
    }

    await prisma.note.delete({
      where: { id: noteId }
    });

    return { message: 'Note deleted successfully' };
  }

  /**
   * Get note statistics for a tenant
   */
  static async getNoteStats(tenantId) {
    const prisma = DbService.getClient();
    
    const stats = await prisma.note.groupBy({
      by: ['userId'],
      where: { tenantId },
      _count: {
        id: true
      }
    });

    const totalNotes = await prisma.note.count({
      where: { tenantId }
    });

    return {
      totalNotes,
      userStats: stats
    };
  }

  /**
   * Get notes for a specific user in a tenant (for members)
   */
  static async getUserNotes(tenantId, userId) {
    const prisma = DbService.getClient();

    const notes = await prisma.note.findMany({
      where: {
        tenantId,
        userId // Only get notes created by this user
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    // Add role information for the user
    const userOrg = await prisma.userOrganization.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId
        }
      }
    });

    return notes.map(note => ({
      ...note,
      user: {
        ...note.user,
        role: userOrg?.role || 'MEMBER'
      }
    }));
  }

  /**
   * Bulk delete notes (Admin only)
   */
  static async bulkDeleteNotes(noteIds, tenantId) {
    const prisma = DbService.getClient();

    // Verify all notes belong to the tenant
    const notes = await prisma.note.findMany({
      where: {
        id: { in: noteIds },
        tenantId
      }
    });

    if (notes.length !== noteIds.length) {
      throw new Error('Some notes not found or access denied');
    }

    // Delete the notes
    const result = await prisma.note.deleteMany({
      where: {
        id: { in: noteIds },
        tenantId
      }
    });

    return {
      deletedCount: result.count,
      requestedCount: noteIds.length,
      message: `Successfully deleted ${result.count} notes`
    };
  }
}

module.exports = NotesService;