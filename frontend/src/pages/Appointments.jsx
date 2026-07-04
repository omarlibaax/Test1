import React, { useState, useEffect } from 'react';
import api from '../services/api';

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Selected date on calendar (defaults to today)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Calendar Navigation
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth()); // 0-indexed

  // Schedule Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [donorId, setDonorId] = useState('');
  const [apptDate, setApptDate] = useState(new Date().toISOString().split('T')[0]);
  const [apptTime, setApptTime] = useState('09:00');
  
  const [formError, setFormError] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchAppointments = async () => {
    setLoading(true);
    setError('');
    try {
      const [apptRes, donorsRes] = await Promise.all([
        api.get('/appointments'),
        api.get('/donors?size=100') // Fetch first 100 donors for the select dropdown
      ]);
      setAppointments(apptRes.data);
      setDonors(donorsRes.data.content || []);
      if (donorsRes.data.content && donorsRes.data.content.length > 0) {
        setDonorId(donorsRes.data.content[0].id.toString());
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load appointments registry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.post(`/appointments/${id}/status`, { status: newStatus });
      alert(`Appointment marked as ${newStatus}`);
      fetchAppointments(); // Refresh both appts and stocks
    } catch (err) {
      console.error(err);
      alert('Failed to update appointment status.');
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!donorId) {
      setFormError('Please select a registered donor');
      return;
    }

    const payload = {
      donorId: parseInt(donorId),
      appointmentDate: apptDate,
      appointmentTime: apptTime + ':00', // Server expects TIME HH:MM:SS
      status: 'Pending'
    };

    setSubmitLoading(true);
    try {
      await api.post('/appointments', payload);
      setModalOpen(false);
      fetchAppointments();
    } catch (err) {
      console.error(err);
      if (err.response && err.response.data && err.response.data.message) {
        setFormError(err.response.data.message);
      } else {
        setFormError('Failed to schedule appointment.');
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  // Helper: Get days in month
  const getDaysInMonth = (year, month) => {
    return new Date(year, month + 1, 0).getDate();
  };

  // Helper: Get first day index of month (0 = Sunday, 6 = Saturday)
  const getFirstDayOfMonth = (year, month) => {
    return new Date(year, month, 1).getDay();
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDayIdx = getFirstDayOfMonth(currentYear, currentMonth);
  const calendarCells = [];

  // Empty cells for alignment before first day of month
  for (let i = 0; i < firstDayIdx; i++) {
    calendarCells.push(null);
  }

  // Populate cells with day numbers
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push(d);
  }

  // Get appointments on the selected date
  const selectedDateAppts = appointments.filter(a => a.appointmentDate === selectedDate);

  // Check if a calendar cell has appointments
  const cellHasAppts = (day) => {
    if (!day) return false;
    const formattedCellDate = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return appointments.some(a => a.appointmentDate === formattedCellDate);
  };

  return (
    <div className="tab-panel">
      {/* Action Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Schedule collection time slots and complete clinical check-ins.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <i className="fa-solid fa-calendar-plus"></i> Schedule Appointment
        </button>
      </div>

      {error && (
        <div style={{ padding: '16px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', borderRadius: 'var(--radius-md)', marginBottom: '20px', border: '1px solid rgba(230, 57, 70, 0.2)' }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '8px' }}></i> {error}
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: '12px' }}>
          <i className="fa-solid fa-circle-notch fa-spin animate-spin" style={{ fontSize: '3rem', color: 'var(--accent-red)' }}></i>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 500 }}>Loading scheduling log...</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '24px' }}>
          {/* Left Side: Calendar Grid */}
          <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                {monthNames[currentMonth]} {currentYear}
              </h2>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button className="icon-btn" onClick={handlePrevMonth}><i className="fa-solid fa-angle-left"></i></button>
                <button className="icon-btn" onClick={handleNextMonth}><i className="fa-solid fa-angle-right"></i></button>
              </div>
            </div>

            {/* Calendar Headings */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', fontWeight: '600', color: 'var(--text-secondary)', fontSize: '0.8rem', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>
              <div>Sun</div>
              <div>Mon</div>
              <div>Tue</div>
              <div>Wed</div>
              <div>Thu</div>
              <div>Fri</div>
              <div>Sat</div>
            </div>

            {/* Calendar Cells */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', marginTop: '10px' }}>
              {calendarCells.map((day, idx) => {
                if (!day) return <div key={`empty-${idx}`} style={{ minHeight: '60px' }}></div>;
                
                const cellDate = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const isSelected = selectedDate === cellDate;
                const hasAppts = cellHasAppts(day);
                
                return (
                  <div
                    key={`day-${day}`}
                    onClick={() => setSelectedDate(cellDate)}
                    style={{
                      minHeight: '60px',
                      padding: '8px',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: isSelected ? 'var(--accent-red)' : 'var(--bg-primary)',
                      color: isSelected ? 'white' : 'var(--text-primary)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      transition: 'all 0.2s',
                      position: 'relative'
                    }}
                  >
                    <span style={{ fontSize: '0.9rem', fontWeight: isSelected ? '700' : '500' }}>{day}</span>
                    {hasAppts && (
                      <span style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        backgroundColor: isSelected ? 'white' : 'var(--accent-red)',
                        marginBottom: '4px'
                      }}></span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Side: Agenda Agenda Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-lg)',
              padding: '24px',
              boxShadow: 'var(--card-shadow)',
              border: '1px solid var(--border-color)',
              flex: 1
            }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px', color: 'var(--text-primary)' }}>
                Agenda for {selectedDate}
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto', maxHeight: '420px' }}>
                {selectedDateAppts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                    <i className="fa-regular fa-calendar-xmark" style={{ fontSize: '2rem', marginBottom: '8px', display: 'block' }}></i>
                    No appointments scheduled for this date.
                  </div>
                ) : (
                  selectedDateAppts.map(appt => (
                    <div key={appt.id} style={{
                      backgroundColor: 'var(--bg-primary)',
                      padding: '16px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <div>
                          <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-primary)' }}>{appt.donorName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Donor ID: #{appt.donorId}</div>
                        </div>
                        <span className={`badge-status ${appt.status.toLowerCase()}`}>{appt.status}</span>
                      </div>
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', marginTop: '12px' }}>
                        <span style={{ fontWeight: 600, color: 'var(--accent-red)' }}>
                          <i className="fa-regular fa-clock"></i> {appt.appointmentTime.substring(0, 5)}
                        </span>
                        
                        {/* Status updates buttons */}
                        {appt.status !== 'Completed' && appt.status !== 'Cancelled' && (
                          <div style={{ display: 'flex', gap: '6px' }}>
                            {appt.status === 'Pending' && (
                              <button
                                onClick={() => handleStatusChange(appt.id, 'Confirmed')}
                                className="btn btn-outline btn-sm"
                                style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                              >
                                Confirm
                              </button>
                            )}
                            <button
                              onClick={() => handleStatusChange(appt.id, 'Completed')}
                              className="btn btn-primary btn-sm"
                              style={{ backgroundColor: 'var(--accent-green)', padding: '4px 8px', fontSize: '0.7rem' }}
                            >
                              Complete
                            </button>
                            <button
                              onClick={() => handleStatusChange(appt.id, 'Cancelled')}
                              className="btn btn-outline btn-sm"
                              style={{ color: 'var(--accent-red)', border: '1px solid var(--accent-red)', padding: '4px 8px', fontSize: '0.7rem' }}
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Schedule appointment */}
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
              <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Schedule Blood Donation</h2>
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
                    <label htmlFor="appt_donor">Select Donor *</label>
                    <select id="appt_donor" value={donorId} onChange={(e) => setDonorId(e.target.value)}>
                      {donors.map(d => (
                        <option key={d.id} value={d.id}>{d.fullName} ({d.bloodGroup})</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="appt_date">Date *</label>
                    <input
                      type="date"
                      id="appt_date"
                      value={apptDate}
                      onChange={(e) => setApptDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="appt_time">Time Slot *</label>
                    <input
                      type="time"
                      id="appt_time"
                      value={apptTime}
                      onChange={(e) => setApptTime(e.target.value)}
                      required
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
                          <i className="fa-solid fa-circle-notch fa-spin"></i> Scheduling...
                        </>
                      ) : (
                        'Save Booking'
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

export default Appointments;
