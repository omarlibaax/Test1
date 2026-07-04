import React, { useContext, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';

const Profile = () => {
  const { user, updateUserProfile } = useContext(AuthContext);

  // Profile fields states
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [photo, setPhoto] = useState(user?.photo || '');

  // Password fields states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  const [passSuccess, setPassSuccess] = useState('');
  const [passError, setPassError] = useState('');
  const [passLoading, setPassLoading] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result); // base64 string
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileSuccess('');
    setProfileError('');

    if (!fullName.trim() || !email.trim()) {
      setProfileError('Name and email are required');
      return;
    }

    setProfileLoading(true);
    try {
      const res = await api.put('/users/profile', {
        fullName,
        email,
        phone,
        photo
      });
      
      // Update global context state
      updateUserProfile(res.data);
      setProfileSuccess('Profile updated successfully!');
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.message) {
        setProfileError(err.response.data.message);
      } else {
        setProfileError('Failed to update profile.');
      }
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPassSuccess('');
    setPassError('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPassError('All password fields are required');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPassError('New passwords do not match');
      return;
    }

    setPassLoading(true);
    try {
      await api.put('/users/password', {
        currentPassword,
        newPassword,
        confirmPassword
      });

      setPassSuccess('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.message) {
        setPassError(err.response.data.message);
      } else {
        setPassError('Failed to change password. Please verify current password.');
      }
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="tab-panel">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
        
        {/* Profile Card Info */}
        <div style={{
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-lg)',
          padding: '30px',
          boxShadow: 'var(--card-shadow)',
          border: '1px solid var(--border-color)'
        }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '20px' }}>
            <i className="fa-regular fa-id-card" style={{ color: 'var(--accent-red)', marginRight: '8px' }}></i> Account Profile Information
          </h2>

          <form onSubmit={handleProfileSubmit}>
            {profileSuccess && (
              <div style={{ padding: '10px 14px', backgroundColor: 'rgba(46, 196, 182, 0.1)', color: 'var(--accent-green)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
                <i className="fa-solid fa-circle-check"></i> {profileSuccess}
              </div>
            )}
            {profileError && (
              <div style={{ padding: '10px 14px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
                <i className="fa-solid fa-circle-exclamation"></i> {profileError}
              </div>
            )}

            {/* Avatar Upload Preview */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '24px' }}>
              <img
                src={photo && photo.trim() !== '' ? photo : 'https://via.placeholder.com/80'}
                alt="Avatar Preview"
                style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '3px solid var(--accent-red)',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                }}
              />
              <div>
                <label htmlFor="profilePhotoUpload" style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '10px 18px',
                  borderRadius: '30px',
                  backgroundColor: 'var(--bg-primary)',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}>
                  <i className="fa-solid fa-camera"></i> Change Photo
                </label>
                <input
                  type="file"
                  id="profilePhotoUpload"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '6px' }}>Upload a PNG or JPG clinical profile picture.</p>
              </div>
            </div>

            <div className="form-group">
              <label>Username (Read-Only)</label>
              <input
                type="text"
                value={user?.username || ''}
                disabled
                style={{ backgroundColor: 'var(--bg-primary)', cursor: 'not-allowed', color: 'var(--text-secondary)' }}
              />
            </div>

            <div className="form-group">
              <label>Console Role (Read-Only)</label>
              <input
                type="text"
                value={user?.role === 'ROLE_ADMIN' ? 'System Administrator' : 'Clinical Operator Staff'}
                disabled
                style={{ backgroundColor: 'var(--bg-primary)', cursor: 'not-allowed', color: 'var(--text-secondary)' }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof_name">Full Name *</label>
              <input
                type="text"
                id="prof_name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof_email">Email Address *</label>
              <input
                type="email"
                id="prof_email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="prof_phone">Phone Number</label>
              <input
                type="text"
                id="prof_phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={profileLoading}
              style={{ marginTop: '10px' }}
            >
              {profileLoading ? (
                <><i className="fa-solid fa-spinner fa-spin"></i> Saving...</>
              ) : (
                'Update Personal Profile'
              )}
            </button>
          </form>
        </div>

        {/* Change Password Card */}
        <div style={{
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: 'var(--radius-lg)',
          padding: '30px',
          boxShadow: 'var(--card-shadow)',
          border: '1px solid var(--border-color)'
        }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '20px' }}>
            <i className="fa-solid fa-key" style={{ color: 'var(--accent-red)', marginRight: '8px' }}></i> Change Secure Password
          </h2>

          <form onSubmit={handlePasswordSubmit}>
            {passSuccess && (
              <div style={{ padding: '10px 14px', backgroundColor: 'rgba(46, 196, 182, 0.1)', color: 'var(--accent-green)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
                <i className="fa-solid fa-circle-check"></i> {passSuccess}
              </div>
            )}
            {passError && (
              <div style={{ padding: '10px 14px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
                <i className="fa-solid fa-circle-exclamation"></i> {passError}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="pass_curr">Current Password *</label>
              <input
                type="password"
                id="pass_curr"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group" style={{ marginTop: '20px' }}>
              <label htmlFor="pass_new">New Password *</label>
              <input
                type="password"
                id="pass_new"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="pass_conf">Confirm New Password *</label>
              <input
                type="password"
                id="pass_conf"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={passLoading}
              style={{ marginTop: '10px' }}
            >
              {passLoading ? (
                <><i className="fa-solid fa-spinner fa-spin"></i> Updating...</>
              ) : (
                'Save Password'
              )}
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};

export default Profile;
