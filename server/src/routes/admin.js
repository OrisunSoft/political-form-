import express from 'express';
import jwt from 'jsonwebtoken';
import * as XLSX from 'xlsx';
import { getPool } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// POST /api/admin/login
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const expectedUser = process.env.ADMIN_USERNAME || 'admin';
  const expectedPass = process.env.ADMIN_PASSWORD || 'admin123';

  if (username !== expectedUser || password !== expectedPass) {
    return res.status(401).json({ error: 'Invalid admin username or password.' });
  }

  const token = jwt.sign(
    { username, role: 'admin' },
    process.env.JWT_SECRET || 'swaraj-saarthi-super-secret-jwt-key-2026',
    { expiresIn: '12h' }
  );

  return res.json({ token, username });
});

function buildFilterWhere(query) {
  const conditions = [];
  const params = [];

  if (query.search) {
    const like = `%${String(query.search).trim()}%`;
    conditions.push('(name LIKE ? OR mobile LIKE ? OR membership_id LIKE ? OR district LIKE ? OR taluka LIKE ? OR area LIKE ?)');
    params.push(like, like, like, like, like, like);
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
      SELECT CONCAT(taluka, ' (', district, ')') AS name, COUNT(*) AS value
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

    const [ageGroups] = await pool.query(`
      SELECT
        CASE
          WHEN TIMESTAMPDIFF(YEAR, dob, CURDATE()) BETWEEN 18 AND 25 THEN '18-25'
          WHEN TIMESTAMPDIFF(YEAR, dob, CURDATE()) BETWEEN 26 AND 35 THEN '26-35'
          WHEN TIMESTAMPDIFF(YEAR, dob, CURDATE()) BETWEEN 36 AND 45 THEN '36-45'
          WHEN TIMESTAMPDIFF(YEAR, dob, CURDATE()) BETWEEN 46 AND 60 THEN '46-60'
          ELSE '60+'
        END AS name,
        COUNT(*) AS value
      FROM registrations
      GROUP BY name
      ORDER BY FIELD(name, '18-25', '26-35', '36-45', '46-60', '60+')
    `);

    const [districtList] = await pool.query(`
      SELECT DISTINCT district FROM registrations ORDER BY district ASC
    `);

    return res.json({
      totals: {
        totalRegistrations: Number(totals.totalRegistrations || 0),
        todayRegistrations: Number(totals.todayRegistrations || 0),
        last7DaysRegistrations: Number(totals.last7DaysRegistrations || 0),
        totalDistricts: Number(totals.totalDistricts || 0),
        totalTalukas: Number(totals.totalTalukas || 0),
      },
      byRole,
      byGender,
      byDistrict,
      byTaluka,
      dailyTrend,
      ageGroups,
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
      `SELECT id, membership_id, name, dob, gender, mobile, address, area, taluka, district, state, pin, role, photo, created_at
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
        mobile,
        address,
        area,
        taluka,
        district,
        state,
        pin,
        role,
        DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS registered_at
       FROM registrations
       ${whereSql}
       ORDER BY created_at DESC, id DESC`,
      params
    );

    const excelRows = rows.map((r, index) => ({
      'Sr. No.': index + 1,
      'Membership ID': r.membership_id,
      'Full Name': r.name,
      'Date of Birth': r.dob,
      'Age': r.age,
      'Gender': r.gender,
      'Mobile Number': r.mobile,
      'Address': r.address,
      'Ward / Village': r.area,
      'Taluka': r.taluka,
      'District': r.district,
      'State': r.state,
      'PIN Code': r.pin,
      'Role': r.role,
      'Registered At': r.registered_at,
      'Digital Card URL': `${baseUrl}/card/${r.membership_id}`,
    }));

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
      { wch: 14 },
      { wch: 32 },
      { wch: 18 },
      { wch: 16 },
      { wch: 16 },
      { wch: 14 },
      { wch: 10 },
      { wch: 14 },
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
