import React, { useState } from 'react';
import api from '../services/api';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

const Reports = () => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [status, setStatus] = useState('');

  const [loading, setLoading] = useState(false);
  const [currentAction, setCurrentAction] = useState(''); // e.g. 'donation-pdf'

  const getCommonParams = () => {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (bloodGroup) params.bloodGroup = bloodGroup;
    if (status) params.status = status;
    return params;
  };

  // 1. Export Donation Report
  const handleExportDonations = async (format) => {
    setCurrentAction(`donation-${format}`);
    setLoading(true);
    try {
      const res = await api.get('/reports/donation', { params: getCommonParams() });
      const data = res.data;

      if (data.length === 0) {
        alert('No donation records found for the selected filters.');
        return;
      }

      if (format === 'excel') {
        const formatted = data.map(r => ({
          'Record ID': `DR-${r.id}`,
          'Donor Name': r.donorName,
          'Blood Group': r.bloodGroup,
          'Quantity (Units)': r.units,
          'Donation Date': r.donationDate,
          'Supervising Doctor': r.supervisingDoctor || 'N/A',
          'Remarks': r.remarks || ''
        }));
        const ws = XLSX.utils.json_to_sheet(formatted);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Donations');
        XLSX.writeFile(wb, `Donation_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
      } else {
        // PDF format
        const doc = new jsPDF();
        doc.setFont('Inter', 'normal');
        doc.setFontSize(18);
        doc.setTextColor(220, 38, 38); // Primary red
        doc.text('Blood Bank Management System', 14, 20);
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42); // Dark Slate
        doc.text('DONATION LOG REPORT', 14, 28);
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 34);
        doc.text(`Filters: Start: ${startDate || 'None'} | End: ${endDate || 'None'} | Group: ${bloodGroup || 'All'}`, 14, 39);

        const tableColumn = ['ID', 'Donor Name', 'Group', 'Units', 'Date', 'Doctor', 'Remarks'];
        const tableRows = data.map(r => [
          `DR-${r.id}`,
          r.donorName,
          r.bloodGroup,
          r.units,
          r.donationDate,
          r.supervisingDoctor || 'N/A',
          r.remarks || ''
        ]);

        doc.autoTable({
          head: [tableColumn],
          body: tableRows,
          startY: 45,
          theme: 'striped',
          headStyles: { fillColor: [220, 38, 38] }
        });
        doc.save(`Donation_Report_${new Date().toISOString().split('T')[0]}.pdf`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to generate donation report.');
    } finally {
      setLoading(false);
      setCurrentAction('');
    }
  };

  // 2. Export Inventory Report
  const handleExportInventory = async (format) => {
    setCurrentAction(`inventory-${format}`);
    setLoading(true);
    try {
      const res = await api.get('/reports/inventory', { params: { bloodGroup, status } });
      const data = res.data;

      if (data.length === 0) {
        alert('No inventory logs match the selected filters.');
        return;
      }

      if (format === 'excel') {
        const formatted = data.map(u => ({
          'Bag ID': `Bag-${u.id}`,
          'Blood Group': u.bloodGroup,
          'Units': u.units,
          'Collection Date': u.collectionDate,
          'Expiry Date': u.expiryDate,
          'Status': u.status,
          'Donor ID Source': u.donorId || 'System Initialized'
        }));
        const ws = XLSX.utils.json_to_sheet(formatted);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Blood Inventory');
        XLSX.writeFile(wb, `Inventory_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
      } else {
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.setTextColor(220, 38, 38);
        doc.text('Blood Bank Management System', 14, 20);
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text('LIVE INVENTORY REPORT', 14, 28);
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 34);
        doc.text(`Filters: Group: ${bloodGroup || 'All'} | Status: ${status || 'All'}`, 14, 39);

        const tableColumn = ['Bag ID', 'Blood Group', 'Units', 'Collection Date', 'Expiry Date', 'Status', 'Source'];
        const tableRows = data.map(u => [
          `Bag #${u.id}`,
          u.bloodGroup,
          u.units,
          u.collectionDate,
          u.expiryDate,
          u.status,
          u.donorId ? `Donor #${u.donorId}` : 'External Seed'
        ]);

        doc.autoTable({
          head: [tableColumn],
          body: tableRows,
          startY: 45,
          theme: 'striped',
          headStyles: { fillColor: [220, 38, 38] }
        });
        doc.save(`Inventory_Report_${new Date().toISOString().split('T')[0]}.pdf`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to generate inventory report.');
    } finally {
      setLoading(false);
      setCurrentAction('');
    }
  };

  // 3. Export Request Report
  const handleExportRequests = async (format) => {
    setCurrentAction(`request-${format}`);
    setLoading(true);
    try {
      const res = await api.get('/reports/request', { params: getCommonParams() });
      const data = res.data;

      if (data.length === 0) {
        alert('No blood requests match the selected parameters.');
        return;
      }

      if (format === 'excel') {
        const formatted = data.map(r => ({
          'Order ID': `Order-${r.id}`,
          'Hospital Name': r.hospitalName,
          'Blood Group': r.bloodGroup,
          'Quantity Ordered': r.quantity,
          'Request Date': r.requestDate,
          'Resolved Date': r.resolvedDate || 'N/A',
          'Priority': r.priority,
          'Status': r.status
        }));
        const ws = XLSX.utils.json_to_sheet(formatted);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Hospital Requests');
        XLSX.writeFile(wb, `Requests_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
      } else {
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.setTextColor(220, 38, 38);
        doc.text('Blood Bank Management System', 14, 20);
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text('HOSPITAL REQUESTS SUMMARY REPORT', 14, 28);
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 34);
        doc.text(`Filters: Start: ${startDate || 'None'} | End: ${endDate || 'None'} | Group: ${bloodGroup || 'All'} | Status: ${status || 'All'}`, 14, 39);

        const tableColumn = ['ID', 'Hospital', 'Group', 'Qty', 'Requested', 'Resolved', 'Priority', 'Status'];
        const tableRows = data.map(r => [
          `Order #${r.id}`,
          r.hospitalName,
          r.bloodGroup,
          r.quantity,
          r.requestDate,
          r.resolvedDate || 'Pending',
          r.priority,
          r.status
        ]);

        doc.autoTable({
          head: [tableColumn],
          body: tableRows,
          startY: 45,
          theme: 'striped',
          headStyles: { fillColor: [220, 38, 38] }
        });
        doc.save(`Requests_Report_${new Date().toISOString().split('T')[0]}.pdf`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to generate request logs report.');
    } finally {
      setLoading(false);
      setCurrentAction('');
    }
  };

  // 4. Export Hospital Report
  const handleExportHospitals = async (format) => {
    setCurrentAction(`hospital-${format}`);
    setLoading(true);
    try {
      const res = await api.get('/reports/hospital');
      const data = res.data;

      if (data.length === 0) {
        alert('No registered partner hospitals found.');
        return;
      }

      if (format === 'excel') {
        const formatted = data.map(h => ({
          'Hospital ID': h.id,
          'Hospital Name': h.hospitalName,
          'Contact Person': h.contactPerson || 'N/A',
          'Phone': h.phone || 'N/A',
          'Address': h.address || ''
        }));
        const ws = XLSX.utils.json_to_sheet(formatted);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Hospitals');
        XLSX.writeFile(wb, `Hospitals_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
      } else {
        const doc = new jsPDF();
        doc.setFontSize(18);
        doc.setTextColor(220, 38, 38);
        doc.text('Blood Bank Management System', 14, 20);
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text('PARTNER HOSPITALS DIRECTORY', 14, 28);
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 34);

        const tableColumn = ['ID', 'Hospital Name', 'Contact Person', 'Phone Number', 'Physical Address'];
        const tableRows = data.map(h => [
          h.id,
          h.hospitalName,
          h.contactPerson || 'N/A',
          h.phone || 'N/A',
          h.address || 'N/A'
        ]);

        doc.autoTable({
          head: [tableColumn],
          body: tableRows,
          startY: 45,
          theme: 'striped',
          headStyles: { fillColor: [220, 38, 38] }
        });
        doc.save(`Hospitals_Report_${new Date().toISOString().split('T')[0]}.pdf`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to generate hospital report.');
    } finally {
      setLoading(false);
      setCurrentAction('');
    }
  };

  return (
    <div className="tab-panel">
      {/* Report Filtering Panel */}
      <div style={{
        backgroundColor: 'var(--bg-secondary)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-color)',
        padding: '24px',
        boxShadow: 'var(--card-shadow)',
        marginBottom: '30px'
      }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '16px' }}><i className="fa-solid fa-filter" style={{ color: 'var(--accent-red)', marginRight: '8px' }}></i> Report Parameter Filters</h2>
        
        <div className="form-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="form-group">
            <label>Start Date</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>

          <div className="form-group">
            <label>End Date</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>

          <div className="form-group">
            <label>Blood Group</label>
            <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
              <option value="">All Groups</option>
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
            <label>Item Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="Available">Available / Pending</option>
              <option value="Expired">Expired / Rejected</option>
              <option value="Allocated">Allocated / Approved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Report Types Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
        
        {/* Card 1: Donations */}
        <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', padding: '24px', border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: '8px', backgroundColor: 'rgba(230, 57, 70, 0.1)', color: 'var(--accent-red)', fontSize: '1.2rem' }}>
              <i className="fa-solid fa-hand-holding-heart"></i>
            </span>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>Donation Log</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Historic collection records</p>
            </div>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', flex: 1, marginBottom: '20px' }}>
            Generates a log of all successful blood donation events, including donor details, volumes collected, and date ranges.
          </p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => handleExportDonations('pdf')}
              className="btn btn-outline btn-sm"
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading && currentAction === 'donation-pdf' ? <i className="fa-solid fa-spinner fa-spin"></i> : <><i className="fa-regular fa-file-pdf" style={{ color: 'var(--accent-red)' }}></i> PDF</>}
            </button>
            <button
              onClick={() => handleExportDonations('excel')}
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading && currentAction === 'donation-excel' ? <i className="fa-solid fa-spinner fa-spin"></i> : <><i className="fa-regular fa-file-excel"></i> Excel</>}
            </button>
          </div>
        </div>

        {/* Card 2: Inventory */}
        <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', padding: '24px', border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: '8px', backgroundColor: 'rgba(0, 119, 182, 0.1)', color: 'var(--accent-blue)', fontSize: '1.2rem' }}>
              <i className="fa-solid fa-boxes-stacked"></i>
            </span>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>Inventory Status</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Live stock distribution</p>
            </div>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', flex: 1, marginBottom: '20px' }}>
            Exports detailed reports of individual blood bags, sorting active items, expirations, and allocated bags.
          </p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => handleExportInventory('pdf')}
              className="btn btn-outline btn-sm"
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading && currentAction === 'inventory-pdf' ? <i className="fa-solid fa-spinner fa-spin"></i> : <><i className="fa-regular fa-file-pdf" style={{ color: 'var(--accent-red)' }}></i> PDF</>}
            </button>
            <button
              onClick={() => handleExportInventory('excel')}
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading && currentAction === 'inventory-excel' ? <i className="fa-solid fa-spinner fa-spin"></i> : <><i className="fa-regular fa-file-excel"></i> Excel</>}
            </button>
          </div>
        </div>

        {/* Card 3: Requests */}
        <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', padding: '24px', border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: '8px', backgroundColor: 'rgba(255, 159, 28, 0.1)', color: 'var(--accent-orange)', fontSize: '1.2rem' }}>
              <i className="fa-solid fa-truck-medical"></i>
            </span>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>Hospital Requests</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Supply orders audit</p>
            </div>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', flex: 1, marginBottom: '20px' }}>
            Logs hospital supply requests history, status audits (approved/rejected), quantities needed, and resolution delays.
          </p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => handleExportRequests('pdf')}
              className="btn btn-outline btn-sm"
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading && currentAction === 'request-pdf' ? <i className="fa-solid fa-spinner fa-spin"></i> : <><i className="fa-regular fa-file-pdf" style={{ color: 'var(--accent-red)' }}></i> PDF</>}
            </button>
            <button
              onClick={() => handleExportRequests('excel')}
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading && currentAction === 'request-excel' ? <i className="fa-solid fa-spinner fa-spin"></i> : <><i className="fa-regular fa-file-excel"></i> Excel</>}
            </button>
          </div>
        </div>

        {/* Card 4: Hospitals */}
        <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', padding: '24px', border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: '8px', backgroundColor: 'rgba(46, 196, 182, 0.1)', color: 'var(--accent-green)', fontSize: '1.2rem' }}>
              <i className="fa-solid fa-circle-nodes"></i>
            </span>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>Hospital Network</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Partner directory list</p>
            </div>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', flex: 1, marginBottom: '20px' }}>
            Dumps the current contact directory of all partner healthcare institutions connected to our supply chain network.
          </p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => handleExportHospitals('pdf')}
              className="btn btn-outline btn-sm"
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading && currentAction === 'hospital-pdf' ? <i className="fa-solid fa-spinner fa-spin"></i> : <><i className="fa-regular fa-file-pdf" style={{ color: 'var(--accent-red)' }}></i> PDF</>}
            </button>
            <button
              onClick={() => handleExportHospitals('excel')}
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              disabled={loading}
            >
              {loading && currentAction === 'hospital-excel' ? <i className="fa-solid fa-spinner fa-spin"></i> : <><i className="fa-regular fa-file-excel"></i> Excel</>}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Reports;
