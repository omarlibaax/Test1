import React, { useState, useEffect } from 'react';
import api from '../services/api';

const Inventory = () => {
  const [stocks, setStocks] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search & Filter for individual bags
  const [searchGroup, setSearchGroup] = useState('');
  const [searchStatus, setSearchStatus] = useState('');

  // Add Blood Bag Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [bloodGroup, setBloodGroup] = useState('A+');
  const [unitsQty, setUnitsQty] = useState(1);
  const [collectionDate, setCollectionDate] = useState(new Date().toISOString().split('T')[0]);
  const [donorId, setDonorId] = useState('');
  
  const [formError, setFormError] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchInventoryData = async () => {
    setLoading(true);
    setError('');
    try {
      const [stockRes, unitsRes] = await Promise.all([
        api.get('/inventory/stock'),
        api.get('/inventory/units')
      ]);
      setStocks(stockRes.data);
      setUnits(unitsRes.data);
    } catch (err) {
      console.error(err);
      setError('Could not retrieve inventory levels from storage.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventoryData();
  }, []);

  const handleCleanExpired = async () => {
    if (!window.confirm('Are you sure you want to discard all expired blood units from the system? This cannot be undone.')) return;
    
    try {
      const res = await api.delete('/inventory/units/expired');
      alert(res.data.message || 'Expired units cleared successfully');
      fetchInventoryData();
    } catch (err) {
      console.error(err);
      alert('Failed to clear expired blood units.');
    }
  };

  const handleDiscardBag = async (id) => {
    if (!window.confirm(`Are you sure you want to discard blood bag #${id}?`)) return;
    
    try {
      await api.delete(`/inventory/units/${id}`);
      alert('Blood bag discarded successfully');
      fetchInventoryData();
    } catch (err) {
      console.error(err);
      alert('Failed to discard blood bag.');
    }
  };

  const handleAddUnitSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (unitsQty <= 0) {
      setFormError('Quantity must be greater than 0');
      return;
    }

    const payload = {
      bloodGroup,
      units: parseInt(unitsQty),
      collectionDate,
      expiryDate: new Date(new Date(collectionDate).getTime() + 42 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 42 days shelf life
      status: 'Available',
      donorId: donorId ? parseInt(donorId) : null
    };

    setSubmitLoading(true);
    try {
      await api.post('/inventory/units', payload);
      setModalOpen(false);
      // Reset form
      setBloodGroup('A+');
      setUnitsQty(1);
      setCollectionDate(new Date().toISOString().split('T')[0]);
      setDonorId('');
      fetchInventoryData();
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.message) {
        setFormError(err.response.data.message);
      } else {
        setFormError('Failed to record blood unit.');
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  // Filter individual bags list
  const filteredUnits = units.filter(unit => {
    const groupMatch = searchGroup === '' || unit.bloodGroup.toLowerCase().includes(searchGroup.toLowerCase());
    const statusMatch = searchStatus === '' || unit.status.toLowerCase() === searchStatus.toLowerCase();
    return groupMatch && statusMatch;
  });

  const getStockStatus = (available) => {
    if (available <= 10) return { label: 'Critical', class: 'cancelled' };
    if (available <= 25) return { label: 'Low Stock', class: 'pending' };
    return { label: 'Optimal', class: 'completed' };
  };

  return (
    <div className="tab-panel">
      {/* Top Header Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Monitor aggregate blood supply and manage individual bags registry.</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={handleCleanExpired} style={{ border: '1px solid var(--accent-red)', color: 'var(--accent-red)' }}>
            <i className="fa-solid fa-trash-arrow-up"></i> Purge Expired Bags
          </button>
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <i className="fa-solid fa-plus"></i> Log Collection
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '16px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', borderRadius: 'var(--radius-md)', marginBottom: '20px', border: '1px solid rgba(230, 57, 70, 0.2)' }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }}></i> {error}
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: '12px' }}>
          <i className="fa-solid fa-circle-notch fa-spin animate-spin" style={{ fontSize: '3rem', color: 'var(--accent-red)' }}></i>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 500 }}>Fetching live inventory levels...</p>
        </div>
      ) : (
        <>
          {/* Aggregate Stock Cards */}
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '16px' }}>Aggregate Group Stocks</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '36px' }}>
            {stocks.map(stock => {
              const statusInfo = getStockStatus(stock.availableUnits);
              return (
                <div key={stock.id} style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-md)',
                  padding: '20px',
                  boxShadow: 'var(--card-shadow)',
                  border: '1px solid var(--border-color)',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  {/* Left edge indicator color */}
                  <div style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: '5px',
                    height: '100%',
                    backgroundColor: statusInfo.label === 'Critical' ? 'var(--accent-red)' : statusInfo.label === 'Low Stock' ? 'var(--accent-orange)' : 'var(--accent-green)'
                  }}></div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(230, 57, 70, 0.1)',
                      color: 'var(--accent-red)',
                      fontWeight: '800',
                      fontSize: '1rem'
                    }}>{stock.bloodGroup}</span>
                    <span className={`badge-status ${statusInfo.class}`}>{statusInfo.label}</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '0.8rem' }}>
                    <div>
                      <div style={{ color: 'var(--text-secondary)' }}>Available:</div>
                      <div style={{ fontSize: '1.4rem', fontWeight: '700', color: 'var(--text-primary)' }}>{stock.availableUnits} <span style={{ fontSize: '0.8rem', fontWeight: '500' }}>Units</span></div>
                    </div>
                    <div>
                      <div style={{ color: 'var(--text-secondary)' }}>Total Registered:</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: '600', color: 'var(--text-secondary)', marginTop: '3px' }}>{stock.totalUnits} bags</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '14px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    <span><i className="fa-regular fa-clock" style={{ color: 'var(--accent-orange)' }}></i> Expiring: <strong>{stock.expiringSoonUnits}</strong></span>
                    <span><i className="fa-solid fa-triangle-exclamation" style={{ color: 'var(--accent-red)' }}></i> Expired: <strong>{stock.expiredUnits}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Individual Blood Bags Registry */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Individual Blood Bags Registry</h2>
            
            {/* Filter controls */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <select
                value={searchGroup}
                onChange={(e) => setSearchGroup(e.target.value)}
                style={{ padding: '6px 12px', borderRadius: '20px', border: '1px solid var(--border-color)', fontSize: '0.8rem', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
              >
                <option value="">All Blood Groups</option>
                <option value="A+">Group A+</option>
                <option value="A-">Group A-</option>
                <option value="B+">Group B+</option>
                <option value="B-">Group B-</option>
                <option value="O+">Group O+</option>
                <option value="O-">Group O-</option>
                <option value="AB+">Group AB+</option>
                <option value="AB-">Group AB-</option>
              </select>

              <select
                value={searchStatus}
                onChange={(e) => setSearchStatus(e.target.value)}
                style={{ padding: '6px 12px', borderRadius: '20px', border: '1px solid var(--border-color)', fontSize: '0.8rem', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
              >
                <option value="">All Statuses</option>
                <option value="Available">Available</option>
                <option value="Allocated">Allocated</option>
                <option value="Expired">Expired</option>
              </select>
            </div>
          </div>

          {/* Bags Table */}
          <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-primary)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '14px 20px', fontWeight: '600' }}>Bag ID</th>
                    <th style={{ padding: '14px 20px', fontWeight: '600' }}>Blood Group</th>
                    <th style={{ padding: '14px 20px', fontWeight: '600' }}>Units (Volume)</th>
                    <th style={{ padding: '14px 20px', fontWeight: '600' }}>Collection Date</th>
                    <th style={{ padding: '14px 20px', fontWeight: '600' }}>Expiry Date</th>
                    <th style={{ padding: '14px 20px', fontWeight: '600' }}>Status</th>
                    <th style={{ padding: '14px 20px', fontWeight: '600' }}>Donor Source</th>
                    <th style={{ padding: '14px 20px', fontWeight: '600', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUnits.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        No blood bags found matching filters.
                      </td>
                    </tr>
                  ) : (
                    filteredUnits.map(unit => (
                      <tr key={unit.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '14px 20px', fontWeight: '500', color: 'var(--text-primary)' }}>Bag #{unit.id}</td>
                        <td style={{ padding: '14px 20px' }}>
                          <span style={{ fontWeight: '700', color: 'var(--accent-red)' }}>{unit.bloodGroup}</span>
                        </td>
                        <td style={{ padding: '14px 20px', color: 'var(--text-primary)' }}>{unit.units} Unit(s)</td>
                        <td style={{ padding: '14px 20px', color: 'var(--text-secondary)' }}>{unit.collectionDate}</td>
                        <td style={{ padding: '14px 20px', color: 'var(--text-primary)' }}>{unit.expiryDate}</td>
                        <td style={{ padding: '14px 20px' }}>
                          <span className={`badge-status ${
                            unit.status.toLowerCase() === 'available' ? 'completed' :
                            unit.status.toLowerCase() === 'allocated' ? 'confirmed' : 'cancelled'
                          }`}>{unit.status}</span>
                        </td>
                        <td style={{ padding: '14px 20px', color: 'var(--text-secondary)' }}>
                          {unit.donorId ? `Donor #${unit.donorId}` : 'External Seeding'}
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                          <button
                            onClick={() => handleDiscardBag(unit.id)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-red)', padding: '4px' }}
                            title="Discard Blood Bag"
                          >
                            <i className="fa-solid fa-trash-can"></i> Discard
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal: Log Blood Bag Collection */}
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
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Log Blood Bag Collection</h2>
              <button
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '1.2rem' }}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddUnitSubmit} style={{ padding: '24px' }}>
              {formError && (
                <div style={{ padding: '10px 14px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.85rem' }}>
                  {formError}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="bag_bloodGroup">Blood Group</label>
                <select id="bag_bloodGroup" value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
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
                <label htmlFor="bag_qty">Quantity (Units)</label>
                <input
                  type="number"
                  id="bag_qty"
                  min="1"
                  value={unitsQty}
                  onChange={(e) => setUnitsQty(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="bag_date">Collection Date</label>
                <input
                  type="date"
                  id="bag_date"
                  value={collectionDate}
                  onChange={(e) => setCollectionDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="bag_donorId">Donor ID (Optional)</label>
                <input
                  type="number"
                  id="bag_donorId"
                  placeholder="e.g. 1 (Leave blank if unknown)"
                  value={donorId}
                  onChange={(e) => setDonorId(e.target.value)}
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
                    'Record Bag'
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

export default Inventory;
