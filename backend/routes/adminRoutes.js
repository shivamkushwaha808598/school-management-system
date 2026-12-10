const express = require('express');
const bcrypt = require('bcryptjs');
const { pool: db } = require('../config/db');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// Auto-migrate required columns & tables in TiDB safely
(async () => {
  const queries = [
    "ALTER TABLE users ADD COLUMN father_name VARCHAR(100) NULL",
    "ALTER TABLE users ADD COLUMN roll_number VARCHAR(50) NULL",
    "ALTER TABLE users ADD COLUMN status VARCHAR(20) DEFAULT 'active'",
    "ALTER TABLE users ADD COLUMN academic_year VARCHAR(20) DEFAULT '2026-27'",
    "ALTER TABLE fees ADD COLUMN paid_amount DECIMAL(10,2) DEFAULT 0",
    "ALTER TABLE fees ADD COLUMN fine_amount DECIMAL(10,2) DEFAULT 0",
    "ALTER TABLE fees ADD COLUMN discount_amount DECIMAL(10,2) DEFAULT 0",
    "ALTER TABLE fees ADD COLUMN remarks VARCHAR(255) NULL",
    "UPDATE fees SET paid_amount = amount WHERE status = 'Paid' AND (paid_amount IS NULL OR paid_amount = 0)",
    `CREATE TABLE IF NOT EXISTS class_subjects (
      id INT AUTO_INCREMENT PRIMARY KEY,
      class_id INT NOT NULL,
      subject_name VARCHAR(100) NOT NULL,
      teacher_id INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`
  ];
  for (const q of queries) {
    try { await db.query(q); } catch (e) { /* Ignore if already exists */ }
  }
})();

router.use(protect, authorizeRoles('admin'));

router.get('/stats', async (req, res) => {
  try {
    const [[[{ totalStudents }]], [[{ totalTeachers }]], [[{ totalClasses }]], [[{ pendingFees }]]] = await Promise.all([
      db.query("SELECT COUNT(*) AS totalStudents FROM users WHERE role = 'student' AND COALESCE(status, 'active') = 'active'"),
      db.query("SELECT COUNT(*) AS totalTeachers FROM users WHERE role = 'teacher'"),
      db.query("SELECT COUNT(*) AS totalClasses FROM classes"),
      db.query("SELECT COALESCE(SUM(GREATEST(0, (amount + COALESCE(fine_amount,0) - COALESCE(discount_amount,0)) - COALESCE(paid_amount,0))), 0) AS pendingFees FROM fees WHERE status != 'Paid'")
    ]);
    res.json({ totalStudents, totalTeachers, totalClasses, pendingFees });
  } catch (e) {
    res.status(500).json({ message: 'Stats error: ' + e.message });
  }
});

// Create Student (with Roll No & Father Name) or Teacher
router.post('/users', async (req, res) => {
  let { name, email, password, role, class_id, phone, father_name, roll_number, academic_year } = req.body;
  if (!name || !email || !password || !role) return res.status(400).json({ message: 'Name, email, password and role required' });
  if (!['student', 'teacher'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
  if (password.length < 6) return res.status(400).json({ message: 'Password min 6 chars' });
  try {
    const hashed = await bcrypt.hash(password, 10);
    const [r] = await db.query(
      "INSERT INTO users (name, email, password, role, class_id, phone, father_name, roll_number, status, academic_year) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)",
      [
        name.trim(),
        email.trim().toLowerCase(),
        hashed,
        role,
        role === 'student' && class_id ? Number(class_id) : null,
        phone || null,
        role === 'student' ? (father_name?.trim() || null) : null,
        role === 'student' ? (roll_number?.trim() || null) : null,
        academic_year || '2026-27'
      ]
    );
    res.status(201).json({ message: `${role} added successfully`, userId: r.insertId });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Email already registered' });
    res.status(500).json({ message: 'Error creating user: ' + e.message });
  }
});

router.get('/users', async (req, res) => {
  const { role, status } = req.query;
  try {
    let q = `SELECT u.id, u.name, u.email, u.role, u.class_id, u.phone, u.father_name, u.roll_number,
             COALESCE(u.status, 'active') AS status, COALESCE(u.academic_year, '2026-27') AS academic_year,
             c.class_name, c.section
             FROM users u LEFT JOIN classes c ON u.class_id = c.id WHERE 1=1`;
    const params = [];
    if (role) { q += ' AND u.role = ?'; params.push(role); }
    if (status) { q += " AND COALESCE(NULLIF(TRIM(u.status), ''), 'active') = ?"; params.push(status); }
    q += ' ORDER BY u.roll_number ASC, u.id DESC';
    const [users] = await db.query(q, params);
    res.json(users);
  } catch (e) {
    res.status(500).json({ message: 'Error fetching users: ' + e.message });
  }
});

// Assign or Change Student Class directly
router.put('/users/:id/class', async (req, res) => {
  const { class_id } = req.body;
  try {
    const [r] = await db.query(
      "UPDATE users SET class_id = ? WHERE id = ? AND role = 'student'",
      [class_id ? Number(class_id) : null, req.params.id]
    );
    if (r.affectedRows === 0) return res.status(404).json({ message: 'Student not found' });
    res.json({ message: 'Student class updated successfully' });
  } catch (e) {
    res.status(500).json({ message: 'Error updating student class: ' + e.message });
  }
});

// Delete Teacher or Student safely
router.delete('/users/:id', async (req, res) => {
  try {
    await db.query('UPDATE classes SET teacher_id = NULL WHERE teacher_id = ?', [req.params.id]);
    await db.query('UPDATE class_subjects SET teacher_id = NULL WHERE teacher_id = ?', [req.params.id]);
    const [r] = await db.query("DELETE FROM users WHERE id = ? AND role IN ('teacher', 'student')", [req.params.id]);
    if (r.affectedRows === 0) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deleted safely' });
  } catch (e) {
    res.status(500).json({ message: 'Cannot delete user with linked records: ' + e.message });
  }
});

// Bulk Promote or Passout Students (Class 1 to 12)
router.post('/students/promote', async (req, res) => {
  const { student_ids, action, target_class_id, next_academic_year } = req.body;
  if (!Array.isArray(student_ids) || student_ids.length === 0) {
    return res.status(400).json({ message: 'Select at least one student' });
  }
  try {
    const placeholders = student_ids.map(() => '?').join(',');
    if (action === 'passout') {
      await db.query(
        `UPDATE users SET status = 'passout', class_id = NULL WHERE id IN (${placeholders}) AND role = 'student'`,
        student_ids
      );
      return res.json({ message: `${student_ids.length} students moved to Passout Alumni Archive` });
    }
    if (action === 'promote') {
      if (!target_class_id) return res.status(400).json({ message: 'Target class required for promotion' });
      await db.query(
        `UPDATE users SET class_id = ?, status = 'active', academic_year = ? WHERE id IN (${placeholders}) AND role = 'student'`,
        [Number(target_class_id), next_academic_year || '2027-28', ...student_ids]
      );
      return res.json({ message: `${student_ids.length} students promoted to new class` });
    }
    res.status(400).json({ message: 'Invalid promotion action' });
  } catch (e) {
    res.status(500).json({ message: 'Error promoting students: ' + e.message });
  }
});

// Classes & TG (Class Teacher)
router.post('/classes', async (req, res) => {
  const { class_name, section, teacher_id } = req.body;
  if (!class_name || !section) return res.status(400).json({ message: 'Class name and section required' });
  try {
    const [r] = await db.query(
      'INSERT INTO classes (class_name, section, teacher_id) VALUES (?, ?, ?)',
      [class_name.trim(), section.trim(), teacher_id ? Number(teacher_id) : null]
    );
    res.status(201).json({ message: 'Class created', classId: r.insertId });
  } catch (e) {
    res.status(500).json({ message: 'Error creating class: ' + e.message });
  }
});

router.put('/classes/:id', async (req, res) => {
  const { teacher_id } = req.body;
  try {
    const [r] = await db.query(
      'UPDATE classes SET teacher_id = ? WHERE id = ?',
      [teacher_id ? Number(teacher_id) : null, req.params.id]
    );
    if (r.affectedRows === 0) return res.status(404).json({ message: 'Class not found' });
    res.json({ message: 'Class TG updated successfully' });
  } catch (e) {
    res.status(500).json({ message: 'Error updating class teacher: ' + e.message });
  }
});

router.get('/classes', async (req, res) => {
  try {
    const [classes] = await db.query(
      'SELECT c.id, c.class_name, c.section, c.teacher_id, u.name AS teacher_name FROM classes c LEFT JOIN users u ON c.teacher_id = u.id ORDER BY c.class_name, c.section'
    );
    res.json(classes);
  } catch (e) {
    res.status(500).json({ message: 'Error fetching classes: ' + e.message });
  }
});

// Subject-wise Teachers per Class
router.get('/class-subjects', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT cs.id, cs.class_id, cs.subject_name, cs.teacher_id, c.class_name, c.section, u.name AS teacher_name
       FROM class_subjects cs
       JOIN classes c ON cs.class_id = c.id
       LEFT JOIN users u ON cs.teacher_id = u.id
       ORDER BY c.class_name, c.section, cs.subject_name`
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: 'Error fetching subject teachers: ' + e.message });
  }
});

router.post('/class-subjects', async (req, res) => {
  const { class_id, subject_name, teacher_id } = req.body;
  if (!class_id || !subject_name) return res.status(400).json({ message: 'Class and Subject name required' });
  try {
    await db.query(
      'INSERT INTO class_subjects (class_id, subject_name, teacher_id) VALUES (?, ?, ?)',
      [Number(class_id), subject_name.trim(), teacher_id ? Number(teacher_id) : null]
    );
    res.status(201).json({ message: 'Subject teacher assigned' });
  } catch (e) {
    res.status(500).json({ message: 'Error assigning subject teacher: ' + e.message });
  }
});

router.put('/class-subjects/:id', async (req, res) => {
  const { teacher_id } = req.body;
  try {
    await db.query('UPDATE class_subjects SET teacher_id = ? WHERE id = ?', [teacher_id ? Number(teacher_id) : null, req.params.id]);
    res.json({ message: 'Subject teacher updated' });
  } catch (e) {
    res.status(500).json({ message: 'Error updating subject teacher: ' + e.message });
  }
});

router.delete('/class-subjects/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM class_subjects WHERE id = ?', [req.params.id]);
    res.json({ message: 'Subject removed' });
  } catch (e) {
    res.status(500).json({ message: 'Error deleting subject: ' + e.message });
  }
});

// Notices
router.post('/notices', async (req, res) => {
  const { title, description, target_role } = req.body;
  if (!title || !description) return res.status(400).json({ message: 'Title and description required' });
  try {
    const [r] = await db.query(
      'INSERT INTO notices (title, description, target_role, posted_by) VALUES (?, ?, ?, ?)',
      [title.trim(), description.trim(), target_role || 'all', req.user.id]
    );
    res.status(201).json({ message: 'Notice published', noticeId: r.insertId });
  } catch (e) {
    res.status(500).json({ message: 'Error saving notice: ' + e.message });
  }
});

// Fees, Fine + Auto Notice, Installments & Adjustments
router.post('/fees', async (req, res) => {
  const { student_id, amount, due_date, fine_amount, remarks } = req.body;
  if (!student_id || !amount || !due_date) return res.status(400).json({ message: 'All fee fields required' });
  try {
    const fine = Number(fine_amount || 0);
    const [r] = await db.query(
      "INSERT INTO fees (student_id, amount, paid_amount, fine_amount, discount_amount, remarks, due_date, status) VALUES (?, ?, 0, ?, 0, ?, ?, 'Pending')",
      [student_id, Number(amount), fine, remarks || null, due_date]
    );
    if (fine > 0) {
      const [[stu]] = await db.query('SELECT name, roll_number FROM users WHERE id = ?', [student_id]);
      await db.query(
        "INSERT INTO notices (title, description, target_role, posted_by) VALUES (?, ?, 'student', ?)",
        [
          `Fine Notice: ${stu?.name || 'Student'} (Roll: ${stu?.roll_number || 'N/A'})`,
          `आपकी फीस में ₹${fine} का जुर्माना (Fine) जोड़ा गया है। कारण: ${remarks || 'नियम उल्लंघन / विलंब शुल्क'}। कृपया समय पर जमा करें।`,
          req.user.id
        ]
      );
    }
    res.status(201).json({ message: 'Fee record created', feeId: r.insertId });
  } catch (e) {
    res.status(500).json({ message: 'Error adding fee: ' + e.message });
  }
});

router.get('/fees', async (req, res) => {
  try {
    const [fees] = await db.query(
      `SELECT f.*, u.class_id, u.name AS student_name, u.email AS student_email, u.father_name, u.roll_number,
       c.class_name, c.section
       FROM fees f
       JOIN users u ON f.student_id = u.id
       LEFT JOIN classes c ON u.class_id = c.id
       ORDER BY f.id DESC`
    );
    res.json(fees);
  } catch (e) {
    res.status(500).json({ message: 'Error fetching fees: ' + e.message });
  }
});

router.put('/fees/:id/pay', async (req, res) => {
  const { payment_id, pay_amount, total_amount, add_fine, discount_amount, fine_reason } = req.body || {};
  try {
    const [[fee]] = await db.query(
      `SELECT f.*, u.name AS student_name, u.roll_number FROM fees f JOIN users u ON f.student_id = u.id WHERE f.id = ?`,
      [req.params.id]
    );
    if (!fee) return res.status(404).json({ message: 'Fee record not found' });

    const newBaseTotal = total_amount !== undefined && total_amount !== '' ? Number(total_amount) : Number(fee.amount || 0);
    const addedFine = add_fine !== undefined && add_fine !== '' ? Number(add_fine) : 0;
    const newFine = Number(fee.fine_amount || 0) + addedFine;
    const newDiscount = discount_amount !== undefined && discount_amount !== '' ? Number(discount_amount) : Number(fee.discount_amount || 0);

    const netPayable = Math.max(0, newBaseTotal + newFine - newDiscount);
    const addedPay = pay_amount !== undefined && pay_amount !== '' ? Number(pay_amount) : 0;
    const newPaid = Math.min(netPayable, Math.max(0, Number(fee.paid_amount || 0) + addedPay));
    const status = newPaid >= netPayable ? 'Paid' : (newPaid > 0 ? 'Partial' : 'Pending');

    await db.query(
      'UPDATE fees SET amount = ?, fine_amount = ?, discount_amount = ?, paid_amount = ?, status = ?, payment_id = ?, paid_on = CURDATE() WHERE id = ?',
      [newBaseTotal, newFine, newDiscount, newPaid, status, payment_id || fee.payment_id || 'CASH-' + Date.now(), req.params.id]
    );

    if (addedFine > 0) {
      await db.query(
        "INSERT INTO notices (title, description, target_role, posted_by) VALUES (?, ?, 'student', ?)",
        [
          `Fine Added: ${fee.student_name} (Roll: ${fee.roll_number || 'N/A'})`,
          `आपकी फीस में ₹${addedFine} का जुर्माना (Fine) जोड़ा गया है। कारण: ${fine_reason || 'अनुशासन / विलंब शुल्क'}। कुल बकाया फीस: ₹${netPayable - newPaid}।`,
          req.user.id
        ]
      );
    }

    res.json({ message: `Updated: Paid ₹${newPaid} / Net ₹${netPayable} (${status})` });
  } catch (e) {
    res.status(500).json({ message: 'Error updating fee: ' + e.message });
  }
});

router.get('/enquiries', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM enquiries ORDER BY id DESC');
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: 'Error fetching enquiries: ' + e.message });
  }
});

module.exports = router;

