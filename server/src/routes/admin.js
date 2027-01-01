import express from 'express';
import * as XLSX from 'xlsx';
import { getPool } from '../db.js';
import { adminLogin, changeAdminPassword, requireAdmin } from '../middleware/auth.js';
import { BLOOD_GROUPS } from '../../../shared/bloodGroups.js';
import { REGIONS, describePost, findLevel, findPost } from '../../../shared/posts.js';

const router = express.Router();

const ALLOWED_GENDERS = new Set(['Female', 'Male', 'Other', 'Prefer not to say']);

// POST /api/admin/login
router.post('/login', adminLogin);

// POST /api/admin/password - change the admin password
router.post('/password', requireAdmin, changeAdminPassword);

function buildFilterWhere(query) {
  const conditions = [];
  const params = [];

  if (query.search) {
    const raw = String(query.search).trim();
    if (/^SSF-/i.test(raw)) {
      conditions.push('membership_id LIKE ?');
      params.push(`${raw}%`);
    } else if (/^[0-9]{4,12}$/.test(raw)) {
      // Fast B-tree index prefix lookup for mobile, Aadhaar, or PIN
      conditions.push('(mobile LIKE ? OR aadhaar_no LIKE ? OR pin LIKE ?)');
      params.push(`${raw}%`, `${raw}%`, `${raw}%`);
    } else {
      const prefix = `${raw}%`;
      const like = `%${raw}%`;
      conditions.push('(name LIKE ? OR district LIKE ? OR taluka LIKE ? OR area LIKE ? OR mobile LIKE ? OR aadhaar_no LIKE ?)');
      params.push(prefix, prefix, prefix, like, like, like);
    }
  }
  if (query.level === 'UNASSIGNED') {
    conditions.push('role IS NULL');
  } else if (query.level && query.level !== 'ALL') {
    conditions.push('role IN (?)');
    params.push(findLevel(query.level)?.posts.map((post) => post.code) || ['']);
  }
  if (query.role && query.role !== 'ALL') {
    conditions.push('role = ?');
    params.push(query.role);
  }
  if (query.gender && query.gender !== 'ALL') {
    conditions.push('gender = ?');
    params.push(query.gender);
  }
  if (query.district && query.district !== 'ALL') {
    conditions.push('district = ?');
    params.push(query.district);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { whereSql, params };
}

// GET /api/admin/analytics - All KPIs & chart series
router.get('/analytics', requireAdmin, async (req, res) => {
  try {
    const pool = getPool();

    const [[totals]] = await pool.query(`
      SELECT
        COUNT(*) AS totalRegistrations,
        SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) AS todayRegistrations,
        SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 ELSE 0 END) AS last7DaysRegistrations,
        SUM(CASE WHEN role IS NULL THEN 1 ELSE 0 END) AS pendingRoles,
        COUNT(DISTINCT district) AS totalDistricts,
        COUNT(DISTINCT taluka) AS totalTalukas
      FROM registrations
    `);

    const [byRole] = await pool.query(`
      SELECT role AS name, COUNT(*) AS value
      FROM registrations
      GROUP BY role
      ORDER BY value DESC
    `);

    const [byGender] = await pool.query(`
      SELECT gender AS name, COUNT(*) AS value
      FROM registrations
      GROUP BY gender
      ORDER BY value DESC
    `);

    const [byDistrict] = await pool.query(`
      SELECT district AS name, COUNT(*) AS value
      FROM registrations
      GROUP BY district
      ORDER BY value DESC
      LIMIT 10
    `);

    const [byTaluka] = await pool.query(`
      SELECT taluka, district, COUNT(*) AS value
      FROM registrations
      GROUP BY taluka, district
      ORDER BY value DESC
      LIMIT 10
    `);

    const [dailyTrend] = await pool.query(`
      SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS date, COUNT(*) AS count
      FROM registrations
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)
      GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
      ORDER BY date ASC
    `);

    const [monthlyTrend] = await pool.query(`
      SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
      FROM registrations
      WHERE created_at >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 11 MONTH)
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month ASC
    `);

    const [byBloodGroup] = await pool.query(`
      SELECT blood_group AS name, COUNT(*) AS value
      FROM registrations
      GROUP BY blood_group
    `);

    // The charts count back from the database's own date, whatever the viewer's clock says
    const [[{ today }]] = await pool.query("SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today");

    const [ageGroups] = await pool.query(`
      SELECT
        CASE
          WHEN TIMESTAMPDIFF(YEAR, dob, CURDATE()) BETWEEN 18 AND 25 THEN '18-25'
          WHEN TIMESTAMPDIFF(YEAR, dob, CURDATE()) BETWEEN 26 AND 35 THEN '26-35'
          WHEN TIMESTAMPDIFF(YEAR, dob, CURDATE()) BETWEEN 36 AND 45 THEN '36-45'
          WHEN TIMESTAMPDIFF(YEAR, dob, CURDATE()) BETWEEN 46 AND 60 THEN '46-60'
          ELSE '60+'
        END AS age_group,
        COUNT(*) AS value
      FROM registrations
      GROUP BY age_group
      ORDER BY FIELD(age_group, '18-25', '26-35', '36-45', '46-60', '60+')
    `);

    const [districtList] = await pool.query(`
      SELECT DISTINCT district FROM registrations ORDER BY district ASC
    `);

    return res.json({
      totals: {
        totalRegistrations: Number(totals.totalRegistrations || 0),
        todayRegistrations: Number(totals.todayRegistrations || 0),
        last7DaysRegistrations: Number(totals.last7DaysRegistrations || 0),
        pendingRoles: Number(totals.pendingRoles || 0),
        totalDistricts: Number(totals.totalDistricts || 0),
        totalTalukas: Number(totals.totalTalukas || 0),
      },
      byRole,
      byGender,
      byDistrict,
      byTaluka,
      byBloodGroup,
      today,
      dailyTrend,
      monthlyTrend,
      ageGroups: ageGroups.map((g) => ({ name: g.age_group, value: g.value })),
      districts: districtList.map((d) => d.district),
    });
  } catch (err) {
    console.error('Analytics error:', err);
    return res.status(500).json({ error: 'Failed to load analytics.' });
  }
});

// GET /api/admin/registrations - Paginated & filterable registered users list
router.get('/registrations', requireAdmin, async (req, res) => {
  try {
    const pool = getPool();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(5, Number(req.query.limit || 15)));
    const offset = (page - 1) * limit;

    const { whereSql, params } = buildFilterWhere(req.query);

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total FROM registrations ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT id, membership_id, name, dob, gender, blood_group, mobile, aadhaar_no, address, area, taluka, district, state, pin, role, role_district, role_area, photo, created_at
       FROM registrations
       ${whereSql}
       ORDER BY created_at DESC, id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return res.json({
      data: rows,
      pagination: {
        total: Number(countRow.total || 0),
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(Number(countRow.total || 0) / limit)),
      },
    });
  } catch (err) {
    console.error('List registrations error:', err);
    return res.status(500).json({ error: 'Failed to load registrations.' });
  }
});

// GET /api/admin/export-excel - Export all (or filtered) registrations as .xlsx
router.get('/export-excel', requireAdmin, async (req, res) => {
  try {
    const pool = getPool();
    const { whereSql, params } = buildFilterWhere(req.query);
    const baseUrl = (process.env.PUBLIC_APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');

    const [rows] = await pool.query(
      `SELECT
        membership_id,
        name,
        DATE_FORMAT(dob, '%Y-%m-%d') AS dob,
        TIMESTAMPDIFF(YEAR, dob, CURDATE()) AS age,
        gender,
        blood_group,
        mobile,
        aadhaar_no,
        address,
        area,
        taluka,
        district,
        state,
        pin,
        role,
        role_district,
        role_area,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS registered_at
       FROM registrations
       ${whereSql}
       ORDER BY created_at DESC, id DESC`,
      params
    );

    const excelRows = rows.map((r, index) => {
      const post = describePost(r, 'en');
      return {
        'Sr. No.': index + 1,
        'Membership ID': r.membership_id,
        'Full Name': r.name,
        'Date of Birth': r.dob,
        'Age': r.age,
        'Gender': r.gender,
        'Blood Group': r.blood_group || '',
        'Mobile Number': r.mobile,
        'Aadhaar No.': r.aadhaar_no || '',
        'Address': r.address,
        'Ward / Village': r.area,
        'Taluka': r.taluka,
        'District': r.district,
        'State': r.state,
        'PIN Code': r.pin,
        'Level': post?.level || '',
        'Post': post?.title || 'Not assigned',
        'Post (Marathi)': describePost(r, 'mr')?.title || '',
        'Work Area': post?.area || '',
        'Registered At': r.registered_at,
        'Digital Card URL': `${baseUrl}/card/${r.membership_id}`,
      };
    });

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelRows);

    // Auto-size columns nicely
    worksheet['!cols'] = [
      { wch: 8 },
      { wch: 18 },
      { wch: 24 },
      { wch: 14 },
      { wch: 6 },
      { wch: 16 },
      { wch: 12 },
      { wch: 14 },
      { wch: 16 },
      { wch: 32 },
      { wch: 18 },
      { wch: 16 },
      { wch: 16 },
      { wch: 14 },
      { wch: 10 },
      { wch: 34 },
      { wch: 34 },
      { wch: 34 },
      { wch: 28 },
      { wch: 20 },
      { wch: 38 },
    ];

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Registrations');

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    const dateStamp = new Date().toISOString().slice(0, 10);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="swaraj-saarthi-registrations-${dateStamp}.xlsx"`
    );
    return res.send(buffer);
  } catch (err) {
    console.error('Excel export error:', err);
    return res.status(500).json({ error: 'Failed to export Excel file.' });
  }
});

// PATCH /api/admin/registrations/:id/role - Assign, change or clear a member's post and its work area
router.patch('/registrations/:id/role', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid registration ID.' });
    }
    const role = req.body?.role || null;
    const post = role && findPost(role);
    if (role && !post) {
      return res.status(400).json({ error: 'Please select a valid post.' });
    }

    // Keep only the area details that this level uses
    const kind = post?.level.area;
    const clean = (value) => String(value || '').trim();
    const roleDistrict = kind === 'district' || kind === 'place' ? clean(req.body.role_district) : null;
    const roleArea = kind === 'region' || kind === 'place' ? clean(req.body.role_area) : null;
    if (roleDistrict === '' || roleArea === '' || (kind === 'region' && !Object.hasOwn(REGIONS, roleArea))) {
      return res.status(400).json({ error: 'Please select the work area for this post.' });
    }
    if ((roleDistrict || '').length > 120 || (roleArea || '').length > 120) {
      return res.status(400).json({ error: 'The work area is too long (max 120 characters).' });
    }

    const pool = getPool();
    if (post && !post.shared && req.body.confirm !== true) {
      const [holders] = await pool.query(
        `SELECT name, membership_id FROM registrations
         WHERE role = ? AND role_district <=> ? AND role_area <=> ? AND id != ? LIMIT 1`,
        [role, roleDistrict, roleArea, id]
      );
      if (holders.length > 0) {
        return res.status(409).json({
          error: `This post is already held by ${holders[0].name} (${holders[0].membership_id}).`,
          holder: holders[0],
        });
      }
    }

    const [result] = await pool.query(
      'UPDATE registrations SET role = ?, role_district = ?, role_area = ? WHERE id = ?',
      [role, roleDistrict, roleArea, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Registration not found.' });
    }
    return res.json({ id, role, role_district: roleDistrict, role_area: roleArea });
  } catch (err) {
    console.error('Update role error:', err);
    return res.status(500).json({ error: 'Failed to update role.' });
  }
});

// PATCH /api/admin/registrations/:id - Update member details (posts are assigned through /role above)
router.patch('/registrations/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid registration ID.' });
    }

    const pool = getPool();
    const [existingRows] = await pool.query('SELECT * FROM registrations WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Registration not found.' });
    }

    const current = existingRows[0];
    const body = req.body || {};

    const name = body.name !== undefined ? String(body.name).trim() : current.name;
    const dob = body.dob !== undefined ? String(body.dob).slice(0, 10) : String(current.dob).slice(0, 10);
    const gender = body.gender !== undefined ? body.gender : current.gender;
    const blood_group = body.blood_group !== undefined ? body.blood_group || null : current.blood_group;
    const mobile = body.mobile !== undefined ? String(body.mobile).trim() : current.mobile;
    const aadhaar_no =
      body.aadhaar_no !== undefined
        ? String(body.aadhaar_no || '').replace(/\s+/g, '').trim()
        : current.aadhaar_no || '';
    const address = body.address !== undefined ? String(body.address).trim() : current.address;
    const area = body.area !== undefined ? String(body.area).trim() : current.area;
    const taluka = body.taluka !== undefined ? String(body.taluka).trim() : current.taluka;
    const district = body.district !== undefined ? String(body.district).trim() : current.district;
    const state = body.state !== undefined ? String(body.state).trim() : current.state;
    const pin = body.pin !== undefined ? String(body.pin).trim() : current.pin;

    if (!name || name.length > 100) {
      return res.status(400).json({ error: 'Please enter a valid full name (max 100 characters).' });
    }
    if (!ALLOWED_GENDERS.has(gender)) {
      return res.status(400).json({ error: 'Please select a valid gender.' });
    }
    // Members registered before this field existed may still have it empty
    if (blood_group !== null && !BLOOD_GROUPS.includes(blood_group)) {
      return res.status(400).json({ error: 'Please select a valid blood group.' });
    }
    if (!/^[6-9][0-9]{9}$/.test(mobile)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (aadhaar_no && !/^[0-9]{12}$/.test(aadhaar_no)) {
      return res.status(400).json({ error: 'Aadhaar number must be exactly 12 digits.' });
    }
    if (!address || address.length > 300) {
      return res.status(400).json({ error: 'Please enter a valid address (max 300 characters).' });
    }
    if (!area || !taluka || !district) {
      return res.status(400).json({ error: 'Ward/Village, Taluka, and District are required.' });
    }
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      return res.status(400).json({ error: 'Please enter a valid 6-digit PIN code.' });
    }

    const [dupMobile] = await pool.query(
      'SELECT id FROM registrations WHERE mobile = ? AND id != ? LIMIT 1',
      [mobile, id]
    );
    if (dupMobile.length > 0) {
      return res.status(409).json({ error: 'Another member is already registered with this mobile number.' });
    }

    await pool.query(
      `UPDATE registrations
       SET name = ?, dob = ?, gender = ?, blood_group = ?, mobile = ?, aadhaar_no = ?, address = ?, area = ?, taluka = ?, district = ?, state = ?, pin = ?
       WHERE id = ?`,
      [name, dob, gender, blood_group, mobile, aadhaar_no || null, address, area, taluka, district, state || 'Maharashtra', pin, id]
    );

    const [updatedRows] = await pool.query(
      `SELECT id, membership_id, name, dob, gender, blood_group, mobile, aadhaar_no, address, area, taluka, district, state, pin, role, role_district, role_area, photo, created_at
       FROM registrations WHERE id = ? LIMIT 1`,
      [id]
    );

    return res.json({ message: 'Registration updated successfully.', member: updatedRows[0] });
  } catch (err) {
    console.error('Update registration error:', err);
    return res.status(500).json({ error: 'Failed to update registration.' });
  }
});

// DELETE /api/admin/registrations/:id - Delete a registration
router.delete('/registrations/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid registration ID.' });
    }
    const pool = getPool();
    const [result] = await pool.query('DELETE FROM registrations WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Registration not found.' });
    }
    return res.json({ message: 'Registration deleted successfully.' });
  } catch (err) {
    console.error('Delete registration error:', err);
    return res.status(500).json({ error: 'Failed to delete registration.' });
  }
});

export default router;
