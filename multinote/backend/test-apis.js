const axios = require('axios');

// Test configuration
const BASE_URL = 'http://localhost:3002';
const TEST_EMAIL = 'test@example.com';
const TEST_PASSWORD = 'testpassword123';
const TEST_ORG_NAME = 'Test Organization';

// Test results
let results = {
  passed: 0,
  failed: 0,
  tests: []
};

// Helper function to log test results
function logTest(name, success, error = null) {
  if (success) {
    results.passed++;
    console.log(`✅ ${name}`);
  } else {
    results.failed++;
    console.log(`❌ ${name}: ${error}`);
  }
  results.tests.push({ name, success, error });
}

// Test functions
async function testHealthCheck() {
  try {
    const response = await axios.get(`${BASE_URL}/health`);
    logTest('Health Check', response.status === 200);
    return true;
  } catch (error) {
    logTest('Health Check', false, error.message);
    return false;
  }
}

async function testSignup() {
  try {
    const response = await axios.post(`${BASE_URL}/api/auth/signup`, {
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
      organizationName: TEST_ORG_NAME
    });
    logTest('User Signup', response.status === 201);
    return response.data;
  } catch (error) {
    logTest('User Signup', false, error.response?.data?.message || error.message);
    return null;
  }
}

async function testLogin() {
  try {
    const response = await axios.post(`${BASE_URL}/api/auth/login`, {
      email: TEST_EMAIL,
      password: TEST_PASSWORD
    });
    logTest('User Login', response.status === 200 && response.data.token);
    return response.data.token;
  } catch (error) {
    logTest('User Login', false, error.response?.data?.message || error.message);
    return null;
  }
}

async function testGetCurrentUser(token) {
  try {
    const response = await axios.get(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    logTest('Get Current User', response.status === 200);
    return response.data;
  } catch (error) {
    logTest('Get Current User', false, error.response?.data?.message || error.message);
    return null;
  }
}

async function testCreateNote(token) {
  try {
    const response = await axios.post(`${BASE_URL}/api/notes`, {
      title: 'Test Note',
      content: 'This is a test note content'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    logTest('Create Note', response.status === 201);
    return response.data;
  } catch (error) {
    logTest('Create Note', false, error.response?.data?.message || error.message);
    return null;
  }
}

async function testGetNotes(token) {
  try {
    const response = await axios.get(`${BASE_URL}/api/notes`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    logTest('Get Notes', response.status === 200);
    return response.data;
  } catch (error) {
    logTest('Get Notes', false, error.response?.data?.message || error.message);
    return null;
  }
}

async function testGetUserOrganizations(token) {
  try {
    const response = await axios.get(`${BASE_URL}/api/organizations/my-organizations`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    logTest('Get User Organizations', response.status === 200);
    return response.data;
  } catch (error) {
    logTest('Get User Organizations', false, error.response?.data?.message || error.message);
    return null;
  }
}

async function testUnauthorizedAccess() {
  try {
    const response = await axios.get(`${BASE_URL}/api/notes`);
    logTest('Unauthorized Access Protection', false, 'Should have been rejected');
  } catch (error) {
    logTest('Unauthorized Access Protection', error.response?.status === 401, null);
  }
}

// Main test runner
async function runTests() {
  console.log('🚀 Starting API Tests...\n');

  // Test 1: Health Check
  const healthOk = await testHealthCheck();
  if (!healthOk) {
    console.log('\n❌ Server is not running. Please start the backend server first.');
    return;
  }

  // Test 2: User Signup
  const signupResult = await testSignup();

  // Test 3: User Login
  const token = await testLogin();
  if (!token) {
    console.log('\n❌ Cannot proceed with authenticated tests without token.');
    return;
  }

  // Test 4: Get Current User
  await testGetCurrentUser(token);

  // Test 5: Create Note
  const note = await testCreateNote(token);

  // Test 6: Get Notes
  await testGetNotes(token);

  // Test 7: Get User Organizations
  await testGetUserOrganizations(token);

  // Test 8: Test Unauthorized Access
  await testUnauthorizedAccess();

  // Summary
  console.log('\n📊 Test Results Summary:');
  console.log(`✅ Passed: ${results.passed}`);
  console.log(`❌ Failed: ${results.failed}`);
  console.log(`📈 Success Rate: ${((results.passed / (results.passed + results.failed)) * 100).toFixed(1)}%`);

  if (results.failed === 0) {
    console.log('\n🎉 All tests passed! Your API is working correctly.');
  } else {
    console.log('\n⚠️  Some tests failed. Check the errors above for details.');
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { runTests };
