import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { printFeeReceipt } from '../utils/printReceipt';

const ClassDirectory = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [allClasses, setAllClasses] = useState([]);
  const [selectedClassName, setSelectedClassName] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [selectedStudentDetails, setSelectedStudentDetails] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const res = await API.get('/teacher/all-classes');
        setAllClasses(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Classes load karne mein error aaya.');
      }
    };
    fetchClasses();
  }, []);

  // Unique Class Names (e.g., Class 1, Class 2 ... Class 12)
  const uniqueClassNames = [...new Set(allClasses.map(c => c.class_name))];

  // Sections available under the selected Class Name
  const sectionsForSelectedClass = allClasses.filter(c => c.class_name === selectedClassName);

  const handleClassChange = (clsName) => {
    setSelectedClassName(clsName);
    setSelectedSectionId('');
    setStudents([]);
    setSelectedStudentDetails(null);
    setSearchQuery('');
  };

  const handleSectionChange = async (sectionId) => {
    setSelectedSectionId(sectionId);
    setSelectedStudentDetails(null);
    setSearchQuery('');
    if (!sectionId) {
      setStudents([]);
      return;
    }
    setLoadingStudents(true);
    setError('');
    try {
      const res = await API.get(`/teacher/classes/${sectionId}/students`);
      setStudents(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Students list load nahi ho saki.');
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleViewStudentDetails = async (studentId) => {
    setLoadingDetails(true);
    setError('');
    try {
      const res = await API.get(`/teacher/students/${studentId}/details`);
      setSelectedStudentDetails(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Student details load nahi ho sakin.');
    } finally {
      setLoadingDetails(false);
    }
  };

  const filteredStudents = students.filter(s => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const name = (s.name || '').toLowerCase();
    const roll = (s.roll_number || '').toLowerCase();
    const father = (s.father_name || '').toLowerCase();
    return name.includes(q) || roll.includes(q) || father.includes(q);
  });

  const activeSectionObj = allClasses.find(c => String(c.id) === String(selectedSectionId));
  const backRoute = user.role === 'admin' ? '/admin' : '/teacher';

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', padding: '20px', fontFamily: 'sans-serif' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', borderBottom: '2px solid #e2e8f0', paddingBottom: '16px', marginBottom: '24px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 'clamp(1.35rem, 4vw, 1.85rem)', color: '#0f172a' }}>
            Class & Section Student Directory
          </h1>
          <p style={{ margin: '4px 0 0', color: '#475569', fontSize: '14px' }}>
            Pehle Class chunein, phir Section chunein — Roll Number ya Name se search karke student ki poori details dekhein.
          </p>
        </div>
        <button
          onClick={() => navigate(backRoute)}
          style={{ padding: '8px 16px', background: '#1e293b', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          ← Back to Dashboard
        </button>
      </div>

      {error && (
        <div style={{ padding: '12px', background: '#fee2e2', color: '#b91c1c', borderRadius: '6px', marginBottom: '16px', fontWeight: 'bold' }}>
          {error}
        </div>
      )}

      {/* Step 1: Select Class & Step 2: Select Section */}
      <div style={{ background: '#f8fafc', border: '2px solid #cbd5e1', borderRadius: '10px', padding: '18px', marginBottom: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '6px', color: '#1e3a8a' }}>
              Step 1: Select Class (Class 1 to 12)
            </label>
            <select className="force-dark-select"
              value={selectedClassName}
              onChange={e => handleClassChange(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '2px solid #3b82f6', fontSize: '15px', fontWeight: 'bold', background: '#fff' }}
            >
              <option value="">-- Select Class --</option>
              {uniqueClassNames.map(clsName => (
                <option key={clsName} value={clsName}>{clsName}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '6px', color: '#6b21a8' }}>
              Step 2: Select Section
            </label>
            <select className="force-dark-select"
              value={selectedSectionId}
              onChange={e => handleSectionChange(e.target.value)}
              disabled={!selectedClassName}
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '2px solid #8b5cf6', fontSize: '15px', fontWeight: 'bold', background: selectedClassName ? '#fff' : '#e2e8f0' }}
            >
              <option value="">{selectedClassName ? `-- Select Section of ${selectedClassName} --` : '-- Pehle Class Chunein --'}</option>
              {sectionsForSelectedClass.map(sec => (
                <option key={sec.id} value={sec.id}>
                  Section {sec.section} {sec.teacher_name ? `(TG: ${sec.teacher_name})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '6px', color: '#0f172a' }}>
              Step 3: Search by Roll No. or Name
            </label>
            <input
              type="text"
              placeholder="Roll Number ya Student Name likhein..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              disabled={!selectedSectionId}
              style={{ width: '100%', padding: '10px', boxSizing: 'border-box', borderRadius: '6px', border: '1px solid #94a3b8', fontSize: '15px' }}
            />
          </div>
        </div>
      </div>

      {/* Selected Student Full Detail Card (Personal + Current Class + Jama Fees + Remaining Fees) */}
      {loadingDetails && (
        <div style={{ padding: '20px', textAlign: 'center', fontWeight: 'bold', color: '#1d4ed8' }}>
          Student ki poori details load ho rahi hain...
        </div>
      )}

      {selectedStudentDetails && !loadingDetails && (
        <div style={{ border: '2px solid #2563eb', borderRadius: '10px', padding: '20px', background: '#eff6ff', marginBottom: '26px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #bfdbfe', paddingBottom: '12px', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, color: '#1e3a8a', fontSize: '20px' }}>
              Student Complete Profile: {selectedStudentDetails.student.name}
            </h2>
            <button
              onClick={() => setSelectedStudentDetails(null)}
              style={{ padding: '6px 12px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              Close Details ✕
            </button>
          </div>

          {/* 3 Summary Cards: Personal/Class Info, Jama Fees (Paid), Remaining Fees (Due) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px', marginBottom: '18px' }}>
            {/* Personal & Current Class Details */}
            <div style={{ background: '#fff', padding: '14px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <h4 style={{ margin: '0 0 8px', color: '#1e3a8a', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                Personal & Current Class Details
              </h4>
              <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Name:</strong> {selectedStudentDetails.student.name}</p>
              <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Father's Name:</strong> {selectedStudentDetails.student.father_name || 'N/A'}</p>
              <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Roll Number:</strong> {selectedStudentDetails.student.roll_number || 'N/A'}</p>
              <p style={{ margin: '4px 0', fontSize: '14px' }}>
                <strong>Current Class:</strong> {selectedStudentDetails.student.class_name ? `${selectedStudentDetails.student.class_name} - Section ${selectedStudentDetails.student.section}` : 'Not Assigned'}
              </p>
              <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Class TG:</strong> {selectedStudentDetails.student.tg_name || 'Not Assigned'}</p>
              <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Email:</strong> {selectedStudentDetails.student.email}</p>
              <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Phone:</strong> {selectedStudentDetails.student.phone || 'N/A'}</p>
              <p style={{ margin: '4px 0', fontSize: '14px' }}><strong>Session:</strong> {selectedStudentDetails.student.academic_year}</p>
            </div>

            {/* Fees Summary: Jama Fees vs Remaining Fees */}
            <div style={{ background: '#fff', padding: '14px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <h4 style={{ margin: '0 0 8px', color: '#166534', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                Fees Summary (Jama & Remaining)
              </h4>
              <p style={{ margin: '6px 0', fontSize: '15px' }}>
                <strong>Total Net Fee:</strong> ₹{selectedStudentDetails.feeSummary.totalNet}
              </p>
              <p style={{ margin: '6px 0', fontSize: '17px', color: '#16a34a', fontWeight: 'bold' }}>
                Jama Fees (Paid): ₹{selectedStudentDetails.feeSummary.totalPaid}
              </p>
              <p style={{ margin: '6px 0', fontSize: '17px', color: selectedStudentDetails.feeSummary.totalRemaining > 0 ? '#dc2626' : '#16a34a', fontWeight: 'bold' }}>
                Remaining Fees (Due): ₹{selectedStudentDetails.feeSummary.totalRemaining}
              </p>
              <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '10px 0' }} />
              <p style={{ margin: '4px 0', fontSize: '14px' }}>
                <strong>Attendance:</strong> {selectedStudentDetails.attendanceSummary.percentage}% ({selectedStudentDetails.attendanceSummary.presentDays}/{selectedStudentDetails.attendanceSummary.totalDays} days)
              </p>
            </div>
          </div>

          {/* Individual Fee Installment & Fine Records */}
          {selectedStudentDetails.feeSummary.records.length > 0 && (
            <div style={{ background: '#fff', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', overflowX: 'auto' }}>
              <h4 style={{ margin: '0 0 8px' }}>Fee Installment & Fine History</h4>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Base Fee</th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Fine</th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Discount</th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Jama (Paid)</th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Remaining (Due)</th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Status</th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1' }}>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedStudentDetails.feeSummary.records.map(rec => {
                    const net = Math.max(0, Number(rec.amount || 0) + Number(rec.fine_amount || 0) - Number(rec.discount_amount || 0));
                    const paid = Number(rec.paid_amount || 0);
                    const due = Math.max(0, net - paid);
                    const stuLabel = `${selectedStudentDetails.student.name} (Roll: ${selectedStudentDetails.student.roll_number || 'N/A'}, S/o ${selectedStudentDetails.student.father_name || 'N/A'})`;
                    const clsLabel = `${selectedStudentDetails.student.class_name || ''} - Sec ${selectedStudentDetails.student.section || ''}`;
                    return (
                      <tr key={rec.id}>
                        <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>₹{rec.amount}</td>
                        <td style={{ padding: '8px', border: '1px solid #cbd5e1', color: '#dc2626' }}>₹{rec.fine_amount || 0}</td>
                        <td style={{ padding: '8px', border: '1px solid #cbd5e1', color: '#16a34a' }}>₹{rec.discount_amount || 0}</td>
                        <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 'bold', color: '#166534' }}>₹{paid}</td>
                        <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 'bold', color: due > 0 ? '#dc2626' : '#166534' }}>₹{due}</td>
                        <td style={{ padding: '8px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{rec.status}</td>
                        <td style={{ padding: '8px', border: '1px solid #cbd5e1' }}>
                          {paid > 0 ? (
                            <button
                              onClick={() => printFeeReceipt({ ...rec, amount: paid }, stuLabel, clsLabel)}
                              style={{ padding: '4px 8px', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
                            >
                              Print Receipt
                            </button>
                          ) : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Students List in Selected Class & Section */}
      {selectedSectionId && (
        <div style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px', background: '#fff', overflowX: 'auto' }}>
          <h3 style={{ marginTop: 0, color: '#0f172a' }}>
            {activeSectionObj?.class_name} - Section {activeSectionObj?.section} Students ({filteredStudents.length})
          </h3>

          {loadingStudents ? (
            <p>Students list load ho rahi hai...</p>
          ) : filteredStudents.length === 0 ? (
            <p>Is section mein koi student nahi mila.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ background: '#f1f5f9', textAlign: 'left' }}>
                  <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Roll No.</th>
                  <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Student Name</th>
                  <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Father's Name</th>
                  <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Email / Phone</th>
                  <th style={{ padding: '10px', border: '1px solid #cbd5e1' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map(stu => (
                  <tr key={stu.id} style={{ background: selectedStudentDetails?.student?.id === stu.id ? '#eff6ff' : '#fff' }}>
                    <td style={{ padding: '10px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{stu.roll_number || 'N/A'}</td>
                    <td style={{ padding: '10px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>{stu.name}</td>
                    <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}>{stu.father_name || 'N/A'}</td>
                    <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}>
                      {stu.email}{stu.phone ? ` | ${stu.phone}` : ''}
                    </td>
                    <td style={{ padding: '10px', border: '1px solid #cbd5e1' }}>
                      <button
                        onClick={() => handleViewStudentDetails(stu.id)}
                        style={{ padding: '6px 12px', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}
                      >
                        View Full Details (Fees & Info)
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default ClassDirectory;


