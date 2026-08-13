import React, { useState, useMemo, useEffect } from 'react';
import { 
  Users, 
  Shield, 
  Search, 
  X, 
  Trash2, 
  UserPlus, 
  Check, 
  ShieldCheck, 
  UserCheck, 
  AlertCircle,
  Loader2
} from 'lucide-react';
import { 
  getMockData, 
  createUser, 
  updateUser, 
  deleteUser, 
  updateRolePermissions,
  type User, 
  type Permission 
} from '../../../utils/apiService';
import './AccessControl.css';

const AVATAR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#0ea5e9', '#ec4899', '#f43f5e'];

const AccessControl: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});
  const [roleDescriptions, setRoleDescriptions] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch access control data on mount
  useEffect(() => {
    let active = true;
    const fetchAccessData = async () => {
      try {
        setLoading(true);
        const data = await getMockData();
        if (active) {
          setUsers(data.users);
          setAllPermissions(data.permissions);
          setRolePermissions(data.rolePermissions);
          setRoleDescriptions(data.roleDescriptions);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError('Failed to load access control data from backend.');
          console.error(err);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    fetchAccessData();
    return () => {
      active = false;
    };
  }, []);
  
  // Search and Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Add User Form State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<'Admin' | 'Engineer' | 'Viewer'>('Viewer');
  const [newUserStatus, setNewUserStatus] = useState<'Active' | 'Inactive'>('Active');
  const [formError, setFormError] = useState('');

  // Dynamically calculate counts
  const totalUsers = users.length;
  const activeUsersCount = useMemo(() => users.filter(u => u.status === 'Active').length, [users]);
  const roleDistribution = useMemo(() => {
    return {
      Admin: users.filter(u => u.role === 'Admin').length,
      Engineer: users.filter(u => u.role === 'Engineer').length,
      Viewer: users.filter(u => u.role === 'Viewer').length,
    };
  }, [users]);

  // Filtered Users List
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            user.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === 'All' || user.role === roleFilter;
      const matchesStatus = statusFilter === 'All' || user.status === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  // Action Handlers using REST API
  const handleRoleChange = async (userId: string, newRole: 'Admin' | 'Engineer' | 'Viewer') => {
    setUsers(prevUsers => 
      prevUsers.map(user => 
        user.id === userId ? { ...user, role: newRole } : user
      )
    );
    try {
      await updateUser(userId, { role: newRole });
    } catch (err) {
      console.error('Failed to update user role in backend:', err);
    }
  };

  const handleStatusToggle = async (userId: string) => {
    const userToUpdate = users.find(u => u.id === userId);
    if (!userToUpdate) return;
    const newStatus = userToUpdate.status === 'Active' ? 'Inactive' : 'Active';

    setUsers(prevUsers => 
      prevUsers.map(user => 
        user.id === userId 
          ? { ...user, status: newStatus, lastActive: 'Just now' } 
          : user
      )
    );
    try {
      await updateUser(userId, { status: newStatus });
    } catch (err) {
      console.error('Failed to update user status in backend:', err);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (window.confirm('Are you sure you want to remove this user?')) {
      setUsers(prevUsers => prevUsers.filter(user => user.id !== userId));
      try {
        await deleteUser(userId);
      } catch (err) {
        console.error('Failed to delete user in backend:', err);
      }
    }
  };

  const handleAddUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!newUserName.trim()) {
      setFormError('Name is required');
      return;
    }
    if (!newUserEmail.trim()) {
      setFormError('Email is required');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newUserEmail)) {
      setFormError('Please enter a valid email address');
      return;
    }

    const randomColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    
    try {
      const createdUser = await createUser({
        name: newUserName,
        email: newUserEmail,
        role: newUserRole,
        status: newUserStatus,
        avatarColor: randomColor,
        password: 'password123'
      });

      setUsers(prev => [createdUser, ...prev]);

      // Reset Form
      setNewUserName('');
      setNewUserEmail('');
      setNewUserRole('Viewer');
      setNewUserStatus('Active');
      setShowAddModal(false);
    } catch (err: any) {
      setFormError(err.message || 'Failed to create user in backend API.');
    }
  };

  const handleTogglePermission = async (roleName: string, permKey: string) => {
    const currentPerms = rolePermissions[roleName] || [];
    const hasPerm = currentPerms.includes(permKey);
    const updatedPerms = hasPerm
      ? currentPerms.filter(k => k !== permKey)
      : [...currentPerms, permKey];

    setRolePermissions(prev => ({
      ...prev,
      [roleName]: updatedPerms
    }));

    try {
      await updateRolePermissions(roleName, updatedPerms);
    } catch (err) {
      console.error(`Failed to update permissions for role ${roleName}:`, err);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="access-control-container">
      <div className="access-control-header">
        <h1 className="text-2xl font-bold">Access Control</h1>
        <p className="text-muted">Manage system users, assigned roles, and feature permissions.</p>
      </div>

      {/* Main Tabs */}
      <div className="access-tabs">
        <button 
          className={`access-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Users size={18} />
          Users
        </button>
        <button 
          className={`access-tab-btn ${activeTab === 'roles' ? 'active' : ''}`}
          onClick={() => setActiveTab('roles')}
        >
          <Shield size={18} />
          Roles & Permissions
        </button>
      </div>

      <div className="tab-content">
        {loading ? (
          <div className="card flex items-center justify-center" style={{ minHeight: '300px', width: '100%' }}>
            <div className="flex-col items-center gap-2 text-center" style={{ display: 'flex', flexDirection: 'column' }}>
              <Loader2 className="animate-spin text-primary mx-auto" size={36} />
              <p className="font-semibold text-base mt-2">Loading access control settings...</p>
            </div>
          </div>
        ) : error ? (
          <div className="card flex items-center justify-center" style={{ minHeight: '300px', width: '100%' }}>
            <div className="flex-col items-center gap-2 text-center" style={{ display: 'flex', flexDirection: 'column' }}>
              <AlertCircle size={36} style={{ color: '#ef4444' }} />
              <p className="font-semibold text-base mt-2">{error}</p>
              <button className="btn btn-primary mt-4" onClick={() => window.location.reload()}>
                Retry
              </button>
            </div>
          </div>
        ) : activeTab === 'users' ? (
          <div className="flex-col gap-4">
            {/* Stats Row */}
            <div className="stats-summary-grid">
              <div className="card stat-card">
                <div className="stat-icon-wrapper">
                  <Users size={20} />
                </div>
                <div className="stat-details">
                  <span className="stat-value">{totalUsers}</span>
                  <span className="stat-label">Total Users</span>
                </div>
              </div>
              <div className="card stat-card">
                <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                  <UserCheck size={20} />
                </div>
                <div className="stat-details">
                  <span className="stat-value">{activeUsersCount}</span>
                  <span className="stat-label">Active Users</span>
                </div>
              </div>
              <div className="card stat-card">
                <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6' }}>
                  <ShieldCheck size={20} />
                </div>
                <div className="stat-details">
                  <span className="stat-value">{roleDistribution.Admin}</span>
                  <span className="stat-label">Admins</span>
                </div>
              </div>
              <div className="card stat-card">
                <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(14, 165, 233, 0.1)', color: '#0ea5e9' }}>
                  <Shield size={20} style={{ color: '#0ea5e9' }} />
                </div>
                <div className="stat-details">
                  <span className="stat-value">{roleDistribution.Engineer}</span>
                  <span className="stat-label">Engineers</span>
                </div>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="card" style={{ padding: '1rem 1.5rem' }}>
              <div className="search-filter-row">
                <div className="search-input-wrapper">
                  <Search size={18} />
                  <input 
                    type="text" 
                    placeholder="Search users by name or email..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="filter-controls">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-muted uppercase">Role</span>
                    <select 
                      value={roleFilter} 
                      onChange={(e) => setRoleFilter(e.target.value)}
                      style={{ padding: '0.35rem 2rem 0.35rem 0.75rem', fontSize: '0.875rem' }}
                    >
                      <option value="All">All Roles</option>
                      <option value="Admin">Admin</option>
                      <option value="Engineer">Engineer</option>
                      <option value="Viewer">Viewer</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-muted uppercase">Status</span>
                    <select 
                      value={statusFilter} 
                      onChange={(e) => setStatusFilter(e.target.value)}
                      style={{ padding: '0.35rem 2rem 0.35rem 0.75rem', fontSize: '0.875rem' }}
                    >
                      <option value="All">All Status</option>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>

                  <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                    <UserPlus size={16} />
                    <span>Add User</span>
                  </button>
                </div>
              </div>

              {/* Users Table */}
              <div className="table-responsive">
                {filteredUsers.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                    <AlertCircle size={36} style={{ marginBottom: '0.75rem', opacity: 0.5 }} />
                    <p className="font-medium">No users found</p>
                    <p className="text-xs">Try adjusting your filters or search keywords.</p>
                  </div>
                ) : (
                  <table className="user-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Assigned Role</th>
                        <th>Status</th>
                        <th>Last Active</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map(user => (
                        <tr key={user.id}>
                          <td>
                            <div className="user-profile-cell">
                              <div 
                                className="avatar" 
                                style={{ backgroundColor: user.avatarColor }}
                              >
                                {getInitials(user.name)}
                              </div>
                              <div className="user-info">
                                <span className="user-name">{user.name}</span>
                                <span className="user-email">{user.email}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <span className={`role-badge ${user.role.toLowerCase()}`}>
                                {user.role}
                              </span>
                              <select
                                value={user.role}
                                onChange={(e) => handleRoleChange(user.id, e.target.value as any)}
                                style={{ 
                                  padding: '0.15rem 1.5rem 0.15rem 0.35rem', 
                                  fontSize: '0.75rem',
                                  border: 'none',
                                  background: 'transparent',
                                  color: 'var(--text-muted)',
                                  cursor: 'pointer'
                                }}
                              >
                                <option value="Admin">Admin</option>
                                <option value="Engineer">Engineer</option>
                                <option value="Viewer">Viewer</option>
                              </select>
                            </div>
                          </td>
                          <td>
                            <button 
                              onClick={() => handleStatusToggle(user.id)}
                              className={`status-badge ${user.status.toLowerCase()}`}
                              title="Click to toggle status"
                              style={{ border: 'none', cursor: 'pointer' }}
                            >
                              {user.status}
                            </button>
                          </td>
                          <td>
                            <span className="text-sm text-muted">{user.lastActive}</span>
                          </td>
                          <td>
                            <button 
                              className="btn-icon" 
                              onClick={() => handleDeleteUser(user.id)} 
                              title="Delete User"
                              style={{ color: '#ef4444' }}
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Roles & Permissions Tab */
          <div className="roles-grid">
            {(['Admin', 'Engineer', 'Viewer'] as const).map(roleName => {
              const assignedPermissions = rolePermissions[roleName] || [];
              const desc = roleDescriptions[roleName] || '';
              const assignedCount = users.filter(u => u.role === roleName).length;

              return (
                <div key={roleName} className="card flex-col gap-4">
                  <div>
                    <div className="role-card-header">
                      <span className={`role-badge ${roleName.toLowerCase()}`} style={{ fontSize: '0.875rem', padding: '0.35rem 1rem' }}>
                        {roleName}
                      </span>
                      <span className="role-user-count">
                        {assignedCount} {assignedCount === 1 ? 'user' : 'users'}
                      </span>
                    </div>
                    <p className="role-card-desc">{desc}</p>
                  </div>

                  <div className="permissions-section">
                    <span className="permissions-title">System Permissions</span>
                    <div className="permission-list">
                      {allPermissions.map(permission => {
                        const hasPermission = assignedPermissions.includes(permission.key);
                        return (
                          <div 
                            key={permission.key} 
                            className={`permission-item ${hasPermission ? 'allowed' : 'denied'}`}
                            onClick={() => handleTogglePermission(roleName, permission.key)}
                            style={{ cursor: 'pointer' }}
                            title="Click to toggle permission"
                          >
                            <div>
                              <div className="font-semibold text-xs">{permission.name}</div>
                              <div className="text-muted" style={{ fontSize: '0.7rem', marginTop: '0.1rem' }}>
                                {permission.description}
                              </div>
                            </div>
                            <div className={`perm-indicator ${hasPermission ? 'yes' : 'no'}`}>
                              {hasPermission ? (
                                <Check size={16} />
                              ) : (
                                <X size={16} style={{ color: '#ef4444' }} />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add User Modal Dialog */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <span className="modal-title">Add System User</span>
              <button className="modal-close-btn" onClick={() => setShowAddModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleAddUserSubmit}>
              <div className="modal-body">
                {formError && (
                  <div style={{ 
                    padding: '0.75rem', 
                    borderRadius: 'var(--radius-md)', 
                    backgroundColor: 'rgba(239, 68, 68, 0.1)', 
                    color: '#ef4444',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <AlertCircle size={16} />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="user-name">Full Name</label>
                  <input 
                    id="user-name"
                    type="text" 
                    placeholder="e.g. John Doe"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="user-email">Email Address</label>
                  <input 
                    id="user-email"
                    type="email" 
                    placeholder="e.g. john.doe@resonac.com"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="user-role">Access Role</label>
                    <select 
                      id="user-role"
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as any)}
                    >
                      <option value="Viewer">Viewer (Read-Only)</option>
                      <option value="Engineer">Engineer (Download)</option>
                      <option value="Admin">Admin (Full Access)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="user-status">Initial Status</label>
                    <select 
                      id="user-status"
                      value={newUserStatus}
                      onChange={(e) => setNewUserStatus(e.target.value as any)}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccessControl;

