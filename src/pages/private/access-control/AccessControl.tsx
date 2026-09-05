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
  Loader2,
  FileText,
  Edit3,
  FilePlus,
  FileCheck,
  FileClock,
  Plus
} from 'lucide-react';
import { 
  getMockData, 
  createUser, 
  updateUser, 
  deleteUser, 
  updateRolePermissions,
  getDocuments,
  updateDocument,
  deleteDocument,
  createDocument,
  type User, 
  type Permission,
  type MockFile 
} from '../../../utils/apiService';
import './AccessControl.css';

const AVATAR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#0ea5e9', '#ec4899', '#f43f5e'];

const AccessControl: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'users' | 'roles' | 'records'>('users');
  
  // Access control state
  const [users, setUsers] = useState<User[]>([]);
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});
  const [roleDescriptions, setRoleDescriptions] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Drawing records state
  const [records, setRecords] = useState<MockFile[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState<string | null>(null);
  const [recordSearchQuery, setRecordSearchQuery] = useState('');
  const [recordStatusFilter, setRecordStatusFilter] = useState<string>('All');
  const [recordBuildingFilter, setRecordBuildingFilter] = useState<string>('All');

  // Edit Record Modal state
  const [editingRecord, setEditingRecord] = useState<MockFile | null>(null);
  const [editRecordForm, setEditRecordForm] = useState<Partial<MockFile>>({});
  const [savingRecord, setSavingRecord] = useState(false);
  const [recordFormError, setRecordFormError] = useState<string | null>(null);

  // Add Record Modal state
  const [showAddRecordModal, setShowAddRecordModal] = useState(false);
  const [addRecordForm, setAddRecordForm] = useState<Partial<MockFile>>({
    st: 'A',
    document: '',
    version: 'v1.0',
    title: '',
    status: 'Approved',
    user: '',
    building: 'B-12',
    drawing: '',
    equipment: '',
    fileName: ''
  });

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
          if (data.files) {
            setRecords(data.files);
          }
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

  // Fetch documents specifically when switching to records tab if needed
  const fetchRecords = async () => {
    try {
      setRecordsLoading(true);
      const docs = await getDocuments();
      setRecords(docs);
      setRecordsError(null);
    } catch (err) {
      console.error('Failed to load records from backend:', err);
      setRecordsError('Failed to fetch records from server API.');
    } finally {
      setRecordsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'records' && records.length === 0) {
      fetchRecords();
    }
  }, [activeTab]);
  
  // Search and Filter state for Users tab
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

  // User tab stats
  const totalUsers = users.length;
  const activeUsersCount = useMemo(() => users.filter(u => u.status === 'Active').length, [users]);
  const roleDistribution = useMemo(() => {
    return {
      Admin: users.filter(u => u.role === 'Admin').length,
      Engineer: users.filter(u => u.role === 'Engineer').length,
      Viewer: users.filter(u => u.role === 'Viewer').length,
    };
  }, [users]);

  // Record tab stats
  const recordStats = useMemo(() => {
    return {
      total: records.length,
      approved: records.filter(r => r.status === 'Approved').length,
      draft: records.filter(r => r.status === 'Draft').length,
      pending: records.filter(r => r.status === 'Pending').length,
    };
  }, [records]);

  // Unique building numbers for records filter
  const uniqueBuildings = useMemo(() => {
    return Array.from(new Set(records.map(r => r.building).filter(Boolean))).sort();
  }, [records]);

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

  // Filtered Records List
  const filteredRecords = useMemo(() => {
    return records.filter(record => {
      const sq = recordSearchQuery.toLowerCase();
      const matchesSearch = !sq || (
        record.document?.toLowerCase().includes(sq) ||
        record.title?.toLowerCase().includes(sq) ||
        record.drawing?.toLowerCase().includes(sq) ||
        record.user?.toLowerCase().includes(sq) ||
        record.building?.toLowerCase().includes(sq) ||
        record.equipment?.toLowerCase().includes(sq) ||
        record.keywords?.toLowerCase().includes(sq) ||
        record.tags?.some(t => t.toLowerCase().includes(sq)) ||
        Object.entries(record.annotations_kv || {}).some(([k, v]) => k.toLowerCase().includes(sq) || v.toLowerCase().includes(sq))
      );
      const matchesStatus = recordStatusFilter === 'All' || record.status === recordStatusFilter;
      const matchesBuilding = recordBuildingFilter === 'All' || record.building === recordBuildingFilter;
      return matchesSearch && matchesStatus && matchesBuilding;
    });
  }, [records, recordSearchQuery, recordStatusFilter, recordBuildingFilter]);

  // Action Handlers for Users REST API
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

  // --- RECORD ACTION HANDLERS ---
  const handleOpenEditRecordModal = (record: MockFile) => {
    setEditingRecord(record);
    setEditRecordForm({
      st: record.st || 'A',
      document: record.document || '',
      version: record.version || 'v1.0',
      title: record.title || '',
      status: record.status || 'Approved',
      user: record.user || '',
      building: record.building || '',
      drawing: record.drawing || '',
      equipment: record.equipment || '',
      sub1: record.sub1 || '',
      sub2: record.sub2 || '',
      manufacturer: record.manufacturer || '',
      disciplineCode: record.disciplineCode || '',
      costCenter: record.costCenter || '',
      wbs: record.wbs || '',
      functionalLocation: record.functionalLocation || '',
      keywords: record.keywords || '',
      fileName: record.fileName || ''
    });
    setRecordFormError(null);
  };

  const handleSaveEditRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    setRecordFormError(null);

    if (!editRecordForm.document?.trim()) {
      setRecordFormError('Document Code is required.');
      return;
    }
    if (!editRecordForm.title?.trim()) {
      setRecordFormError('Title is required.');
      return;
    }

    try {
      setSavingRecord(true);
      const updated = await updateDocument(editingRecord.id, editRecordForm);
      setRecords(prev => prev.map(r => r.id === editingRecord.id ? updated : r));
      setEditingRecord(null);
    } catch (err: any) {
      console.error('Failed to update record in backend:', err);
      setRecordFormError(err.message || 'Failed to save updated record to server API.');
    } finally {
      setSavingRecord(false);
    }
  };

  const handleDeleteRecord = async (record: MockFile) => {
    if (window.confirm(`Are you sure you want to delete record "${record.document} - ${record.title}"?`)) {
      try {
        await deleteDocument(record.id);
        setRecords(prev => prev.filter(r => r.id !== record.id));
      } catch (err) {
        console.error('Failed to delete record from backend:', err);
        alert('Failed to delete record from server API.');
      }
    }
  };

  const handleCreateRecordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecordFormError(null);

    if (!addRecordForm.document?.trim()) {
      setRecordFormError('Document Code is required.');
      return;
    }
    if (!addRecordForm.title?.trim()) {
      setRecordFormError('Title is required.');
      return;
    }

    try {
      setSavingRecord(true);
      const created = await createDocument({
        st: addRecordForm.st || 'A',
        document: addRecordForm.document,
        version: addRecordForm.version || 'v1.0',
        title: addRecordForm.title,
        status: addRecordForm.status || 'Approved',
        user: addRecordForm.user || 'Admin',
        building: addRecordForm.building || 'B-12',
        drawing: addRecordForm.drawing || 'N/A',
        equipment: addRecordForm.equipment || 'N/A',
        sub1: addRecordForm.sub1 || '',
        sub2: addRecordForm.sub2 || '',
        manufacturer: addRecordForm.manufacturer || '',
        disciplineCode: addRecordForm.disciplineCode || '',
        costCenter: addRecordForm.costCenter || '',
        wbs: addRecordForm.wbs || '',
        functionalLocation: addRecordForm.functionalLocation || '',
        keywords: addRecordForm.keywords || '',
        fileName: addRecordForm.fileName || `${addRecordForm.document}.pdf`
      });

      setRecords(prev => [created, ...prev]);
      setShowAddRecordModal(false);
      setAddRecordForm({
        st: 'A',
        document: '',
        version: 'v1.0',
        title: '',
        status: 'Approved',
        user: '',
        building: 'B-12',
        drawing: '',
        equipment: '',
        fileName: ''
      });
    } catch (err: any) {
      console.error('Failed to create record:', err);
      setRecordFormError(err.message || 'Failed to create record in backend API.');
    } finally {
      setSavingRecord(false);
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
        <h1 className="text-2xl font-bold">Admin Panel</h1>
        <p className="text-muted">Manage system users, assigned access roles, and drawing records.</p>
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
        <button 
          className={`access-tab-btn ${activeTab === 'records' ? 'active' : ''}`}
          onClick={() => setActiveTab('records')}
        >
          <FileText size={18} />
          Drawing Records
        </button>
      </div>

      <div className="tab-content">
        {loading ? (
          <div className="card flex items-center justify-center" style={{ minHeight: '300px', width: '100%' }}>
            <div className="flex-col items-center gap-2 text-center" style={{ display: 'flex', flexDirection: 'column' }}>
              <Loader2 className="animate-spin text-primary mx-auto" size={36} />
              <p className="font-semibold text-base mt-2">Loading admin panel settings...</p>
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
        ) : activeTab === 'roles' ? (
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
        ) : (
          /* Drawing Records Tab (Admin Panel Records Management) */
          <div className="flex-col gap-4">
            {/* Stats Summary Cards for Drawing Records */}
            <div className="stats-summary-grid">
              <div className="card stat-card">
                <div className="stat-icon-wrapper">
                  <FileText size={20} />
                </div>
                <div className="stat-details">
                  <span className="stat-value">{recordStats.total}</span>
                  <span className="stat-label">Total Records</span>
                </div>
              </div>

              <div className="card stat-card">
                <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
                  <FileCheck size={20} />
                </div>
                <div className="stat-details">
                  <span className="stat-value">{recordStats.approved}</span>
                  <span className="stat-label">Approved Records</span>
                </div>
              </div>

              <div className="card stat-card">
                <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
                  <FileClock size={20} />
                </div>
                <div className="stat-details">
                  <span className="stat-value">{recordStats.draft}</span>
                  <span className="stat-label">Draft Records</span>
                </div>
              </div>

              <div className="card stat-card">
                <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6' }}>
                  <FilePlus size={20} />
                </div>
                <div className="stat-details">
                  <span className="stat-value">{recordStats.pending}</span>
                  <span className="stat-label">Pending Records</span>
                </div>
              </div>
            </div>

            {/* Filter and Search Bar for Drawing Records */}
            <div className="card" style={{ padding: '1rem 1.5rem' }}>
              <div className="search-filter-row">
                <div className="search-input-wrapper">
                  <Search size={18} />
                  <input 
                    type="text" 
                    placeholder="Search records by code, title, user, keywords..." 
                    value={recordSearchQuery}
                    onChange={(e) => setRecordSearchQuery(e.target.value)}
                  />
                </div>

                <div className="filter-controls">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-muted uppercase">Status</span>
                    <select 
                      value={recordStatusFilter} 
                      onChange={(e) => setRecordStatusFilter(e.target.value)}
                      style={{ padding: '0.35rem 2rem 0.35rem 0.75rem', fontSize: '0.875rem' }}
                    >
                      <option value="All">All Statuses</option>
                      <option value="Approved">Approved</option>
                      <option value="Draft">Draft</option>
                      <option value="Pending">Pending</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-muted uppercase">Building</span>
                    <select 
                      value={recordBuildingFilter} 
                      onChange={(e) => setRecordBuildingFilter(e.target.value)}
                      style={{ padding: '0.35rem 2rem 0.35rem 0.75rem', fontSize: '0.875rem' }}
                    >
                      <option value="All">All Buildings</option>
                      {uniqueBuildings.map(b => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>

                  <button className="btn btn-primary" onClick={() => setShowAddRecordModal(true)}>
                    <Plus size={16} />
                    <span>Add Record</span>
                  </button>
                </div>
              </div>

              {/* Records Table */}
              <div className="table-responsive" style={{ marginTop: '1rem' }}>
                {recordsLoading ? (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <Loader2 className="animate-spin text-primary mx-auto" size={32} />
                    <p className="font-medium mt-2">Loading drawing records...</p>
                  </div>
                ) : recordsError ? (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#ef4444' }}>
                    <AlertCircle size={36} style={{ marginBottom: '0.75rem' }} />
                    <p className="font-semibold">{recordsError}</p>
                    <button className="btn btn-primary mt-2" onClick={fetchRecords}>Retry</button>
                  </div>
                ) : filteredRecords.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                    <AlertCircle size={36} style={{ marginBottom: '0.75rem', opacity: 0.5 }} />
                    <p className="font-medium">No drawing records found</p>
                    <p className="text-xs">Adjust your search parameters or add a new record.</p>
                  </div>
                ) : (
                  <table className="user-table">
                    <thead>
                      <tr>
                        <th>ST</th>
                        <th>Document Code</th>
                        <th>Version</th>
                        <th>Title</th>
                        <th>User</th>
                        <th>Building</th>
                        <th>Equipment</th>
                        <th>Status</th>
                        <th>Last Modified</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRecords.map(record => (
                        <tr key={record.id}>
                          <td className="font-semibold text-xs">{record.st}</td>
                          <td className="font-medium text-primary">{record.document}</td>
                          <td><span className="text-xs font-mono">{record.version}</span></td>
                          <td>
                            <div className="font-medium" style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {record.title}
                            </div>
                          </td>
                          <td className="text-sm">{record.user || 'N/A'}</td>
                          <td className="text-sm">{record.building || 'N/A'}</td>
                          <td className="text-sm">{record.equipment || 'N/A'}</td>
                          <td>
                            <span className={`status-badge ${record.status.toLowerCase()}`}>
                              {record.status}
                            </span>
                          </td>
                          <td className="text-xs text-muted">{record.lastModified}</td>
                          <td>
                            <div className="flex items-center gap-2">
                              <button 
                                className="btn-icon" 
                                onClick={() => handleOpenEditRecordModal(record)} 
                                title="Edit Record"
                                style={{ color: 'var(--color-primary, #3b82f6)' }}
                              >
                                <Edit3 size={16} />
                              </button>
                              <button 
                                className="btn-icon" 
                                onClick={() => handleDeleteRecord(record)} 
                                title="Delete Record"
                                style={{ color: '#ef4444' }}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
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

      {/* Edit Record Modal Dialog */}
      {editingRecord && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '680px', width: '90%' }}>
            <div className="modal-header">
              <span className="modal-title">Edit Drawing Record #{editingRecord.id}</span>
              <button className="modal-close-btn" onClick={() => setEditingRecord(null)}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleSaveEditRecord}>
              <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                {recordFormError && (
                  <div style={{ 
                    padding: '0.75rem', 
                    borderRadius: 'var(--radius-md)', 
                    backgroundColor: 'rgba(239, 68, 68, 0.1)', 
                    color: '#ef4444',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '1rem'
                  }}>
                    <AlertCircle size={16} />
                    <span>{recordFormError}</span>
                  </div>
                )}

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="edit-rec-st">ST Code</label>
                    <input 
                      id="edit-rec-st"
                      type="text" 
                      value={editRecordForm.st || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, st: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="edit-rec-document">Document Code *</label>
                    <input 
                      id="edit-rec-document"
                      type="text" 
                      value={editRecordForm.document || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, document: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="edit-rec-version">Version</label>
                    <input 
                      id="edit-rec-version"
                      type="text" 
                      value={editRecordForm.version || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, version: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="edit-rec-title">Record Title *</label>
                  <input 
                    id="edit-rec-title"
                    type="text" 
                    value={editRecordForm.title || ''}
                    onChange={(e) => setEditRecordForm(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="edit-rec-status">Approval Status</label>
                    <select 
                      id="edit-rec-status"
                      value={editRecordForm.status || 'Approved'}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, status: e.target.value }))}
                    >
                      <option value="Approved">Approved</option>
                      <option value="Draft">Draft</option>
                      <option value="Pending">Pending</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="edit-rec-user">Author / User</label>
                    <input 
                      id="edit-rec-user"
                      type="text" 
                      value={editRecordForm.user || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, user: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="edit-rec-building">Building Number</label>
                    <input 
                      id="edit-rec-building"
                      type="text" 
                      value={editRecordForm.building || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, building: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="edit-rec-drawing">Drawing Number</label>
                    <input 
                      id="edit-rec-drawing"
                      type="text" 
                      value={editRecordForm.drawing || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, drawing: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="edit-rec-equipment">Equipment Number</label>
                    <input 
                      id="edit-rec-equipment"
                      type="text" 
                      value={editRecordForm.equipment || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, equipment: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="edit-rec-sub1">Subtitle 1</label>
                    <input 
                      id="edit-rec-sub1"
                      type="text" 
                      value={editRecordForm.sub1 || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, sub1: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="edit-rec-sub2">Subtitle 2</label>
                    <input 
                      id="edit-rec-sub2"
                      type="text" 
                      value={editRecordForm.sub2 || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, sub2: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="edit-rec-manufacturer">Manufacturer</label>
                    <input 
                      id="edit-rec-manufacturer"
                      type="text" 
                      value={editRecordForm.manufacturer || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, manufacturer: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="edit-rec-discipline">Discipline Code</label>
                    <input 
                      id="edit-rec-discipline"
                      type="text" 
                      value={editRecordForm.disciplineCode || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, disciplineCode: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="edit-rec-costcenter">Cost Center</label>
                    <input 
                      id="edit-rec-costcenter"
                      type="text" 
                      value={editRecordForm.costCenter || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, costCenter: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="edit-rec-wbs">WBS</label>
                    <input 
                      id="edit-rec-wbs"
                      type="text" 
                      value={editRecordForm.wbs || ''}
                      onChange={(e) => setEditRecordForm(prev => ({ ...prev, wbs: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="edit-rec-keywords">Keywords & Tags</label>
                  <input 
                    id="edit-rec-keywords"
                    type="text" 
                    placeholder="Comma-separated keywords (e.g. Piping, Layout, Assembly)"
                    value={editRecordForm.keywords || ''}
                    onChange={(e) => setEditRecordForm(prev => ({ ...prev, keywords: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="edit-rec-filename">Associated File Name</label>
                  <input 
                    id="edit-rec-filename"
                    type="text" 
                    value={editRecordForm.fileName || ''}
                    onChange={(e) => setEditRecordForm(prev => ({ ...prev, fileName: e.target.value }))}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingRecord(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingRecord}>
                  {savingRecord ? 'Saving...' : 'Save Record Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Record Modal Dialog */}
      {showAddRecordModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '680px', width: '90%' }}>
            <div className="modal-header">
              <span className="modal-title">Create New Drawing Record</span>
              <button className="modal-close-btn" onClick={() => setShowAddRecordModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleCreateRecordSubmit}>
              <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                {recordFormError && (
                  <div style={{ 
                    padding: '0.75rem', 
                    borderRadius: 'var(--radius-md)', 
                    backgroundColor: 'rgba(239, 68, 68, 0.1)', 
                    color: '#ef4444',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBottom: '1rem'
                  }}>
                    <AlertCircle size={16} />
                    <span>{recordFormError}</span>
                  </div>
                )}

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="add-rec-st">ST Code</label>
                    <input 
                      id="add-rec-st"
                      type="text" 
                      value={addRecordForm.st || 'A'}
                      onChange={(e) => setAddRecordForm(prev => ({ ...prev, st: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="add-rec-document">Document Code *</label>
                    <input 
                      id="add-rec-document"
                      type="text" 
                      placeholder="e.g. DOC-9901"
                      value={addRecordForm.document || ''}
                      onChange={(e) => setAddRecordForm(prev => ({ ...prev, document: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="add-rec-version">Version</label>
                    <input 
                      id="add-rec-version"
                      type="text" 
                      placeholder="e.g. v1.0"
                      value={addRecordForm.version || 'v1.0'}
                      onChange={(e) => setAddRecordForm(prev => ({ ...prev, version: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="add-rec-title">Record Title *</label>
                  <input 
                    id="add-rec-title"
                    type="text" 
                    placeholder="e.g. High Pressure Piping Assembly"
                    value={addRecordForm.title || ''}
                    onChange={(e) => setAddRecordForm(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="add-rec-status">Status</label>
                    <select 
                      id="add-rec-status"
                      value={addRecordForm.status || 'Approved'}
                      onChange={(e) => setAddRecordForm(prev => ({ ...prev, status: e.target.value }))}
                    >
                      <option value="Approved">Approved</option>
                      <option value="Draft">Draft</option>
                      <option value="Pending">Pending</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="add-rec-user">Author / User</label>
                    <input 
                      id="add-rec-user"
                      type="text" 
                      placeholder="e.g. admin"
                      value={addRecordForm.user || ''}
                      onChange={(e) => setAddRecordForm(prev => ({ ...prev, user: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="add-rec-building">Building Number</label>
                    <input 
                      id="add-rec-building"
                      type="text" 
                      placeholder="e.g. B-12"
                      value={addRecordForm.building || ''}
                      onChange={(e) => setAddRecordForm(prev => ({ ...prev, building: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="add-rec-drawing">Drawing Number</label>
                    <input 
                      id="add-rec-drawing"
                      type="text" 
                      placeholder="e.g. DWG-2001"
                      value={addRecordForm.drawing || ''}
                      onChange={(e) => setAddRecordForm(prev => ({ ...prev, drawing: e.target.value }))}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="add-rec-equipment">Equipment Code</label>
                    <input 
                      id="add-rec-equipment"
                      type="text" 
                      placeholder="e.g. EQ-01"
                      value={addRecordForm.equipment || ''}
                      onChange={(e) => setAddRecordForm(prev => ({ ...prev, equipment: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="add-rec-filename">File Name</label>
                  <input 
                    id="add-rec-filename"
                    type="text" 
                    placeholder="e.g. drawing_plan.pdf"
                    value={addRecordForm.fileName || ''}
                    onChange={(e) => setAddRecordForm(prev => ({ ...prev, fileName: e.target.value }))}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddRecordModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingRecord}>
                  {savingRecord ? 'Creating...' : 'Create Record'}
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
