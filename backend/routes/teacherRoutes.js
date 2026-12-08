const express = require('express');
const { pool: db } = require('../config/db');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// Allow both teacher and admin to access class & student directory endpoints
router.use(protect, authorizeRoles('teacher', 'admin'));

// 1. GET: /api/teacher/my-classes (Teacher's assigned TG classes)
router.get('/my-classes', async (req, res) => {
  try {
    const [classes] = await db.query(
      'SELECT id, class_name, section FROM classes WHERE teacher_id = ? ORDER BY class_name, section',
      [req.user.id]
    );
    res.json(classes);
  } catch (error) {
    console.error('Teacher Classes Error:', error);
    res.status(500).json({ message: 'Classes load karne mein samasya aayi.' });
  }
});

// 2. GET: /api/teacher/all-classes (All classes & sections for Class Directory)
router.get('/all-classes', async (req, res) => {
  try {
    const [classes] = await db.query(
      `SELECT c.id, c.class_name, c.section, c.teacher_id, u.name AS teacher_name
       FROM classes c
       LEFT JOIN users u ON c.teacher_id = u.id
       ORDER BY c.class_name, c.section`
    );
    res.json(classes);
  } catch (error) {
    console.error('All Classes Error:', error);
    res.status(500).json({ message: 'All classes load karne mein samasya aayi.' });
  }
});

// 3. GET: /api/teacher/classes/:classId/students (All students in a Class & Section)
router.get('/classes/:classId/students', async (req, res) => {
  try {
    const [students] = await db.query(
      `SELECT id, name, email, phone, father_name, roll_number, COALESCE(status, 'active') AS status, COALESCE(academic_year, '2026-27') AS academic_year
       FROM users
       WHERE role = 'student' AND class_id = ? AND COALESCE(status, 'active') = 'active'
       ORDER BY roll_number ASC, name ASC`,
      [req.params.classId]
    );
    res.json(students);
  } catch (error) {
    console.error('Class Students Error:', error);
    res.status(500).json({ message: 'Students list laane mein samasya aayi.' });
  }
});

// 4. GET: /api/teacher/students/:studentId/details (Full Personal + Current Class + Paid/Remaining Fees + Attendance)
router.get('/students/:studentId/details', async (req, res) => {
  try {
    const [[student]] = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.father_name, u.roll_number, u.class_id,
              COALESCE(u.status, 'active') AS status, COALESCE(u.academic_year, '2026-27') AS academic_year,
              c.class_name, c.section, t.name AS tg_name
       FROM users u
       LEFT JOIN classes c ON u.class_id = c.id
       LEFT JOIN users t ON c.teacher_id = t.id
       WHERE u.id = ? AND u.role = 'student'`,
      [req.params.studentId]
    );

    if (!student) {
      return res.status(404).json({ message: 'Student nahi mila.' });
    }

    const [fees] = await db.query(
      'SELECT * FROM fees WHERE student_id = ? ORDER BY id DESC',
      [req.params.studentId]
    );

    let totalNet = 0;
    let totalPaid = 0;
    let totalRemaining = 0;

    for (const f of fees) {
      const net = Math.max(0, Number(f.amount || 0) + Number(f.fine_amount || 0) - Number(f.discount_amount || 0));
      const paid = Number(f.paid_amount || 0);
      const due = Math.max(0, net - paid);
      totalNet += net;
      totalPaid += paid;
      totalRemaining += due;
    }

    const [[attStats]] = await db.query(
      `SELECT COUNT(*) AS totalDays,
              SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS presentDays
       FROM attendance WHERE student_id = ?`,
      [req.params.studentId]
    );

    const totalDays = Number(attStats?.totalDays || 0);
    const presentDays = Number(attStats?.presentDays || 0);
    const percentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

    res.json({
      student,
      feeSummary: {
        totalNet,
        totalPaid,
        totalRemaining,
        records: fees
      },
      attendanceSummary: {
        totalDays,
        presentDays,
        percentage
      }
    });
  } catch (error) {
    console.error('Student Full Details Error:', error);
    res.status(500).json({ message: 'Student ki details load karne mein error aaya.' });
  }
});

// 5. POST: /api/teacher/attendance
router.post('/attendance', async (req, res) => {
  const { class_id, date, records } = req.body;
  if (!class_id || !date || !Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ message: 'class_id, date aur records list anivarya hain.' });
  }
  const validStatuses = ['Present', 'Absent', 'Late'];
  try {
    for (const rec of records) {
      if (!rec.student_id || !validStatuses.includes(rec.status)) {
        return res.status(400).json({ message: `Amanya attendance data (Student ID: ${rec.student_id})` });
      }
      await db.query(
        `INSERT INTO attendance (student_id, class_id, date, status, marked_by)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), marked_by = VALUES(marked_by)`,
        [rec.student_id, class_id, date, rec.status, req.user.id]
      );
    }
    res.json({ message: 'Attendance safaltapoorvak save ho gayi hai.' });
  } catch (error) {
    console.error('Mark Attendance Error:', error);
    res.status(500).json({ message: 'Attendance save karne mein error aaya.' });
  }
});

// 6. GET: /api/teacher/notices
router.get('/notices', async (req, res) => {
  try {
    const [notices] = await db.query(
      "SELECT id, title, description, created_at FROM notices WHERE target_role IN ('all', 'teacher') ORDER BY created_at DESC"
    );
    res.json(notices);
  } catch (error) {
    console.error('Teacher Notices Error:', error);
    res.status(500).json({ message: 'Notices load karne mein samasya aayi.' });
  }
});

module.exports = router;
