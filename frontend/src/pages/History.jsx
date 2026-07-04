import React, { useState, useEffect } from 'react';
import api from '../services/api';

const History = () => {
  const [records, setRecords] = useState([]);
  const [donors, setDonors] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Add Donation Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [donorId, setDonorId] = useState('');
  const [units, setUnits] = useState(1);
  const [donationDate, setDonationDate] = useState(new Date().toISOString().split('T')[0]);
  const [supervisingDoctor, setSupervisingDoctor] = useState('');
  const [remarks, setRemarks] = useState('');

  const [formError, setFormError] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const [historyRes, donorsRes] = await Promise.all([
        api.get('/donations', { params: { search } }),
        api.get('/donors?size=100')
      ]);
      setRecords(historyRes.data);
      setDonors(donorsRes.data.content || []);
      if (donorsRes.data.content && donorsRes.data.content.length > 0) {
        setDonorId(donorsRes.data.content[0].id.toString());
      }
    } catch (err) {
      console.error(err);
      setError('Could not retrieve donation history logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [search]);

  const handleOpenAddModal = () => {
    setFormError('');
    setUnits(1);
    setDonationDate(new Date().toISOString().split('T')[0]);
    setSupervisingDoctor('');
    setRemarks('');
    if (donors.length > 0) {
      setDonorId(donors[0].id.toString());
    } else {
      setDonorId('');
    }
    setModalOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!donorId) {
      setFormError('Please select a registered donor first');
      return;
    }

    if (units <= 0) {
      setFormError('Blood units count must be at least 1');
      return;
    }

    const payload = {
      donorId: parseInt(donorId),
      units: parseInt(units),
      donationDate,
      supervisingDoctor: supervisingDoctor || 'Dr. Ahmed',
      remarks
    };

    setSubmitLoading(true);
    try {
      await api.post('/donations', payload);
      setModalOpen(false);
      fetchRecords();
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.message) {
        setFormError(err.response.data.message);
      } else {
        setFormError('Failed to log donation record.');
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="tab-panel">
      {/* Search and Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ position: 'relative', width: '320px' }}>
          <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-secondary)' }}></i>
          <input
            type="text"
            placeholder="Search donor name or blood group..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '12px 12px 12px 42px',
              borderRadius: '30px',
              border: '1px solid var(--border-color)',
              outline: 'none',
              backgroundColor: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              fontSize: '0.85rem'
            }}
          />
        </div>
        <button className="btn btn-primary" onClick={handleOpenAddModal}>
          <i className="fa-solid fa-square-plus"></i> Record Donation
        </button>
      </div>

      {error && (
        <div style={{ padding: '16px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', borderRadius: 'var(--radius-md)', marginBottom: '20px', border: '1px solid rgba(230, 57, 70, 0.2)' }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }}></i> {error}
        </div>
      )}

      {/* History Data Table */}
      <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', gap: '12px' }}>
            <i className="fa-solid fa-circle-notch fa-spin animate-spin" style={{ fontSize: '2.5rem', color: 'var(--accent-red)' }}></i>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Loading clinical logs...</p>
          </div>
        ) : records.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', color: 'var(--text-secondary)', gap: '10px' }}>
            <i className="fa-solid fa-clock-rotate-left" style={{ fontSize: '3rem', color: 'var(--text-secondary)' }}></i>
            <p style={{ fontSize: '0.9rem' }}>No donation records found.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-primary)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Record ID</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Donor Name</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Blood Group</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Volume (Units)</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Donation Date</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Supervising Doctor</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {records.map(rec => (
                  <tr key={rec.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px 20px', fontWeight: '500', color: 'var(--text-primary)' }}>#DR-{rec.id}</td>
                    <td style={{ padding: '16px 20px', fontWeight: '600', color: 'var(--text-primary)' }}>{rec.donorName}</td>
                    <td style={{ padding: '16px 20px' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(230, 57, 70, 0.1)',
                        color: 'var(--accent-red)',
                        fontWeight: '700'
                      }}>{rec.bloodGroup}</span>
                    </td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>{rec.units} Unit(s)</td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>{rec.donationDate}</td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>{rec.supervisingDoctor || 'N/A'}</td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>{rec.remarks || 'No remarks'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Log Donation */}
      {modalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.15)',
            width: '450px',
            maxWidth: '100%',
            animation: 'slideUp 0.3s ease'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Log Walk-In Blood Donation</h2>
              <button
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '1.2rem' }}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <form onSubmit={handleFormSubmit} style={{ padding: '24px' }}>
              {formError && (
                <div style={{ padding: '10px 14px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
                  {formError}
                </div>
              )}

              {donors.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '12px' }}>No active donors found in registry.</p>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setModalOpen(false); navigate('/donors'); }}>
                    Go Register Donor
                  </button>
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label htmlFor="don_donor">Select Donor *</label>
                    <select id="don_donor" value={donorId} onChange={(e) => setDonorId(e.target.value)}>
                      {donors.map(d => (
                        <option key={d.id} value={d.id}>{d.fullName} ({d.bloodGroup})</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="don_units">Volume (Units) *</label>
                    <input
                      type="number"
                      id="don_units"
                      min="1"
                      value={units}
                      onChange={(e) => setUnits(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="don_date">Donation Date</label>
                    <input
                      type="date"
                      id="don_date"
                      value={donationDate}
                      onChange={(e) => setDonationDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="don_doctor">Supervising Physician</label>
                    <input
                      type="text"
                      id="don_doctor"
                      placeholder="e.g. Dr. Ahmed"
                      value={supervisingDoctor}
                      onChange={(e) => setSupervisingDoctor(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="don_remarks">Remarks / Observations</label>
                    <input
                      type="text"
                      id="don_remarks"
                      placeholder="e.g. Normal blood pressure, hydrated"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setModalOpen(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={submitLoading}
                    >
                      {submitLoading ? (
                        <>
                          <i className="fa-solid fa-circle-notch fa-spin"></i> Logging...
                        </>
                      ) : (
                        'Save Record'
                      )}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default History;
