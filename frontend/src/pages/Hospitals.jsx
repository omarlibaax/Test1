import React, { useState, useEffect } from 'react';
import api from '../services/api';

const Hospitals = () => {
  const [hospitals, setHospitals] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentHospitalId, setCurrentHospitalId] = useState(null);

  const [hospitalName, setHospitalName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');

  const [formError, setFormError] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchHospitals = async () => {
    setLoading(true);
    try {
      const res = await api.get('/hospitals', {
        params: { search }
      });
      setHospitals(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch hospital records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHospitals();
  }, [search]);

  const handleOpenAddModal = () => {
    setIsEditing(false);
    setCurrentHospitalId(null);
    setHospitalName('');
    setPhone('');
    setAddress('');
    setContactPerson('');
    setFormError('');
    setModalOpen(true);
  };

  const handleOpenEditModal = (hosp) => {
    setIsEditing(true);
    setCurrentHospitalId(hosp.id);
    setHospitalName(hosp.hospitalName);
    setPhone(hosp.phone || '');
    setAddress(hosp.address || '');
    setContactPerson(hosp.contactPerson || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleDeleteHospital = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete hospital "${name}"?`)) return;

    try {
      await api.delete(`/hospitals/${id}`);
      alert('Hospital record deleted successfully');
      fetchHospitals();
    } catch (err) {
      console.error(err);
      alert('Failed to delete hospital. Make sure it does not have outstanding blood requests.');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!hospitalName.trim()) {
      setFormError('Hospital name is required');
      return;
    }

    const payload = {
      hospitalName,
      phone,
      address,
      contactPerson
    };

    setSubmitLoading(true);
    try {
      if (isEditing) {
        await api.put(`/hospitals/${currentHospitalId}`, payload);
      } else {
        await api.post('/hospitals', payload);
      }
      setModalOpen(false);
      fetchHospitals();
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.message) {
        setFormError(err.response.data.message);
      } else {
        setFormError('Failed to save hospital details.');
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
            placeholder="Search hospital name..."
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
          <i className="fa-solid fa-plus"></i> Add Hospital
        </button>
      </div>

      {error && (
        <div style={{ padding: '16px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', borderRadius: 'var(--radius-md)', marginBottom: '20px', border: '1px solid rgba(230, 57, 70, 0.2)' }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }}></i> {error}
        </div>
      )}

      {/* Hospitals Data Table */}
      <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', gap: '12px' }}>
            <i className="fa-solid fa-circle-notch fa-spin animate-spin" style={{ fontSize: '2.5rem', color: 'var(--accent-red)' }}></i>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Loading hospital records...</p>
          </div>
        ) : hospitals.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', color: 'var(--text-secondary)', gap: '10px' }}>
            <i className="fa-solid fa-hospital-user" style={{ fontSize: '3rem', color: 'var(--text-secondary)' }}></i>
            <p style={{ fontSize: '0.9rem' }}>No hospitals registered in the network.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-primary)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Hospital Name</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Contact Person</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Phone</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600' }}>Address</th>
                  <th style={{ padding: '16px 20px', fontWeight: '600', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {hospitals.map(hosp => (
                  <tr key={hosp.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          backgroundColor: 'rgba(46, 196, 182, 0.1)',
                          color: 'var(--accent-green)',
                          fontSize: '1rem'
                        }}>
                          <i className="fa-solid fa-hospital"></i>
                        </span>
                        <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{hosp.hospitalName}</div>
                      </div>
                    </td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>{hosp.contactPerson || 'N/A'}</td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>{hosp.phone || 'N/A'}</td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>{hosp.address || 'N/A'}</td>
                    <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleOpenEditModal(hosp)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-blue)', padding: '4px', fontSize: '1rem' }}
                          title="Edit Hospital"
                        >
                          <i className="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button
                          onClick={() => handleDeleteHospital(hosp.id, hosp.hospitalName)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-red)', padding: '4px', fontSize: '1rem' }}
                          title="Delete Hospital"
                        >
                          <i className="fa-solid fa-trash-can"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Add / Edit Hospital */}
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
              <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>{isEditing ? 'Modify Hospital Record' : 'Register New Hospital'}</h2>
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

              <div className="form-group">
                <label htmlFor="hosp_name">Hospital Name *</label>
                <input
                  type="text"
                  id="hosp_name"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="hosp_contact">Contact Person (Doctor / Coordinator)</label>
                <input
                  type="text"
                  id="hosp_contact"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="hosp_phone">Phone Number</label>
                <input
                  type="text"
                  id="hosp_phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="hosp_addr">Physical Address</label>
                <input
                  type="text"
                  id="hosp_addr"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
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
                      <i className="fa-solid fa-circle-notch fa-spin"></i> Saving...
                    </>
                  ) : (
                    'Save Record'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Hospitals;
