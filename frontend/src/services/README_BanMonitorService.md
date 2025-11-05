# Ban Monitor Service - Forced Logout System

## Overview

The Ban Monitor Service is an automated system that monitors user ban status and forcefully logs out banned users from their accounts in real-time. This ensures that when an admin bans a user, they are immediately logged out from all active sessions.

## Features

- **Real-time Monitoring**: Checks user ban status every 30 seconds
- **Automatic Logout**: Instantly logs out banned users
- **Visual Notifications**: Shows user-friendly ban messages
- **Multiple Ban Types**: Supports temporary and permanent bans
- **Security Focused**: Prevents banned users from continuing to use the system

## How It Works

### 1. Authentication Integration

The service is integrated into the `useAuth` hook and automatically starts monitoring when a user logs in:

```javascript
// In useAuth.js
import BanMonitorService from '../services/BanMonitorService';

// Service starts automatically after successful login
banMonitorService.startMonitoring(forceLogoutDueToBan, userDataToStore);
```

### 2. Periodic Status Checking

Every 30 seconds, the service makes an API call to check the user's current ban status:

```javascript
// API Endpoint: GET /api/admin/users/{userId}/status
const response = await fetch(`${apiBaseUrl}/admin/users/${userId}/status`);
```

### 3. Ban Detection Logic

The service checks multiple ban conditions:
- `is_active = false` (account deactivated)
- `ban_until` exists and is in the future (temporary ban)
- `is_banned` flag is true

### 4. Forced Logout Process

When a ban is detected:
1. **Display Notification**: Shows a modal with ban details
2. **Stop Monitoring**: Prevents further API calls
3. **Clear Session**: Removes tokens and user data
4. **Redirect**: Returns user to login page

## Implementation Details

### Frontend Components

#### BanMonitorService.js
```javascript
class BanMonitorService {
  startMonitoring(logoutCallback, currentUser)
  stopMonitoring()
  checkUserBanStatus()
  forceLogout(reason)
  showBanNotification(message)
}
```

#### useAuth.js Integration
```javascript
const [banMonitorService] = useState(() => new BanMonitorService());

// Start monitoring after login
banMonitorService.startMonitoring(forceLogoutDueToBan, userDataToStore);

// Force logout function
const forceLogoutDueToBan = async () => {
  // Clean logout process
  banMonitorService.stopMonitoring();
  // ... cleanup and redirect
};
```

### Backend Endpoints

#### Get User Status
```
GET /api/admin/users/:userId/status
```
Response:
```json
{
  "success": true,
  "user_id": 123,
  "is_active": false,
  "is_banned": true,
  "ban_until": "2024-02-15T10:30:00Z",
  "ban_reason": "Violation of terms of service",
  "verification_status": "verified"
}
```

#### Ban User
```
PUT /api/admin/users/:userId/ban
```
Request:
```json
{
  "duration": "1week",
  "reason": "Inappropriate behavior"
}
```

#### Unban User
```
PUT /api/admin/users/:userId/unban
```

### Database Schema

The system requires these additional columns in the `users` table:

```sql
ALTER TABLE users ADD COLUMN ban_until TIMESTAMP NULL;
ALTER TABLE users ADD COLUMN ban_reason TEXT NULL;
ALTER TABLE users ADD COLUMN banned_by INT NULL;
ALTER TABLE users ADD COLUMN banned_at TIMESTAMP NULL;
```

## Usage Examples

### Starting Ban Monitoring
```javascript
const { triggerBanCheck } = useAuth();

// Trigger immediate check (useful after user actions)
triggerBanCheck();
```

### Admin Banning a User
```javascript
// In AdminUsersManagement component
const handleBanUser = async (userId, banData) => {
  await fetch(`/api/admin/users/${userId}/ban`, {
    method: 'PUT',
    body: JSON.stringify(banData)
  });

  // User will be automatically logged out within 30 seconds
};
```

### Customizing Check Interval
```javascript
// Set check interval to 15 seconds (for faster response)
banMonitorService.setCheckInterval(15000);
```

## Security Considerations

1. **Token Validation**: Service validates JWT tokens on each check
2. **Rate Limiting**: 30-second intervals prevent API spam
3. **Error Handling**: Network errors don't trigger false positives
4. **Session Cleanup**: Complete cleanup of all auth data on logout
5. **Admin Only**: Only admins can access ban status endpoints

## Ban Types Supported

### Temporary Bans
- **1 Day**: `duration: "1day"`
- **3 Days**: `duration: "3days"`
- **1 Week**: `duration: "1week"`
- **1 Month**: `duration: "1month"`
- **Custom**: `duration: "custom", banUntil: "2024-12-31T23:59:59Z"`

### Permanent Bans
- **Permanent**: `duration: "permanent"`
- Sets `is_active = false` with no end date

## Error Handling

The service handles various error scenarios:

```javascript
// Network errors - no false logout
catch (error) {
  console.error('Ban status check failed:', error);
  // Continue monitoring, don't logout
}

// 401 Unauthorized - invalid token
if (response.status === 401) {
  forceLogout('Session expired');
}

// 404 User not found - data inconsistency
if (response.status === 404) {
  forceLogout('Account not found');
}
```

## Configuration

### Environment Variables
```env
REACT_APP_API_URL=http://localhost:5000/api
```

### Service Configuration
```javascript
// Default check interval: 30 seconds
const checkInterval = 30000;

// API timeout: 10 seconds
const apiTimeout = 10000;
```

## Testing

### Manual Testing
1. Login as a regular user
2. Have an admin ban the user through admin panel
3. Wait up to 30 seconds
4. User should be automatically logged out with ban message

### Unit Testing
```javascript
describe('BanMonitorService', () => {
  test('should start monitoring on user login', () => {
    // Test implementation
  });

  test('should force logout when user is banned', () => {
    // Test implementation
  });
});
```

## Troubleshooting

### Common Issues

1. **User not being logged out**
   - Check if ban monitoring is started
   - Verify API endpoints are working
   - Check console for errors

2. **False positive logouts**
   - Check network stability
   - Verify token validity
   - Review error handling logic

3. **Performance issues**
   - Adjust check interval if needed
   - Monitor API response times
   - Check for memory leaks

### Debug Mode
```javascript
// Enable detailed logging
localStorage.setItem('ban_monitor_debug', 'true');
```

## Future Enhancements

1. **WebSocket Integration**: Real-time ban notifications
2. **Multiple Device Logout**: Force logout across all devices
3. **Ban Appeal System**: Allow users to appeal bans
4. **Advanced Logging**: Detailed audit trails
5. **Grace Period**: Warning before forced logout

## Security Notes

- All ban status checks require valid authentication
- Admin actions are logged for audit purposes
- Banned users cannot access any protected resources
- Token invalidation happens server-side for maximum security

---

This system ensures that banned users are immediately removed from the platform, maintaining the security and integrity of the Matimatch service.