import React, { useState, useEffect } from 'react';
import api from '../services/api';

const Requests = () => {
  const [requests, setRequests] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Add Request Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [hospitalId, setHospitalId] = useState('');
  const [bloodGroup, setBloodGroup] = useState('A+');
  const [quantity, setQuantity] = useState(1);
  const [priority, setPriority] = useState('Medium');
  
  const [formError, setFormError] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [reqRes, hospRes] = await Promise.all([
        api.get('/requests', { params: { search } }),
        api.get('/hospitals')
      ]);
      setRequests(reqRes.data);
      setHospitals(hospRes.data);
      if (hospRes.data.length > 0) {
        setHospitalId(hospRes.data[0].id.toString());
      }
    } catch (err) {
      console.error(err);
      setError('Could not retrieve blood requests data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search]);

  const handleOpenAddModal = () => {
    setFormError('');
    setQuantity(1);
    setPriority('Medium');
    setBloodGroup('A+');
    if (hospitals.length > 0) {
      setHospitalId(hospitals[0].id.toString());
    } else {
      setHospitalId('');
    }
    setModalOpen(true);
  };

  const handleApprove = async (id) => {
    if (!window.confirm(`Are you sure you want to approve blood request #${id}? compatible units will be allocated using FEFO FIFO.`)) return;

    try {
      await api.post(`/requests/${id}/approve`);
      alert('Request approved successfully! Blood stock has been allocated.');
      fetchData();
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.message) {
        alert(`Allocation Failed: ${err.response.data.message}`);
      } else {
        alert('Failed to approve blood request.');
      }
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm(`Are you sure you want to reject blood request #${id}?`)) return;

    try {
      await api.post(`/requests/${id}/reject`);
      alert('Request rejected successfully.');
      fetchData();
    } catch (err) {
      console.error(err);
      alert('Failed to reject blood request.');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!hospitalId) {
      setFormError('Please register a hospital first.');
      return;
    }

    if (quantity <= 0) {
      setFormError('Quantity must be greater than 0');
      return;
    }

    const selectedHosp = hospitals.find(h => h.id.toString() === hospitalId);
    if (!selectedHosp) {
      setFormError('Selected hospital not found');
      return;
    }

    const payload = {
      hospitalId: parseInt(hospitalId),
      hospitalName: selectedHosp.hospitalName,
      bloodGroup,
      quantity: parseInt(quantity),
      priority
    };

    setSubmitLoading(true);
    try {
      await api.post('/requests', payload);
      setModalOpen(false);
      fetchData();
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.message) {
        setFormError(err.response.data.message);
      } else {
        setFormError('Failed to submit request.');
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  const getPriorityBadgeClass = (prio) => {
    switch (prio.toLowerCase()) {
      case 'urgent': return 'cancelled'; // red
      case 'high': return 'pending'; // orange
      case 'medium': return 'confirmed'; // blue
      default: return 'completed'; // green/gray
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status.toLowerCase()) {
      case 'approved': return 'completed'; // green
      case 'rejected': return 'cancelled'; // red
      default: return 'pending'; // orange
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
            placeholder="Search hospital or blood group..."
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
          <i className="fa-solid fa-plus"></i> Request Blood
        </button>
      </div>

      {error && (
        <div style={{ padding: '16px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', borderRadius: 'var(--radius-md)', marginBottom: '20px', border: '1px solid rgba(230, 57, 70, 0.2)' }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }}></i> {error}
        </div>
      )}

      {/* Requests Data Table */}
      <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', gap: '12px' }}>
            <i className="fa-solid fa-circle-notch fa-spin animate-spin" style={{ fontSize: '2.5rem', color: 'var(--accent-red)' }}></i>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Loading blood requests log...</p>
          </div>
        ) : requests.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', color: 'var(--text-secondary)', gap: '10px' }}>
            <i className="fa-solid fa-clipboard-list" style={{ fontSize: '3rem', color: 'var(--text-secondary)' }}></i>
            <p style={{ fontSize: '0.9rem' }}>No blood requests recorded.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-primary)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Request ID</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Hospital</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Blood Group</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Quantity Needed</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Request Date</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Priority</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Status</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map(req => (
                  <tr key={req.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px 20px', fontWeight: '500', color: 'var(--text-primary)' }}>Order #{req.id}</td>
                    <td style={{ padding: '16px 20px', fontWeight: '600', color: 'var(--text-primary)' }}>{req.hospitalName}</td>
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
                      }}>{req.bloodGroup}</span>
                    </td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>{req.quantity} Unit(s)</td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>{req.requestDate}</td>
                    <td style={{ padding: '16px 20px' }}>
                      <span className={`badge-status ${getPriorityBadgeClass(req.priority)}`}>
                        {req.priority}
                      </span>
                    </td>
                    <td style={{ padding: '16px 20px' }}>
                      <span className={`badge-status ${getStatusBadgeClass(req.status)}`}>
                        {req.status}
                      </span>
                    </td>
                    <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                      {req.status === 'Pending' ? (
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleApprove(req.id)}
                            className="btn btn-primary btn-sm"
                            style={{ backgroundColor: 'var(--accent-green)' }}
                          >
                            <i className="fa-solid fa-check"></i> Approve
                          </button>
                          <button
                            onClick={() => handleReject(req.id)}
                            className="btn btn-primary btn-sm"
                            style={{ backgroundColor: 'var(--accent-red)' }}
                          >
                            <i className="fa-solid fa-xmark"></i> Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                          Resolved ({req.resolvedDate || 'N/A'})
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Create Request */}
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
            width: '500px',
            maxWidth: '100%',
            animation: 'slideUp 0.3s ease'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Create Blood Supply Request</h2>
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

              {hospitals.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '12px' }}>No partner hospitals registered yet.</p>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setModalOpen(false); navigate('/hospitals'); }}>
                    Go Register Hospital
                  </button>
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label htmlFor="req_hosp">Select Hospital *</label>
                    <select id="req_hosp" value={hospitalId} onChange={(e) => setHospitalId(e.target.value)}>
                      {hospitals.map(h => (
                        <option key={h.id} value={h.id}>{h.hospitalName}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="req_blood">Blood Group Needed *</label>
                    <select id="req_blood" value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="req_qty">Quantity (Units Needed) *</label>
                    <input
                      type="number"
                      id="req_qty"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="req_prio">Priority Level</label>
                    <select id="req_prio" value={priority} onChange={(e) => setPriority(e.target.value)}>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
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
                          <i className="fa-solid fa-circle-notch fa-spin"></i> Submitting...
                        </>
                      ) : (
                        'Submit Order'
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

export default Requests;
