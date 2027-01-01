import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, CreditCard, FileSpreadsheet, KeyRound, Pencil, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { apiRequest, downloadAdminExcel, getAdminToken, setAdminToken } from '../api.js';
import ChangePasswordDialog from '../components/ChangePasswordDialog.jsx';
import MembershipCard from '../components/MembershipCard.jsx';
import Modal from '../components/Modal.jsx';
import PostDialog from '../components/PostDialog.jsx';
import Select from '../components/Select.jsx';
import { usePresence } from '../usePresence.js';
import { GENDER_LABELS } from '../data/roles.js';
import { BLOOD_GROUPS, bloodGroupName } from '../../../shared/bloodGroups.js';
import { LEVELS, describePost, findLevel } from '../../../shared/posts.js';
import { useLanguage } from '../context/LanguageContext.jsx';

// The chart library loads only when the reports are opened
const AdminReports = lazy(() => import('../components/AdminReports.jsx'));

const EMPTY_FILTERS = { level: 'ALL', role: 'ALL', gender: 'ALL', district: 'ALL' };
const EDIT_FIELDS = ['name', 'dob', 'gender', 'blood_group', 'mobile', 'aadhaar_no', 'address', 'area', 'taluka', 'district', 'state', 'pin'];

function formatDate(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? '-'
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replaceAll('/', '-');
}

function PostButton({ member, lang, onClick }) {
  const post = describePost(member, lang);
  return (
    <button type="button" className={`post-btn ${post ? '' : 'pending'}`} onClick={onClick}>
      <span>
        {post ? post.title : lang === 'mr' ? 'पद द्या' : 'Assign post'}
        {post && !post.general && <small>{post.area || post.level}</small>}
      </span>
      <ChevronDown size={17} aria-hidden="true" />
    </button>
  );
}

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const { isMr } = useLanguage();
  const lang = isMr ? 'mr' : 'en';
  const t = (mr, en) => (isMr ? mr : en);
  const label = (labels, value) => labels[value]?.[isMr ? 'mr' : 'en'] || value;

  const [tab, setTab] = useState('members');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [error, setError] = useState('');
  const [editError, setEditError] = useState('');
  const [notice, setNotice] = useState('');
  const [cardMember, setCardMember] = useState(null);
  const [editing, setEditing] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const editModal = usePresence(editing);
  const cardModal = usePresence(cardMember);
  const postModal = usePresence(assigning);
  const deleteModal = usePresence(deleting);
  const passwordModal = usePresence(changingPassword);
  const toast = usePresence(notice);
  const draft = editModal.shown;

  // Every admin call goes through here so an expired session always returns to the login page
  const adminRequest = useCallback(
    async (path, options = {}) => {
      try {
        return await apiRequest(`/api/admin${path}`, { ...options, auth: true });
      } catch (err) {
        if (err.status === 401 || err.status === 403) {
          setAdminToken('');
          navigate('/admin/login', { replace: true });
        }
        throw err;
      }
    },
    [navigate]
  );

  const loadAnalytics = useCallback(async () => {
    try {
      setAnalytics(await adminRequest('/analytics'));
    } catch (err) {
      setError(err.message);
    }
  }, [adminRequest]);

  const loadMembers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ page: String(page), limit: '12' });
      if (search.trim()) params.set('search', search.trim());
      Object.entries(filters).forEach(([key, value]) => value !== 'ALL' && params.set(key, value));
      const res = await adminRequest(`/registrations?${params}`);
      setUsers(res.data);
      setPagination(res.pagination);
      if (page > res.pagination.totalPages) setPage(res.pagination.totalPages);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [adminRequest, page, search, filters]);

  useEffect(() => {
    if (!getAdminToken()) {
      navigate('/admin/login', { replace: true });
      return;
    }
    loadAnalytics();
  }, [loadAnalytics, navigate]);

  useEffect(() => {
    if (getAdminToken()) loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const changeFilter = (key, value) => {
    // Posts belong to a level, so a new level clears the chosen post
    setFilters((prev) => ({ ...prev, ...(key === 'level' && { role: 'ALL' }), [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const showPending = () => {
    setTab('members');
    setSearchInput('');
    setFilters({ ...EMPTY_FILTERS, level: 'UNASSIGNED' });
    setPage(1);
  };

  // PostDialog shows any error, including "already held by someone else"
  const handlePostSave = async (member, values) => {
    const saved = await adminRequest(`/registrations/${member.id}/role`, {
      method: 'PATCH',
      body: JSON.stringify(values),
    });
    const post = describePost(saved, lang);
    setAssigning(null);
    setError('');
    setNotice(
      post
        ? t(`${member.name}: "${post.title}" पद जतन झाले.`, `${member.name}: post saved as ${post.title}.`)
        : t(`${member.name}: पद काढले.`, `${member.name}: post removed.`)
    );
    loadAnalytics();
    loadMembers();
  };

  // ChangePasswordDialog shows any error. Other devices are signed out; this one gets a new session.
  const handlePasswordSave = async (current, next) => {
    const { token } = await adminRequest('/password', {
      method: 'POST',
      body: JSON.stringify({ current_password: current, new_password: next }),
    });
    setAdminToken(token);
    setChangingPassword(false);
    setNotice(t('पासवर्ड बदलला.', 'Password changed.'));
  };

  const handleDelete = async (member) => {
    try {
      setDeleteBusy(true);
      setError('');
      await adminRequest(`/registrations/${member.id}`, { method: 'DELETE' });
      setNotice(t('नोंदणी हटवली.', 'Registration deleted.'));
      loadAnalytics();
      loadMembers();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(null);
      setDeleteBusy(false);
    }
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    try {
      setSavingEdit(true);
      setEditError('');
      await adminRequest(`/registrations/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify(Object.fromEntries(EDIT_FIELDS.map((key) => [key, editing[key] ?? '']))),
      });
      setEditing(null);
      setNotice(t('माहिती जतन झाली.', 'Details saved.'));
      loadAnalytics();
      loadMembers();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      setError('');
      await downloadAdminExcel({ search: search.trim(), ...filters });
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  };

  const totals = analytics?.totals;
  const filterCount = Object.values(filters).filter((v) => v !== 'ALL').length;
  const isFiltered = Boolean(search.trim()) || filterCount > 0;
  const editInput = (key, mr, en, props = {}) => (
    <div className={`form-group ${props.full ? 'full' : ''}`}>
      <label htmlFor={`edit-${key}`}>{t(mr, en)}</label>
      <input
        id={`edit-${key}`}
        className="form-control"
        value={draft[key] || ''}
        onChange={(e) => setEditing({ ...editing, [key]: e.target.value })}
        required
        {...props.input}
      />
    </div>
  );

  return (
    <main className="admin-page">
      <div className="page-width admin-main">
        <div className="admin-head">
          <h1>{t('सदस्य व्यवस्थापन', 'Member management')}</h1>
          <div className="admin-head-actions">
            <button type="button" className="btn btn-outline" onClick={() => setChangingPassword(true)}>
              <KeyRound size={17} aria-hidden="true" />
              <span>{t('पासवर्ड बदला', 'Change password')}</span>
            </button>
            <button type="button" className="btn btn-outline" onClick={handleExport} disabled={exporting}>
              <FileSpreadsheet size={17} aria-hidden="true" />
              <span>{exporting ? t('तयार होत आहे...', 'Exporting...') : t('Excel डाउनलोड', 'Download Excel')}</span>
            </button>
          </div>
        </div>

        <dl className="stat-row">
          <div>
            <dt>{t('एकूण सदस्य', 'Total members')}</dt>
            <dd>{totals?.totalRegistrations.toLocaleString('en-IN') ?? '-'}</dd>
          </div>
          <div>
            <dt>{t('आजची नोंदणी', 'Registered today')}</dt>
            <dd>{totals?.todayRegistrations.toLocaleString('en-IN') ?? '-'}</dd>
          </div>
          <div>
            <dt>{t('मागील ७ दिवस', 'Last 7 days')}</dt>
            <dd>{totals?.last7DaysRegistrations.toLocaleString('en-IN') ?? '-'}</dd>
          </div>
          <div>
            <dt>{t('पद देणे बाकी', 'Post not assigned')}</dt>
            <dd>
              {totals?.pendingRoles.toLocaleString('en-IN') ?? '-'}
              {totals?.pendingRoles > 0 && (
                <button type="button" className="text-btn" onClick={showPending}>
                  {t('यादी पहा', 'View list')}
                </button>
              )}
            </dd>
          </div>
        </dl>

        <div className="tabs" role="tablist">
          {[
            ['members', t('सदस्य', 'Members')],
            ['reports', t('अहवाल', 'Reports')],
          ].map(([key, text]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
              {text}
            </button>
          ))}
        </div>

        {error && <div className="alert alert-error admin-alert" role="alert">{error}</div>}
        <div className="toast-region" role="status">{toast.shown && <div className={`toast ${toast.closing ? 'closing' : ''}`}>{toast.shown}</div>}</div>

        {tab === 'members' && (
          <section className="card-box admin-table-card enter">
            <div className={`admin-toolbar ${showFilters ? 'open' : ''}`}>
              <div className="search-box">
                <Search size={18} aria-hidden="true" />
                <input
                  type="search"
                  className="form-control"
                  aria-label={t('सदस्य शोधा', 'Search members')}
                  placeholder={t('नाव, मोबाईल किंवा सदस्य क्रमांक', 'Name, mobile or membership ID')}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>
              <button type="button" className="btn btn-outline filter-toggle" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>
                <SlidersHorizontal size={16} aria-hidden="true" />
                <span>{t('फिल्टर', 'Filters')}{filterCount > 0 && ` (${filterCount})`}</span>
              </button>
              <Select
                aria-label={t('स्तर', 'Level')}
                value={filters.level}
                onChange={(e) => changeFilter('level', e.target.value)}
              >
                <option value="ALL">{t('सर्व स्तर', 'All levels')}</option>
                <option value="UNASSIGNED">{t('पद दिलेले नाही', 'Not assigned')}</option>
                {LEVELS.map((l) => (
                  <option key={l.code} value={l.code}>{l[lang]}</option>
                ))}
              </Select>
              <Select
                aria-label={t('पद', 'Post')}
                value={filters.role}
                disabled={!findLevel(filters.level)}
                onChange={(e) => changeFilter('role', e.target.value)}
              >
                <option value="ALL">{t('सर्व पदे', 'All posts')}</option>
                {findLevel(filters.level)?.posts.map((post) => (
                  <option key={post.code} value={post.code}>{post[lang]}</option>
                ))}
              </Select>
              <Select
                aria-label={t('लिंग', 'Gender')}
                value={filters.gender}
                onChange={(e) => changeFilter('gender', e.target.value)}
              >
                <option value="ALL">{t('सर्व लिंग', 'All genders')}</option>
                {Object.keys(GENDER_LABELS).map((g) => (
                  <option key={g} value={g}>{label(GENDER_LABELS, g)}</option>
                ))}
              </Select>
              <Select
                aria-label={t('जिल्हा', 'District')}
                value={filters.district}
                onChange={(e) => changeFilter('district', e.target.value)}
              >
                <option value="ALL">{t('सर्व जिल्हे', 'All districts')}</option>
                {(analytics?.districts || []).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </Select>
              {isFiltered && (
                <button type="button" className="btn btn-outline clear-btn" onClick={clearFilters}>
                  <X size={16} aria-hidden="true" />
                  <span>{t('निवड काढा', 'Clear')}</span>
                </button>
              )}
            </div>

            <table className="members-table" aria-busy={loading}>
              <thead>
                <tr>
                  <th>{t('सदस्य', 'Member')}</th>
                  <th>{t('मोबाईल', 'Mobile')}</th>
                  <th>{t('आधार क्रमांक', 'Aadhaar number')}</th>
                  <th>{t('ठिकाण', 'Location')}</th>
                  <th className="cell-extra">{t('रक्तगट', 'Blood group')}</th>
                  <th className="cell-extra">{t('नोंदणी', 'Registered')}</th>
                  <th>{t('पद', 'Post')}</th>
                  <th>{t('कृती', 'Actions')}</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 && (
                  <tr>
                    <td colSpan={8} className="table-empty">
                      {loading
                        ? t('सदस्य लोड होत आहेत...', 'Loading members...')
                        : isFiltered
                          ? t('या निवडीशी जुळणारे सदस्य नाहीत.', 'No members match these filters.')
                          : t('अजून एकही नोंदणी झालेली नाही.', 'No registrations yet.')}
                    </td>
                  </tr>
                )}
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="cell-member">
                      <div className="member-cell">
                        <img src={u.photo} alt="" />
                        <div>
                          <strong>{u.name}</strong>
                          <span>{u.membership_id}</span>
                        </div>
                      </div>
                    </td>
                    <td className="cell-meta">{u.mobile}</td>
                    {/* The full number is for admins only; the card and public pages get just the last 4 digits */}
                    <td className="cell-meta cell-aadhaar">
                      <span className="cell-label">{t('आधार', 'Aadhaar')} </span>
                      {u.aadhaar_no ? u.aadhaar_no.replace(/(\d{4})(?=\d)/g, '$1 ') : '-'}
                    </td>
                    <td className="cell-meta">{u.taluka}, {u.district}</td>
                    <td className="cell-meta cell-extra">{u.blood_group ? bloodGroupName(u.blood_group, lang) : '-'}</td>
                    <td className="cell-meta cell-extra">{formatDate(u.created_at)}</td>
                    <td className="cell-post">
                      <PostButton member={u} lang={lang} onClick={() => setAssigning(u)} />
                    </td>
                    <td className="cell-actions">
                      <div className="row-actions">
                        <button type="button" className="icon-btn" onClick={() => setCardMember(u)} title={t('ओळखपत्र पहा', 'View card')} aria-label={t(`${u.name} यांचे ओळखपत्र`, `View card of ${u.name}`)}>
                          <CreditCard size={18} />
                        </button>
                        <button type="button" className="icon-btn" onClick={() => { setEditError(''); setEditing(u); }} title={t('माहिती बदला', 'Edit')} aria-label={t(`${u.name} यांची माहिती बदला`, `Edit ${u.name}`)}>
                          <Pencil size={18} />
                        </button>
                        <button type="button" className="icon-btn danger" onClick={() => setDeleting(u)} title={t('हटवा', 'Delete')} aria-label={t(`${u.name} यांची नोंदणी हटवा`, `Delete ${u.name}`)}>
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="pager">
              <span>
                {t(
                  `एकूण ${pagination.total} सदस्य, पान ${pagination.page} / ${pagination.totalPages}`,
                  `${pagination.total} members, page ${pagination.page} of ${pagination.totalPages}`
                )}
              </span>
              <button type="button" className="btn btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                {t('मागे', 'Previous')}
              </button>
              <button type="button" className="btn btn-outline" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}>
                {t('पुढे', 'Next')}
              </button>
            </div>
          </section>
        )}

        {tab === 'reports' && analytics && (
          <Suspense fallback={<p className="report-empty">{t('अहवाल लोड होत आहे...', 'Loading reports...')}</p>}>
            <AdminReports analytics={analytics} onShowPending={showPending} />
          </Suspense>
        )}

        {draft && (
          <Modal closing={editModal.closing} title={t('सदस्याची माहिती बदला', 'Edit member')} closeLabel={t('बंद करा', 'Close')} width={820} onClose={() => setEditing(null)}>
            <form className="edit-form" onSubmit={handleEditSave}>
              <div className="form-grid">
                {editInput('name', 'पूर्ण नाव', 'Full name', { full: true, input: { maxLength: 100 } })}
                {editInput('dob', 'जन्मतारीख', 'Date of birth', { input: { type: 'date' } })}
                <div className="form-group">
                  <label htmlFor="edit-gender">{t('लिंग', 'Gender')}</label>
                  <Select id="edit-gender" value={draft.gender} onChange={(e) => setEditing({ ...editing, gender: e.target.value })}>
                    {Object.keys(GENDER_LABELS).map((g) => (
                      <option key={g} value={g}>{label(GENDER_LABELS, g)}</option>
                    ))}
                  </Select>
                </div>
                {editInput('mobile', 'मोबाईल क्रमांक', 'Mobile number', { input: { pattern: '[6-9][0-9]{9}', maxLength: 10, inputMode: 'numeric' } })}
                {editInput('aadhaar_no', 'आधार क्रमांक', 'Aadhaar number', { input: { pattern: '[0-9]{12}', maxLength: 12, inputMode: 'numeric', required: false } })}
                <div className="form-group blood">
                  <label htmlFor="edit-blood">{t('रक्तगट', 'Blood group')}</label>
                  <Select id="edit-blood" value={draft.blood_group || ''} onChange={(e) => setEditing({ ...editing, blood_group: e.target.value })}>
                    <option value="">{t('नोंदवलेला नाही', 'Not recorded')}</option>
                    {BLOOD_GROUPS.map((group) => (
                      <option key={group} value={group}>{bloodGroupName(group, lang)}</option>
                    ))}
                  </Select>
                </div>
                {editInput('address', 'पत्ता', 'Address', { full: true, input: { maxLength: 300 } })}
                {editInput('area', 'प्रभाग किंवा गाव', 'Ward or village')}
                {editInput('taluka', 'तालुका', 'Taluka')}
                {editInput('district', 'जिल्हा', 'District')}
                {editInput('pin', 'पिन कोड', 'PIN code', { input: { pattern: '[1-9][0-9]{5}', maxLength: 6, inputMode: 'numeric' } })}
              </div>
              {editError && <div className="alert alert-error" role="alert">{editError}</div>}
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>{t('रद्द करा', 'Cancel')}</button>
                <button type="submit" className="btn btn-primary" disabled={savingEdit}>
                  {savingEdit ? t('जतन होत आहे...', 'Saving...') : t('जतन करा', 'Save')}
                </button>
              </div>
            </form>
          </Modal>
        )}

        {postModal.shown && (
          <PostDialog
            key={postModal.shown.id}
            member={postModal.shown}
            closing={postModal.closing}
            onSave={handlePostSave}
            onClose={() => setAssigning(null)}
          />
        )}

        {passwordModal.shown && (
          <ChangePasswordDialog
            closing={passwordModal.closing}
            onSave={handlePasswordSave}
            onClose={() => setChangingPassword(false)}
          />
        )}

        {cardModal.shown && (
          <Modal closing={cardModal.closing} title={t('डिजिटल ओळखपत्र', 'Digital ID card')} closeLabel={t('बंद करा', 'Close')} width={980} onClose={() => setCardMember(null)}>
            <MembershipCard member={cardModal.shown} fit />
          </Modal>
        )}

        {deleteModal.shown && (
          <Modal closing={deleteModal.closing} title={t('नोंदणी हटवायची का?', 'Delete registration?')} closeLabel={t('बंद करा', 'Close')} width={420} onClose={() => setDeleting(null)}>
            <p className="delete-text">
              <strong>{deleteModal.shown.name}</strong> ({deleteModal.shown.membership_id})
              <br />
              {t('ही नोंदणी कायमची हटेल. ती परत आणता येणार नाही.', 'This permanently deletes the registration. It cannot be restored.')}
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={() => setDeleting(null)}>{t('रद्द करा', 'Cancel')}</button>
              <button type="button" className="btn btn-primary" disabled={deleteBusy || !deleting} onClick={() => handleDelete(deleting)}>
                {deleteBusy ? t('हटवत आहे...', 'Deleting...') : t('हटवा', 'Delete')}
              </button>
            </div>
          </Modal>
        )}
      </div>
    </main>
  );
}
