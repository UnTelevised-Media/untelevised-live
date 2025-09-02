// Simple test script to verify our authentication system
const { NeonAuthService } = require('./src/lib/auth/neon-auth.ts');

async function testAuth() {
  try {
    console.log('Testing Neon Auth System...');
    
    // Test user registration
    console.log('1. Testing user registration...');
    const newUser = await NeonAuthService.register({
      email: 'admin@untelevised.live',
      username: 'admin',
      password: 'admin123456',
      displayName: 'Admin User'
    });
    console.log('✓ User registered successfully:', newUser.email);
    
    // Test user login
    console.log('2. Testing user login...');
    const loginResult = await NeonAuthService.login({
      email: 'admin@untelevised.live',
      password: 'admin123456'
    });
    console.log('✓ User logged in successfully:', loginResult.user.email);
    
    // Test updating user role to admin
    console.log('3. Testing admin role assignment...');
    const updatedUser = await NeonAuthService.updateUserRole(newUser.id, 'admin');
    console.log('✓ User role updated to admin:', updatedUser.role);
    
    // Test session validation
    console.log('4. Testing session validation...');
    const sessionData = await NeonAuthService.validateSession(loginResult.sessionToken);
    console.log('✓ Session validated successfully:', sessionData.user.email);
    
    console.log('\n🎉 All authentication tests passed!');
    console.log('Admin user created with credentials:');
    console.log('Email: admin@untelevised.live');
    console.log('Password: admin123456');
    console.log('Role: admin');
    
  } catch (error) {
    console.error('❌ Authentication test failed:', error.message);
  }
}

// Run the test if this file is executed directly
if (require.main === module) {
  testAuth();
}

module.exports = { testAuth };
