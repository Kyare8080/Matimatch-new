// Quick test to check current authentication tokens
console.log('🔍 Checking authentication tokens...');

// Check what's stored in localStorage
const token = localStorage.getItem('token') || sessionStorage.getItem('token');
const user = localStorage.getItem('user') || sessionStorage.getItem('user');

console.log('Token exists:', !!token);
console.log('Token length:', token ? token.length : 0);
console.log('Token preview:', token ? token.substring(0, 50) + '...' : 'No token');

console.log('User data exists:', !!user);
if (user) {
  try {
    const userData = JSON.parse(user);
    console.log('User ID:', userData.user_id);
    console.log('User type:', userData.user_type);
    console.log('Email:', userData.email);
  } catch (e) {
    console.log('Error parsing user data:', e);
  }
}

// Test API call with current token
if (token) {
  fetch('/api/messages/debug/1', {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  })
  .then(response => {
    console.log('Debug API response status:', response.status);
    return response.json();
  })
  .then(data => {
    console.log('Debug API response:', data);
  })
  .catch(error => {
    console.error('Debug API error:', error);
  });
}