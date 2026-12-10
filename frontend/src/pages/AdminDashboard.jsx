import { Link } from 'react-router-dom';
import { printFeeReceipt } from '../utils/printReceipt';
import { useEffect, useState } from 'react';
import API from '../api/axios';

const CLASS_OPTIONS = [
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6',
  'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'
];

const AdminDashboard = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [passoutStudents, setPassoutStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classSubjects, setClassSubjects] = useState([]);
  const [fees, setFees] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('');

  // Forms State
  const [userForm, setUserForm] = useState({
    name: '', father_name: '', roll_number: '', email: '', password: '', role: 'student', class_id: '', academic_year: '2026-27'
  });
  const [classForm, setClassForm] = useState({ class_name: 'Class 1', section: 'A', teacher_id: '' });
  const [subjectForm, setSubjectForm] = useState({ class_id: '', subject_name: '', teacher_id: '' });
  const [feeForm, setFeeForm] = useState({ student_id: '', amount: '', due_date: '', fine_amount: '', remarks: '' });
  const [noticeForm, setNoticeForm] = useState({ title: '', description: '', target_role: 'all' });

  // Fee Row Inputs
  const [payInputs, setPayInputs] = useState({});
  const [fineInputs, setFineInputs] = useState({});
  const [fineReasonInputs, setFineReasonInputs] = useState({});
  const [totalInputs, setTotalInputs] = useState({});
  const [discountInputs, setDiscountInputs] = useState({});

  // Section Shift & Year-End Promotion Tool State
  const [shiftSourceClass, setShiftSourceClass] = useState('');
  const [shiftTargetClass, setShiftTargetClass] = useState('');
  const [selectedShiftIds, setSelectedShiftIds] = useState([]);
  const [promoNextYear, setPromoNextYear] = useState('2027-28');

  const loadAllData = async () => {
    try {
      const [tRes, sRes, pRes, cRes, csRes, fRes, eRes] = await Promise.all([
        API.get('/admin/users?role=teacher'),
        API.get('/admin/users?role=student&status=active'),
        API.get('/admin/users?role=student&status=passout'),
        API.get('/admin/classes'),
        API.get('/admin/class-subjects'),
        API.get('/admin/fees'),
        API.get('/admin/enquiries'),
      ]);
      setTeachers(tRes.data || []);
      setStudents(sRes.data || []);
      setPassoutStudents(pRes.data || []);
      setClasses(cRes.data || []);
      setClassSubjects(csRes.data || []);
      setFees(fRes.data || []);
      setEnquiries(eRes.data || []);
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Data load karne mein samasya aayi.' });
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const showAlert = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 4500);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...userForm,
        class_id: userForm.role === 'student' && userForm.class_id ? Number(userForm.class_id) : null
      };
      const res = await API.post('/admin/users', payload);
      showAlert('success', res.data.message || 'User ban gaya.');
      setUserForm({ name: '', father_name: '', roll_number: '', email: '', password: '', role: 'student', class_id: '', academic_year: '2026-27' });
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'User banane mein error aaya.');
    }
  };

  const handleChangeStudentClass = async (studentId, newClassId) => {
    try {
      const res = await API.put(`/admin/users/${studentId}/class`, { class_id: newClassId || null });
      showAlert('success', res.data.message || 'Student ki class/section badal di gayi.');
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Class badalne mein error aaya.');
    }
  };

  const handleDeleteUser = async (id, label) => {
    if (!window.confirm(`Kya aap waqai "${label}" ko delete karna chahte hain?`)) return;
    try {
      const res = await API.delete(`/admin/users/${id}`);
      showAlert('success', res.data.message);
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Delete nahi ho saka.');
    }
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    const exists = classes.some(
      c => c.class_name.toLowerCase() === classForm.class_name.trim().toLowerCase() &&
           c.section.toLowerCase() === classForm.section.trim().toLowerCase()
    );
    if (exists) {
      return showAlert('error', `${classForm.class_name} - Section ${classForm.section} pehle se bana hua hai!`);
    }
    try {
      const payload = { ...classForm, teacher_id: classForm.teacher_id ? Number(classForm.teacher_id) : null };
      const res = await API.post('/admin/classes', payload);
      showAlert('success', res.data.message || 'Class & Section ban gaya.');
      setClassForm({ ...classForm, section: '', teacher_id: '' });
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Class banane mein error aaya.');
    }
  };

  const handleDeleteSection = async (cls) => {
    if (!window.confirm(`Kya aap "${cls.class_name} - Section ${cls.section}" ko hatana chahte hain? (Students safe rahenge.)`)) return;
    try {
      const res = await API.delete(`/admin/classes/${cls.id}`);
      showAlert('success', res.data.message);
      if (String(shiftSourceClass) === String(cls.id)) setShiftSourceClass('');
      if (String(shiftTargetClass) === String(cls.id)) setShiftTargetClass('');
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Section hatane mein error aaya.');
    }
  };

  const handleChangeClassTeacher = async (classId, newTeacherId) => {
    try {
      const res = await API.put(`/admin/classes/${classId}`, { teacher_id: newTeacherId || null });
      showAlert('success', res.data.message || 'Class TG badal diya gaya.');
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'TG badalne mein error aaya.');
    }
  };

  const handleAssignSubject = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/admin/class-subjects', subjectForm);
      showAlert('success', res.data.message);
      setSubjectForm({ class_id: '', subject_name: '', teacher_id: '' });
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Subject teacher jodne mein error aaya.');
    }
  };

  const handleUpdateSubjectTeacher = async (id, teacherId) => {
    try {
      const res = await API.put(`/admin/class-subjects/${id}`, { teacher_id: teacherId || null });
      showAlert('success', res.data.message);
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Update nahi ho saka.');
    }
  };

  const handleDeleteSubject = async (id) => {
    try {
      await API.delete(`/admin/class-subjects/${id}`);
      showAlert('success', 'Subject hata diya gaya.');
      loadAllData();
    } catch (err) {
      showAlert('error', 'Subject hatane mein error aaya.');
    }
  };

  const handleShiftStudents = async (shiftAllMode) => {
    if (!shiftTargetClass) {
      return showAlert('error', 'Pehle Target Class & Section chunein.');
    }
    if (shiftAllMode) {
      if (!shiftSourceClass || shiftSourceClass === 'unassigned') {
        return showAlert('error', 'All Students shift karne ke liye pehle koi Class/Section chunein.');
      }
      if (String(shiftSourceClass) === String(shiftTargetClass)) {
        return showAlert('error', 'Source aur Target section alag-alag hone chahiye.');
      }
      if (!window.confirm('Kya aap is section ke SABHI students ko naye section mein shift karna chahte hain?')) return;
      try {
        const res = await API.post('/admin/students/shift', {
          source_class_id: Number(shiftSourceClass),
          target_class_id: Number(shiftTargetClass),
          shift_all: true
        });
        showAlert('success', res.data.message);
        setSelectedShiftIds([]);
        loadAllData();
      } catch (err) {
        showAlert('error', err.response?.data?.message || 'Shift karne mein error aaya.');
      }
    } else {
      if (selectedShiftIds.length === 0) {
        return showAlert('error', 'Kam se kam ek student ko tick karein.');
      }
      try {
        const res = await API.post('/admin/students/shift', {
          target_class_id: Number(shiftTargetClass),
          student_ids: selectedShiftIds,
          shift_all: false
        });
        showAlert('success', res.data.message);
        setSelectedShiftIds([]);
        loadAllData();
      } catch (err) {
        showAlert('error', err.response?.data?.message || 'Selected students shift nahi ho sake.');
      }
    }
  };

  const handlePromoteOrPassout = async (action) => {
    if (selectedShiftIds.length === 0) {
      return showAlert('error', 'Pehle pass hone wale students ko tick karein.');
    }
    if (action === 'promote' && !shiftTargetClass) {
      return showAlert('error', 'Agli class (Target Class) chunein.');
    }
    const confirmText = action === 'passout'
      ? `Kya aap chune huye ${selectedShiftIds.length} students ko Passout Archive mein bhejna chahte hain?`
      : `Kya aap chune huye ${selectedShiftIds.length} students ko agli class mein promote karna chahte hain?`;
    if (!window.confirm(confirmText)) return;

    try {
      const res = await API.post('/admin/students/promote', {
        student_ids: selectedShiftIds,
        action,
        target_class_id: shiftTargetClass ? Number(shiftTargetClass) : null,
        next_academic_year: promoNextYear
      });
      showAlert('success', res.data.message);
      setSelectedShiftIds([]);
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Promotion mein error aaya.');
    }
  };

  const handleCreateFee = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/admin/fees', feeForm);
      showAlert('success', res.data.message || 'Fees jud gayi.');
      setFeeForm({ student_id: '', amount: '', due_date: '', fine_amount: '', remarks: '' });
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Fees jodne mein error aaya.');
    }
  };

  const handleCollectOrAdjustFee = async (fee) => {
    try {
      const payload = {};
      if (payInputs[fee.id] !== undefined && payInputs[fee.id] !== '') payload.pay_amount = Number(payInputs[fee.id]);
      if (fineInputs[fee.id] !== undefined && fineInputs[fee.id] !== '') {
        payload.add_fine = Number(fineInputs[fee.id]);
        payload.fine_reason = fineReasonInputs[fee.id] || 'Late Fee / Fine';
      }
      if (totalInputs[fee.id] !== undefined && totalInputs[fee.id] !== '') payload.total_amount = Number(totalInputs[fee.id]);
      if (discountInputs[fee.id] !== undefined && discountInputs[fee.id] !== '') payload.discount_amount = Number(discountInputs[fee.id]);

      const res = await API.put(`/admin/fees/${fee.id}/pay`, payload);
      showAlert('success', res.data.message);
      setPayInputs({ ...payInputs, [fee.id]: '' });
      setFineInputs({ ...fineInputs, [fee.id]: '' });
      setFineReasonInputs({ ...fineReasonInputs, [fee.id]: '' });
      setTotalInputs({ ...totalInputs, [fee.id]: '' });
      setDiscountInputs({ ...discountInputs, [fee.id]: '' });
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Fees update nahi ho saki.');
    }
  };

  const handlePublishNotice = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/admin/notices', noticeForm);
      showAlert('success', res.data.message || 'Notice publish ho gaya.');
      setNoticeForm({ title: '', description: '', target_role: 'all' });
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'Notice publish nahi ho saka.');
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  const inputStyle = {
    width: '100%', padding: '8px', marginBottom: '10px', boxSizing: 'border-box',
    borderRadius: '4px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#000000', colorScheme: 'light'
  };
  const optStyle = { backgroundColor: '#ffffff', color: '#000000' };
  const btnStyle = { padding: '8px 16px', backgroundColor: '#2563eb', color: '#ffffff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' };
  const cardStyle = { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px', backgroundColor: '#ffffff', marginBottom: '24px', overflowX: 'auto', color: '#0f172a' };

  const matchesSearch = (item) => {
    const q = String(searchQuery || '').trim().toLowerCase();
    if (selectedClassFilter) {
      if (selectedClassFilter.startsWith('name:')) {
        const targetName = selectedClassFilter.replace('name:', '').trim().toLowerCase();
        if (String(item.class_name || '').trim().toLowerCase() !== targetName) return false;
      } else {
        if (String(item.class_id || '') !== String(selectedClassFilter)) return false;
      }
    }
    if (!q) return true;
    const name = String(item.name || item.student_name || '').toLowerCase();
    const father = String(item.father_name || '').toLowerCase();
    const roll = String(item.roll_number || '').toLowerCase();
    const email = String(item.email || item.student_email || '').toLowerCase();
    return name.includes(q) || father.includes(q) || roll.includes(q) || email.includes(q);
  };

  const filteredStudents = students.filter(matchesSearch);
  const filteredFees = fees.filter(matchesSearch);

  const shiftSourceStudents = shiftSourceClass === 'unassigned'
    ? students.filter(s => !s.class_id)
    : students.filter(s => String(s.class_id) === String(shiftSourceClass));

  const totalPendingAmount = fees.reduce((sum, f) => {
    const net = Math.max(0, Number(f.amount || 0) + Number(f.fine_amount || 0) - Number(f.discount_amount || 0));
    return sum + Math.max(0, net - Number(f.paid_amount || 0));
  }, 0);

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif', backgroundColor: '#ffffff', color: '#0f172a' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', borderBottom: '2px solid #e2e8f0', paddingBottom: '16px', marginBottom: '24px' }}>
        <div style={{ minWidth: '220px', flex: '1 1 auto' }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(1.35rem, 4vw, 1.85rem)', lineHeight: 1.25 }}>Admin Control Panel (Class 1 – 12)</h1>
          <p style={{ margin: '6px 0 0', color: '#475569', fontSize: '14px', wordBreak: 'break-word' }}>Logged in as: <strong>{user.name}</strong> ({user.email})</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Link to="/class-directory" style={{ padding: '8px 16px', backgroundColor: '#0284c7', color: '#ffffff', textDecoration: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px' }}>
            Class & Section Directory
          </Link>
          <button onClick={handleLogout} style={{ padding: '8px 16px', backgroundColor: '#dc2626', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', flexShrink: 0, fontWeight: 'bold' }}>
            Logout
          </button>
        </div>
      </div>

      {/* Alert */}
      {msg.text && (
        <div style={{ padding: '12px', borderRadius: '6px', marginBottom: '20px', fontWeight: 'bold', backgroundColor: msg.type === 'success' ? '#dcfce7' : '#fee2e2', color: msg.type === 'success' ? '#166534' : '#b91c1c' }}>
          {msg.text}
        </div>
      )}

      {/* Top Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginBottom: '24px' }}>
        <div style={{ ...cardStyle, marginBottom: 0, backgroundColor: '#eff6ff' }}>
          <h4 style={{ margin: '0 0 6px', color: '#1e40af' }}>Active Students</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{students.length}</p>
        </div>
        <div style={{ ...cardStyle, marginBottom: 0, backgroundColor: '#f0fdf4' }}>
          <h4 style={{ margin: '0 0 6px', color: '#166534' }}>Total Teachers</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{teachers.length}</p>
        </div>
        <div style={{ ...cardStyle, marginBottom: 0, backgroundColor: '#faf5ff' }}>
          <h4 style={{ margin: '0 0 6px', color: '#6b21a8' }}>Total Sections (1–12)</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{classes.length}</p>
        </div>
        <div style={{ ...cardStyle, marginBottom: 0, backgroundColor: '#fefce8' }}>
          <h4 style={{ margin: '0 0 6px', color: '#854d0e' }}>Pending Fees</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>₹{totalPendingAmount}</p>
        </div>
        <div style={{ ...cardStyle, marginBottom: 0, backgroundColor: '#f1f5f9' }}>
          <h4 style={{ margin: '0 0 6px', color: '#334155' }}>Passout Alumni</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{passoutStudents.length}</p>
        </div>
      </div>

      {/* 4 Action Forms Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', marginBottom: '28px' }}>
        {/* 1. Create Student / Teacher */}
        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0 }}>Add Student / Teacher</h3>
          <form onSubmit={handleCreateUser}>
            <select style={inputStyle} value={userForm.role} onChange={e => setUserForm({ ...userForm, role: e.target.value })}>
              <option value="student" style={optStyle}>Student</option>
              <option value="teacher" style={optStyle}>Teacher</option>
            </select>
            <input style={inputStyle} placeholder="Full Name" required value={userForm.name} onChange={e => setUserForm({ ...userForm, name: e.target.value })} />
            {userForm.role === 'student' && (
              <>
                <input style={inputStyle} placeholder="Father's Name (Pita ka naam)" required value={userForm.father_name} onChange={e => setUserForm({ ...userForm, father_name: e.target.value })} />
                <input style={inputStyle} placeholder="Roll Number (e.g. 101)" required value={userForm.roll_number} onChange={e => setUserForm({ ...userForm, roll_number: e.target.value })} />
                <select style={inputStyle} value={userForm.class_id} onChange={e => setUserForm({ ...userForm, class_id: e.target.value })}>
                  <option value="" style={optStyle}>-- Select Class & Section (Optional) --</option>
                  {classes.map(c => <option key={c.id} value={c.id} style={optStyle}>{c.class_name} - Section {c.section}</option>)}
                </select>
              </>
            )}
            <input style={inputStyle} type="email" placeholder="Email" required value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} />
            <input style={inputStyle} type="password" placeholder="Password" required value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} />
            <button style={btnStyle} type="submit">Create {userForm.role === 'student' ? 'Student' : 'Teacher'}</button>
          </form>
        </div>

        {/* 2. Add Section (Class 1 to 12) + Subject Teachers */}
        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0 }}>Add Section (Class 1 to 12)</h3>
          <form onSubmit={handleCreateClass}>
            <select style={inputStyle} value={classForm.class_name} onChange={e => setClassForm({ ...classForm, class_name: e.target.value })}>
              {CLASS_OPTIONS.map(cls => <option key={cls} value={cls} style={optStyle}>{cls}</option>)}
            </select>
            <input style={inputStyle} placeholder="Section (e.g. A, B, C, Science, Arts)" required value={classForm.section} onChange={e => setClassForm({ ...classForm, section: e.target.value })} />
            <select style={inputStyle} value={classForm.teacher_id} onChange={e => setClassForm({ ...classForm, teacher_id: e.target.value })}>
              <option value="" style={optStyle}>-- Assign Class TG (Optional) --</option>
              {teachers.map(t => <option key={t.id} value={t.id} style={optStyle}>{t.name}</option>)}
            </select>
            <button style={btnStyle} type="submit">+ Add Section</button>
          </form>

          <hr style={{ margin: '14px 0', border: 'none', borderTop: '1px solid #e2e8f0' }} />
          <h4 style={{ marginTop: 0 }}>Assign Subject Teacher</h4>
          <form onSubmit={handleAssignSubject}>
            <select style={inputStyle} required value={subjectForm.class_id} onChange={e => setSubjectForm({ ...subjectForm, class_id: e.target.value })}>
              <option value="" style={optStyle}>-- Select Class & Section --</option>
              {classes.map(c => <option key={c.id} value={c.id} style={optStyle}>{c.class_name} - {c.section}</option>)}
            </select>
            <input style={inputStyle} placeholder="Subject (e.g. Maths, Physics, Hindi)" required value={subjectForm.subject_name} onChange={e => setSubjectForm({ ...subjectForm, subject_name: e.target.value })} />
            <select style={inputStyle} required value={subjectForm.teacher_id} onChange={e => setSubjectForm({ ...subjectForm, teacher_id: e.target.value })}>
              <option value="" style={optStyle}>-- Select Subject Teacher --</option>
              {teachers.map(t => <option key={t.id} value={t.id} style={optStyle}>{t.name}</option>)}
            </select>
            <button style={{ ...btnStyle, backgroundColor: '#7c3aed' }} type="submit">Assign Subject Teacher</button>
          </form>
        </div>

        {/* 3. Assign Fee / Fine */}
        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0 }}>Assign Student Fee / Fine</h3>
          <form onSubmit={handleCreateFee}>
            <select style={inputStyle} required value={feeForm.student_id} onChange={e => setFeeForm({ ...feeForm, student_id: e.target.value })}>
              <option value="" style={optStyle}>-- Select Student (Filtered by Class) --</option>
              {filteredStudents.map(s => (
                <option key={s.id} value={s.id} style={optStyle}>
                  [Roll: {s.roll_number || 'N/A'}] {s.name} (S/o {s.father_name || 'N/A'}) - {s.class_name ? `${s.class_name}-${s.section}` : 'No Class'}
                </option>
              ))}
            </select>
            <input style={inputStyle} type="number" placeholder="Base Fee Amount (₹)" required value={feeForm.amount} onChange={e => setFeeForm({ ...feeForm, amount: e.target.value })} />
            <input style={inputStyle} type="number" placeholder="Initial Fine ₹ (Optional - Auto Notice)" value={feeForm.fine_amount} onChange={e => setFeeForm({ ...feeForm, fine_amount: e.target.value })} />
            <input style={inputStyle} placeholder="Remarks / Fine Reason (Optional)" value={feeForm.remarks} onChange={e => setFeeForm({ ...feeForm, remarks: e.target.value })} />
            <input style={inputStyle} type="date" required value={feeForm.due_date} onChange={e => setFeeForm({ ...feeForm, due_date: e.target.value })} />
            <button style={btnStyle} type="submit">Assign Fee</button>
          </form>
        </div>

        {/* 4. Publish Notice */}
        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0 }}>Publish Notice</h3>
          <form onSubmit={handlePublishNotice}>
            <input style={inputStyle} placeholder="Notice Title" required value={noticeForm.title} onChange={e => setNoticeForm({ ...noticeForm, title: e.target.value })} />
            <textarea style={{ ...inputStyle, minHeight: '72px' }} placeholder="Description..." required value={noticeForm.description} onChange={e => setNoticeForm({ ...noticeForm, description: e.target.value })} />
            <select style={inputStyle} value={noticeForm.target_role} onChange={e => setNoticeForm({ ...noticeForm, target_role: e.target.value })}>
              <option value="all" style={optStyle}>All (Students & Teachers)</option>
              <option value="student" style={optStyle}>Students Only</option>
              <option value="teacher" style={optStyle}>Teachers Only</option>
            </select>
            <button style={btnStyle} type="submit">Publish Notice</button>
          </form>
        </div>
      </div>

      {/* SECTION SHIFT & YEAR-END PROMOTION PANEL */}
      <div style={{ ...cardStyle, border: '2px solid #6366f1', backgroundColor: '#eef2ff' }}>
        <h3 style={{ marginTop: 0, color: '#312e81' }}>
          Shift Students Between Sections / Classes (All Students ya Selected Students) & Year-End Promotion
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '14px', alignItems: 'center' }}>
          <select
            value={shiftSourceClass}
            onChange={e => { setShiftSourceClass(e.target.value); setSelectedShiftIds([]); }}
            style={{ padding: '8px', borderRadius: '6px', border: '1px solid #818cf8', minWidth: '210px', fontWeight: 'bold', backgroundColor: '#ffffff', color: '#000000' }}
          >
            <option value="" style={optStyle}>-- 1. Select From Class/Section --</option>
            <option value="unassigned" style={optStyle}>Unassigned Students (Bina Section Wale)</option>
            {classes.map(c => <option key={c.id} value={c.id} style={optStyle}>{c.class_name} - Section {c.section}</option>)}
          </select>

          <select
            value={shiftTargetClass}
            onChange={e => setShiftTargetClass(e.target.value)}
            style={{ padding: '8px', borderRadius: '6px', border: '1px solid #818cf8', minWidth: '210px', fontWeight: 'bold', backgroundColor: '#ffffff', color: '#000000' }}
          >
            <option value="" style={optStyle}>-- 2. Select Target Class/Section --</option>
            {classes.map(c => <option key={c.id} value={c.id} style={optStyle}>{c.class_name} - Section {c.section}</option>)}
          </select>

          <button onClick={() => handleShiftStudents(true)} style={{ padding: '8px 14px', backgroundColor: '#4f46e5', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
            Shift ALL Students
          </button>

          <button onClick={() => handleShiftStudents(false)} style={{ padding: '8px 14px', backgroundColor: '#0284c7', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
            Shift Selected ({selectedShiftIds.length})
          </button>

          <input
            type="text"
            placeholder="Session (2027-28)"
            value={promoNextYear}
            onChange={e => setPromoNextYear(e.target.value)}
            style={{ padding: '8px', borderRadius: '6px', border: '1px solid #94a3b8', width: '125px', backgroundColor: '#ffffff', color: '#000000' }}
          />

          <button onClick={() => handlePromoteOrPassout('promote')} style={{ padding: '8px 12px', backgroundColor: '#16a34a', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
            Promote Selected (Next Year)
          </button>

          <button onClick={() => handlePromoteOrPassout('passout')} style={{ padding: '8px 12px', backgroundColor: '#0f172a', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
            Passout (12th Alumni)
          </button>
        </div>

        {shiftSourceClass && (
          shiftSourceStudents.length === 0 ? <p style={{ margin: 0 }}>Is section mein abhi koi student nahi hai.</p> : (
            <div style={{ backgroundColor: '#ffffff', padding: '12px', borderRadius: '6px', border: '1px solid #c7d2fe' }}>
              <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
                <input
                  type="checkbox"
                  checked={selectedShiftIds.length === shiftSourceStudents.length && shiftSourceStudents.length > 0}
                  onChange={e => setSelectedShiftIds(e.target.checked ? shiftSourceStudents.map(s => s.id) : [])}
                /> Select / Deselect All ({shiftSourceStudents.length} Students)
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '8px' }}>
                {shiftSourceStudents.map(s => (
                  <label key={s.id} style={{ padding: '6px 8px', border: '1px solid #e2e8f0', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedShiftIds.includes(s.id)}
                      onChange={e => setSelectedShiftIds(e.target.checked ? [...selectedShiftIds, s.id] : selectedShiftIds.filter(id => id !== s.id))}
                    />
                    <span><strong>[Roll: {s.roll_number || 'N/A'}]</strong> {s.name} (S/o {s.father_name || 'N/A'})</span>
                  </label>
                ))}
              </div>
            </div>
          )
        )}
      </div>

      {/* Class-wise Student & Fee Search Bar */}
      <div style={{ ...cardStyle, backgroundColor: '#f0f9ff', border: '2px solid #7dd3fc' }}>
        <h3 style={{ marginTop: 0, marginBottom: '10px', color: '#0369a1' }}>Class & Section-wise Search (Pehle Class/Section chunein, phir Roll No. ya Name khojein)</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          <select
            value={selectedClassFilter}
            onChange={e => setSelectedClassFilter(e.target.value)}
            style={{ flex: '1 1 220px', padding: '10px', borderRadius: '6px', border: '2px solid #0284c7', fontSize: '15px', fontWeight: 'bold', backgroundColor: '#ffffff', color: '#000000', colorScheme: 'light' }}
          >
            <option value="" style={optStyle}>-- Step 1: All Classes (1 to 12) --</option>
            {classes.length > 0 ? (
              classes.map(c => (
                <option key={c.id} value={c.id} style={optStyle}>
                  {c.class_name} - Section {c.section}
                </option>
              ))
            ) : (
              CLASS_OPTIONS.map(cls => (
                <option key={cls} value={`name:${cls}`} style={optStyle}>
                  {cls} (No Section Created Yet)
                </option>
              ))
            )}
          </select>

          <input
            type="text"
            placeholder="Step 2: Roll No., Student Name ya Father's Name likhein..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ flex: '2 1 260px', padding: '10px', borderRadius: '6px', border: '2px solid #0284c7', fontSize: '15px', backgroundColor: '#ffffff', color: '#000000' }}
          />

          <button
            type="button"
            onClick={() => setSearchQuery(searchQuery.trim())}
            style={{ padding: '10px 20px', backgroundColor: '#0284c7', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}
          >
            Search ({filteredStudents.length} Found)
          </button>

          {(searchQuery || selectedClassFilter) && (
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setSelectedClassFilter(''); }}
              style={{ padding: '10px 16px', backgroundColor: '#475569', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              Reset Search
            </button>
          )}
        </div>
      </div>

      {/* Manage Active Students & Individual Class/Section Change */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, color: '#0369a1' }}>
          Manage Students ({filteredStudents.length} Students{selectedClassFilter ? ' in Selected Class/Section' : ''})
        </h3>
        {filteredStudents.length === 0 ? <p>Is class/section ya search mein koi student nahi mila.</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ backgroundColor: '#e0f2fe', textAlign: 'left' }}>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Roll No.</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Student Name</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Father's Name</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Class & Section</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map(s => (
                <tr key={s.id}>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{s.roll_number || 'N/A'}</td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{s.name}<br /><small style={{ color: '#64748b', fontWeight: 'normal' }}>{s.email}</small></td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>{s.father_name || 'N/A'}</td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                    <select
                      value={s.class_id || ''}
                      onChange={e => handleChangeStudentClass(s.id, e.target.value)}
                      style={{ padding: '6px', borderRadius: '4px', border: '1px solid #0284c7', minWidth: '185px', fontWeight: 'bold', backgroundColor: '#ffffff', color: '#000000' }}
                    >
                      <option value="" style={optStyle}>-- Unassigned (Select Section) --</option>
                      {classes.map(c => (
                        <option key={c.id} value={c.id} style={optStyle}>{c.class_name} - Section {c.section}</option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                    <button onClick={() => handleDeleteUser(s.id, s.name)} style={{ padding: '4px 8px', backgroundColor: '#ef4444', color: '#ffffff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Fee Management Table */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, color: '#0f172a' }}>Fee Collection, Installments, Fine & Adjustment</h3>
        {filteredFees.length === 0 ? <p>Koi fees record nahi mila.</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left' }}>
                <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Roll & Student (Father's Name)</th>
                <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Fee Breakdown</th>
                <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Paid / Due</th>
                <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Status</th>
                <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Collect Installment / Add Fine / Adjust Fee</th>
              </tr>
            </thead>
            <tbody>
              {filteredFees.map(f => {
                const base = Number(f.amount || 0);
                const fine = Number(f.fine_amount || 0);
                const disc = Number(f.discount_amount || 0);
                const net = Math.max(0, base + fine - disc);
                const paid = Number(f.paid_amount || 0);
                const due = Math.max(0, net - paid);
                return (
                  <tr key={f.id}>
                    <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}>
                      <strong>[Roll: {f.roll_number || 'N/A'}] {f.student_name}</strong><br />
                      <span style={{ color: '#475569', fontSize: '12px' }}>S/o: {f.father_name || 'N/A'} | {f.class_name || '-'} {f.section ? `Sec ${f.section}` : ''}</span>
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}>
                      Base: ₹{base}<br />
                      {fine > 0 && <span style={{ color: '#dc2626' }}>+ Fine: ₹{fine}<br /></span>}
                      {disc > 0 && <span style={{ color: '#16a34a' }}>- Adj/Disc: ₹{disc}<br /></span>}
                      <strong>Net: ₹{net}</strong>
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}>
                      <span style={{ color: '#166534', fontWeight: 'bold' }}>Paid: ₹{paid}</span><br />
                      <span style={{ color: due > 0 ? '#dc2626' : '#166534', fontWeight: 'bold' }}>Due: ₹{due}</span>
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #cbd5e1', fontWeight: 'bold', color: f.status === 'Paid' ? 'green' : '#d97706' }}>{f.status}</td>
                    <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                        <input type="number" placeholder={`Pay ₹ (Due ${due})`} value={payInputs[f.id] || ''} onChange={e => setPayInputs({ ...payInputs, [f.id]: e.target.value })} style={{ width: '110px', padding: '5px', borderRadius: '4px', border: '1px solid #94a3b8', backgroundColor: '#ffffff', color: '#000000' }} />
                        <input type="number" placeholder="Add Fine ₹" value={fineInputs[f.id] || ''} onChange={e => setFineInputs({ ...fineInputs, [f.id]: e.target.value })} style={{ width: '90px', padding: '5px', borderRadius: '4px', border: '1px solid #fca5a5', backgroundColor: '#ffffff', color: '#000000' }} />
                        {fineInputs[f.id] && (
                          <input type="text" placeholder="Fine Reason" value={fineReasonInputs[f.id] || ''} onChange={e => setFineReasonInputs({ ...fineReasonInputs, [f.id]: e.target.value })} style={{ width: '115px', padding: '5px', borderRadius: '4px', border: '1px solid #fca5a5', backgroundColor: '#ffffff', color: '#000000' }} />
                        )}
                        <input type="number" placeholder="Adjust Base ₹" value={totalInputs[f.id] || ''} onChange={e => setTotalInputs({ ...totalInputs, [f.id]: e.target.value })} style={{ width: '105px', padding: '5px', borderRadius: '4px', border: '1px solid #94a3b8', backgroundColor: '#ffffff', color: '#000000' }} />
                        <input type="number" placeholder="Discount ₹" value={discountInputs[f.id] || ''} onChange={e => setDiscountInputs({ ...discountInputs, [f.id]: e.target.value })} style={{ width: '95px', padding: '5px', borderRadius: '4px', border: '1px solid #94a3b8', backgroundColor: '#ffffff', color: '#000000' }} />
                        <button onClick={() => handleCollectOrAdjustFee(f)} style={{ padding: '6px 12px', backgroundColor: '#16a34a', color: '#ffffff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}>
                          Save / Adjust
                        </button>
                        {paid > 0 && (
                          <button onClick={() => printFeeReceipt({ ...f, amount: paid }, `${f.student_name} (Roll: ${f.roll_number || 'N/A'}, S/o ${f.father_name || 'N/A'})`)} style={{ padding: '6px 10px', backgroundColor: '#1d4ed8', color: '#ffffff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                            Receipt
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Manage Sections & Subject-wise Teachers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '20px', marginBottom: '24px' }}>
        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0, color: '#6b21a8' }}>Manage Sections (Class 1–12), TG & Remove Section</h3>
          {classes.length === 0 ? <p>Abhi koi section nahi bana hai.</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ backgroundColor: '#faf5ff', textAlign: 'left' }}>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Class & Section</th>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Class TG</th>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Remove Section</th>
                </tr>
              </thead>
              <tbody>
                {classes.map(c => (
                  <tr key={c.id}>
                    <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{c.class_name} - Sec {c.section}</td>
                    <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                      <select value={c.teacher_id || ''} onChange={e => handleChangeClassTeacher(c.id, e.target.value)} style={{ padding: '6px', borderRadius: '4px', border: '1px solid #94a3b8', width: '100%', backgroundColor: '#ffffff', color: '#000000' }}>
                        <option value="" style={optStyle}>-- Unassigned (No TG) --</option>
                        {teachers.map(t => <option key={t.id} value={t.id} style={optStyle}>{t.name}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                      <button onClick={() => handleDeleteSection(c)} style={{ padding: '5px 10px', backgroundColor: '#dc2626', color: '#ffffff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                        Remove Section
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0, color: '#4338ca' }}>Subject-wise Teachers (All Classes 1 to 12)</h3>
          {classSubjects.length === 0 ? <p>Abhi koi Subject Teacher assign nahi kiya gaya hai.</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ backgroundColor: '#eef2ff', textAlign: 'left' }}>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Class-Sec</th>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Subject</th>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Teacher</th>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {classSubjects.map(cs => (
                  <tr key={cs.id}>
                    <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{cs.class_name}-{cs.section}</td>
                    <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>{cs.subject_name}</td>
                    <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                      <select value={cs.teacher_id || ''} onChange={e => handleUpdateSubjectTeacher(cs.id, e.target.value)} style={{ padding: '5px', borderRadius: '4px', border: '1px solid #94a3b8', backgroundColor: '#ffffff', color: '#000000' }}>
                        <option value="" style={optStyle}>-- Unassigned --</option>
                        {teachers.map(t => <option key={t.id} value={t.id} style={optStyle}>{t.name}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                      <button onClick={() => handleDeleteSubject(cs.id)} style={{ padding: '4px 8px', backgroundColor: '#ef4444', color: '#ffffff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Manage Teachers */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, color: '#166534' }}>Manage Teachers</h3>
        {teachers.length === 0 ? <p>Koi teacher registered nahi hai.</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f0fdf4', textAlign: 'left' }}>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Teacher Name</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Email</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map(t => (
                <tr key={t.id}>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{t.name}</td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>{t.email}</td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                    <button onClick={() => handleDeleteUser(t.id, t.name)} style={{ padding: '5px 10px', backgroundColor: '#dc2626', color: '#ffffff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                      Delete Teacher
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Admission Enquiries */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, color: '#1e3a8a' }}>Online Admission Enquiries</h3>
        {enquiries.length === 0 ? <p>Abhi koi naya admission aavedan nahi aaya hai.</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#eff6ff', textAlign: 'left' }}>
                <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Student Name</th>
                <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Parent Name</th>
                <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Class</th>
                <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Mobile</th>
                <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Message</th>
                <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Date</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map(eq => (
                <tr key={eq.id}>
                  <td style={{ padding: '10px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{eq.student_name}</td>
                  <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}>{eq.parent_name}</td>
                  <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}>{eq.applying_class}</td>
                  <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}><a href={`tel:${eq.phone}`}>{eq.phone}</a></td>
                  <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}>{eq.message || '-'}</td>
                  <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}>{new Date(eq.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
