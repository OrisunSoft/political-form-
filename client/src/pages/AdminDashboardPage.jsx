import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import {
  Users,
  CalendarCheck,
  MapPin,
  TrendingUp,
  FileSpreadsheet,
  QrCode,
  Search,
  Trash2,
  CreditCard,
  LogOut,
  RefreshCw,
  Pencil,
  X,
} from 'lucide-react';
import { apiRequest, downloadAdminExcel, getAdminToken, setAdminToken } from '../api.js';
import MembershipCard from '../components/MembershipCard.jsx';

const CHART_COLORS = ['#1f2a5c', '#e8871e', '#16794c', '#d95d16', '#4f62b5', '#f5a64b'];

export default function AdminDashboardPage({ onOpenShareQr }) {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [updatingRoleId, setUpdatingRoleId] = useState(null);
  const [error, setError] = useState('');
  const [selectedMember, setSelectedMember] = useState(null);
  const [editingMember, setEditingMember] = useState(null);

  const loadAnalytics = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      navigate('/admin/login');
      return;
    }
    try {
      const analyticsRes = await apiRequest('/api/admin/analytics', { auth: true });
      setAnalytics(analyticsRes);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setAdminToken('');
        navigate('/admin/login');
      }
    }
  }, [navigate]);

  const loadRegistrations = useCallback(async () => {
    const token = getAdminToken();
    if (!token) {
      navigate('/admin/login');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '12',
      });
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter !== 'ALL') params.set('role', roleFilter);
      if (genderFilter !== 'ALL') params.set('gender', genderFilter);
      if (districtFilter !== 'ALL') params.set('district', districtFilter);

      const usersRes = await apiRequest(`/api/admin/registrations?${params.toString()}`, { auth: true });
      setUsers(usersRes.data || []);
      setPagination(usersRes.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setAdminToken('');
        navigate('/admin/login');
        return;
      }
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [navigate, page, search, roleFilter, genderFilter, districtFilter]);

  const loadData = useCallback(() => {
    loadAnalytics();
    loadRegistrations();
  }, [loadAnalytics, loadRegistrations]);

  // Debounce search input (280ms) for instant, low-load searching
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleExportExcel = async () => {
    try {
      setExporting(true);
      await downloadAdminExcel({
        search: search.trim(),
        role: roleFilter,
        gender: genderFilter,
        district: districtFilter,
      });
    } catch (err) {
      setError(err.message || 'Excel export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportAllDatabase = async () => {
    try {
      setExporting(true);
      await downloadAdminExcel({});
    } catch (err) {
      setError(err.message || 'Excel export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async (member) => {
    if (!window.confirm(`Delete registration for ${member.name} (${member.membership_id})?`)) {
      return;
    }
    try {
      await apiRequest(`/api/admin/registrations/${member.id}`, {
        method: 'DELETE',
        auth: true,
      });
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete registration.');
    }
  };

  const handleRoleChange = async (member, newRole) => {
    if (member.role === newRole) return;
    try {
      setUpdatingRoleId(member.id);
      setError('');
      await apiRequest(`/api/admin/registrations/${member.id}`, {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify({ role: newRole }),
      });
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update role.');
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const openEditModal = (member) => {
    setEditingMember({
      ...member,
      dob: String(member.dob).slice(0, 10),
    });
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    if (!editingMember) return;
    try {
      setSavingEdit(true);
      setError('');
      await apiRequest(`/api/admin/registrations/${editingMember.id}`, {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify({
          name: editingMember.name,
          dob: editingMember.dob,
          gender: editingMember.gender,
          mobile: editingMember.mobile,
          aadhaar_no: editingMember.aadhaar_no || '',
          address: editingMember.address,
          area: editingMember.area,
          taluka: editingMember.taluka,
          district: editingMember.district,
          state: editingMember.state,
          pin: editingMember.pin,
          role: editingMember.role,
        }),
      });
      setEditingMember(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update member details.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleLogout = () => {
    setAdminToken('');
    navigate('/admin/login');
  };

  const totals = analytics?.totals || {
    totalRegistrations: 0,
    todayRegistrations: 0,
    last7DaysRegistrations: 0,
    totalDistricts: 0,
    totalTalukas: 0,
  };

  return (
    <div className="container">
      {/* Top Action Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.55rem' }}>
            Admin Analytics & Registrations
          </h2>
          <span style={{ color: 'var(--muted)', fontSize: '0.92rem' }}>
            Real-time MySQL data analysis, charts, member cards, and one-click Excel export
          </span>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={onOpenShareQr}>
            <QrCode size={16} />
            <span>Form QR & Link</span>
          </button>

          <button
            type="button"
            className="btn btn-success"
            onClick={handleExportAllDatabase}
            disabled={exporting}
          >
            <FileSpreadsheet size={16} />
            <span>{exporting ? 'Exporting...' : 'Export Full DB (.xlsx)'}</span>
          </button>

          <button type="button" className="btn btn-outline" onClick={loadData}>
            <RefreshCw size={16} />
            <span>Refresh</span>
          </button>

          <button type="button" className="btn btn-danger" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 18 }}>{error}</div>}

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Registered</div>
            <div className="kpi-value">{totals.totalRegistrations}</div>
          </div>
          <Users size={30} color="#e8871e" />
        </div>

        <div className="kpi-card navy">
          <div>
            <div className="kpi-label">Registered Today</div>
            <div className="kpi-value">{totals.todayRegistrations}</div>
          </div>
          <CalendarCheck size={30} color="#1f2a5c" />
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Last 7 Days</div>
            <div className="kpi-value">{totals.last7DaysRegistrations}</div>
          </div>
          <TrendingUp size={30} color="#e8871e" />
        </div>

        <div className="kpi-card navy">
          <div>
            <div className="kpi-label">Districts / Talukas</div>
            <div className="kpi-value">
              {totals.totalDistricts} / {totals.totalTalukas}
            </div>
          </div>
          <MapPin size={30} color="#1f2a5c" />
        </div>
      </div>

      {/* Charts Grid */}
      <div className="charts-grid">
        <div className="chart-card">
          <h3>Daily Registration Trend (Last 30 Days)</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <AreaChart data={analytics?.dailyTrend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e8f2" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Registrations"
                  stroke="#e8871e"
                  fill="#fde3c4"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card">
          <h3>Role Distribution (सहभाग प्रकार)</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={analytics?.byRole || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={88}
                  paddingAngle={3}
                  label
                >
                  {(analytics?.byRole || []).map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card">
          <h3>Top Districts (जिल्हानिहाय नोंदणी)</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={analytics?.byDistrict || []} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e8f2" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" name="Members" fill="#1f2a5c" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card">
          <h3>Gender & Age Group Breakdown</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, height: 260 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={analytics?.byGender || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={70}
                  label
                >
                  {(analytics?.byGender || []).map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[(idx + 1) % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>

            <ResponsiveContainer>
              <BarChart data={analytics?.ageGroups || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e8f2" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" name="Age Group" fill="#e8871e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Registered Users Table */}
      <div className="card-box">
        <div className="table-toolbar">
          <div className="filter-group">
            <div style={{ position: 'relative', minWidth: 220, flex: 1, maxWidth: 320 }}>
              <Search
                size={16}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--muted)',
                }}
              />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: 34, paddingRight: searchInput ? 30 : 10 }}
                placeholder="Fast search: Name, Mobile, Aadhaar, ID..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--muted)',
                    cursor: 'pointer',
                    padding: 2,
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 140 }}
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Roles</option>
              <option value="Member">Member</option>
              <option value="Volunteer">Volunteer</option>
              <option value="Booth worker">Booth worker</option>
              <option value="Supporter">Supporter</option>
            </select>

            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 140 }}
              value={genderFilter}
              onChange={(e) => {
                setGenderFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Genders</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>

            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 150 }}
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Districts</option>
              {(analytics?.districts || []).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleExportExcel}
            disabled={exporting}
          >
            <FileSpreadsheet size={16} />
            <span>Export Filtered Excel</span>
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Photo</th>
                <th>Membership ID</th>
                <th>Name</th>
                <th>Mobile</th>
                <th>Aadhaar No.</th>
                <th>Gender</th>
                <th>Role</th>
                <th>Location</th>
                <th>Registered</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 24 }}>
                    Loading registered members...
                  </td>
                </tr>
              )}
              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                    No registrations match the current filters.
                  </td>
                </tr>
              )}
              {!loading &&
                users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <img src={u.photo} alt={u.name} className="avatar-thumb" />
                    </td>
                    <td>
                      <strong>{u.membership_id}</strong>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{u.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        DOB: {String(u.dob).slice(0, 10)}
                      </div>
                    </td>
                    <td>{u.mobile}</td>
                    <td style={{ whiteSpace: 'nowrap', fontFamily: 'monospace', fontSize: '0.82rem' }}>
                      {u.aadhaar_no || '-'}
                    </td>
                    <td>{u.gender}</td>
                    <td>
                      <select
                        className="form-control"
                        style={{ padding: '4px 8px', fontSize: '0.8rem', minWidth: 120 }}
                        value={u.role}
                        disabled={updatingRoleId === u.id}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        aria-label={`Change role for ${u.name}`}
                      >
                        <option value="Member">Member</option>
                        <option value="Volunteer">Volunteer</option>
                        <option value="Booth worker">Booth worker</option>
                        <option value="Supporter">Supporter</option>
                      </select>
                    </td>
                    <td>
                      <div>
                        {u.area}, {u.taluka}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        {u.district} - {u.pin}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.84rem' }}>
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '5px 9px', fontSize: '0.8rem' }}
                          onClick={() => openEditModal(u)}
                          title="Edit member"
                        >
                          <Pencil size={13} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '5px 9px', fontSize: '0.8rem' }}
                          onClick={() => setSelectedMember(u)}
                        >
                          <CreditCard size={13} />
                          <span>Card</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          style={{ padding: '5px 8px' }}
                          onClick={() => handleDelete(u)}
                          title="Delete registration"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 14,
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <span style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
            Showing {users.length} of {pagination.total} registered members (Page {pagination.page} of{' '}
            {pagination.totalPages})
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Edit Member Modal */}
      {editingMember && (
        <div className="modal-backdrop" onClick={() => setEditingMember(null)}>
          <div
            className="modal-panel"
            style={{ maxWidth: 560, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setEditingMember(null)}
              aria-label="Close"
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '50%',
                width: 30,
                height: 30,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>
            <h3 style={{ margin: '0 0 12px', color: 'var(--brand-dark)', fontSize: '1.08rem' }}>
              Edit Member — {editingMember.membership_id}
            </h3>

            <form onSubmit={handleEditSave} className="form-grid">
              <div className="form-group full">
                <label>Full Name</label>
                <input
                  className="form-control"
                  value={editingMember.name}
                  onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Date of Birth</label>
                <input
                  type="date"
                  className="form-control"
                  value={editingMember.dob}
                  onChange={(e) => setEditingMember({ ...editingMember, dob: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Gender</label>
                <select
                  className="form-control"
                  value={editingMember.gender}
                  onChange={(e) => setEditingMember({ ...editingMember, gender: e.target.value })}
                  required
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div className="form-group">
                <label>Mobile Number</label>
                <input
                  className="form-control"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  value={editingMember.mobile}
                  onChange={(e) => setEditingMember({ ...editingMember, mobile: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Aadhaar Number (Optional)</label>
                <input
                  className="form-control"
                  pattern="[0-9]{12}"
                  maxLength={12}
                  inputMode="numeric"
                  value={editingMember.aadhaar_no || ''}
                  onChange={(e) =>
                    setEditingMember({
                      ...editingMember,
                      aadhaar_no: e.target.value.replace(/\D/g, '').slice(0, 12),
                    })
                  }
                  placeholder="12-digit Aadhaar"
                />
              </div>

              <div className="form-group">
                <label>Role</label>
                <select
                  className="form-control"
                  value={editingMember.role}
                  onChange={(e) => setEditingMember({ ...editingMember, role: e.target.value })}
                >
                  <option value="Member">Member</option>
                  <option value="Volunteer">Volunteer</option>
                  <option value="Booth worker">Booth worker</option>
                  <option value="Supporter">Supporter</option>
                </select>
              </div>

              <div className="form-group full">
                <label>Address</label>
                <input
                  className="form-control"
                  value={editingMember.address}
                  onChange={(e) => setEditingMember({ ...editingMember, address: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Ward / Village</label>
                <input
                  className="form-control"
                  value={editingMember.area}
                  onChange={(e) => setEditingMember({ ...editingMember, area: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Taluka</label>
                <input
                  className="form-control"
                  value={editingMember.taluka}
                  onChange={(e) => setEditingMember({ ...editingMember, taluka: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>District</label>
                <input
                  className="form-control"
                  value={editingMember.district}
                  onChange={(e) => setEditingMember({ ...editingMember, district: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>PIN Code</label>
                <input
                  className="form-control"
                  pattern="[1-9][0-9]{5}"
                  maxLength={6}
                  value={editingMember.pin}
                  onChange={(e) => setEditingMember({ ...editingMember, pin: e.target.value })}
                  required
                />
              </div>

              <div className="form-group full" style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" className="btn btn-outline" onClick={() => setEditingMember(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Card Preview Modal */}
      {selectedMember && (
        <div className="modal-backdrop" onClick={() => setSelectedMember(null)}>
          <div
            className="modal-panel"
            style={{ maxWidth: 620 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedMember(null)}
              aria-label="Close"
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                background: '#f2f4fa',
                border: 'none',
                borderRadius: '50%',
                width: 34,
                height: 34,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>
            <h3 style={{ margin: '0 0 14px', color: 'var(--navy)' }}>
              Member Digital Card — {selectedMember.membership_id}
            </h3>
            <MembershipCard member={selectedMember} />
          </div>
        </div>
      )}
    </div>
  );
}
