import React, { useState, useEffect } from 'react';
import useAuthStore from '../stores/authStore';
import { tenantAPI, notesAPI } from '../services/api';

const AdminDashboard = () => {
  const { currentUser, isAdmin } = useAuthStore();
  const [tenantInfo, setTenantInfo] = useState(null);
  const [tenantUsers, setTenantUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');
  const [isInviting, setIsInviting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [isEditingOrgName, setIsEditingOrgName] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    fetchDashboardData();
  }, [isAdmin]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [tenantData, usersData] = await Promise.all([
        tenantAPI.getTenantInfo(),
        tenantAPI.getTenantUsers()
      ]);
      setTenantInfo(tenantData);
      setTenantUsers(usersData);
      setNewOrgName(tenantData.name); // Set current org name for editing
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setMessage({ type: 'error', text: 'Failed to load dashboard data' });
    } finally {
      setLoading(false);
    }
  };

  const handleInviteUser = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    try {
      setIsInviting(true);
      const result = await tenantAPI.inviteUser(inviteEmail, inviteRole);
      setMessage({
        type: 'success',
        text: `User invited successfully. Temporary password: ${result.tempPassword}`
      });
      setInviteEmail('');
      setInviteRole('MEMBER');
      await fetchDashboardData(); // Refresh data
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to invite user'
      });
    } finally {
      setIsInviting(false);
    }
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    try {
      await tenantAPI.updateUserRole(userId, newRole);
      setMessage({ type: 'success', text: 'User role updated successfully' });
      await fetchDashboardData();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to update user role'
      });
    }
  };

  const handleRemoveUser = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this user?')) return;

    try {
      await tenantAPI.removeUser(userId);
      setMessage({ type: 'success', text: 'User removed successfully' });
      await fetchDashboardData();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to remove user'
      });
    }
  };

  const handleUpgradePlan = async (newPlan) => {
    try {
      await tenantAPI.upgradePlan(newPlan);
      setMessage({
        type: 'success',
        text: `Plan ${newPlan === 'PRO' ? 'upgraded to PRO' : 'downgraded to FREE'} successfully`
      });
      await fetchDashboardData();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to update plan'
      });
    }
  };

  const handleOrgNameChange = async () => {
    if (!newOrgName.trim()) return;

    try {
      await tenantAPI.updateOrganizationName(newOrgName);
      setMessage({ type: 'success', text: 'Organization name updated successfully' });
      setIsEditingOrgName(false);
      await fetchDashboardData();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error.response?.data?.message || 'Failed to update organization name'
      });
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Access Denied</h3>
                <p className="mt-1 text-sm text-red-700">
                  You must be an administrator to access this page.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <svg className="animate-spin h-10 w-10 text-primary-600 mx-auto" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="mt-2 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="mt-2 text-gray-600">Manage your organization and users</p>
        </div>

        {/* Message Display */}
        {message.text && (
          <div className={`mb-6 p-4 rounded-md ${
            message.type === 'success' 
              ? 'bg-green-50 text-green-700 border border-green-200' 
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {message.text}
            <button
              onClick={() => setMessage({ type: '', text: '' })}
              className="ml-2 font-medium underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Tenant Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Organization</h3>
            <div className="flex items-center">
              {!isEditingOrgName ? (
                <>
                  <p className="text-2xl font-bold text-primary-600 mr-4">{tenantInfo?.name}</p>
                  <button
                    onClick={() => setIsEditingOrgName(true)}
                    className="text-primary-600 hover:text-primary-800 font-medium"
                  >
                    Edit
                  </button>
                </>
              ) : (
                <div className="flex items-center">
                  <input
                    type="text"
                    value={newOrgName}
                    onChange={(e) => setNewOrgName(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500 mr-2"
                    required
                  />
                  <button
                    onClick={handleOrgNameChange}
                    className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setIsEditingOrgName(false)}
                    className="ml-2 text-gray-500 hover:text-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
            <p className="text-sm text-gray-500">Slug: {tenantInfo?.slug}</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Current Plan</h3>
            <div className="flex items-center justify-between">
              <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                tenantInfo?.plan === 'PRO' 
                  ? 'bg-yellow-100 text-yellow-800' 
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {tenantInfo?.plan}
              </span>
              {tenantInfo?.plan === 'FREE' && (
                <button
                  onClick={() => handleUpgradePlan('PRO')}
                  className="bg-primary-600 hover:bg-primary-700 text-white px-3 py-1 rounded text-sm"
                >
                  Upgrade to PRO
                </button>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Usage</h3>
            <div className="space-y-2">
              <div>
                <span className="text-sm text-gray-600">Notes: </span>
                <span className="font-medium">
                  {tenantInfo?.usage?.notes}
                  {tenantInfo?.limits?.notes !== -1 && ` / ${tenantInfo?.limits?.notes}`}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600">Users: </span>
                <span className="font-medium">
                  {tenantInfo?.usage?.users}
                  {tenantInfo?.limits?.users !== -1 && ` / ${tenantInfo?.limits?.users}`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Invite User Form */}
        <div className="bg-white p-6 rounded-lg shadow mb-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Invite New User</h3>
          <form onSubmit={handleInviteUser} className="flex gap-4">
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Enter email address"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              required
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="MEMBER">Member</option>
              <option value="ADMIN">Admin</option>
            </select>
            <button
              type="submit"
              disabled={isInviting}
              className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md disabled:opacity-50"
            >
              {isInviting ? 'Inviting...' : 'Invite User'}
            </button>
          </form>
        </div>

        {/* Users List */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Team Members</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Notes Count
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Joined
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {tenantUsers.map((user) => (
                  <tr key={user.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-8 w-8 rounded-full bg-primary-600 flex items-center justify-center">
                          <span className="text-white font-medium text-sm">
                            {user.email[0].toUpperCase()}
                          </span>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={user.role}
                        onChange={(e) => handleUpdateUserRole(user.id, e.target.value)}
                        disabled={user.id === currentUser.id}
                        className="text-sm border border-gray-300 rounded px-2 py-1 disabled:bg-gray-100"
                      >
                        <option value="MEMBER">Member</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {user._count?.notes || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {user.id !== currentUser.id && (
                        <button
                          onClick={() => handleRemoveUser(user.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
