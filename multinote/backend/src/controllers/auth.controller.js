const AuthService = require('../services/auth.service');

/**
 * Authentication controller for handling authentication requests
 */
class AuthController {
  /**
   * Login a user
   */
  static async login(req, res) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
      }

      const result = await AuthService.login(email, password);
      return res.status(200).json(result);
    } catch (error) {
      console.error('Login error:', error);
      
      if (error.message === 'Invalid credentials') {
        return res.status(401).json({ message: 'Invalid email or password' });
      }
      
      return res.status(500).json({ message: 'An error occurred during login' });
    }
  }

  /**
   * Get current user
   */
  static async getCurrentUser(req, res) {
    try {
      const userId = req.user.id;
      const user = await AuthService.getUserById(userId);
      return res.status(200).json({ user });
    } catch (error) {
      console.error('Get current user error:', error);
      
      if (error.message === 'User not found') {
        return res.status(404).json({ message: 'User not found' });
      }
      
      return res.status(500).json({ message: 'An error occurred while getting user' });
    }
  }

  /**
   * Signup a new user with organization
   */
  static async signup(req, res) {
    try {
      const { email, password, organizationName } = req.body;

      if (!email || !password || !organizationName) {
        return res.status(400).json({ message: 'Email, password, and organization name are required' });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'Invalid email format' });
      }

      if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters long' });
      }

      if (organizationName.length < 2) {
        return res.status(400).json({ message: 'Organization name must be at least 2 characters long' });
      }

      const result = await AuthService.signup(email, password, organizationName);
      return res.status(201).json(result);
    } catch (error) {
      console.error('Signup error:', error);

      if (error.code === 'P2002' || error.message === 'User already exists') {
        return res.status(409).json({ message: 'User already exists' });
      }

      return res.status(500).json({
        message: 'An error occurred during signup',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Update user profile
   */
  static async updateProfile(req, res) {
    try {
      const { email } = req.body;
      const userId = req.user.id;

      if (!email) {
        return res.status(400).json({ message: 'Email is required' });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: 'Invalid email format' });
      }

      const result = await AuthService.updateProfile(userId, { email });
      return res.status(200).json(result);
    } catch (error) {
      console.error('Update profile error:', error);

      if (error.code === 'P2002' || error.message === 'Email already exists') {
        return res.status(409).json({ message: 'Email already exists' });
      }

      return res.status(500).json({ message: 'An error occurred while updating profile' });
    }
  }

  /**
   * Change user password
   */
  static async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = req.user.id;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: 'Current password and new password are required' });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters long' });
      }

      await AuthService.changePassword(userId, currentPassword, newPassword);
      return res.status(200).json({ message: 'Password changed successfully' });
    } catch (error) {
      console.error('Change password error:', error);

      if (error.message === 'Current password is incorrect') {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }

      return res.status(500).json({ message: 'An error occurred while changing password' });
    }
  }

  /**
   * Delete user account (soft delete to maintain data integrity)
   */
  static async deleteAccount(req, res) {
    try {
      const userId = req.user.id;
      const tenantId = req.user.tenantId;

      // Check if user is the last admin in the tenant
      const result = await AuthService.deleteAccount(userId, tenantId);
      return res.status(200).json(result);
    } catch (error) {
      console.error('Delete account error:', error);

      if (error.message === 'Cannot delete the last administrator') {
        return res.status(400).json({ message: 'Cannot delete the last administrator. Please assign another admin first.' });
      }

      return res.status(500).json({ message: 'An error occurred while deleting account' });
    }
  }
}

module.exports = AuthController;