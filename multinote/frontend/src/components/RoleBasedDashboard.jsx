import React, { useState, useEffect } from 'react';
import useAuthStore from '../stores/authStore';
import { organizationAPI, notesAPI } from '../services/api';

const RoleBasedDashboard = () => {
  const { currentUser, isAdmin } = useAuthStore();
  const [notes, setNotes] = useState([]);
  const [stats, setStats] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, [currentUser]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load notes (filtered based on role)
      const notesResponse = await notesAPI.getNotes();
      setNotes(notesResponse.data || []);

      // Admin-only data
      if (isAdmin) {
        try {
          // Load organization statistics
          const statsResponse = await notesAPI.getNotesStats();
          setStats(statsResponse.data);

          // Load organization members
          const membersResponse = await organizationAPI.getMembers();
          setMembers(membersResponse.data || []);
        } catch (adminError) {
          console.warn('Admin data loading failed:', adminError);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = async (noteIds) => {
    if (!isAdmin) {
      alert('Only admins can perform bulk operations');
      return;
    }

    try {
      await notesAPI.bulkDeleteNotes(noteIds);
      loadDashboardData(); // Reload data
      alert('Notes deleted successfully');
    } catch (err) {
      alert('Failed to delete notes: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleRoleUpdate = async (userId, newRole) => {
    if (!isAdmin) {
      alert('Only admins can update user roles');
      return;
    }

    try {
      await organizationAPI.updateUserRole(userId, newRole);
      loadDashboardData(); // Reload data
      alert('User role updated successfully');
    } catch (err) {
      alert('Failed to update role: ' + (err.response?.data?.message || err.message));
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <div className="text-red-800">
          <h3 className="font-medium">Error loading dashboard</h3>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Role Badge */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
            <p className="text-gray-600">Welcome, {currentUser?.email}</p>
          </div>
          <div className="flex items-center space-x-2">
            <span
              className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                isAdmin
                  ? 'bg-purple-100 text-purple-800'
                  : 'bg-blue-100 text-blue-800'
              }`}
            >
              {currentUser?.role || 'MEMBER'}
            </span>
            {isAdmin && (
              <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                Admin Access
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Admin Statistics */}
      {isAdmin && stats && (
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            📊 Organization Statistics (Admin Only)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{stats.totalNotes}</div>
              <div className="text-sm text-blue-800">Total Notes</div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{members.length}</div>
              <div className="text-sm text-green-800">Team Members</div>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {stats.userStats?.length || 0}
              </div>
              <div className="text-sm text-purple-800">Active Contributors</div>
            </div>
          </div>
        </div>
      )}

      {/* Notes Section */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            📝 My Notes {isAdmin && '(Admin: All Organization Notes)'}
          </h3>
          <div className="text-sm text-gray-500">
            {notes.length} note{notes.length !== 1 ? 's' : ''}
          </div>
        </div>

        {notes.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>No notes found</p>
            <p className="text-sm mt-1">
              {isAdmin ? 'No notes have been created in this organization yet.' : 'Start by creating your first note!'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notes.map((note) => (
              <div key={note.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{note.title}</h4>
                    <p className="text-gray-600 text-sm mt-1 line-clamp-2">{note.content}</p>
                    <div className="flex items-center mt-2 text-xs text-gray-500 space-x-4">
                      <span>By: {note.user?.email}</span>
                      <span>Role: {note.user?.role}</span>
                      <span>Created: {new Date(note.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="ml-4 flex items-center space-x-2">
                      <span className="text-xs text-purple-600">Admin Actions</span>
                      <button
                        onClick={() => handleBulkDelete([note.id])}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Admin-Only Team Management */}
      {isAdmin && (
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            👥 Team Management (Admin Only)
          </h3>

          {members.length === 0 ? (
            <p className="text-gray-500">No team members found</p>
          ) : (
            <div className="space-y-3">
              {members.map((member) => (
                <div key={member.id} className="flex justify-between items-center p-3 border border-gray-200 rounded-lg">
                  <div>
                    <div className="font-medium text-gray-900">{member.email}</div>
                    <div className="text-sm text-gray-500">
                      Joined: {new Date(member.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <select
                      value={member.role}
                      onChange={(e) => handleRoleUpdate(member.id, e.target.value)}
                      className="border border-gray-300 rounded px-2 py-1 text-sm"
                    >
                      <option value="MEMBER">Member</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                    <span
                      className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                        member.role === 'ADMIN'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {member.role}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Role Explanation */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-3">🔐 Role-Based Access Control</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <h4 className="font-medium text-blue-600 mb-2">👤 MEMBER Permissions</h4>
            <ul className="space-y-1 text-gray-600">
              <li>• View and edit own notes only</li>
              <li>• Create new notes (within plan limits)</li>
              <li>• Delete own notes only</li>
              <li>• View organization information</li>
              <li>• Switch between organizations</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-purple-600 mb-2">⚡ ADMIN Permissions</h4>
            <ul className="space-y-1 text-gray-600">
              <li>• All member permissions +</li>
              <li>• View and manage all organization notes</li>
              <li>• Invite and remove team members</li>
              <li>• Update user roles</li>
              <li>• View organization statistics</li>
              <li>• Bulk delete operations</li>
              <li>• Organization settings management</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoleBasedDashboard;
