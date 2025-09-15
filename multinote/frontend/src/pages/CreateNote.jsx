import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { notesAPI, tenantAPI } from '../services/api';
import useAuthStore from '../stores/authStore';
import PlanLimitationBanner from '../components/PlanLimitationBanner';

const CreateNote = () => {
  const { currentUser } = useAuthStore();
  const navigate = useNavigate();
  const [tenantInfo, setTenantInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newNote, setNewNote] = useState({ title: '', content: '', category: '' });
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchTenantInfo();
  }, []);

  const fetchTenantInfo = async () => {
    try {
      setLoading(true);
      const tenantData = await tenantAPI.getTenantInfo();
      setTenantInfo(tenantData);
    } catch (error) {
      console.error('Error fetching tenant info:', error);
      setMessage({ type: 'error', text: 'Failed to load account information' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNote = async (e) => {
    e.preventDefault();
    if (!newNote.title.trim() || !newNote.content.trim()) {
      setMessage({ type: 'error', text: 'Please fill in both title and content' });
      return;
    }

    // Check if user can create more notes
    if (!canCreateNote()) {
      navigate('/upgrade', {
        state: {
          fromLimitation: true,
          limitationMessage: `You've reached the ${tenantInfo.limits.notes}-note limit on the FREE plan. Upgrade to PRO for unlimited notes.`
        }
      });
      return;
    }

    try {
      setIsCreating(true);
      await notesAPI.createNote(newNote);
      setMessage({ type: 'success', text: 'Note created successfully!' });

      // Clear form and redirect after success
      setTimeout(() => {
        navigate('/view-notes');
      }, 1500);
    } catch (error) {
      console.error('Error creating note:', error);
      if (error.response?.status === 403) {
        setMessage({
          type: 'error',
          text: error.response.data.message || 'Note limit reached for FREE plan. Upgrade to PRO to create unlimited notes.'
        });
      } else {
        setMessage({ type: 'error', text: 'Failed to create note' });
      }
    } finally {
      setIsCreating(false);
    }
  };

  const canCreateNote = () => {
    if (!tenantInfo) return true;
    if (tenantInfo.plan === 'PRO') return true;
    return tenantInfo.usage?.notes < tenantInfo.limits?.notes;
  };

  const getRemainingNotes = () => {
    if (!tenantInfo || tenantInfo.plan === 'PRO') return -1;
    return tenantInfo.limits.notes - (tenantInfo.usage?.notes || 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Create New Note</h1>
              <p className="mt-2 text-gray-600">
                Write your thoughts, ideas, and important information
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => navigate('/view-notes')}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg transition-colors"
              >
                View Notes
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg transition-colors"
              >
                Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Plan limitation banner for FREE users */}
        {tenantInfo && tenantInfo.plan === 'FREE' && (
          <div className="mb-6">
            <PlanLimitationBanner
              message={`You're on the FREE plan (${tenantInfo.usage?.notes || 0}/${tenantInfo.limits?.notes || 5} notes used). Upgrade to PRO for unlimited notes.`}
              variant="info"
              showDismiss={true}
            />
          </div>
        )}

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

        {/* Note Creation Form */}
        <div className="bg-white rounded-lg shadow-sm">
          <form onSubmit={handleCreateNote} className="p-6 space-y-6">
            {/* Title Input */}
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                Note Title *
              </label>
              <input
                type="text"
                id="title"
                value={newNote.title}
                onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                placeholder="Enter a descriptive title for your note..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                disabled={isCreating}
                maxLength={100}
              />
              <p className="mt-1 text-sm text-gray-500">{newNote.title.length}/100 characters</p>
            </div>

            {/* Category Input */}
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
                Category (Optional)
              </label>
              <input
                type="text"
                id="category"
                value={newNote.category}
                onChange={(e) => setNewNote({ ...newNote, category: e.target.value })}
                placeholder="e.g., Work, Personal, Ideas, Meeting Notes..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                disabled={isCreating}
                maxLength={50}
              />
            </div>

            {/* Content Textarea */}
            <div>
              <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
                Note Content *
              </label>
              <textarea
                id="content"
                rows={12}
                value={newNote.content}
                onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                placeholder="Start writing your note here... You can include ideas, meeting notes, reminders, or any other important information."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-vertical"
                disabled={isCreating}
              />
              <p className="mt-1 text-sm text-gray-500">{newNote.content.length} characters</p>
            </div>

            {/* Form Actions */}
            <div className="flex justify-between items-center pt-4 border-t border-gray-200">
              <div className="flex items-center space-x-4">
                {tenantInfo && tenantInfo.plan === 'FREE' && (
                  <div className="text-sm text-gray-600">
                    <span className="font-medium">Remaining notes:</span>{' '}
                    <span className={getRemainingNotes() <= 1 ? 'text-red-600 font-medium' : 'text-gray-900'}>
                      {getRemainingNotes() >= 0 ? getRemainingNotes() : 'Unlimited'}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => setNewNote({ title: '', content: '', category: '' })}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  disabled={isCreating}
                >
                  Clear
                </button>
                <button
                  type="submit"
                  disabled={isCreating || !newNote.title.trim() || !newNote.content.trim() || !canCreateNote()}
                  className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                    isCreating || !newNote.title.trim() || !newNote.content.trim() || !canCreateNote()
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {isCreating ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Creating...
                    </span>
                  ) : (
                    'Create Note'
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Writing Tips */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-medium text-blue-900 mb-3">✨ Writing Tips</h3>
          <ul className="space-y-2 text-sm text-blue-800">
            <li>• Use descriptive titles to easily find your notes later</li>
            <li>• Add categories to organize related notes together</li>
            <li>• Break up long content with line breaks for better readability</li>
            <li>• Include dates, names, or keywords for easier searching</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default CreateNote;
