const axios = require('axios');

// Test configuration
const BASE_URL = 'http://localhost:3002';

// Diagnostic test for organization creation
async function diagnoseOrganizationIssue() {
  console.log('🔍 Diagnosing Organization Creation Issue...\n');

  try {
    // Step 1: Test server health
    console.log('1. Testing server health...');
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    console.log('✅ Server is running on port 3002\n');

    // Step 2: Create a test user first
    console.log('2. Creating test user...');
    const testEmail = `test-${Date.now()}@example.com`;
    const testPassword = 'testpassword123';
    
    let signupResponse;
    try {
      signupResponse = await axios.post(`${BASE_URL}/api/auth/signup`, {
        email: testEmail,
        password: testPassword,
        organizationName: 'Initial Test Org'
      });
      console.log('✅ Test user created successfully');
    } catch (signupError) {
      if (signupError.response?.status === 409) {
        console.log('⚠️  User already exists, proceeding with login...');
      } else {
        console.log('❌ Signup failed:', signupError.response?.data?.message || signupError.message);
        return;
      }
    }

    // Step 3: Login to get token
    console.log('3. Logging in to get authentication token...');
    const loginResponse = await axios.post(`${BASE_URL}/api/auth/login`, {
      email: testEmail,
      password: testPassword
    });
    
    if (!loginResponse.data.token) {
      console.log('❌ Login failed - no token received');
      return;
    }
    
    const token = loginResponse.data.token;
    console.log('✅ Login successful, token obtained\n');

    // Step 4: Test organization creation with detailed logging
    console.log('4. Testing organization creation...');
    const orgName = `Test Organization ${Date.now()}`;
    
    try {
      const orgResponse = await axios.post(`${BASE_URL}/api/organizations/create`, {
        organizationName: orgName
      }, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('✅ Organization created successfully!');
      console.log('Response:', JSON.stringify(orgResponse.data, null, 2));
      
    } catch (orgError) {
      console.log('❌ Organization creation failed!');
      console.log('Status:', orgError.response?.status);
      console.log('Error message:', orgError.response?.data?.message || orgError.message);
      console.log('Full error response:', JSON.stringify(orgError.response?.data, null, 2));
      
      // Additional debugging
      if (orgError.response?.status === 401) {
        console.log('\n🔍 Debug: Authentication issue detected');
        console.log('Token being sent:', token.substring(0, 20) + '...');
      } else if (orgError.response?.status === 500) {
        console.log('\n🔍 Debug: Server error - check backend logs');
      }
    }

    // Step 5: Test getting organizations
    console.log('\n5. Testing get user organizations...');
    try {
      const userOrgsResponse = await axios.get(`${BASE_URL}/api/organizations/my-organizations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log('✅ Get organizations successful!');
      console.log('Organizations:', JSON.stringify(userOrgsResponse.data, null, 2));
      
    } catch (getOrgError) {
      console.log('❌ Get organizations failed!');
      console.log('Error:', getOrgError.response?.data?.message || getOrgError.message);
    }

  } catch (error) {
    console.log('❌ Diagnostic test failed:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Server appears to be down. Please start the backend server:');
      console.log('   cd backend && npm start');
    }
  }
}

// Test authentication middleware specifically
async function testAuthMiddleware() {
  console.log('\n🔐 Testing Authentication Middleware...\n');
  
  try {
    // Test without token
    await axios.get(`${BASE_URL}/api/organizations/my-organizations`);
  } catch (error) {
    if (error.response?.status === 401) {
      console.log('✅ Auth middleware correctly rejects requests without token');
    } else {
      console.log('❌ Unexpected response from auth middleware:', error.response?.status);
    }
  }
  
  // Test with invalid token
  try {
    await axios.get(`${BASE_URL}/api/organizations/my-organizations`, {
      headers: { Authorization: 'Bearer invalid-token' }
    });
  } catch (error) {
    if (error.response?.status === 401) {
      console.log('✅ Auth middleware correctly rejects invalid tokens');
    } else {
      console.log('❌ Unexpected response for invalid token:', error.response?.status);
    }
  }
}

// Run diagnostics
async function runDiagnostics() {
  await diagnoseOrganizationIssue();
  await testAuthMiddleware();
  console.log('\n🏁 Diagnostic complete!');
}

// Run if executed directly
if (require.main === module) {
  runDiagnostics().catch(console.error);
}

module.exports = { diagnoseOrganizationIssue, testAuthMiddleware };
