import React, { useState, useEffect } from 'react';
import api from '../services/api';

const Donors = () => {
  // Donor list states
  const [donors, setDonors] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [size] = useState(5);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form/Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentDonorId, setCurrentDonorId] = useState(null);

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');
  const [bloodGroup, setBloodGroup] = useState('A+');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [lastDonationDate, setLastDonationDate] = useState('');
  const [status, setStatus] = useState('Active');
  const [photo, setPhoto] = useState('');

  const [formError, setFormError] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchDonors = async () => {
    setLoading(true);
    try {
      const res = await api.get('/donors', {
        params: { search, page, size }
      });
      setDonors(res.data.content);
      setTotalPages(res.data.totalPages);
      setTotalElements(res.data.totalElements);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch donors list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonors();
  }, [page, search]);

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(0); // Reset to first page
  };

  const handleOpenAddModal = () => {
    setIsEditing(false);
    setCurrentDonorId(null);
    setFullName('');
    setAge('');
    setGender('Male');
    setBloodGroup('A+');
    setPhone('');
    setEmail('');
    setAddress('');
    setLastDonationDate('');
    setStatus('Active');
    setPhoto('');
    setFormError('');
    setModalOpen(true);
  };

  const handleOpenEditModal = (donor) => {
    setIsEditing(true);
    setCurrentDonorId(donor.id);
    setFullName(donor.fullName);
    setAge(donor.age || '');
    setGender(donor.gender || 'Male');
    setBloodGroup(donor.bloodGroup);
    setPhone(donor.phone || '');
    setEmail(donor.email || '');
    setAddress(donor.address || '');
    setLastDonationDate(donor.lastDonationDate || '');
    setStatus(donor.status || 'Active');
    setPhoto(donor.photo || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result); // Base64 data url
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteDonor = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete donor ${name}?`)) return;

    try {
      await api.delete(`/donors/${id}`);
      alert('Donor deleted successfully');
      fetchDonors();
    } catch (err) {
      console.error(err);
      alert('Failed to delete donor. Make sure they do not have active appointments or history.');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!fullName.trim() || !bloodGroup) {
      setFormError('Donor name and blood group are required');
      return;
    }

    const payload = {
      fullName,
      age: age ? parseInt(age) : null,
      gender,
      bloodGroup,
      phone,
      email,
      address,
      lastDonationDate: lastDonationDate || null,
      status,
      photo
    };

    setSubmitLoading(true);
    try {
      if (isEditing) {
        await api.put(`/donors/${currentDonorId}`, payload);
      } else {
        await api.post('/donors', payload);
      }
      setModalOpen(false);
      fetchDonors();
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.message) {
        setFormError(err.response.data.message);
      } else {
        setFormError('Failed to save donor record.');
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
            placeholder="Search name, blood type, phone..."
            value={search}
            onChange={handleSearchChange}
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
          <i className="fa-solid fa-plus"></i> Add Donor
        </button>
      </div>

      {/* error block */}
      {error && (
        <div style={{ padding: '16px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', borderRadius: 'var(--radius-md)', marginBottom: '20px', border: '1px solid rgba(230, 57, 70, 0.2)' }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }}></i> {error}
        </div>
      )}

      {/* Donors Data Table */}
      <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', gap: '12px' }}>
            <i className="fa-solid fa-circle-notch fa-spin animate-spin" style={{ fontSize: '2.5rem', color: 'var(--accent-red)' }}></i>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Loading registry database...</p>
          </div>
        ) : donors.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 0', color: 'var(--text-secondary)', gap: '10px' }}>
            <i className="fa-solid fa-users-slash" style={{ fontSize: '3rem', color: 'var(--text-secondary)' }}></i>
            <p style={{ fontSize: '0.9rem' }}>No donors found in the network.</p>
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-primary)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '16px 20px', fontWeight: '600' }}>Donor Info</th>
                    <th style={{ padding: '16px 20px', fontWeight: '600' }}>Blood Group</th>
                    <th style={{ padding: '16px 20px', fontWeight: '600' }}>Phone</th>
                    <th style={{ padding: '16px 20px', fontWeight: '600' }}>Address</th>
                    <th style={{ padding: '16px 20px', fontWeight: '600' }}>Last Donation</th>
                    <th style={{ padding: '16px 20px', fontWeight: '600' }}>Status</th>
                    <th style={{ padding: '16px 20px', fontWeight: '600', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {donors.map(donor => (
                    <tr key={donor.id} style={{ borderBottom: '1px solid var(--border-color)', transition: 'background-color 0.2s' }}>
                      {/* Photo and general info */}
                      <td style={{ padding: '16px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <img
                            src={donor.photo && donor.photo.trim() !== '' ? donor.photo : 'https://via.placeholder.com/40'}
                            alt="Avatar"
                            style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)' }}
                          />
                          <div>
                            <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{donor.fullName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{donor.gender || 'Unknown'}, {donor.age || 'N/A'} yrs</div>
                          </div>
                        </div>
                      </td>
                      {/* Blood group */}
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
                          fontWeight: '700',
                          fontSize: '0.85rem'
                        }}>
                          {donor.bloodGroup}
                        </span>
                      </td>
                      {/* Phone */}
                      <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>{donor.phone || 'N/A'}</td>
                      {/* Address */}
                      <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>{donor.address || 'N/A'}</td>
                      {/* Last donation date */}
                      <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>{donor.lastDonationDate || 'First time'}</td>
                      {/* Status */}
                      <td style={{ padding: '16px 20px' }}>
                        <span style={{
                          padding: '4px 10px',
                          borderRadius: '20px',
                          fontSize: '0.7rem',
                          fontWeight: '600',
                          backgroundColor: donor.status === 'Active' ? 'rgba(46, 196, 182, 0.1)' : donor.status === 'Inactive' ? 'rgba(230, 57, 70, 0.1)' : 'rgba(255, 159, 28, 0.1)',
                          color: donor.status === 'Active' ? 'var(--accent-green)' : donor.status === 'Inactive' ? 'var(--accent-red)' : 'var(--accent-orange)'
                        }}>
                          {donor.status || 'Active'}
                        </span>
                      </td>
                      {/* Actions */}
                      <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleOpenEditModal(donor)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-blue)', padding: '4px', fontSize: '1rem' }}
                            title="Edit Record"
                          >
                            <i className="fa-solid fa-pen-to-square"></i>
                          </button>
                          <button
                            onClick={() => handleDeleteDonor(donor.id, donor.fullName)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-red)', padding: '4px', fontSize: '1rem' }}
                            title="Delete Record"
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

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Showing page {page + 1} of {totalPages} ({totalElements} total entries)
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={page === 0}
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                  >
                    <i className="fa-solid fa-angle-left"></i> Previous
                  </button>
                  <button
                    className="btn className btn-secondary btn-sm"
                    disabled={page === totalPages - 1}
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                  >
                    Next <i className="fa-solid fa-angle-right"></i>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal - Add / Edit Donor Form */}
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
            width: '600px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            animation: 'slideUp 0.3s ease'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>{isEditing ? 'Modify Donor Record' : 'Register New Donor'}</h2>
              <button
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '1.2rem' }}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleFormSubmit} style={{ padding: '24px' }}>
              {formError && (
                <div style={{ padding: '10px 14px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
                  {formError}
                </div>
              )}

              {/* Photo Upload area */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                <img
                  src={photo && photo.trim() !== '' ? photo : 'https://via.placeholder.com/64'}
                  alt="Preview"
                  style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)' }}
                />
                <div>
                  <label htmlFor="photoUpload" style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-primary)',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.8rem',
                    fontWeight: 500,
                    cursor: 'pointer'
                  }}>
                    <i className="fa-solid fa-upload"></i> Upload Image
                  </label>
                  <input
                    type="file"
                    id="photoUpload"
                    accept="image/*"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Profile snapshot (PNG, JPG &le; 1MB)</p>
                </div>
              </div>

              <div className="form-grid">
                {/* Full name */}
                <div className="form-group">
                  <label htmlFor="modal_fullName">Full Name *</label>
                  <input
                    type="text"
                    id="modal_fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                {/* Age */}
                <div className="form-group">
                  <label htmlFor="modal_age">Age</label>
                  <input
                    type="number"
                    id="modal_age"
                    min="1"
                    max="100"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                  />
                </div>

                {/* Gender */}
                <div className="form-group">
                  <label htmlFor="modal_gender">Gender</label>
                  <select id="modal_gender" value={gender} onChange={(e) => setGender(e.target.value)}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Blood Group */}
                <div className="form-group">
                  <label htmlFor="modal_bloodGroup">Blood Group *</label>
                  <select id="modal_bloodGroup" value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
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

                {/* Phone */}
                <div className="form-group">
                  <label htmlFor="modal_phone">Phone Number</label>
                  <input
                    type="text"
                    id="modal_phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                {/* Email */}
                <div className="form-group">
                  <label htmlFor="modal_email">Email Address</label>
                  <input
                    type="email"
                    id="modal_email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                {/* Address */}
                <div className="form-group span-2">
                  <label htmlFor="modal_address">Home Address</label>
                  <input
                    type="text"
                    id="modal_address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>

                {/* Last Donation Date */}
                <div className="form-group">
                  <label htmlFor="modal_lastDonation">Last Donation Date</label>
                  <input
                    type="date"
                    id="modal_lastDonation"
                    value={lastDonationDate}
                    onChange={(e) => setLastDonationDate(e.target.value)}
                  />
                </div>

                {/* Status */}
                <div className="form-group">
                  <label htmlFor="modal_status">Status</label>
                  <select id="modal_status" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Deferred">Deferred</option>
                  </select>
                </div>
              </div>

              {/* Actions */}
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
                    'Save Details'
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

export default Donors;
