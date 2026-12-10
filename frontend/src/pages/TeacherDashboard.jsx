import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../api/axios';

const TeacherDashboard = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [notices, setNotices] = useState([]);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [classRes, noticeRes] = await Promise.all([
          API.get('/teacher/my-classes'),
          API.get('/teacher/notices'),
        ]);
        setClasses(classRes.data || []);
        setNotices(noticeRes.data || []);
        if (classRes.data && classRes.data.length > 0) {
          setSelectedClass(String(classRes.data[0].id));
        }
      } catch (err) {
        setMessage({
          type: 'error',
          text: err.response?.data?.message || 'Data load karne mein samasya aayi.',
        });
      }
    };
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (!selectedClass) {
      setStudents([]);
      return;
    }
    const fetchStudents = async () => {
      setLoadingStudents(true);
      try {
        const res = await API.get(`/teacher/classes/${selectedClass}/students`);
        setStudents(res.data || []);
        const defaultAtt = {};
        (res.data || []).forEach((stu) => {
          defaultAtt[stu.id] = 'Present';
        });
        setAttendance(defaultAtt);
      } catch (err) {
        setMessage({
          type: 'error',
          text: err.response?.data?.message || 'Students list load nahi ho saki.',
        });
      } finally {
        setLoadingStudents(false);
      }
    };
    fetchStudents();
  }, [selectedClass]);

  const handleStatusChange = (studentId, status) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleSaveAttendance = async (e) => {
    e.preventDefault();
    if (!selectedClass || students.length === 0) return;

    setSubmitting(true);
    setMessage({ type: '', text: '' });

    const records = students.map((stu) => ({
      student_id: stu.id,
      status: attendance[stu.id] || 'Present',
    }));

    try {
      const res = await API.post('/teacher/attendance', {
        class_id: Number(selectedClass),
        date,
        records,
      });
      setMessage({ type: 'success', text: res.data.message || 'Attendance save ho gayi.' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Attendance save karne mein error aaya.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  return (
    <div style={{ maxWidth: '1050px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif', backgroundColor: '#ffffff', color: '#0f172a' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', borderBottom: '2px solid #e2e8f0', paddingBottom: '16px', marginBottom: '24px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 'clamp(1.35rem, 4vw, 1.85rem)' }}>Teacher Dashboard</h1>
          <p style={{ margin: '4px 0 0', color: '#475569' }}>
            Swagat hai, <strong>{user.name}</strong> ({user.email})
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Link to="/class-directory" style={{ padding: '8px 16px', backgroundColor: '#0284c7', color: '#ffffff', textDecoration: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px' }}>
            Class & Section Directory
          </Link>
          <button
            onClick={handleLogout}
            style={{ padding: '8px 16px', backgroundColor: '#dc2626', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Logout
          </button>
        </div>
      </div>

      {message.text && (
        <div style={{ padding: '12px', borderRadius: '6px', marginBottom: '20px', fontWeight: 'bold', backgroundColor: message.type === 'success' ? '#dcfce7' : '#fee2e2', color: message.type === 'success' ? '#166534' : '#b91c1c' }}>
          {message.text}
        </div>
      )}

      {/* Attendance Section */}
      <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '20px', marginBottom: '30px', backgroundColor: '#ffffff' }}>
        <h2 style={{ marginTop: 0 }}>Mark Class Attendance</h2>

        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '20px' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '6px' }}>Select Your TG Class:</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', minWidth: '200px', backgroundColor: '#ffffff', color: '#000000' }}
            >
              {classes.length === 0 ? (
                <option value="" style={{ backgroundColor: '#ffffff', color: '#000000' }}>Koi TG class assign nahi hai</option>
              ) : (
                classes.map((cls) => (
                  <option key={cls.id} value={cls.id} style={{ backgroundColor: '#ffffff', color: '#000000' }}>
                    {cls.class_name} - Section {cls.section}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '6px' }}>Date:</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#000000' }}
            />
          </div>
        </div>

        {loadingStudents ? (
          <p>Students list load ho rahi hai...</p>
        ) : students.length === 0 ? (
          <p>Is class mein koi student nahi hai. Sabhi classes dekhne ke liye upar <strong>Class & Section Directory</strong> kholein.</p>
        ) : (
          <form onSubmit={handleSaveAttendance}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '16px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f3f4f6', textAlign: 'left' }}>
                    <th style={{ padding: '10px', border: '1px solid #e5e7eb' }}>Roll No.</th>
                    <th style={{ padding: '10px', border: '1px solid #e5e7eb' }}>Student Name</th>
                    <th style={{ padding: '10px', border: '1px solid #e5e7eb' }}>Father's Name</th>
                    <th style={{ padding: '10px', border: '1px solid #e5e7eb' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((stu) => (
                    <tr key={stu.id}>
                      <td style={{ padding: '10px', border: '1px solid #e5e7eb', fontWeight: 'bold' }}>{stu.roll_number || 'N/A'}</td>
                      <td style={{ padding: '10px', border: '1px solid #e5e7eb', fontWeight: 'bold' }}>{stu.name}</td>
                      <td style={{ padding: '10px', border: '1px solid #e5e7eb' }}>{stu.father_name || 'N/A'}</td>
                      <td style={{ padding: '10px', border: '1px solid #e5e7eb' }}>
                        {['Present', 'Absent', 'Late'].map((st) => (
                          <label key={st} style={{ marginRight: '14px', cursor: 'pointer', fontWeight: attendance[stu.id] === st ? 'bold' : 'normal' }}>
                            <input
                              type="radio"
                              name={`att-${stu.id}`}
                              checked={attendance[stu.id] === st}
                              onChange={() => handleStatusChange(stu.id, st)}
                              style={{ marginRight: '4px' }}
                            />
                            {st}
                          </label>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{ padding: '10px 20px', backgroundColor: '#2563eb', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              {submitting ? 'Saving...' : 'Save Attendance'}
            </button>
          </form>
        )}
      </div>

      {/* Notices Section */}
      <div>
        <h3>Teacher Notices</h3>
        {notices.length === 0 ? (
          <p>Koi notice uplabdh nahi hai.</p>
        ) : (
          notices.map((n) => (
            <div key={n.id} style={{ padding: '12px 16px', border: '1px solid #e5e7eb', borderLeft: '4px solid #16a34a', borderRadius: '6px', marginBottom: '12px' }}>
              <h4 style={{ margin: '0 0 4px' }}>{n.title}</h4>
              <p style={{ margin: '0 0 6px', color: '#374151' }}>{n.description}</p>
              <small style={{ color: '#6b7280' }}>{new Date(n.created_at).toLocaleDateString()}</small>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TeacherDashboard;
