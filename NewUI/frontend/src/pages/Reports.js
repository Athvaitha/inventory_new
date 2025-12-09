import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  Snackbar,
  Alert,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  FileDownload as FileDownloadIcon,
  Clear as ClearIcon,
  Assessment as AssessmentIcon,
  ShoppingCart as ShoppingCartIcon,
  AttachMoney as AttachMoneyIcon,
  TrendingUp as TrendingUpIcon,
} from '@mui/icons-material';
import { purchasesAPI, salesAPI, reportsAPI, returnsAPI, uploadedProfitSheetsAPI } from '../services/api';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
  Cell,
} from 'recharts';

const Reports = () => {
  const [purchases, setPurchases] = useState([]);
  const [sales, setSales] = useState([]);
  const [filter, setFilter] = useState({
    startDate: '',
    endDate: ''
  });
  const [chartData, setChartData] = useState([]);
  const [productData, setProductData] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [graphLoading, setGraphLoading] = useState(false);
  const [reportSummary, setReportSummary] = useState(null);
  const [productSummary, setProductSummary] = useState(null);
  const [statusData, setStatusData] = useState([]);
  const [statusSummary, setStatusSummary] = useState(null);
  const [statusSummary, setStatusSummary] = useState(null);
  const [selectedStatusProduct, setSelectedStatusProduct] = useState('');
  const [uploadResults, setUploadResults] = useState([]);
  const [uploadedSheets, setUploadedSheets] = useState([]);
  const [selectedSheetId, setSelectedSheetId] = useState('all');
  const [uploadedSheet, setUploadedSheet] = useState(null);
  const [comboDetails, setComboDetails] = useState({});

  useEffect(() => {
    fetchData();
    fetchProducts();
    fetchUploadedSheets();
  }, []);

  useEffect(() => {
    fetchChartData();
  }, [filter]);

  useEffect(() => {
    if (selectedProduct) {
      fetchProductMonthlyData();
    }
  }, [selectedProduct, filter]);

  useEffect(() => {
    if (selectedStatusProduct) {
      console.log('Fetching status data for product:', selectedStatusProduct);
      fetchProductStatusData();
    }
  }, [selectedStatusProduct]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [purchasesRes, salesRes] = await Promise.all([
        purchasesAPI.getAll(),
        salesAPI.getAll()
      ]);
      setPurchases(purchasesRes.data);
      setSales(salesRes.data);
    } catch (error) {
      setError('Failed to fetch reports data');
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await reportsAPI.getProductsList();
      setProducts(res.data || []);
      if (res.data && res.data.length > 0) {
        setSelectedProduct(res.data[0]._id);
        setSelectedStatusProduct(res.data[0]._id);
      }
    } catch (error) {
      console.error('Failed to fetch products:', error);
    }
  };

  const fetchChartData = async () => {
    setGraphLoading(true);
    try {
      const response = await reportsAPI.getPurchaseSalesData(filter.startDate, filter.endDate);
      setChartData(response.data.chartData || []);
      setReportSummary(response.data.summary || null);
    } catch (error) {
      console.error('Failed to fetch chart data:', error);
    } finally {
      setGraphLoading(false);
    }
  };

  const fetchProductMonthlyData = async () => {
    try {
      const response = await reportsAPI.getProductMonthlyData(
        selectedProduct,
        filter.startDate,
        filter.endDate
      );
      setProductData(response.data.chartData || []);
      setProductSummary(response.data.summary || null);
    } catch (error) {
      console.error('Failed to fetch product data:', error);
    }
  };

  const fetchUploadedSheets = async () => {
    try {
      const response = await uploadedProfitSheetsAPI.getAll();
      setUploadedSheets(response.data || []);
    } catch (error) {
      console.error('Failed to fetch uploaded sheets:', error);
    }
  };

  const processUploadedStatusData = () => {
    if (!selectedStatusProduct || !uploadResults.length) return;

    const selectedProd = products.find(p => p._id === selectedStatusProduct);
    if (!selectedProd) return;

    // Normalize selected product data for matching
    const prodBarcode = (selectedProd.barcode || '').trim().toLowerCase();
    const prodName = (selectedProd.name || '').trim().toLowerCase();
    const prodId = selectedProd._id;

    let deliveredCount = 0;
    let rpuCount = 0;
    let rtoCount = 0;
    let deliveredPayment = 0;
    let rpuPayment = 0;
    let totalDeductions = 0;

    uploadResults.forEach(row => {
      // Normalize row data
      const rowSku = (row.sku || row.SKU || '').trim();
      const normalizedRowSku = rowSku.toLowerCase();

      const qty = Number(row.quantity || row.Quantity || 1);
      const status = (row.status || row.Status || '').toLowerCase().trim();

      let matchQty = 0;

      // 1. Check Direct Match
      if (normalizedRowSku === prodBarcode) {
        matchQty = qty;
      }
      // 2. Check Combo Match
      else {
        const combo = comboDetails[rowSku] || comboDetails[normalizedRowSku] || comboDetails[rowSku.toUpperCase()];
        if (combo && combo.products) {
          const productInCombo = combo.products.find(p =>
            (p.productId === prodId) ||
            (p.productName && p.productName.toLowerCase() === prodName)
          );

          if (productInCombo) {
            matchQty = qty * (productInCombo.quantity || 1);
          }
        }
      }

      if (matchQty > 0) {
        const payment = parseFloat(row.payment || 0);
        const deduction = parseFloat(row.deductionAmount || 0);

        if (status.includes('delivered') || status.includes('delivery')) {
          deliveredCount += matchQty;
          deliveredPayment += payment;
        } else if (status.includes('rpu') || status.includes('returned') || status.includes('rpo')) {
          rpuCount += matchQty;
          rpuPayment += payment;
        } else if (status.includes('rto') || status.includes('return to origin')) {
          rtoCount += matchQty;
        }

        // Accumulate deductions for any row involving this product
        totalDeductions += deduction;
      }
    });

    const netProfit = deliveredPayment - rpuPayment - totalDeductions;

    const statusCounts = {
      RTO: rtoCount,
      RPU: rpuCount,
      Delivered: deliveredCount
    };

    const chartData = Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count
    }));

    const summary = {
      totalRTO: statusCounts.RTO,
      totalRPU: statusCounts.RPU,
      totalDelivered: statusCounts.Delivered,
      total: statusCounts.RTO + statusCounts.RPU + statusCounts.Delivered,
      netProfit: netProfit
    };

    setStatusData(chartData);
    setStatusSummary(summary);
  };

  // Re-run status processing if upload results change
  useEffect(() => {
    if (uploadResults && uploadResults.length > 0) {
      processUploadedStatusData();
    }
  }, [uploadResults, selectedStatusProduct, comboDetails]);

  // Handle Sheet Selection
  useEffect(() => {
    const loadSheetData = async () => {
      if (selectedSheetId === 'all') {
        const allRows = uploadedSheets.flatMap(sheet => sheet.uploadedData || []);
        setUploadResults(allRows);
      } else if (selectedSheetId) {
        const sheet = uploadedSheets.find(s => s._id === selectedSheetId);
        if (sheet) {
          setUploadResults(sheet.uploadedData || []);
          setUploadedSheet(sheet);
        }
      } else {
        if (!uploadedSheet) setUploadResults([]);
      }
    };

    if (uploadedSheets.length > 0) {
      loadSheetData();
    }
  }, [selectedSheetId, uploadedSheets]);


  const fetchProductStatusData = async () => {
    try {
      // If we have uploaded results, prioritize them
      if (uploadResults && uploadResults.length > 0) {
        processUploadedStatusData();
        return;
      }

      const returnsResponse = await returnsAPI.getAll();
      const returns = returnsResponse.data || [];

      // Get selected product name
      const selectedProductName = products.find(p => p._id === selectedStatusProduct)?.name;

      // Filter returns for selected product and calculate quantities
      const productReturns = returns.filter(returnItem =>
        returnItem.items?.some(item =>
          item.product === selectedStatusProduct ||
          item.productName === selectedProductName
        )
      );

      // Calculate status counts by quantity
      let rtoCount = 0;
      let rpuCount = 0;

      productReturns.forEach(returnItem => {
        const productItems = returnItem.items?.filter(item =>
          item.product === selectedStatusProduct ||
          item.productName === selectedProductName
        ) || [];
        const totalQuantity = productItems.reduce((sum, item) => sum + item.quantity, 0);

        if (returnItem.category === 'RTO') {
          rtoCount += totalQuantity;
        } else if (returnItem.category === 'RPU') {
          rpuCount += totalQuantity;
        }
      });

      const statusCounts = {
        RTO: rtoCount,
        RPU: rpuCount,
        Delivered: 0 // This would need to come from sales data
      };

      const chartData = Object.entries(statusCounts).map(([status, count]) => ({
        status,
        count
      }));

      const summary = {
        totalRTO: statusCounts.RTO,
        totalRPU: statusCounts.RPU,
        totalDelivered: statusCounts.Delivered,
        total: statusCounts.RTO + statusCounts.RPU + statusCounts.Delivered
      };

      setStatusData(chartData);
      setStatusSummary(summary);
    } catch (error) {
      console.error('Failed to fetch product status data:', error);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilter(prev => ({ ...prev, [name]: value }));
  };

  const handleProductChange = (e) => {
    setSelectedProduct(e.target.value);
  };

  const handleStatusProductChange = (e) => {
    setSelectedStatusProduct(e.target.value);
  };

  const clearFilters = () => {
    setFilter({
      startDate: '',
      endDate: ''
    });
  };

  const filteredPurchases = purchases.filter(p => {
    const date = new Date(p.purchaseDate);
    const start = filter.startDate ? new Date(filter.startDate) : null;
    const end = filter.endDate ? new Date(filter.endDate) : null;
    return (!start || date >= start) && (!end || date <= end);
  });

  const filteredSales = sales.filter(s => {
    const date = new Date(s.saleDate);
    const start = filter.startDate ? new Date(filter.startDate) : null;
    const end = filter.endDate ? new Date(filter.endDate) : null;
    return (!start || date >= start) && (!end || date <= end);
  });

  const calculateTotals = (items) => {
    return items.reduce((sum, item) => sum + item.totalAmount, 0);
  };

  const calculateProfit = () => {
    const totalSales = calculateTotals(filteredSales);
    const totalPurchases = calculateTotals(filteredPurchases);
    return totalSales - totalPurchases;
  };

  const exportToCSV = (data, filename) => {
    const headers = Object.keys(data[0] || {}).join(',');
    const rows = data.map(item => Object.values(item).join(','));
    const csv = [headers, ...rows].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading && purchases.length === 0 && sales.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', bgcolor: '#fafafa' }}>
        <CircularProgress sx={{ color: '#000' }} />
      </Box>
    );
  }

  const selectedProductName = products.find(p => p._id === selectedProduct)?.name || 'Product';

  return (
    <Box sx={{ backgroundColor: 'rgba(248, 245, 240, 0.85)', minHeight: '100vh', p: 3 }}>
      <Snackbar open={!!error} autoHideDuration={6000} onClose={() => setError('')}>
        <Alert onClose={() => setError('')} severity="error" sx={{ width: '100%' }}>
          {error}
        </Alert>
      </Snackbar>

      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 3 }}>
        <AssessmentIcon sx={{ fontSize: 32 }} />
        <Typography variant="h4" sx={{ fontWeight: 600 }}>
          Financial Reports & Analytics
        </Typography>
      </Stack>

      {/* Statistics Overview */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sx={{ minWidth: "150px" }} sm={6} md={3}>
          <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
            <CardContent>
              <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                Total Sales
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#000' }}>
                ₹{reportSummary?.totalSales.toFixed(2) || calculateTotals(filteredSales).toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item sx={{ minWidth: "150px" }} xs={12} sm={6} md={3}>
          <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
            <CardContent>
              <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                Total Purchases
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#000' }}>
                ₹{reportSummary?.totalPurchase.toFixed(2) || calculateTotals(filteredPurchases).toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item sx={{ minWidth: "150px" }} xs={12} sm={6} md={3}>
          <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
            <CardContent>
              <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                Net Profit
              </Typography>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 700,
                  color: (reportSummary?.profit || calculateProfit()) >= 0 ? '#2e7d32' : '#d32f2f'
                }}
              >
                ₹{(reportSummary?.profit || calculateProfit()).toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
            <CardContent>
              <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                Date
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600, color: '#000' }}>
                {filter.startDate || 'Start'} - {filter.endDate || 'End'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filter Section */}
      <Paper sx={{ p: 3, mb: 3, border: '1px solid #e0e0e0', boxShadow: 'none' }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          Filter Reports
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              label="Start Date"
              type="date"
              name="startDate"
              value={filter.startDate}
              onChange={handleFilterChange}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              label="End Date"
              type="date"
              name="endDate"
              value={filter.endDate}
              onChange={handleFilterChange}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={3}>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<ClearIcon />}
              onClick={clearFilters}
              sx={{
                height: '56px',
                textTransform: 'none',
                borderColor: '#e0e0e0',
                color: '#000',
                '&:hover': { borderColor: '#000', bgcolor: 'rgba(0, 0, 0, 0.04)' }
              }}
            >
              Clear Filters
            </Button>
          </Grid>
          <Grid item xs={12} md={3}>
            <Button
              fullWidth
              variant="contained"
              startIcon={<FileDownloadIcon />}
              onClick={() => exportToCSV([...filteredPurchases, ...filteredSales], 'financial_report')}
              sx={{
                height: '56px',
                bgcolor: '#000',
                textTransform: 'none',
                '&:hover': { bgcolor: '#333' }
              }}
            >
              Export CSV
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Purchase & Sales Trend Graph */}
      <Paper sx={{ p: 3, mb: 3, border: '1px solid #e0e0e0', boxShadow: 'none' }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
          Purchase & Sales Trend (Daily)
        </Typography>
        {graphLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
            <CircularProgress sx={{ color: '#000' }} />
          </Box>
        ) : chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip
                formatter={(value) => `₹${value.toFixed(2)}`}
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e0e0e0',
                  borderRadius: '4px'
                }}
              />
              <Legend />
              <Bar dataKey="purchaseAmount" fill="#666" name="Purchase Amount" />
              <Bar dataKey="salesAmount" fill="#000" name="Sales Amount" />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <Box sx={{ textAlign: 'center', py: 5, color: '#666' }}>
            <Typography>No data available for the selected date range</Typography>
          </Box>
        )}
      </Paper>

      {/* Product-wise Analysis */}
      <Paper sx={{ p: 3, mb: 3, border: '1px solid #e0e0e0', boxShadow: 'none' }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
          Product-wise Analysis (Monthly)
        </Typography>

        <FormControl fullWidth sx={{ mb: 4 }}>
          <InputLabel>Select Product</InputLabel>
          <Select
            value={selectedProduct}
            onChange={handleProductChange}
            label="Select Product"
          >
            {products.map(product => (
              <MenuItem key={product._id} value={product._id}>
                {product.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {selectedProduct && (
          <>
            <Box sx={{ mb: 4 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                Summary for {selectedProductName}
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
                    <CardContent>
                      <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                        Quantity Purchased
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#000' }}>
                        {productSummary?.totalPurchaseQuantity || 0}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
                    <CardContent>
                      <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                        Quantity Sold
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#000' }}>
                        {productSummary?.totalSalesQuantity || 0}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
                    <CardContent>
                      <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                        Purchase Value
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#000' }}>
                        ₹{productSummary?.totalPurchaseAmount.toFixed(2) || 0}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
                    <CardContent>
                      <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                        Sales Value
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#000' }}>
                        ₹{productSummary?.totalSalesAmount.toFixed(2) || 0}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Box>

            {productData.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={productData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis yAxisId="left" label={{ value: 'Quantity', angle: -90, position: 'insideLeft' }} />
                  <YAxis yAxisId="right" orientation="right" label={{ value: 'Amount', angle: 90, position: 'insideRight' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e0e0e0',
                      borderRadius: '4px'
                    }}
                  />
                  <Legend />
                  <Bar yAxisId="left" dataKey="purchaseQuantity" fill="#666" name="Purchase Qty" />
                  <Bar yAxisId="left" dataKey="salesQuantity" fill="#000" name="Sales Qty" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ textAlign: 'center', py: 5, color: '#666' }}>
                <Typography>No data available for this product</Typography>
              </Box>
            )}
          </>
        )}
      </Paper>

      {/* Product Status Report (RTO, RPU, Delivered) */}
      <Paper sx={{ p: 3, mb: 3, border: '1px solid #e0e0e0', boxShadow: 'none' }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
          Product Status Report (RTO, RPU, Delivered)
        </Typography>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 4 }}>
          <FormControl fullWidth>
            <InputLabel>Select Sheet Source</InputLabel>
            <Select
              value={selectedSheetId}
              onChange={(e) => setSelectedSheetId(e.target.value)}
              label="Select Sheet Source"
            >
              <MenuItem value="all">All Uploaded Sheets</MenuItem>
              {uploadedSheets.map(sheet => (
                <MenuItem key={sheet._id} value={sheet._id}>
                  {sheet.fileName} ({new Date(sheet.uploadDate).toLocaleDateString()})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Select Product</InputLabel>
            <Select
              value={selectedStatusProduct}
              onChange={handleStatusProductChange}
              label="Select Product"
            >
              {products.map(product => (
                <MenuItem key={product._id} value={product._id}>
                  {product.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        {selectedStatusProduct && (
          <>
            <Box sx={{ mb: 4 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                Status Summary for {products.find(p => p._id === selectedStatusProduct)?.name || 'Product'}
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
                    <CardContent>
                      <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                        📦 Delivered
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#2e7d32' }}>
                        {statusSummary?.totalDelivered || 0}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
                    <CardContent>
                      <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                        ↩️ RTO
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#d32f2f' }}>
                        {statusSummary?.totalRTO || 0}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
                    <CardContent>
                      <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                        🔄 RPU
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#ed6c02' }}>
                        {statusSummary?.totalRPU || 0}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ border: '1px solid #e0e0e0', boxShadow: 'none' }}>
                    <CardContent>
                      <Typography variant="body2" sx={{ color: '#666', mb: 1 }}>
                        📊 Total
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#000' }}>
                        {statusSummary?.total || 0}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Box>

            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={statusData} margin={{ top: 40, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="status" />
                  <YAxis />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e0e0e0',
                      borderRadius: '4px'
                    }}
                    labelFormatter={(label) => `Status: ${label}`}
                    formatter={(value) => [value, 'Count']}
                  />
                  <Legend />
                  <Bar
                    dataKey="count"
                    name="Count"
                    label={{ position: 'top', fontSize: 14, fontWeight: 'bold' }}
                  >
                    {statusData.map((entry, index) => {
                      const colors = { 'Delivered': '#2e7d32', 'RTO': '#d32f2f', 'RPU': '#ed6c02' };
                      return (
                        <Cell
                          key={`cell-${index}`}
                          fill={colors[entry.status] || '#000'}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ textAlign: 'center', py: 5, color: '#666' }}>
                <Typography>No status data available for this product</Typography>
              </Box>
            )}
          </>
        )}
      </Paper>

      {/* Purchases Report */}
      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
        <Paper
          sx={{
            p: 4,
            display: 'inline-block',
            background: 'linear-gradient(135deg, #1A1A1A 0%, #2B262A 100%)',
            color: '#F8F5F0',
            border: '2px solid #D4AF37',
            boxShadow: '0 8px 32px rgba(212, 175, 55, 0.15)',
            borderRadius: 3,
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
            }
          }}
        >
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              textAlign: 'center',
              mb: 4,
              color: '#D4AF37',
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
              fontSize: { xs: '1.5rem', md: '2rem' }
            }}
          >
            Financial Summary
          </Typography>

          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Box
                  sx={{
                    textAlign: 'center',
                    p: 3,
                    background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.08) 0%, rgba(201, 162, 39, 0.12) 100%)',
                    borderRadius: 2,
                    border: '1px solid rgba(212, 175, 55, 0.2)',
                    transition: 'all 0.3s ease',
                    display: 'inline-block',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 8px 24px rgba(212, 175, 55, 0.25)',
                      border: '1px solid rgba(212, 175, 55, 0.4)',
                    }
                  }}
                >
                  <Typography
                    variant="subtitle1"
                    sx={{
                      mb: 2,
                      color: '#F4E3B2',
                      fontWeight: 500,
                      letterSpacing: '1px',
                      textTransform: 'uppercase',
                      fontSize: '0.85rem',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    Total Purchases
                  </Typography>
                  <Typography
                    variant="h3"
                    sx={{
                      fontWeight: 800,
                      color: '#D4AF37',
                      fontSize: { xs: '2rem', md: '2.5rem' },
                      textShadow: '0 2px 8px rgba(212, 175, 55, 0.3)',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    ₹{calculateTotals(filteredPurchases).toFixed(2)}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            <Grid item xs={12} md={4}>
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Box
                  sx={{
                    textAlign: 'center',
                    p: 3,
                    background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.08) 0%, rgba(201, 162, 39, 0.12) 100%)',
                    borderRadius: 2,
                    border: '1px solid rgba(212, 175, 55, 0.2)',
                    transition: 'all 0.3s ease',
                    display: 'inline-block',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 8px 24px rgba(212, 175, 55, 0.25)',
                      border: '1px solid rgba(212, 175, 55, 0.4)',
                    }
                  }}
                >
                  <Typography
                    variant="subtitle1"
                    sx={{
                      mb: 2,
                      color: '#F4E3B2',
                      fontWeight: 500,
                      letterSpacing: '1px',
                      textTransform: 'uppercase',
                      fontSize: '0.85rem',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    Total Sales
                  </Typography>
                  <Typography
                    variant="h3"
                    sx={{
                      fontWeight: 800,
                      color: '#D4AF37',
                      fontSize: { xs: '2rem', md: '2.5rem' },
                      textShadow: '0 2px 8px rgba(212, 175, 55, 0.3)',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    ₹{calculateTotals(filteredSales).toFixed(2)}
                  </Typography>
                </Box>
              </Box>
            </Grid>

            <Grid item xs={12} md={4}>
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Box
                  sx={{
                    textAlign: 'center',
                    p: 3,
                    background: calculateProfit() >= 0
                      ? 'linear-gradient(135deg, rgba(212, 175, 55, 0.15) 0%, rgba(201, 162, 39, 0.2) 100%)'
                      : 'linear-gradient(135deg, rgba(255, 82, 82, 0.1) 0%, rgba(255, 107, 107, 0.15) 100%)',
                    borderRadius: 2,
                    border: calculateProfit() >= 0
                      ? '1px solid rgba(212, 175, 55, 0.3)'
                      : '1px solid rgba(255, 82, 82, 0.3)',
                    transition: 'all 0.3s ease',
                    display: 'inline-block',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: calculateProfit() >= 0
                        ? '0 8px 24px rgba(212, 175, 55, 0.35)'
                        : '0 8px 24px rgba(255, 82, 82, 0.25)',
                      border: calculateProfit() >= 0
                        ? '1px solid rgba(212, 175, 55, 0.5)'
                        : '1px solid rgba(255, 82, 82, 0.5)',
                    }
                  }}
                >
                  <Typography
                    variant="subtitle1"
                    sx={{
                      mb: 2,
                      color: calculateProfit() >= 0 ? '#F4E3B2' : '#ffcdd2',
                      fontWeight: 500,
                      letterSpacing: '1px',
                      textTransform: 'uppercase',
                      fontSize: '0.85rem',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    Net Profit
                  </Typography>
                  <Typography
                    variant="h3"
                    sx={{
                      fontWeight: 800,
                      color: calculateProfit() >= 0 ? '#D4AF37' : '#ff5252',
                      fontSize: { xs: '2rem', md: '2.5rem' },
                      textShadow: calculateProfit() >= 0
                        ? '0 2px 8px rgba(212, 175, 55, 0.3)'
                        : '0 2px 8px rgba(255, 82, 82, 0.3)',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    ₹{calculateProfit().toFixed(2)}
                  </Typography>
                </Box>
              </Box>
            </Grid>
          </Grid>
        </Paper>
      </Box>
    </Box>
  );
};

export default Reports;
