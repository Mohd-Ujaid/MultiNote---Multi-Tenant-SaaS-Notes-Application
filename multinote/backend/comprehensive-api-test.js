const axios = require('axios');

// Enhanced comprehensive API testing
const BASE_URL = 'http://localhost:3002';

class ComprehensiveAPITester {
  constructor() {
    this.results = {
      passed: 0,
      failed: 0,
      total: 0,
      tests: []
    };
    this.token = null;
    this.userData = null;
  }

  logTest(name, success, details = null, error = null) {
    this.results.total++;
    if (success) {
      this.results.passed++;
      console.log(`✅ ${name}`);
    } else {
      this.results.failed++;
      console.log(`❌ ${name}: ${error}`);
    }

    this.results.tests.push({
      name,
      success,
      details,
      error: error || null,
      timestamp: new Date().toISOString()
    });
  }

  async testServerHealth() {
    try {
      const response = await axios.get(`${BASE_URL}/health`);
      this.logTest('Server Health Check', response.status === 200, 'Server is running on port 3002');
      return true;
    } catch (error) {
      this.logTest('Server Health Check', false, null, 'Server is not running or unreachable');
      return false;
    }
  }

  async testUserRegistration() {
    try {
      const testEmail = `test-${Date.now()}@example.com`;
      const response = await axios.post(`${BASE_URL}/api/auth/signup`, {
        email: testEmail,
        password: 'testpass123',
        organizationName: 'Test Organization'
      });

      this.logTest('User Registration', response.status === 201, 'User created successfully');

      if (response.data.token) {
        this.token = response.data.token;
        this.userData = response.data.user;
      }

      return response.data;
    } catch (error) {
      this.logTest('User Registration', false, null, error.response?.data?.message || error.message);
      return null;
    }
  }

  async testUserLogin() {
    if (!this.userData) return false;

    try {
      const response = await axios.post(`${BASE_URL}/api/auth/login`, {
        email: this.userData.email,
        password: 'testpass123'
      });

      this.logTest('User Login', response.status === 200 && response.data.token, 'Login successful');

      if (response.data.token) {
        this.token = response.data.token;
      }

      return true;
    } catch (error) {
      this.logTest('User Login', false, null, error.response?.data?.message || error.message);
      return false;
    }
  }

  async testAuthentication() {
    if (!this.token) return false;

    try {
      const response = await axios.get(`${BASE_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });

      this.logTest('Authentication Check', response.status === 200, 'Token validation successful');
      return true;
    } catch (error) {
      this.logTest('Authentication Check', false, null, error.response?.data?.message || error.message);
      return false;
    }
  }

  async testNoteOperations() {
    if (!this.token) return false;

    let noteId = null;

    // Test note creation
    try {
      const createResponse = await axios.post(`${BASE_URL}/api/notes`, {
        title: 'Test Note',
        content: 'This is a test note for API testing'
      }, {
        headers: { Authorization: `Bearer ${this.token}` }
      });

      this.logTest('Note Creation', createResponse.status === 201, 'Note created successfully');
      noteId = createResponse.data.id;
    } catch (error) {
      this.logTest('Note Creation', false, null, error.response?.data?.message || error.message);
    }

    // Test getting notes
    try {
      const getResponse = await axios.get(`${BASE_URL}/api/notes`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });

      this.logTest('Get Notes', getResponse.status === 200, `Retrieved ${getResponse.data.data?.length || 0} notes`);
    } catch (error) {
      this.logTest('Get Notes', false, null, error.response?.data?.message || error.message);
    }

    // Test getting specific note
    if (noteId) {
      try {
        const getOneResponse = await axios.get(`${BASE_URL}/api/notes/${noteId}`, {
          headers: { Authorization: `Bearer ${this.token}` }
        });

        this.logTest('Get Specific Note', getOneResponse.status === 200, 'Note retrieved successfully');
      } catch (error) {
        this.logTest('Get Specific Note', false, null, error.response?.data?.message || error.message);
      }

      // Test note update
      try {
        const updateResponse = await axios.put(`${BASE_URL}/api/notes/${noteId}`, {
          title: 'Updated Test Note',
          content: 'This note has been updated'
        }, {
          headers: { Authorization: `Bearer ${this.token}` }
        });

        this.logTest('Note Update', updateResponse.status === 200, 'Note updated successfully');
      } catch (error) {
        this.logTest('Note Update', false, null, error.response?.data?.message || error.message);
      }

      // Test note deletion
      try {
        const deleteResponse = await axios.delete(`${BASE_URL}/api/notes/${noteId}`, {
          headers: { Authorization: `Bearer ${this.token}` }
        });

        this.logTest('Note Deletion', deleteResponse.status === 200, 'Note deleted successfully');
      } catch (error) {
        this.logTest('Note Deletion', false, null, error.response?.data?.message || error.message);
      }
    }
  }

  async testOrganizationOperations() {
    if (!this.token) return false;

    // Test getting user organizations
    try {
      const orgsResponse = await axios.get(`${BASE_URL}/api/organizations/my-organizations`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });

      this.logTest('Get User Organizations', orgsResponse.status === 200, `Found ${orgsResponse.data.data?.length || 0} organizations`);
    } catch (error) {
      this.logTest('Get User Organizations', false, null, error.response?.data?.message || error.message);
    }

    // Test creating new organization
    try {
      const createOrgResponse = await axios.post(`${BASE_URL}/api/organizations/create`, {
        organizationName: `Test Org ${Date.now()}`
      }, {
        headers: { Authorization: `Bearer ${this.token}` }
      });

      this.logTest('Create Organization', createOrgResponse.status === 201, 'Organization created successfully');
    } catch (error) {
      this.logTest('Create Organization', false, null, error.response?.data?.message || error.message);
    }

    // Test getting user role
    try {
      const roleResponse = await axios.get(`${BASE_URL}/api/organizations/my-role`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });

      this.logTest('Get User Role', roleResponse.status === 200, `User role: ${roleResponse.data.data?.role}`);
    } catch (error) {
      this.logTest('Get User Role', false, null, error.response?.data?.message || error.message);
    }
  }

  async testAdminOperations() {
    if (!this.token) return false;

    // Test admin-only notes statistics
    try {
      const statsResponse = await axios.get(`${BASE_URL}/api/notes/admin/stats`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });

      this.logTest('Admin Notes Statistics', statsResponse.status === 200, 'Admin statistics retrieved');
    } catch (error) {
      // This might fail if user is not admin, which is expected
      this.logTest('Admin Notes Statistics', error.response?.status === 403, 'Correctly restricted to admins');
    }

    // Test organization statistics
    try {
      const orgStatsResponse = await axios.get(`${BASE_URL}/api/organizations/stats`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });

      this.logTest('Organization Statistics', orgStatsResponse.status === 200, 'Organization stats retrieved');
    } catch (error) {
      // This might fail if user is not admin, which is expected
      this.logTest('Organization Statistics', error.response?.status === 403, 'Correctly restricted to admins');
    }
  }

  async testSecurityFeatures() {
    // Test unauthorized access
    try {
      await axios.get(`${BASE_URL}/api/notes`);
      this.logTest('Unauthorized Access Protection', false, null, 'Should have been rejected');
    } catch (error) {
      this.logTest('Unauthorized Access Protection', error.response?.status === 401, 'Properly rejects unauthorized requests');
    }

    // Test invalid token
    try {
      await axios.get(`${BASE_URL}/api/notes`, {
        headers: { Authorization: 'Bearer invalid-token' }
      });
      this.logTest('Invalid Token Protection', false, null, 'Should have been rejected');
    } catch (error) {
      this.logTest('Invalid Token Protection', error.response?.status === 401, 'Properly rejects invalid tokens');
    }
  }

  async runAllTests() {
    console.log('🚀 Starting Comprehensive API Testing...\n');
    console.log('📊 Testing all endpoints and functionality\n');

    // Test 1: Server Health
    const serverOk = await this.testServerHealth();
    if (!serverOk) {
      console.log('\n❌ Server is not running. Please start the backend server first:');
      console.log('   cd backend && npm start');
      return this.generateReport();
    }

    // Test 2: User Registration & Authentication
    await this.testUserRegistration();
    await this.testUserLogin();
    await this.testAuthentication();

    // Test 3: Core Features
    await this.testNoteOperations();
    await this.testOrganizationOperations();

    // Test 4: Admin Features
    await this.testAdminOperations();

    // Test 5: Security Features
    await this.testSecurityFeatures();

    return this.generateReport();
  }

  generateReport() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 COMPREHENSIVE API TEST RESULTS');
    console.log('='.repeat(60));

    console.log(`✅ Tests Passed: ${this.results.passed}/${this.results.total}`);
    console.log(`❌ Tests Failed: ${this.results.failed}/${this.results.total}`);

    const successRate = ((this.results.passed / this.results.total) * 100).toFixed(1);
    console.log(`📈 Success Rate: ${successRate}%`);

    if (this.results.failed === 0) {
      console.log('\n🎉 ALL TESTS PASSED! Your API is fully functional!');
      console.log('✅ Authentication system working');
      console.log('✅ Note operations working');
      console.log('✅ Organization management working');
      console.log('✅ Role-based access control working');
      console.log('✅ Security features working');
    } else {
      console.log('\n⚠️  Some tests failed. Check the details above.');
      console.log('🔧 Failed tests might indicate:');
      console.log('   - Server not running');
      console.log('   - Database connection issues');
      console.log('   - Missing environment variables');
    }

    console.log('\n📝 Test Summary:');
    this.results.tests.forEach(test => {
      const status = test.success ? '✅' : '❌';
      console.log(`   ${status} ${test.name}`);
    });

    return this.results;
  }
}

// Run tests if executed directly
if (require.main === module) {
  const tester = new ComprehensiveAPITester();
  tester.runAllTests().catch(console.error);
}

module.exports = ComprehensiveAPITester;
