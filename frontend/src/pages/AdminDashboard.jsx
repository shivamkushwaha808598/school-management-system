import { printFeeReceipt } from '../utils/printReceipt';
import { useEffect, useState } from 'react';
import API from '../api/axios';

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
  const [classForm, setClassForm] = useState({ class_name: '', section: '', teacher_id: '' });
  const [subjectForm, setSubjectForm] = useState({ class_id: '', subject_name: '', teacher_id: '' });
  const [feeForm, setFeeForm] = useState({ student_id: '', amount: '', due_date: '', fine_amount: '', remarks: '' });
  const [noticeForm, setNoticeForm] = useState({ title: '', description: '', target_role: 'all' });

  // Fee Row Inputs (Installment, Fine, Adjust Total, Discount)
  const [payInputs, setPayInputs] = useState({});
  const [fineInputs, setFineInputs] = useState({});
  const [fineReasonInputs, setFineReasonInputs] = useState({});
  const [totalInputs, setTotalInputs] = useState({});
  const [discountInputs, setDiscountInputs] = useState({});

  // Promotion Tool State (For all classes 1 to 12)
  const [promoSourceClass, setPromoSourceClass] = useState('');
  const [promoTargetClass, setPromoTargetClass] = useState('');
  const [promoNextYear, setPromoNextYear] = useState('2027-28');
  const [selectedPromoIds, setSelectedPromoIds] = useState([]);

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
      setTeachers(tRes.data);
      setStudents(sRes.data);
      setPassoutStudents(pRes.data);
      setClasses(cRes.data);
      setClassSubjects(csRes.data);
      setFees(fRes.data);
      setEnquiries(eRes.data);
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'डेटा लोड करने में समस्या आई।' });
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
      showAlert('success', res.data.message || 'यूज़र बन गया।');
      setUserForm({ name: '', father_name: '', roll_number: '', email: '', password: '', role: 'student', class_id: '', academic_year: '2026-27' });
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'यूज़र बनाने में एरर आया।');
    }
  };

  const handleChangeStudentClass = async (studentId, newClassId) => {
    try {
      const res = await API.put(`/admin/users/${studentId}/class`, { class_id: newClassId || null });
      showAlert('success', res.data.message || 'छात्र की क्लास बदल दी गई।');
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'क्लास बदलने में एरर आया।');
    }
  };

  const handleChangeStudentClass = async (studentId, newClassId) => {
    try {
      const res = await API.put(`/admin/users/${studentId}/class`, { class_id: newClassId || null });
      showAlert('success', res.data.message || 'छात्र की क्लास बदल दी गई।');
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'क्लास बदलने में एरर आया।');
    }
  };

  const handleDeleteUser = async (id, label) => {
    if (!window.confirm(`क्या आप वाकई "${label}" को डिलीट करना चाहते हैं?`)) return;
    try {
      const res = await API.delete(`/admin/users/${id}`);
      showAlert('success', res.data.message);
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'डिलीट नहीं हो सका।');
    }
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...classForm, teacher_id: classForm.teacher_id ? Number(classForm.teacher_id) : null };
      const res = await API.post('/admin/classes', payload);
      showAlert('success', res.data.message || 'क्लास बन गई।');
      setClassForm({ class_name: '', section: '', teacher_id: '' });
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'क्लास बनाने में एरर आया।');
    }
  };

  const handleChangeClassTeacher = async (classId, newTeacherId) => {
    try {
      const res = await API.put(`/admin/classes/${classId}`, { teacher_id: newTeacherId || null });
      showAlert('success', res.data.message || 'Class TG बदल दिया गया।');
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'TG बदलने में एरर आया।');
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
      showAlert('error', err.response?.data?.message || 'विषय अध्यापक जोड़ने में एरर आया।');
    }
  };

  const handleUpdateSubjectTeacher = async (id, teacherId) => {
    try {
      const res = await API.put(`/admin/class-subjects/${id}`, { teacher_id: teacherId || null });
      showAlert('success', res.data.message);
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'अपडेट नहीं हो सका।');
    }
  };

  const handleDeleteSubject = async (id) => {
    try {
      await API.delete(`/admin/class-subjects/${id}`);
      showAlert('success', 'विषय हटा दिया गया।');
      loadAllData();
    } catch (err) {
      showAlert('error', 'विषय हटाने में एरर आया।');
    }
  };

  const handleCreateFee = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/admin/fees', feeForm);
      showAlert('success', res.data.message || 'फीस जुड़ गई।');
      setFeeForm({ student_id: '', amount: '', due_date: '', fine_amount: '', remarks: '' });
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'फीस जोड़ने में एरर आया।');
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
      showAlert('error', err.response?.data?.message || 'फीस अपडेट नहीं हो सकी।');
    }
  };

  const handlePublishNotice = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/admin/notices', noticeForm);
      showAlert('success', res.data.message || 'नोटिस पब्लिश हो गया।');
      setNoticeForm({ title: '', description: '', target_role: 'all' });
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'नोटिस पब्लिश नहीं हो सका।');
    }
  };

  const handlePromoteOrPassout = async (action) => {
    if (selectedPromoIds.length === 0) {
      return showAlert('error', 'कृपया पहले कम से कम एक छात्र चुनें (जो पास हुए हैं)।');
    }
    if (action === 'promote' && !promoTargetClass) {
      return showAlert('error', 'कृपया चुनें कि पास हुए छात्रों को किस अगली क्लास में भेजना है।');
    }
    const confirmText = action === 'passout'
      ? `क्या आप चुने हुए ${selectedPromoIds.length} छात्रों को Passout (Alumni Archive) में भेजना चाहते हैं?`
      : `क्या आप चुने हुए ${selectedPromoIds.length} छात्रों को अगली क्लास में प्रमोट करना चाहते हैं?`;
    if (!window.confirm(confirmText)) return;

    try {
      const res = await API.post('/admin/students/promote', {
        student_ids: selectedPromoIds,
        action,
        target_class_id: promoTargetClass ? Number(promoTargetClass) : null,
        next_academic_year: promoNextYear
      });
      showAlert('success', res.data.message);
      setSelectedPromoIds([]);
      loadAllData();
    } catch (err) {
      showAlert('error', err.response?.data?.message || 'प्रमोशन में एरर आया।');
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  const inputStyle = { width: '100%', padding: '8px', marginBottom: '10px', boxSizing: 'border-box', borderRadius: '4px', border: '1px solid #cbd5e1' };
  const btnStyle = { padding: '8px 16px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' };
  const cardStyle = { border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px', background: '#fff', marginBottom: '24px', overflowX: 'auto' };

  // Search matching helper (Name, Father Name, Roll Number)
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
  const promoClassStudents = students.filter(s => String(s.class_id) === String(promoSourceClass));

  const totalPendingAmount = fees.reduce((sum, f) => {
    const net = Math.max(0, Number(f.amount || 0) + Number(f.fine_amount || 0) - Number(f.discount_amount || 0));
    return sum + Math.max(0, net - Number(f.paid_amount || 0));
  }, 0);

  return (
    <div style={{ maxWidth: '1220px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', borderBottom: '2px solid #e2e8f0', paddingBottom: '16px', marginBottom: '24px' }}>
        <div style={{ minWidth: '220px', flex: '1 1 auto' }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(1.35rem, 4vw, 1.85rem)', lineHeight: 1.25 }}>Admin Control Panel (Class 1 – 12)</h1>
          <p style={{ margin: '6px 0 0', color: '#475569', fontSize: '14px', wordBreak: 'break-word' }}>Logged in as: <strong>{user.name}</strong> ({user.email})</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}><a href="/class-directory" style={{ padding: '8px 14px', background: '#0284c7', color: '#fff', textDecoration: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px' }}>Class & Section Directory</a><button onClick={handleLogout} style={{ padding: '8px 16px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', flexShrink: 0 }}>
          Logout
        </button>
      </div>

      {/* Alert */}
      {msg.text && (
        <div style={{ padding: '12px', borderRadius: '6px', marginBottom: '20px', fontWeight: 'bold', background: msg.type === 'success' ? '#dcfce7' : '#fee2e2', color: msg.type === 'success' ? '#166534' : '#b91c1c' }}>
          {msg.text}
        </div>
      )}

      {/* Top Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginBottom: '24px' }}>
        <div style={{ ...cardStyle, marginBottom: 0, background: '#eff6ff' }}>
          <h4 style={{ margin: '0 0 6px', color: '#1e40af' }}>Active Students</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{students.length}</p>
        </div>
        <div style={{ ...cardStyle, marginBottom: 0, background: '#f0fdf4' }}>
          <h4 style={{ margin: '0 0 6px', color: '#166534' }}>Total Teachers</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{teachers.length}</p>
        </div>
        <div style={{ ...cardStyle, marginBottom: 0, background: '#faf5ff' }}>
          <h4 style={{ margin: '0 0 6px', color: '#6b21a8' }}>Classes (1–12)</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{classes.length}</p>
        </div>
        <div style={{ ...cardStyle, marginBottom: 0, background: '#fefce8' }}>
          <h4 style={{ margin: '0 0 6px', color: '#854d0e' }}>Pending Fees</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>₹{totalPendingAmount}</p>
        </div>
        <div style={{ ...cardStyle, marginBottom: 0, background: '#f1f5f9' }}>
          <h4 style={{ margin: '0 0 6px', color: '#334155' }}>Passout Alumni</h4>
          <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{passoutStudents.length}</p>
        </div>
      </div>

      {/* Class-wise Student & Fee Search Bar */}
      <div style={{ ...cardStyle, background: '#f0f9ff', border: '2px solid #7dd3fc' }}>
        <h3 style={{ marginTop: 0, marginBottom: '10px', color: '#0369a1' }}>Class-wise Student & Fee Search (पहले क्लास चुनें, फिर नाम या रोल नंबर खोजें)</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <select className="force-dark-select"
            value={selectedClassFilter}
            onChange={e => setSelectedClassFilter(e.target.value)}
            style={{ flex: '1 1 200px', padding: '10px', borderRadius: '6px', border: '2px solid #0284c7', fontSize: '15px', fontWeight: 'bold', background: '#fff' }}
          >
            <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- Step 1: All Classes (1 to 12) --</option>
            {classes.map(c => (
              <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={c.id} value={c.id}>{c.class_name} - {c.section}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Step 2: चुनी हुई क्लास में Roll No., Name या Father's Name लिखें..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ flex: '2 1 280px', padding: '10px', borderRadius: '6px', border: '1px solid #94a3b8', fontSize: '15px' }}
          />
          {(searchQuery || selectedClassFilter) && (
            <button onClick={() => { setSearchQuery(''); setSelectedClassFilter(''); }} style={{ padding: '10px 16px', background: '#475569', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
              Reset Search
            </button>
          )}
        </div>
      </div>

      {/* 4 Action Forms Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', marginBottom: '28px' }}>
        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0 }}>Add Student / Teacher</h3>
          <form onSubmit={handleCreateUser}>
            <select className="force-dark-select" style={inputStyle} value={userForm.role} onChange={e => setUserForm({ ...userForm, role: e.target.value })}>
              <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="student">Student</option>
              <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="teacher">Teacher</option>
            </select>
            <input style={inputStyle} placeholder="Full Name" required value={userForm.name} onChange={e => setUserForm({ ...userForm, name: e.target.value })} />
            {userForm.role === 'student' && (
              <>
                <input style={inputStyle} placeholder="Father's Name (पिता का नाम)" required value={userForm.father_name} onChange={e => setUserForm({ ...userForm, father_name: e.target.value })} />
                <input style={inputStyle} placeholder="Roll Number (e.g. 101)" required value={userForm.roll_number} onChange={e => setUserForm({ ...userForm, roll_number: e.target.value })} />
                <select className="force-dark-select" style={inputStyle} required value={userForm.class_id} onChange={e => setUserForm({ ...userForm, class_id: e.target.value })}>
                  <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- Select Class (1 to 12) --</option>
                  {classes.map(c => <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={c.id} value={c.id}>{c.class_name} - {c.section}</option>)}
                </select>
              </>
            )}
            <input style={inputStyle} type="email" placeholder="Email" required value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} />
            <input style={inputStyle} type="password" placeholder="Password" required value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} />
            <button style={btnStyle} type="submit">Create {userForm.role === 'student' ? 'Student' : 'Teacher'}</button>
          </form>
        </div>

        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0 }}>Create Class & Assign TG</h3>
          <form onSubmit={handleCreateClass}>
            <input style={inputStyle} placeholder="Class Name (e.g. Class 1, Class 10, Class 12)" required value={classForm.class_name} onChange={e => setClassForm({ ...classForm, class_name: e.target.value })} />
            <input style={inputStyle} placeholder="Section (e.g. A, B, Science, Arts)" required value={classForm.section} onChange={e => setClassForm({ ...classForm, section: e.target.value })} />
            <select className="force-dark-select" style={inputStyle} value={classForm.teacher_id} onChange={e => setClassForm({ ...classForm, teacher_id: e.target.value })}>
              <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- Assign Class TG (Teacher) --</option>
              {teachers.map(t => <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={t.id} value={t.id}>{t.name} ({t.email})</option>)}
            </select>
            <button style={btnStyle} type="submit">Add Class</button>
          </form>

          <hr style={{ margin: '16px 0', border: 'none', borderTop: '1px solid #e2e8f0' }} />
          <h4 style={{ marginTop: 0 }}>Assign Subject Teacher (All Classes)</h4>
          <form onSubmit={handleAssignSubject}>
            <select className="force-dark-select" style={inputStyle} required value={subjectForm.class_id} onChange={e => setSubjectForm({ ...subjectForm, class_id: e.target.value })}>
              <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- Select Class --</option>
              {classes.map(c => <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={c.id} value={c.id}>{c.class_name} - {c.section}</option>)}
            </select>
            <input style={inputStyle} placeholder="Subject (e.g. Maths, Physics, Hindi)" required value={subjectForm.subject_name} onChange={e => setSubjectForm({ ...subjectForm, subject_name: e.target.value })} />
            <select className="force-dark-select" style={inputStyle} required value={subjectForm.teacher_id} onChange={e => setSubjectForm({ ...subjectForm, teacher_id: e.target.value })}>
              <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- Select Subject Teacher --</option>
              {teachers.map(t => <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <button style={{ ...btnStyle, background: '#7c3aed' }} type="submit">Assign Subject Teacher</button>
          </form>
        </div>

        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0 }}>Assign Student Fee / Fine</h3>
          <form onSubmit={handleCreateFee}>
            <select className="force-dark-select" style={inputStyle} required value={feeForm.student_id} onChange={e => setFeeForm({ ...feeForm, student_id: e.target.value })}>
              <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- Select Student (Roll - Name - Father) --</option>
              {filteredStudents.map(s => (
                <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={s.id} value={s.id}>
                  [Roll: {s.roll_number || 'N/A'}] {s.name} (S/o {s.father_name || 'N/A'}) - {s.class_name || ''}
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

        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0 }}>Publish Notice</h3>
          <form onSubmit={handlePublishNotice}>
            <input style={inputStyle} placeholder="Notice Title" required value={noticeForm.title} onChange={e => setNoticeForm({ ...noticeForm, title: e.target.value })} />
            <textarea style={{ ...inputStyle, minHeight: '72px' }} placeholder="Description..." required value={noticeForm.description} onChange={e => setNoticeForm({ ...noticeForm, description: e.target.value })} />
            <select className="force-dark-select" style={inputStyle} value={noticeForm.target_role} onChange={e => setNoticeForm({ ...noticeForm, target_role: e.target.value })}>
              <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="all">All (Students & Teachers)</option>
              <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="student">Students Only</option>
              <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="teacher">Teachers Only</option>
            </select>
            <button style={btnStyle} type="submit">Publish Notice</button>
          </form>
        </div>
      </div>

      {/* Manage Active Students & Assign / Change Class */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, color: '#0369a1' }}>
          Manage Students & Assign / Change Class ({filteredStudents.length} Students{selectedClassFilter ? ' in Selected Class' : ''})
        </h3>
        {filteredStudents.length === 0 ? <p>इस क्लास या सर्च में कोई छात्र नहीं मिला।</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#e0f2fe', textAlign: 'left' }}>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Roll No.</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Student Name</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Father's Name</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Assign / Change Class</th>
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
                    <select className="force-dark-select"
                      value={s.class_id || ''}
                      onChange={e => handleChangeStudentClass(s.id, e.target.value)}
                      style={{ padding: '6px', borderRadius: '4px', border: '1px solid #0284c7', minWidth: '170px', fontWeight: 'bold' }}
                    >
                      <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- Not Assigned (Select Class) --</option>
                      {classes.map(c => (
                        <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={c.id} value={c.id}>{c.class_name} - {c.section}</option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                    <button onClick={() => handleDeleteUser(s.id, s.name)} style={{ padding: '4px 8px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Manage Active Students & Assign / Change Class */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, color: '#0369a1' }}>
          Manage Students & Assign / Change Class ({filteredStudents.length} Students{selectedClassFilter ? ' in Selected Class' : ''})
        </h3>
        {filteredStudents.length === 0 ? <p>इस क्लास या सर्च में कोई छात्र नहीं मिला।</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#e0f2fe', textAlign: 'left' }}>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Roll No.</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Student Name</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Father's Name</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Assign / Change Class</th>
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
                    <select className="force-dark-select"
                      value={s.class_id || ''}
                      onChange={e => handleChangeStudentClass(s.id, e.target.value)}
                      style={{ padding: '6px', borderRadius: '4px', border: '1px solid #0284c7', minWidth: '170px', fontWeight: 'bold' }}
                    >
                      <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- Not Assigned (Select Class) --</option>
                      {classes.map(c => (
                        <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={c.id} value={c.id}>{c.class_name} - {c.section}</option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                    <button onClick={() => handleDeleteUser(s.id, s.name)} style={{ padding: '4px 8px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Fee Management Table (Searchable by Roll No, Name, Father Name + Installment + Fine + Adjust) */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, color: '#0f172a' }}>Fee Collection, Installments, Fine & Adjustment</h3>
        {filteredFees.length === 0 ? <p>कोई फीस रिकॉर्ड नहीं मिला।</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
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
                      <span style={{ color: '#475569', fontSize: '12px' }}>S/o: {f.father_name || 'N/A'} | Class: {f.class_name || '-'} {f.section || ''}</span>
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
                        <input
                          type="number"
                          placeholder={`Pay ₹ (Due ${due})`}
                          value={payInputs[f.id] || ''}
                          onChange={e => setPayInputs({ ...payInputs, [f.id]: e.target.value })}
                          style={{ width: '110px', padding: '5px', borderRadius: '4px', border: '1px solid #94a3b8' }}
                        />
                        <input
                          type="number"
                          placeholder="Add Fine ₹"
                          value={fineInputs[f.id] || ''}
                          onChange={e => setFineInputs({ ...fineInputs, [f.id]: e.target.value })}
                          style={{ width: '90px', padding: '5px', borderRadius: '4px', border: '1px solid #fca5a5' }}
                        />
                        {fineInputs[f.id] && (
                          <input
                            type="text"
                            placeholder="Fine Reason"
                            value={fineReasonInputs[f.id] || ''}
                            onChange={e => setFineReasonInputs({ ...fineReasonInputs, [f.id]: e.target.value })}
                            style={{ width: '115px', padding: '5px', borderRadius: '4px', border: '1px solid #fca5a5' }}
                          />
                        )}
                        <input
                          type="number"
                          placeholder="Adjust Base ₹"
                          value={totalInputs[f.id] || ''}
                          onChange={e => setTotalInputs({ ...totalInputs, [f.id]: e.target.value })}
                          style={{ width: '105px', padding: '5px', borderRadius: '4px', border: '1px solid #94a3b8' }}
                        />
                        <input
                          type="number"
                          placeholder="Discount ₹"
                          value={discountInputs[f.id] || ''}
                          onChange={e => setDiscountInputs({ ...discountInputs, [f.id]: e.target.value })}
                          style={{ width: '95px', padding: '5px', borderRadius: '4px', border: '1px solid #94a3b8' }}
                        />
                        <button
                          onClick={() => handleCollectOrAdjustFee(f)}
                          style={{ padding: '6px 12px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' }}
                        >
                          Save / Adjust
                        </button>
                        {paid > 0 && (
                          <button
                            onClick={() => printFeeReceipt({ ...f, amount: paid }, `${f.student_name} (Roll: ${f.roll_number || 'N/A'}, S/o ${f.father_name || 'N/A'})`)}
                            style={{ padding: '6px 10px', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
                          >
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

      {/* Manage Classes (TG) & Subject-wise Teachers (Class 1 to 12) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '20px', marginBottom: '24px' }}>
        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0, color: '#6b21a8' }}>Classes & TG (Class Teacher) Assignment (1 to 12)</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#faf5ff', textAlign: 'left' }}>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Class</th>
                <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Change Class TG</th>
              </tr>
            </thead>
            <tbody>
              {classes.map(c => (
                <tr key={c.id}>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{c.class_name} - {c.section}</td>
                  <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                    <select className="force-dark-select"
                      value={c.teacher_id || ''}
                      onChange={e => handleChangeClassTeacher(c.id, e.target.value)}
                      style={{ padding: '6px', borderRadius: '4px', border: '1px solid #94a3b8', width: '100%' }}
                    >
                      <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- Unassigned (No TG) --</option>
                      {teachers.map(t => <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ ...cardStyle, marginBottom: 0 }}>
          <h3 style={{ marginTop: 0, color: '#4338ca' }}>Subject-wise Teachers (All Classes 1 to 12)</h3>
          {classSubjects.length === 0 ? <p>अभी कोई Subject Teacher असाइन नहीं किया गया है।</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ background: '#eef2ff', textAlign: 'left' }}>
                  <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Class</th>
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
                      <select className="force-dark-select"
                        value={cs.teacher_id || ''}
                        onChange={e => handleUpdateSubjectTeacher(cs.id, e.target.value)}
                        style={{ padding: '5px', borderRadius: '4px', border: '1px solid #94a3b8' }}
                      >
                        <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- Unassigned --</option>
                        {teachers.map(t => <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                      <button onClick={() => handleDeleteSubject(cs.id)} style={{ padding: '4px 8px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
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

      {/* Manage Teachers (Delete Teacher when leaving school) */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, color: '#166534' }}>Manage Teachers (Remove Left Teachers Safely)</h3>
        {teachers.length === 0 ? <p>कोई टीचर रजिस्टर्ड नहीं है।</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#f0fdf4', textAlign: 'left' }}>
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
                    <button onClick={() => handleDeleteUser(t.id, t.name)} style={{ padding: '5px 10px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                      Delete Teacher (Left School)
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Year-End Class Promotion & Passout Archive (Works for ALL Classes 1 to 12) */}
      <div style={{ ...cardStyle, border: '2px solid #93c5fd', background: '#eff6ff' }}>
        <h3 style={{ marginTop: 0, color: '#1e3a8a' }}>Session Promotion & Passout Archive (Class 1 to Class 12)</h3>
        <p style={{ fontSize: '13px', color: '#334155', marginTop: 0 }}>
          * पास हुए छात्रों को टिक करें और अगली क्लास (जैसे Class 1 → Class 2 ... Class 11 → Class 12) में भेजें। जो छात्र Fail हुए हैं उन्हें अनटिक रहने दें—वे उसी क्लास में रहेंगे। Class 12 पास छात्रों को <strong>Passout Archive</strong> में भेजें।
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '14px', alignItems: 'center' }}>
          <select className="force-dark-select"
            value={promoSourceClass}
            onChange={e => { setPromoSourceClass(e.target.value); setSelectedPromoIds([]); }}
            style={{ padding: '8px', borderRadius: '6px', border: '1px solid #94a3b8', minWidth: '200px' }}
          >
            <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- 1. Select Current Class (1 to 12) --</option>
            {classes.map(c => <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={c.id} value={c.id}>{c.class_name} - {c.section}</option>)}
          </select>

          <select className="force-dark-select"
            value={promoTargetClass}
            onChange={e => setPromoTargetClass(e.target.value)}
            style={{ padding: '8px', borderRadius: '6px', border: '1px solid #94a3b8', minWidth: '200px' }}
          >
            <option style={{ backgroundColor: "#ffffff", color: "#000000" }} value="">-- 2. Promote To Next Class --</option>
            {classes.map(c => <option style={{ backgroundColor: "#ffffff", color: "#000000" }} key={c.id} value={c.id}>{c.class_name} - {c.section}</option>)}
          </select>

          <input
            type="text"
            placeholder="Next Session (e.g. 2027-28)"
            value={promoNextYear}
            onChange={e => setPromoNextYear(e.target.value)}
            style={{ padding: '8px', borderRadius: '6px', border: '1px solid #94a3b8', width: '150px' }}
          />

          <button onClick={() => handlePromoteOrPassout('promote')} style={{ padding: '8px 14px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
            Promote Selected to Next Class
          </button>

          <button onClick={() => handlePromoteOrPassout('passout')} style={{ padding: '8px 14px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
            Mark Selected as Passout (12th Alumni)
          </button>
        </div>

        {promoSourceClass && (
          promoClassStudents.length === 0 ? <p>इस क्लास में कोई सक्रिय छात्र नहीं है।</p> : (
            <div style={{ background: '#fff', padding: '10px', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
              <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>
                <input
                  type="checkbox"
                  checked={selectedPromoIds.length === promoClassStudents.length && promoClassStudents.length > 0}
                  onChange={e => setSelectedPromoIds(e.target.checked ? promoClassStudents.map(s => s.id) : [])}
                /> Select All ({promoClassStudents.length} Students)
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '8px' }}>
                {promoClassStudents.map(s => (
                  <label key={s.id} style={{ padding: '6px', border: '1px solid #e2e8f0', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="checkbox"
                      checked={selectedPromoIds.includes(s.id)}
                      onChange={e => setSelectedPromoIds(e.target.checked ? [...selectedPromoIds, s.id] : selectedPromoIds.filter(id => id !== s.id))}
                    />
                    <span><strong>[Roll: {s.roll_number || 'N/A'}]</strong> {s.name} (S/o {s.father_name || 'N/A'})</span>
                  </label>
                ))}
              </div>
            </div>
          )
        )}

        {passoutStudents.length > 0 && (
          <details style={{ marginTop: '14px' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 'bold', color: '#1e3a8a' }}>
              View Passout Alumni Archive ({passoutStudents.length} Students)
            </summary>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '8px', background: '#fff', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#e2e8f0', textAlign: 'left' }}>
                  <th style={{ padding: '6px', border: '1px solid #cbd5e1' }}>Roll No</th>
                  <th style={{ padding: '6px', border: '1px solid #cbd5e1' }}>Student Name</th>
                  <th style={{ padding: '6px', border: '1px solid #cbd5e1' }}>Father's Name</th>
                  <th style={{ padding: '6px', border: '1px solid #cbd5e1' }}>Batch Year</th>
                </tr>
              </thead>
              <tbody>
                {passoutStudents.map(ps => (
                  <tr key={ps.id}>
                    <td style={{ padding: '6px', border: '1px solid #cbd5e1' }}>{ps.roll_number || '-'}</td>
                    <td style={{ padding: '6px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{ps.name}</td>
                    <td style={{ padding: '6px', border: '1px solid #cbd5e1' }}>{ps.father_name || '-'}</td>
                    <td style={{ padding: '6px', border: '1px solid #cbd5e1' }}>{ps.academic_year || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        )}
      </div>

      {/* Admission Enquiries Table */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, color: '#1e3a8a' }}>Online Admission Enquiries (From Website)</h3>
        {enquiries.length === 0 ? <p>अभी कोई नया एडमिशन आवेदन नहीं आया है।</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#eff6ff', textAlign: 'left' }}>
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







