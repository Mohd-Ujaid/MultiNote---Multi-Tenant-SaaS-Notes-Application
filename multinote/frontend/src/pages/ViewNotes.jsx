import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { notesAPI, tenantAPI } from '../services/api';
import useAuthStore from '../stores/authStore';
import PlanLimitationBanner from '../components/PlanLimitationBanner';

const ViewNotes = () => {
  const { currentUser } = useAuthStore();
  const navigate = useNavigate();
  const [notes, setNotes] = useState([]);
  const [tenantInfo, setTenantInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingNote, setEditingNote] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [notesData, tenantData] = await Promise.all([
        notesAPI.getNotes(),
        tenantAPI.getTenantInfo()
      ]);
      setNotes(notesData);
      setTenantInfo(tenantData);

      // Clear any previous error messages on successful load
      if (message.type === 'error') {
        setMessage({ type: '', text: '' });
      }
    } catch (error) {
      console.error('Error fetching data:', error);

      // Handle different types of errors
      if (error.response?.status === 401) {
        setMessage({ type: 'error', text: 'Session expired. Please log in again.' });
        // Could trigger logout here if needed
      } else if (error.response?.status === 403) {
        setMessage({ type: 'error', text: 'Access denied. Contact your organization admin.' });
      } else if (error.response?.status === 429) {
        setMessage({ type: 'error', text: 'Too many requests. Please wait a moment and try again.' });
      } else if (error.code === 'NETWORK_ERROR') {
        setMessage({ type: 'error', text: 'Network error. Please check your internet connection.' });
      } else {
        setMessage({ type: 'error', text: 'Failed to load notes. Please refresh the page.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateNote = async (id, updatedNote) => {
    try {
      await notesAPI.updateNote(id, updatedNote);
      setMessage({ type: 'success', text: 'Note updated successfully!' });
      setEditingNote(null);

      // Update the notes array locally for immediate UI feedback
      setNotes(prevNotes =>
        prevNotes.map(note =>
          note.id === id
            ? { ...note, ...updatedNote, updatedAt: new Date().toISOString() }
            : note
        )
      );

      // Optionally refresh data to ensure consistency
      setTimeout(() => fetchData(), 1000);
    } catch (error) {
      console.error('Error updating note:', error);

      if (error.response?.status === 404) {
        setMessage({ type: 'error', text: 'Note not found. It may have been deleted.' });
        await fetchData(); // Refresh to sync state
      } else if (error.response?.status === 403) {
        setMessage({ type: 'error', text: 'Permission denied. You cannot edit this note.' });
      } else {
        setMessage({ type: 'error', text: 'Failed to update note. Please try again.' });
      }
      setEditingNote(null);
    }
  };

  const handleDeleteNote = async (id) => {
    const noteToDelete = notes.find(note => note.id === id);
    if (!window.confirm(`Are you sure you want to delete "${noteToDelete?.title}"? This action cannot be undone.`)) return;

    try {
      await notesAPI.deleteNote(id);
      setMessage({ type: 'success', text: 'Note deleted successfully!' });

      // Remove note from local state immediately
      setNotes(prevNotes => prevNotes.filter(note => note.id !== id));

      // Update tenant info to reflect new note count
      if (tenantInfo) {
        setTenantInfo(prev => ({
          ...prev,
          usage: {
            ...prev.usage,
            notes: Math.max(0, (prev.usage?.notes || 0) - 1)
          }
        }));
      }
    } catch (error) {
      console.error('Error deleting note:', error);

      if (error.response?.status === 404) {
        setMessage({ type: 'error', text: 'Note not found. It may have already been deleted.' });
        await fetchData(); // Refresh to sync state
      } else if (error.response?.status === 403) {
        setMessage({ type: 'error', text: 'Permission denied. You cannot delete this note.' });
      } else {
        setMessage({ type: 'error', text: 'Failed to delete note. Please try again.' });
      }
    }
  };

  // Enhanced function to get unique categories with count
  const getCategories = () => {
    const categoryCount = {};
    notes.forEach(note => {
      if (note.category && note.category.trim()) {
        categoryCount[note.category] = (categoryCount[note.category] || 0) + 1;
      }
    });

    return Object.entries(categoryCount)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([category, count]) => ({ category, count }));
  };

  // Enhanced filter and sort function with better performance
  const getFilteredNotes = () => {
    let filtered = notes;

    // Apply search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(note =>
        note.title.toLowerCase().includes(searchLower) ||
        note.content.toLowerCase().includes(searchLower) ||
        (note.category && note.category.toLowerCase().includes(searchLower))
      );
    }

    // Apply category filter
    if (selectedCategory) {
      filtered = filtered.filter(note => note.category === selectedCategory);
    }

    // Apply sorting
    switch (sortBy) {
      case 'newest':
        return filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      case 'oldest':
        return filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      case 'title':
        return filtered.sort((a, b) => a.title.localeCompare(b.title));
      case 'updated':
        return filtered.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      case 'category':
        return filtered.sort((a, b) => {
          const catA = a.category || 'Uncategorized';
          const catB = b.category || 'Uncategorized';
          return catA.localeCompare(catB);
        });
      default:
        return filtered;
    }
  };

  // Enhanced date formatting with relative time
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)} hours ago`;
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
  };

  const truncateContent = (content, maxLength = 150) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  // Function to get plan status info
  const getPlanStatusInfo = () => {
    if (!tenantInfo) return null;

    const isFreePlan = tenantInfo.plan === 'FREE';
    const noteCount = tenantInfo.usage?.notes || 0;
    const noteLimit = tenantInfo.limits?.notes || 5;
    const remaining = isFreePlan ? Math.max(0, noteLimit - noteCount) : -1;

    return {
      isFreePlan,
      noteCount,
      noteLimit,
      remaining,
      isNearLimit: isFreePlan && remaining <= 1,
      isAtLimit: isFreePlan && remaining === 0
    };
  };

  // Auto-dismiss success messages
  useEffect(() => {
    if (message.type === 'success') {
      const timer = setTimeout(() => {
        setMessage({ type: '', text: '' });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your notes...</p>
        </div>
      </div>
    );
  }

  const filteredNotes = getFilteredNotes();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Plan limitation banner for FREE users */}
        {tenantInfo && tenantInfo.plan === 'FREE' && (
          <div className="mb-6">
            <PlanLimitationBanner
              message={`You're on the FREE plan (${tenantInfo.usage?.notes || 0}/${tenantInfo.limits?.notes || 5} notes used). Upgrade to PRO for unlimited notes and advanced features.`}
              variant="info"
              showDismiss={true}
            />
          </div>
        )}

        {/* Page Title */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Notes</h1>
              <p className="mt-2 text-gray-600">
                {notes.length} {notes.length === 1 ? 'note' : 'notes'} total
                {tenantInfo && tenantInfo.plan === 'FREE' && (
                  <span className="ml-2 text-sm">
                    • {tenantInfo.usage?.notes || 0}/{tenantInfo.limits?.notes || 5} used
                  </span>
                )}
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => navigate('/create-note')}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                </svg>
                Create Note
              </button>
            </div>
          </div>
        </div>

        {/* Messages */}
        {message.text && (
          <div className={`mb-6 p-4 rounded-lg ${
            message.type === 'error' 
              ? 'bg-red-50 text-red-700 border border-red-200' 
              : 'bg-green-50 text-green-700 border border-green-200'
          }`}>
            {message.text}
          </div>
        )}

        {/* Search and Filter Controls */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Search Notes</label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by title or content..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">All Categories</option>
                {getCategories().map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            {/* Sort */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="title">Title A-Z</option>
                <option value="updated">Recently Updated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Notes Grid */}
        {filteredNotes.length === 0 ? (
          <div className="text-center py-12">
            <div className="bg-white rounded-lg shadow-sm p-8">
              <svg className="mx-auto h-16 w-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                {searchTerm || selectedCategory ? 'No notes found' : 'No notes yet'}
              </h3>
              <p className="mt-2 text-gray-600">
                {searchTerm || selectedCategory
                  ? 'Try adjusting your search or filter criteria.'
                  : 'Create your first note to get started!'
                }
              </p>
              {!searchTerm && !selectedCategory && (
                <button
                  onClick={() => navigate('/create-note')}
                  className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
                >
                  Create Your First Note
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredNotes.map((note) => (
              <div key={note.id} className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow">
                {editingNote?.id === note.id ? (
                  /* Edit Mode */
                  <div className="p-6">
                    <input
                      type="text"
                      value={editingNote.title}
                      onChange={(e) => setEditingNote({ ...editingNote, title: e.target.value })}
                      className="w-full text-lg font-semibold border-none p-0 mb-3 focus:ring-2 focus:ring-blue-500 rounded"
                      placeholder="Note title"
                    />
                    <input
                      type="text"
                      value={editingNote.category || ''}
                      onChange={(e) => setEditingNote({ ...editingNote, category: e.target.value })}
                      className="w-full text-sm text-gray-600 border border-gray-300 rounded px-2 py-1 mb-3"
                      placeholder="Category (optional)"
                    />
                    <textarea
                      value={editingNote.content}
                      onChange={(e) => setEditingNote({ ...editingNote, content: e.target.value })}
                      rows={6}
                      className="w-full text-gray-700 border border-gray-300 rounded p-2 mb-4 resize-none"
                      placeholder="Note content"
                    />
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={() => setEditingNote(null)}
                        className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleUpdateNote(note.id, editingNote)}
                        className="px-4 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  /* View Mode */
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-3">
                      <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">{note.title}</h3>
                      <div className="flex space-x-1 ml-2">
                        <button
                          onClick={() => setEditingNote(note)}
                          className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                          title="Edit note"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => handleDeleteNote(note.id)}
                          className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                          title="Delete note"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {note.category && (
                      <span className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full mb-3">
                        {note.category}
                      </span>
                    )}

                    <p className="text-gray-700 text-sm mb-4 whitespace-pre-wrap">
                      {truncateContent(note.content)}
                    </p>

                    <div className="text-xs text-gray-500 space-y-1">
                      <p>Created: {formatDate(note.createdAt)}</p>
                      {note.updatedAt !== note.createdAt && (
                        <p>Updated: {formatDate(note.updatedAt)}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ViewNotes;
