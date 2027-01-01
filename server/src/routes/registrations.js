import express from 'express';
import crypto from 'crypto';
import { getPool } from '../db.js';
import { BLOOD_GROUPS } from '../../../shared/bloodGroups.js';

const router = express.Router();

const ALLOWED_GENDERS = new Set(['Female', 'Male', 'Other', 'Prefer not to say']);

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
  const num = crypto.randomInt(100000, 999999);
  const suffix = crypto.randomBytes(1).toString('hex').toUpperCase();
  return `SSF-${year}-${num}${suffix}`;
}

function toPublicMember(row) {
  if (!row) return null;
  const { aadhaar_no, ...rest } = row;
  return {
    ...rest,
    aadhaar_last4: aadhaar_no ? String(aadhaar_no).slice(-4) : null,
  };
}

// POST /api/registrations - High-concurrency single-query registration
router.post('/', async (req, res) => {
  try {
    const {
      name,
      dob,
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

    if (!cleanName || cleanName.length > 100) {
      return res.status(400).json({ error: 'Please enter a valid full name (max 100 characters).' });
    }
    if (!isAdult(dob)) {
      return res.status(400).json({ error: 'Applicant must be at least 18 years old.' });
    }
    if (!ALLOWED_GENDERS.has(gender)) {
      return res.status(400).json({ error: 'Please select a valid gender.' });
    }
    if (!BLOOD_GROUPS.includes(blood_group)) {
      return res.status(400).json({ error: 'Please select a valid blood group.' });
    }
    if (!/^[6-9][0-9]{9}$/.test(cleanMobile)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (!/^[0-9]{12}$/.test(cleanAadhaar)) {
      return res.status(400).json({ error: 'Please enter a valid 12-digit Aadhaar number.' });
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
    let membershipId = generateMembershipId();
    let insertResult = null;

    // Single INSERT with retry only on rare membership_id collision
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const [result] = await pool.query(
          `INSERT INTO registrations
            (membership_id, name, dob, gender, blood_group, mobile, aadhaar_no, address, area, taluka, district, state, pin, photo, consent)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            membershipId,
            cleanName,
            dob,
            gender,
            blood_group,
            cleanMobile,
            cleanAadhaar,
            cleanAddress,
            cleanArea,
            cleanTaluka,
            cleanDistrict,
            cleanState,
            cleanPin,
            photo,
            Boolean(consent),
          ]
        );
        insertResult = result;
        break;
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          if (String(err.message).includes('mobile')) {
            const [existing] = await pool.query(
              'SELECT membership_id FROM registrations WHERE mobile = ? LIMIT 1',
              [cleanMobile]
            );
            return res.status(409).json({
              error: `This mobile number is already registered (ID: ${existing[0]?.membership_id || ''}).`,
              membershipId: existing[0]?.membership_id,
            });
          }
          membershipId = generateMembershipId();
          continue;
        }
        throw err;
      }
    }

    return res.status(201).json({
      message: 'Registration successful.',
      member: {
        id: insertResult.insertId,
        membership_id: membershipId,
        name: cleanName,
        dob,
        gender,
        blood_group,
        mobile: cleanMobile,
        aadhaar_last4: cleanAadhaar.slice(-4),
        address: cleanAddress,
        area: cleanArea,
        taluka: cleanTaluka,
        district: cleanDistrict,
        state: cleanState,
        pin: cleanPin,
        role: null,
        photo,
        created_at: new Date().toISOString(),
      },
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
      `SELECT id, membership_id, name, dob, gender, blood_group, mobile, aadhaar_no, address, area, taluka, district, state, pin, role, role_district, role_area, photo, created_at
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
      `SELECT id, membership_id, name, dob, gender, blood_group, mobile, aadhaar_no, address, area, taluka, district, state, pin, role, role_district, role_area, photo, created_at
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
