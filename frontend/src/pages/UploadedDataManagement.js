import React, { useState, useEffect } from 'react';
import { Table, Alert, Form, Button, Row, Col, Card, Spinner, Modal, Badge, ListGroup } from 'react-bootstrap';
import { uploadedProfitSheetsAPI, globalDeductionsAPI } from '../services/api';
import styled from 'styled-components';
import { FaEye, FaTrash, FaSearch, FaSync, FaDownload, FaPlus, FaTimes } from 'react-icons/fa';
import * as XLSX from 'xlsx';

const Container = styled.div`
  padding: 2rem;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  min-height: 100vh;
`;

const HeaderSection = styled.div`
  background: white;
  padding: 2rem;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.1);
  margin-bottom: 2rem;
`;

const FilterCard = styled(Card)`
  border: none;
  border-radius: 15px;
  box-shadow: 0 5px 20px rgba(0,0,0,0.1);
  margin-bottom: 2rem;
  
  .card-header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border-radius: 15px 15px 0 0;
    border: none;
    font-weight: 600;
  }
`;

const StyledTable = styled(Table)`
  background: white;
  border-radius: 15px;
  overflow: hidden;
  box-shadow: 0 5px 20px rgba(0,0,0,0.1);
  
  thead {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    
    th {
      border: none;
      padding: 1.2rem;
      font-weight: 600;
    }
  }
  
  tbody tr {
    transition: all 0.3s ease;
    
    &:hover {
      background: #f8f9fa;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    
    td {
      padding: 1rem;
      vertical-align: middle;
      border: none;
    }
  }
`;

const SummaryCard = styled(Card)`
  border: none;
  border-radius: 15px;
  box-shadow: 0 5px 20px rgba(0,0,0,0.1);
  background: linear-gradient(135deg, ${props => props.color1} 0%, ${props => props.color2} 100%);
  color: white;
  
  .card-body {
    padding: 1.5rem;
  }
  
  .summary-value {
    font-size: 1.8rem;
    font-weight: 700;
    margin-bottom: 0.5rem;
  }
  
  .summary-label {
    font-size: 0.9rem;
    opacity: 0.9;
  }
`;

const ActionButtonGroup = styled.div`
  display: flex;
  gap: 0.5rem;
  
  button {
    padding: 0.4rem 0.8rem;
    font-size: 0.85rem;
    border-radius: 5px;
    border: none;
    cursor: pointer;
    transition: all 0.2s ease;
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    }
  }
`;

const UploadedDataManagement = () => {
  const [uploads, setUploads] = useState([]);
  const [filteredUploads, setFilteredUploads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal states
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedUpload, setSelectedUpload] = useState(null);
  const [summary, setSummary] = useState(null);

  // Deduction Modal states
  const [showAddDeductionModal, setShowAddDeductionModal] = useState(false);
  const [deductionReason, setDeductionReason] = useState('');
  const [deductionAmount, setDeductionAmount] = useState('');

  // Global Deduction State
  const [globalDeductions, setGlobalDeductions] = useState([]);
  const [showGlobalDeductionModal, setShowGlobalDeductionModal] = useState(false);
  const [globalDeductionReason, setGlobalDeductionReason] = useState('');
  const [globalDeductionAmount, setGlobalDeductionAmount] = useState('');

  // Fetch uploads
  useEffect(() => {
    fetchUploads();
    fetchSummary();
    fetchGlobalDeductions();
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = uploads;

    if (searchTerm) {
      filtered = filtered.filter(u =>
        u.fileName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (startDate || endDate) {
      filtered = filtered.filter(u => {
        const uploadDate = new Date(u.uploadDate);
        if (startDate && uploadDate < new Date(startDate)) return false;
        if (endDate && uploadDate > new Date(new Date(endDate).setHours(23, 59, 59, 999))) return false;
        return true;
      });
    }

    setFilteredUploads(filtered);
  }, [uploads, searchTerm, startDate, endDate]);

  const fetchUploads = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await uploadedProfitSheetsAPI.getAll();
      setUploads(response.data);
    } catch (err) {
      setError('Failed to fetch uploads: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await uploadedProfitSheetsAPI.getSummary();
      console.log('Summary response:', response.data); // Debug log
      setSummary(response.data);
    } catch (err) {
      console.error('Failed to fetch summary:', err);
    }
  };

  const fetchGlobalDeductions = async () => {
    try {
      const response = await globalDeductionsAPI.getAll();
      setGlobalDeductions(response.data);
    } catch (err) {
      console.error('Failed to fetch global deductions:', err);
    }
  };

  const handleAddGlobalDeduction = async () => {
    if (!globalDeductionReason || !globalDeductionAmount) {
      alert("Please enter both reason and amount.");
      return;
    }

    try {
      await globalDeductionsAPI.create({
        reason: globalDeductionReason,
        amount: globalDeductionAmount
      });
      setSuccess('Global deduction added');
      setGlobalDeductionReason('');
      setGlobalDeductionAmount('');
      setShowGlobalDeductionModal(false);
      fetchGlobalDeductions();
      setTimeout(() => setSuccess(''), 2000);
    } catch (err) {
      setError('Failed to add global deduction: ' + err.message);
    }
  };

  const handleRemoveGlobalDeduction = async (id) => {
    try {
      await globalDeductionsAPI.delete(id);
      setSuccess('Global deduction removed');
      fetchGlobalDeductions();
      setTimeout(() => setSuccess(''), 2000);
    } catch (err) {
      setError('Failed to remove global deduction: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this upload record? This action cannot be undone.')) {
      try {
        await uploadedProfitSheetsAPI.delete(id);
        setSuccess('Upload record deleted successfully');
        fetchUploads();
        fetchSummary();
        setTimeout(() => setSuccess(''), 3000);
      } catch (err) {
        setError('Failed to delete: ' + err.message);
      }
    }
  };

  const handleViewDetails = async (upload) => {
    setSelectedUpload(upload);
    setShowDetailsModal(true);
  };

  const downloadAsExcel = (upload) => {
    try {
      const worksheetData = (upload.uploadedData || []).map(item => ({
        'Combo ID': item.comboId,
        'Combo Name': item.comboName,
        'Products': item.productNames,
        'Quantity': item.quantity,
        'Cost Price': item.costPrice,
        'Sold Price': item.soldPrice,
        'Profit per Unit': item.profitPerUnit,
        'Total Profit': item.profitTotal,
        'Status': item.status,
        'Date': new Date(item.date).toLocaleDateString()
      }));

      const worksheet = XLSX.utils.json_to_sheet(worksheetData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Profit Data');

      // Set column widths
      const colWidths = [15, 20, 25, 10, 12, 12, 15, 12, 12, 12];
      worksheet['!cols'] = colWidths.map(width => ({ wch: width }));

      XLSX.writeFile(workbook, `${upload.fileName || 'profit-report'}.xlsx`);
      setSuccess('File downloaded successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to download: ' + err.message);
    }
  };

  const formatCurrency = (value) => {
    const num = Number(value) || 0;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(num);
  };

  // Calculate totals from all uploads
  const calculateAllUploadTotals = () => {
    if (!uploads || uploads.length === 0) return null;

    let totalProducts = 0;
    let deliveredPayment = 0;
    let rpuPayment = 0;
    let rtoPayment = 0;
    let totalPayment = 0;

    uploads.forEach(upload => {
      if (upload.uploadedData && upload.uploadedData.length > 0) {
        upload.uploadedData.forEach(item => {
          const quantity = Number(item.Quantity || item.quantity || 1);
          // Normalize payment value: strip non-numeric except dot and minus, then parse
          const rawPayment = item.Payment || item.payment || item.Amount || item.amount ||
            item.Price || item.price || item.Total || item.total ||
            item.Value || item.value || item['Payment Amount'] ||
            item['Sale Amount'] || item['Order Amount'] || 0;
          const paymentStr = String(rawPayment).replace(/[^0-9.-]/g, '');
          const payment = Math.abs(parseFloat(paymentStr) || 0);
          const status = (item.Status || item.status || '').toLowerCase().trim();

          totalProducts += quantity;
          totalPayment += payment;

          if (status === 'delivered' || status === 'delivery') {
            deliveredPayment += payment;
          } else if (status === 'rpu' || status === 'returned' || status === 'rpo') {
            rpuPayment += payment;
          } else if (status === 'rto' || status === 'return to origin') {
            rtoPayment += payment;
          }
        });
      }
    });

    return {
      totalProducts,
      deliveredPayment,
      rpuPayment,
      rtoPayment,
      totalPayment,
      // New Profit Calculation: Delivered - RPU - Deductions
      // (Assuming deductions are summed from all rows? Or just RTO ones? 
      // User said: "subtracted from (delivered - rpu)". So I will sum all deductions.)
      // New Profit Calculation: Delivered - RPU - totalDeductions (from all sheets)
      totalDeductions: uploads.reduce((acc, u) => acc + (u.deductions || []).reduce((dAcc, d) => dAcc + (Number(d.amount) || 0), 0), 0)
    };
  };

  // Calculate payment totals for a single upload object
  const calculateUploadPaymentTotals = (upload) => {
    if (!upload || !upload.uploadedData || upload.uploadedData.length === 0) return {
      deliveredPayment: 0,
      rpuPayment: 0,
      rtoPayment: 0,
      totalPayment: 0
    };

    let deliveredPayment = 0;
    let rpuPayment = 0;
    let rtoPayment = 0;
    let totalPayment = 0;

    upload.uploadedData.forEach(item => {
      const payment = Math.abs(Number(
        item.Payment || item.payment || item.Amount || item.amount ||
        item.Price || item.price || item.Total || item.total ||
        item.Value || item.value || item['Payment Amount'] ||
        item['Sale Amount'] || item['Order Amount'] || 0
      )) || 0;
      const status = (item.Status || item.status || '').toLowerCase().trim();

      totalPayment += payment;
      if (status === 'delivered' || status === 'delivery') {
        deliveredPayment += payment;
      } else if (status === 'rpu' || status === 'returned' || status === 'rpo') {
        rpuPayment += payment;
      } else if (status === 'rto' || status === 'return to origin') {
        rtoPayment += payment;
      }
    });

    const totalDeductions = upload.uploadedData.reduce((acc, item) => acc + (Number(item.deductionAmount) || 0), 0);
    return { deliveredPayment, rpuPayment, rtoPayment, totalPayment, totalDeductions };
  };

  const handleAddDeduction = async () => {
    if (!deductionReason || !deductionAmount || !selectedUpload) {
      alert("Please enter both reason and amount.");
      return;
    }

    try {
      const deduction = {
        reason: deductionReason,
        amount: parseFloat(deductionAmount),
        date: new Date()
      };

      // We need to implement an endpoint to add deduction to sheet
      // Assuming we can use update with push operation or just replace deductions array
      const updatedDeductions = [...(selectedUpload.deductions || []), deduction];
      const updatePayload = { ...selectedUpload, deductions: updatedDeductions };

      // Optimistic update
      setSelectedUpload(updatePayload);

      // Call API to save (Assuming update endpoint takes whole object or we need specific endpoint)
      // If backend update route replaces fields, this works.
      await uploadedProfitSheetsAPI.update(selectedUpload._id, { deductions: updatedDeductions });

      setSuccess('Deduction added successfully');
      setDeductionReason('');
      setDeductionAmount('');
      setShowAddDeductionModal(false);
      fetchUploads();
      fetchSummary();
      setTimeout(() => setSuccess(''), 2000);
    } catch (err) {
      setError('Failed to add deduction: ' + err.message);
    }
  };

  const handleRemoveDeduction = async (index) => {
    if (!selectedUpload) return;
    try {
      const updatedDeductions = [...(selectedUpload.deductions || [])];
      updatedDeductions.splice(index, 1);

      setSelectedUpload({ ...selectedUpload, deductions: updatedDeductions });

      await uploadedProfitSheetsAPI.update(selectedUpload._id, { deductions: updatedDeductions });

      setSuccess('Deduction removed');
      fetchUploads();
      fetchSummary();
      setTimeout(() => setSuccess(''), 2000);
    } catch (err) {
      setError('Failed to remove deduction: ' + err.message);
    }
  };

  return (
    <Container>
      <HeaderSection>
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <h2 style={{ color: '#333', marginBottom: '0.5rem' }}>📊 Uploaded Data Management</h2>
            <p style={{ color: '#666', marginBottom: 0 }}>View and manage all previously uploaded profit sheets</p>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              fetchUploads();
              fetchSummary();
            }}
            className="d-flex align-items-center gap-2"
          >
            <FaSync /> Refresh
          </Button>
        </div>
      </HeaderSection>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible>{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      {/* Simple Summary Cards */}
      {(summary || uploads.length > 0) && (
        <>
          <Row className="mb-4">
            <Col md={3}>
              <SummaryCard color1="#4facfe" color2="#00f2fe">
                <Card.Body>
                  <div className="summary-value">
                    {formatCurrency(
                      // prefer payment sums from backend summary if provided, otherwise compute from uploads
                      summary?.paymentSummary?.deliveredPayment ||
                      calculateAllUploadTotals()?.deliveredPayment || 0
                    )}
                  </div>
                  <div className="summary-label">✅ Delivered Payment</div>
                </Card.Body>
              </SummaryCard>
            </Col>
            <Col md={3}>
              <SummaryCard color1="#fa709a" color2="#fee140">
                <Card.Body>
                  <div className="summary-value">
                    {formatCurrency(
                      summary?.paymentSummary?.rpuPayment ||
                      calculateAllUploadTotals()?.rpuPayment || 0
                    )}
                  </div>
                  <div className="summary-label">🔄 RPU Payment</div>
                </Card.Body>
              </SummaryCard>
            </Col>
            <Col md={3}>
              <SummaryCard color1="#28a745" color2="#11998e"> {/* Green/Teal for Profit */}
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="summary-value">
                        {formatCurrency(
                          (summary?.paymentSummary?.deliveredPayment || calculateAllUploadTotals()?.deliveredPayment || 0) -
                          (summary?.paymentSummary?.rpuPayment || calculateAllUploadTotals()?.rpuPayment || 0) -
                          (calculateAllUploadTotals()?.totalDeductions || 0) -
                          (globalDeductions.reduce((acc, d) => acc + (d.amount || 0), 0))
                        )}
                      </div>
                      <div className="summary-label">💰 Net Profit (inc. Global Ded.)</div>
                    </div>
                    <Button
                      variant="outline-light"
                      size="sm"
                      style={{ borderRadius: '50%', width: '30px', height: '30px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderColor: 'rgba(255,255,255,0.5)' }}
                      onClick={() => setShowGlobalDeductionModal(true)}
                      title="Add Global Deduction"
                    >
                      <FaPlus />
                    </Button>
                  </div>
                </Card.Body>
              </SummaryCard>
            </Col>
            <Col md={3}>
              <SummaryCard color1="#667eea" color2="#764ba2">
                <Card.Body>
                  <div className="summary-value">
                    {((summary?.statusSummary?.delivered?.count || 0) +
                      (summary?.statusSummary?.rpu?.count || 0) +
                      (summary?.statusSummary?.rto?.count || 0)) ||
                      calculateAllUploadTotals()?.totalProducts || 0}
                  </div>
                  <div className="summary-label">📦 Total Products</div>
                </Card.Body>
              </SummaryCard>
            </Col>
          </Row>

          <Row className="mb-4">
            <Col md={6}>
              <SummaryCard color1="#28a745" color2="#20c997">
                <Card.Body>
                  <div className="summary-value">{summary?.totalUploads || 0}</div>
                  <div className="summary-label">📄 Total Uploaded Spreadsheets</div>
                </Card.Body>
              </SummaryCard>
            </Col>
            <Col md={6}>
              <SummaryCard color1="#667eea" color2="#764ba2">
                <Card.Body>
                  <div className="summary-value">{formatCurrency(summary?.paymentSummary?.totalPayment || calculateAllUploadTotals()?.totalPayment || 0)}</div>
                  <div className="summary-label">💰 Total Payment (All Uploads)</div>
                </Card.Body>
              </SummaryCard>
            </Col>
          </Row>
        </>
      )}

      {/* Global Deductions Table */}
      {globalDeductions.length > 0 && (
        <Card className="mb-4 border-0 shadow-sm" style={{ borderRadius: '15px', overflow: 'hidden' }}>
          <Card.Header className="bg-white border-0 py-3">
            <h5 className="mb-0" style={{ color: '#dc3545' }}>📉 Global Deductions</h5>
          </Card.Header>
          <Table responsive hover className="mb-0">
            <thead className="bg-light">
              <tr>
                <th className="border-0">Reason</th>
                <th className="border-0">Date</th>
                <th className="border-0 text-end">Amount</th>
                <th className="border-0 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {globalDeductions.map((deduction) => (
                <tr key={deduction._id}>
                  <td className="align-middle">{deduction.reason}</td>
                  <td className="align-middle">{new Date(deduction.date).toLocaleDateString()}</td>
                  <td className="align-middle text-end text-danger fw-bold">-{formatCurrency(deduction.amount)}</td>
                  <td className="align-middle text-center">
                    <Button
                      variant="outline-danger"
                      size="sm"
                      className="rounded-circle"
                      style={{ width: '30px', height: '30px', padding: 0 }}
                      onClick={() => handleRemoveGlobalDeduction(deduction._id)}
                    >
                      <FaTrash size={12} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}

      {/* Filter Card */}
      <FilterCard>
        <Card.Header>🔍 Search & Filter</Card.Header>
        <Card.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Search File Name</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Search by filename..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="rounded-3"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Date Range</Form.Label>
                <div className="d-flex gap-2">
                  <Form.Control
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="rounded-3"
                  />
                  <Form.Control
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="rounded-3"
                  />
                </div>
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </FilterCard>

      {/* Uploads Table */}
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-3">Loading uploads...</p>
        </div>
      ) : filteredUploads.length === 0 ? (
        <Alert variant="info">No upload records found</Alert>
      ) : (
        <StyledTable responsive>
          <thead>
            <tr>
              <th>File Name</th>
              <th>Upload Date</th>
              <th>Products</th>
              <th>Delivered</th>
              <th>RPU</th>
              <th>Net Profit</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUploads.map(upload => (
              <tr key={upload._id}>
                <td>
                  <strong>{upload.fileName}</strong>
                </td>
                <td>{upload.uploadDate ? new Date(upload.uploadDate).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                }) : '-'}</td>
                <td>{((upload?.statusSummary?.delivered?.count || 0) + (upload?.statusSummary?.rpu?.count || 0) + (upload?.statusSummary?.rto?.count || 0))}</td>
                <td style={{ color: '#28a745', fontWeight: '600' }}>{formatCurrency(upload?.paymentSummary?.deliveredPayment || calculateUploadPaymentTotals(upload).deliveredPayment)}</td>
                <td style={{ color: '#dc3545', fontWeight: '600' }}>{formatCurrency(upload?.paymentSummary?.rpuPayment || calculateUploadPaymentTotals(upload).rpuPayment || 0)}</td>
                <td style={{ color: '#28a745', fontWeight: '600' }}>
                  {formatCurrency(
                    (upload?.paymentSummary?.deliveredPayment || calculateUploadPaymentTotals(upload).deliveredPayment) -
                    (upload?.paymentSummary?.rpuPayment || calculateUploadPaymentTotals(upload).rpuPayment) -
                    (calculateUploadPaymentTotals(upload).totalDeductions || 0)
                  )}
                </td>
                <td>
                  <Badge bg="success">{upload.status || 'Unknown'}</Badge>
                </td>
                <td>
                  <ActionButtonGroup>
                    <Button
                      size="sm"
                      variant="info"
                      onClick={() => handleViewDetails(upload)}
                      title="View Details"
                    >
                      <FaEye />
                    </Button>
                    <Button
                      size="sm"
                      variant="success"
                      onClick={() => downloadAsExcel(upload)}
                      title="Download as Excel"
                    >
                      <FaDownload />
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDelete(upload._id)}
                      title="Delete"
                    >
                      <FaTrash />
                    </Button>
                  </ActionButtonGroup>
                </td>
              </tr>
            ))}
          </tbody>
        </StyledTable>
      )}

      {/* Details Modal */}
      <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>Upload Details - {selectedUpload?.fileName}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedUpload && (
            <>
              <Row className="mb-3">
                <Col md={6}>
                  <strong>Upload Date:</strong>
                  <p>{new Date(selectedUpload.uploadDate).toLocaleString()}</p>
                </Col>
                <Col md={6}>
                  <strong>Total Records:</strong>
                  <p>{selectedUpload?.successRecords || 0} successful / {selectedUpload?.totalRecords || 0} total</p>
                </Col>
              </Row>

              <Row className="mb-3">
                <Col md={3}>
                  <Card className="text-center">
                    <Card.Body>
                      <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#28a745' }}>
                        {formatCurrency(selectedUpload?.paymentSummary?.deliveredPayment || calculateUploadPaymentTotals(selectedUpload).deliveredPayment)}
                      </div>
                      <small>✅ Delivered Payment</small>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="text-center">
                    <Card.Body>
                      <div className="d-flex justify-content-between align-items-start">
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#28a745' }}>
                            {formatCurrency(
                              (selectedUpload?.paymentSummary?.deliveredPayment || calculateUploadPaymentTotals(selectedUpload).deliveredPayment) -
                              (selectedUpload?.paymentSummary?.rpuPayment || calculateUploadPaymentTotals(selectedUpload).rpuPayment) -
                              (calculateUploadPaymentTotals(selectedUpload).totalDeductions || 0)
                            )}
                          </div>
                          <small>💰 Net Profit</small>
                        </div>
                        <Button
                          variant="outline-success"
                          size="sm"
                          style={{ borderRadius: '50%', width: '30px', height: '30px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          onClick={() => setShowAddDeductionModal(true)}
                          title="Add Deduction"
                        >
                          <FaPlus />
                        </Button>
                      </div>

                      {/* List existing deductions if any */}
                      {(selectedUpload.deductions && selectedUpload.deductions.length > 0) && (
                        <div className="mt-2 text-start" style={{ fontSize: '0.8rem', maxHeight: '100px', overflowY: 'auto' }}>
                          <hr className="my-1" />
                          <strong>Deductions:</strong>
                          <ListGroup variant="flush" className="mt-1">
                            {selectedUpload.deductions.map((d, i) => (
                              <ListGroup.Item key={i} className="p-1 border-0 d-flex justify-content-between align-items-center bg-transparent">
                                <span>{d.reason}: -{formatCurrency(d.amount)}</span>
                                <FaTimes
                                  style={{ cursor: 'pointer', color: 'red' }}
                                  onClick={() => handleRemoveDeduction(i)}
                                  title="Remove"
                                />
                              </ListGroup.Item>
                            ))}
                          </ListGroup>
                        </div>
                      )}
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="text-center">
                    <Card.Body>
                      <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#dc3545' }}>
                        {formatCurrency(selectedUpload?.paymentSummary?.rpuPayment || calculateUploadPaymentTotals(selectedUpload).rpuPayment || 0)}
                      </div>
                      <small>🔄 RPU Payment</small>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="text-center">
                    <Card.Body>
                      <div style={{
                        fontSize: '1.5rem',
                        fontWeight: '700',
                        color: '#007bff'
                      }}>
                        {formatCurrency(selectedUpload?.paymentSummary?.totalPayment || calculateUploadPaymentTotals(selectedUpload).totalPayment)}
                      </div>
                      <small>💰 Total Payment</small>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              <h6 className="mt-4 mb-3">📋 Detailed Records</h6>
              <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                <Table striped bordered hover size="sm">
                  <thead>
                    <tr>
                      <th>Combo ID</th>
                      <th>Quantity</th>
                      <th>Cost Price</th>
                      <th>Sold Price</th>
                      <th>Profit</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedUpload.uploadedData || []).map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.comboId}</td>
                        <td>{item.quantity}</td>
                        <td>{formatCurrency(item.costPrice)}</td>
                        <td>{formatCurrency(item.soldPrice)}</td>
                        <td style={{ color: item.profitTotal >= 0 ? '#28a745' : '#dc3545', fontWeight: '600' }}>
                          {formatCurrency(item.profitTotal)}
                        </td>
                        <td>
                          <Badge bg={
                            item.status === 'delivered' ? 'success' :
                              item.status === 'rtu' ? 'warning' :
                                item.status === 'rpu' ? 'danger' : 'secondary'
                          }>
                            {item.status === 'rtu' ? '📦 RTO' : item.status === 'rpu' ? '🔄 RPU' : '✅ Delivered'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          {selectedUpload && (
            <Button
              variant="success"
              onClick={() => downloadAsExcel(selectedUpload)}
              className="d-flex align-items-center gap-2"
            >
              <FaDownload /> Download as Excel
            </Button>
          )}
          <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Add Deduction Modal */}
      <Modal show={showAddDeductionModal} onHide={() => setShowAddDeductionModal(false)} centered size="sm">
        <Modal.Header closeButton>
          <Modal.Title>Add Deduction</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Reason</Form.Label>
              <Form.Control
                type="text"
                placeholder="e.g. Penalty, Adjustment"
                value={deductionReason}
                onChange={(e) => setDeductionReason(e.target.value)}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Amount (₹)</Form.Label>
              <Form.Control
                type="number"
                placeholder="0.00"
                value={deductionAmount}
                onChange={(e) => setDeductionAmount(e.target.value)}
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAddDeductionModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleAddDeduction}>Add Deduction</Button>
        </Modal.Footer>
      </Modal>

      {/* Global Deduction Modal */}
      <Modal show={showGlobalDeductionModal} onHide={() => setShowGlobalDeductionModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Manage Global Deductions</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Alert variant="info" className="mb-3">
            These deductions apply to the <strong>Total Dashboard Profit</strong>.
          </Alert>

          <Form className="mb-4">
            <Row>
              <Col md={7}>
                <Form.Control
                  type="text"
                  placeholder="Reason (e.g. Server Cost)"
                  value={globalDeductionReason}
                  onChange={(e) => setGlobalDeductionReason(e.target.value)}
                />
              </Col>
              <Col md={5}>
                <div className="d-flex gap-2">
                  <Form.Control
                    type="number"
                    placeholder="Amount"
                    value={globalDeductionAmount}
                    onChange={(e) => setGlobalDeductionAmount(e.target.value)}
                  />
                  <Button variant="primary" onClick={handleAddGlobalDeduction}>
                    <FaPlus />
                  </Button>
                </div>
              </Col>
            </Row>
          </Form>

          <h6 className="mb-3">Current Global Deductions:</h6>
          <ListGroup variant="flush" style={{ maxHeight: '200px', overflowY: 'auto' }}>
            {globalDeductions.length === 0 ? <p className="text-muted small">No global deductions added.</p> : globalDeductions.map((d) => (
              <ListGroup.Item key={d._id} className="d-flex justify-content-between align-items-center">
                <div>
                  <strong>{d.reason}</strong>
                  <br />
                  <small className="text-muted">{new Date(d.date).toLocaleDateString()}</small>
                </div>
                <div className="d-flex align-items-center gap-3">
                  <span className="text-danger fw-bold">-{formatCurrency(d.amount)}</span>
                  <Button variant="outline-danger" size="sm" onClick={() => handleRemoveGlobalDeduction(d._id)}>
                    <FaTrash />
                  </Button>
                </div>
              </ListGroup.Item>
            ))}
          </ListGroup>
          <hr />
          <div className="d-flex justify-content-between align-items-center mt-3">
            <strong>Total Global Deductions:</strong>
            <span className="text-danger fw-bold" style={{ fontSize: '1.2rem' }}>
              -{formatCurrency(globalDeductions.reduce((acc, d) => acc + (d.amount || 0), 0))}
            </span>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowGlobalDeductionModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>
    </Container >
  );
};

export default UploadedDataManagement;