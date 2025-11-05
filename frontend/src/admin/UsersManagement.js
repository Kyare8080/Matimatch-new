import React, { useState, useEffect } from 'react';
import './UsersManagement.css';
import UserTableRow from '../components/UserTableRow';
import UserManagementService from '../services/UserManagementService';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function UsersManagement({ user, dashboardData, dashboardService, adminService }) {
  // Initialize UserManagementService instance - OOP approach
  const [userService] = useState(() => new UserManagementService());
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState(''); // 'view', 'delete'
  const [selectedUser, setSelectedUser] = useState(null);

  // Success message state
  const [successMessage, setSuccessMessage] = useState('');
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false);

  // Fetch users from database using the proper service architecture
  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(''); // Clear previous errors

      // Check if user is authenticated using the dashboard service
      if (!dashboardService || !dashboardService.getToken()) {
        throw new Error('Authentication required. Please log in to the admin panel.');
      }

      console.log('🔍 Fetching users using dashboard service...');
      console.log('🔑 Token available:', !!dashboardService.getToken());
      console.log('🌐 Making request to: /admin/users');

      // Use admin endpoint now that we know database works
      const response = await dashboardService.makeRequest('/admin/users');
      console.log('💼 Using admin endpoint for user management');
      console.log('📡 Response status:', response.status);
      console.log('📡 Response ok:', response.ok);

      if (!response.ok) {
        console.error('❌ Request failed with status:', response.status);
        if (response.status === 403) {
          throw new Error('Access denied. Admin privileges required to view users.');
        } else if (response.status === 500) {
          throw new Error('Server error. Database connection or permissions issue.');
        } else {
          throw new Error(`Failed to fetch users: ${response.status} ${response.statusText}`);
        }
      }

      const data = await response.json();
      console.log('📦 Raw response data:', data);
      console.log('📦 Data type:', typeof data);
      console.log('📦 Is array:', Array.isArray(data));

      // Handle different possible response formats
      let usersArray = [];
      if (Array.isArray(data)) {
        usersArray = data;
      } else if (data.users && Array.isArray(data.users)) {
        usersArray = data.users;
      } else if (data.data && Array.isArray(data.data)) {
        usersArray = data.data;
      }

      console.log('🔄 Original users array length:', usersArray.length);
      console.log('🔄 First user sample:', usersArray[0]);

      // Transform backend data to match frontend expectations
      const transformedUsers = usersArray.map(user => {
        // Create full_name from user_profiles data
        const fullName = user.name ||
          [user.first_name, user.middle_name, user.last_name].filter(Boolean).join(' ') ||
          user.email ||
          'Unknown User';

        const transformed = {
          ...user,
          full_name: fullName, // Use the constructed full name
          role: user.user_type || user.role, // Map user_type to role
          phone_number: user.phone || user.phone_number, // Map phone to phone_number
          status: user.is_active ? 'active' : (user.ban_until || user.ban_reason ? 'banned' : 'inactive'), // Map is_active to status, detect banned users
          email_verified: user.is_verified || user.verification_status === 'verified', // Map verification status
          birth_date: user.birth_date || new Date().toISOString(), // Default birth_date if missing
          address: user.address || user.barangay || 'Not provided' // Use address or barangay from user_profiles
        };
        console.log('🔄 Transformed user:', transformed);
        return transformed;
      });

      console.log('✅ Final transformed users array length:', transformedUsers.length);
      console.log('✅ Setting users state with:', transformedUsers);
      setUsers(transformedUsers);

      if (usersArray.length === 0) {
        console.warn('⚠️ No users found in response');
        setError('No users found in the database. The users table may be empty.');
      } else {
        console.log('✅ Successfully loaded', usersArray.length, 'users from database');
      }

    } catch (error) {
      console.error('Error fetching users:', error);

      if (error.message.includes('Unauthorized') || error.message.includes('401')) {
        setError('Session expired. Please log in again.');
      } else if (error.message.includes('404')) {
        setError('Users API endpoint not found. Backend may not have user management endpoints configured.');
      } else {
        setError('Failed to load users: ' + error.message);
      }

      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Filter users based on search and filters
  const filteredUsers = users.filter(user => {
    const matchesSearch = (user.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (user.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || user.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  // Show success message with animation
  const showSuccessMessageWithAnimation = (message) => {
    setSuccessMessage(message);
    setShowSuccessAnimation(true);
    setTimeout(() => {
      setShowSuccessAnimation(false);
      setSuccessMessage('');
    }, 4000);
  };

  // Handle user actions
  const handleViewUser = (user) => {
    setSelectedUser(user);
    setModalType('view');
    setShowModal(true);
  };


  const handleUnbanUser = async (user) => {
    try {
      // Make API call to unban user using the service architecture
      if (!dashboardService || !dashboardService.getToken()) {
        throw new Error('Authentication required. Please log in to the admin panel.');
      }

      const response = await dashboardService.makeRequest(`/admin/users/${user.user_id}/unban`, {
        method: 'PUT'
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      // Update user in the local state
      setUsers(prevUsers => prevUsers.map(u =>
        u.user_id === user.user_id
          ? { ...u, status: 'active', ban_until: null, ban_reason: null }
          : u
      ));

      showSuccessMessageWithAnimation('User unbanned successfully. Full access restored.');
    } catch (error) {
      console.error('Error unbanning user:', error);
      alert('Failed to unban user: ' + error.message);
    }
  };

  const handleBanUser = async (user, banData) => {
    try {
      let banUntil = null;
      let banMessage = '';

      // Calculate ban end date based on duration
      if (banData.duration === 'custom') {
        banUntil = new Date(banData.customDate);
        banMessage = `User banned until ${banUntil.toLocaleDateString()}`;
      } else {
        const banDate = new Date();
        switch (banData.duration) {
          case '1day':
            banDate.setDate(banDate.getDate() + 1);
            banMessage = 'User banned for 1 day';
            break;
          case '1week':
            banDate.setDate(banDate.getDate() + 7);
            banMessage = 'User banned for 1 week';
            break;
          case '2weeks':
            banDate.setDate(banDate.getDate() + 14);
            banMessage = 'User banned for 2 weeks';
            break;
          case '1month':
            banDate.setMonth(banDate.getMonth() + 1);
            banMessage = 'User banned for 1 month';
            break;
          default:
            banDate.setDate(banDate.getDate() + 7);
            banMessage = 'User banned for 1 week';
        }
        banUntil = banDate;
      }

      // Make API call to ban user
      if (!dashboardService || !dashboardService.getToken()) {
        throw new Error('Authentication required. Please log in to the admin panel.');
      }

      const response = await dashboardService.makeRequest(`/admin/users/${user.user_id}/ban`, {
        method: 'PUT',
        body: JSON.stringify({
          banType: 'temporary',
          banUntil: banUntil?.toISOString(),
          banReason: banData.reason
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to ban user: ${response.status} ${response.statusText}`);
      }

      // Update user status in the list
      setUsers(prevUsers => prevUsers.map(u =>
        u.user_id === user.user_id
          ? {
              ...u,
              status: 'banned',
              ban_until: banUntil?.toISOString(),
              ban_reason: banData.reason
            }
          : u
      ));

      showSuccessMessageWithAnimation(`${banMessage}. Reason: ${banData.reason}`);
    } catch (error) {
      console.error('Error banning user:', error);
      alert('Failed to ban user: ' + error.message);
    }
  };

  const handleDeleteUser = (user) => {
    setSelectedUser(user);
    setModalType('delete');
    setShowModal(true);
  };


  // Submit delete action
  const handleDeleteSubmit = async () => {
    try {
      // Make API call to delete user using the service architecture
      if (!dashboardService || !dashboardService.getToken()) {
        throw new Error('Authentication required. Please log in to the admin panel.');
      }

      const response = await dashboardService.makeRequest(`/admin/users/${selectedUser.user_id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(`Failed to delete user: ${response.status} ${response.statusText}`);
      }

      // Remove user from the list
      setUsers(users.filter(user => user.user_id !== selectedUser.user_id));
      setShowModal(false);
      showSuccessMessageWithAnimation(`User ${selectedUser.full_name} successfully deleted`);
    } catch (error) {
      setError('Failed to delete user: ' + error.message);
      console.error('Delete user error:', error);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedUser(null);
  };

  if (loading) {
    return <div className="loading-spinner">Loading users...</div>;
  }

  return (
    <div className="users-management">
      {/* Header */}
      <div className="users-header">
        <div className="header-title">
          <h2>Users Management</h2>
        </div>

        <div className="header-controls">
          {/* Search Bar - Left Side */}
          <div className="search-bar-wrapper">
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-bar-input"
            />
            <button className="search-bar-button" aria-label="Search">
              <svg className="search-bar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="M21 21l-4.35-4.35"></path>
              </svg>
            </button>
          </div>

          {/* Filter controls - Right Side */}
          <div className="header-controls-right">
            <div className="header-filters">
              <div className="filter-group">
                <label>Role:</label>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">All Roles</option>
                  <option value="service_seeker">Service Seekers</option>
                  <option value="service_provider">Service Providers</option>
                </select>
              </div>

              <div className="filter-group">
                <label>Status:</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="banned">Banned</option>
                </select>
              </div>
            </div>

          </div>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Success Animation */}
      {showSuccessAnimation && (
        <div className="success-animation">
          <div className="success-popup">
            <div className="success-icon">✅</div>
            <div className="success-text">{successMessage}</div>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="users-table-container">
        <table className="users-table">
          <thead>
            <tr>
              <th>User Details</th>
              <th style={{ textAlign: 'center' }}>Phone Number</th>
              <th>Role</th>
              <th>Status</th>
              <th>Join Date</th>
              <th>Last Login</th>
              <th style={{ textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '3rem', color: '#6c757d' }}>
                  {loading ? 'Loading users...' : users.length === 0 ? 'No users found in database' : 'No users match your search criteria'}
                </td>
              </tr>
            ) : (
              filteredUsers.map((user, index) => (
                <UserTableRow
                  key={user.user_id}
                  user={user}
                  onView={handleViewUser}
                  onBan={handleBanUser}
                  onUnban={handleUnbanUser}
                  onDelete={handleDeleteUser}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {modalType === 'view' && `👁️ View User: ${selectedUser?.full_name}`}
                {modalType === 'delete' && `🗑️ Delete User`}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>

            <div className="modal-body">
              {/* View User Modal */}
              {modalType === 'view' && selectedUser && (
                <div className="user-details-view">
                  <div className="detail-section">
                    <h4>Personal Information</h4>
                    <div className="detail-grid">
                      <div className="detail-item">
                        <label>Full Name:</label>
                        <span>{selectedUser.full_name || selectedUser.email || 'Unknown'}</span>
                      </div>
                      <div className="detail-item">
                        <label>Email:</label>
                        <span>{selectedUser.email || 'No email'}</span>
                      </div>
                      <div className="detail-item">
                        <label>Phone:</label>
                        <span>{selectedUser.phone_number || selectedUser.phone || 'No phone'}</span>
                      </div>
                      <div className="detail-item">
                        <label>Address:</label>
                        <span>{selectedUser.address || 'Not provided'}</span>
                      </div>
                      <div className="detail-item">
                        <label>Birth Date:</label>
                        <span>{selectedUser.birth_date ? new Date(selectedUser.birth_date).toLocaleDateString() : 'Not provided'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="detail-section">
                    <h4>Account Information</h4>
                    <div className="detail-grid">
                      <div className="detail-item">
                        <label>User ID:</label>
                        <span>{selectedUser.user_id}</span>
                      </div>
                      <div className="detail-item">
                        <label>Role:</label>
                        <span className={`role-badge ${selectedUser.role}`}>
                          {selectedUser.role === 'service_seeker' ? 'Service Seeker' : 'Service Provider'}
                        </span>
                      </div>
                      <div className="detail-item">
                        <label>Status:</label>
                        <span className={`status-badge ${selectedUser.status}`}>
                          {selectedUser.status.charAt(0).toUpperCase() + selectedUser.status.slice(1)}
                        </span>
                      </div>
                      <div className="detail-item">
                        <label>Email Verified:</label>
                        <span className={`verification-badge ${selectedUser.email_verified ? 'verified' : 'unverified'}`}>
                          {selectedUser.email_verified ? 'Yes' : 'No'}
                        </span>
                      </div>
                      <div className="detail-item">
                        <label>Join Date:</label>
                        <span>{new Date(selectedUser.created_at).toLocaleDateString()}</span>
                      </div>
                      <div className="detail-item">
                        <label>Last Login:</label>
                        <span>{selectedUser.last_login ? new Date(selectedUser.last_login).toLocaleDateString() : 'Never'}</span>
                      </div>
                    </div>
                  </div>

                  {selectedUser.status === 'banned' && (
                    <div className="detail-section ban-details">
                      <h4>Ban Information</h4>
                      <div className="detail-grid">
                        <div className="detail-item">
                          <label>Ban Until:</label>
                          <span>{selectedUser.ban_until ? new Date(selectedUser.ban_until).toLocaleDateString() : 'Permanent'}</span>
                        </div>
                        <div className="detail-item">
                          <label>Ban Reason:</label>
                          <span>{selectedUser.ban_reason || 'No reason provided'}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}


              {/* Delete User Modal */}
              {modalType === 'delete' && (
                <div className="action-confirmation">
                  <div className="warning-icon">🗑️</div>
                  <h4>Confirm Deletion</h4>
                  <p>Are you sure you want to delete <strong>{selectedUser?.full_name}</strong>?</p>
                  <div className="delete-warning">
                    <p className="warning-text">⚠️ This action cannot be undone. All user data will be permanently removed.</p>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>
                Cancel
              </button>
              {modalType === 'view' && (
                <button className="btn btn-primary" onClick={closeModal}>
                  Close
                </button>
              )}
              {modalType === 'delete' && (
                <button className="btn btn-danger" onClick={handleDeleteSubmit}>
                  Delete User
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}