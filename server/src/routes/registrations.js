import express from 'express';
import { getPool } from '../db.js';

const router = express.Router();

const ALLOWED_GENDERS = new Set(['Female', 'Male', 'Other', 'Prefer not to say']);
const ALLOWED_ROLES = new Set(['Member', 'Volunteer', 'Booth worker', 'Supporter']);

function isAdult(dobStr) {
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age >= 18 && age <= 120;
}

function generateMembershipId() {
  const year = new Date().getFullYear();
  const randomDigits = String(Math.floor(100000 + Math.random() * 900000));
  return `SSF-${year}-${randomDigits}`;
}

function toPublicMember(row) {
  if (!row) return null;
  const { aadhaar_no, ...rest } = row;
  return {
    ...rest,
    aadhaar_last4: aadhaar_no ? String(aadhaar_no).slice(-4) : null,
  };
}

// POST /api/registrations - Register a new member
router.post('/', async (req, res) => {
  try {
    const {
      name,
      dob,
      gender,
      mobile,
      aadhaar_no,
      address,
      area,
      taluka,
      district,
      state,
      pin,
      role,
      photo,
      consent,
    } = req.body || {};

    const cleanName = String(name || '').trim();
    const cleanMobile = String(mobile || '').trim();
    const cleanAadhaar = String(aadhaar_no || '').replace(/\s+/g, '').trim();
    const cleanAddress = String(address || '').trim();
    const cleanArea = String(area || '').trim();
    const cleanTaluka = String(taluka || '').trim();
    const cleanDistrict = String(district || '').trim();
    const cleanState = String(state || 'Maharashtra').trim() || 'Maharashtra';
    const cleanPin = String(pin || '').trim();
    const cleanRole = ALLOWED_ROLES.has(role) ? role : 'Member';

    if (!cleanName || cleanName.length > 100) {
      return res.status(400).json({ error: 'Please enter a valid full name (max 100 characters).' });
    }
    if (!isAdult(dob)) {
      return res.status(400).json({ error: 'Applicant must be at least 18 years old.' });
    }
    if (!ALLOWED_GENDERS.has(gender)) {
      return res.status(400).json({ error: 'Please select a valid gender.' });
    }
    if (!/^[6-9][0-9]{9}$/.test(cleanMobile)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (cleanAadhaar && !/^[0-9]{12}$/.test(cleanAadhaar)) {
      return res.status(400).json({ error: 'Aadhaar number must be exactly 12 digits.' });
    }
    if (!cleanAddress || cleanAddress.length > 300) {
      return res.status(400).json({ error: 'Please enter a valid address (max 300 characters).' });
    }
    if (!cleanArea || !cleanTaluka || !cleanDistrict) {
      return res.status(400).json({ error: 'Ward/Village, Taluka, and District are required.' });
    }
    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      return res.status(400).json({ error: 'Please enter a valid 6-digit PIN code.' });
    }
    if (!photo || typeof photo !== 'string' || !photo.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Please upload a valid passport-style photo.' });
    }
    if (photo.length > 2_500_000) {
      return res.status(400).json({ error: 'Photo is too large. Please upload a smaller image.' });
    }
    if (!consent) {
      return res.status(400).json({ error: 'Consent is required to submit registration.' });
    }

    const pool = getPool();
    const [existing] = await pool.query(
      'SELECT membership_id FROM registrations WHERE mobile = ? LIMIT 1',
      [cleanMobile]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        error: `This mobile number is already registered (ID: ${existing[0].membership_id}).`,
        membershipId: existing[0].membership_id,
      });
    }

    let membershipId = generateMembershipId();
    for (let i = 0; i < 5; i++) {
      const [dup] = await pool.query(
        'SELECT id FROM registrations WHERE membership_id = ? LIMIT 1',
        [membershipId]
      );
      if (dup.length === 0) break;
      membershipId = generateMembershipId();
    }

    const [result] = await pool.query(
      `INSERT INTO registrations
        (membership_id, name, dob, gender, mobile, aadhaar_no, address, area, taluka, district, state, pin, role, photo, consent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        membershipId,
        cleanName,
        dob,
        gender,
        cleanMobile,
        cleanAadhaar || null,
        cleanAddress,
        cleanArea,
        cleanTaluka,
        cleanDistrict,
        cleanState,
        cleanPin,
        cleanRole,
        photo,
        Boolean(consent),
      ]
    );

    const [rows] = await pool.query(
      `SELECT id, membership_id, name, dob, gender, mobile, aadhaar_no, address, area, taluka, district, state, pin, role, photo, created_at
       FROM registrations WHERE id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      message: 'Registration successful.',
      member: toPublicMember(rows[0]),
    });
  } catch (err) {
    console.error('Error creating registration:', err);
    return res.status(500).json({ error: 'Failed to save registration. Please try again.' });
  }
});

// GET /api/registrations/lookup?q=... - Lookup card by membership ID or mobile number
router.get('/lookup', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) {
      return res.status(400).json({ error: 'Enter a Membership ID or Mobile number.' });
    }

    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, membership_id, name, dob, gender, mobile, aadhaar_no, address, area, taluka, district, state, pin, role, photo, created_at
       FROM registrations
       WHERE membership_id = ? OR mobile = ?
       LIMIT 1`,
      [q, q]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'No membership card found for that ID or mobile number.' });
    }

    return res.json({ member: toPublicMember(rows[0]) });
  } catch (err) {
    console.error('Lookup error:', err);
    return res.status(500).json({ error: 'Failed to look up membership card.' });
  }
});

// GET /api/registrations/card/:membershipId - Public verified card data
router.get('/card/:membershipId', async (req, res) => {
  try {
    const membershipId = String(req.params.membershipId || '').trim();
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, membership_id, name, dob, gender, mobile, aadhaar_no, address, area, taluka, district, state, pin, role, photo, created_at
       FROM registrations
       WHERE membership_id = ?
       LIMIT 1`,
      [membershipId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Membership card not found.' });
    }

    return res.json({ member: toPublicMember(rows[0]) });
  } catch (err) {
    console.error('Card fetch error:', err);
    return res.status(500).json({ error: 'Failed to load membership card.' });
  }
});

export default router;
