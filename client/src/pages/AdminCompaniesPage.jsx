
//client/src/pages/AdminCompaniesPage.jsx
import { useEffect, useState } from "react";
import axiosAuth from "../common/axiosAuth";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  Chip,
  Paper,
  TextField,
  InputAdornment,
  IconButton,
  Box,
  TableContainer,
  TablePagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Button,
  Stack,
  Card,
  CardContent,
  Tooltip,
  alpha,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import RefreshIcon from "@mui/icons-material/Refresh";
import BusinessIcon from "@mui/icons-material/Business";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import LocationCityIcon from "@mui/icons-material/LocationCity";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [zatcaPhaseFilter, setZatcaPhaseFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const loadCompanies = async () => {
    setLoading(true);
    try {
      const res = await axiosAuth.get("/api/users/companies");
      const mapped = res.data.map((c) => ({
        ...c,
        id: c.companyId,
        isActive: c.isActive !== undefined ? c.isActive : true,
      }));
      setCompanies(mapped);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  // Filter companies
  const filteredCompanies = companies.filter((company) => {
    // Search filter
    const searchLower = searchText.toLowerCase();
    if (searchLower) {
      const matchesSearch =
        (company.companyName?.toLowerCase().includes(searchLower)) ||
        (company.email?.toLowerCase().includes(searchLower)) ||
        (company.mobileNumber?.toLowerCase().includes(searchLower)) ||
        (company.city?.toLowerCase().includes(searchLower));
      if (!matchesSearch) return false;
    }

    // ZATCA Phase filter
    if (zatcaPhaseFilter !== "ALL" && company.zatcaPhase !== zatcaPhaseFilter) return false;

    // Status filter
    if (statusFilter === "ACTIVE" && !company.isActive) return false;
    if (statusFilter === "INACTIVE" && company.isActive) return false;

    return true;
  });

  // Pagination
  const paginatedCompanies = filteredCompanies.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const clearFilters = () => {
    setSearchText("");
    setZatcaPhaseFilter("ALL");
    setStatusFilter("ALL");
    setPage(0);
  };

  // Stats
  const totalCompanies = companies.length;
  const activeCompanies = companies.filter(c => c.isActive).length;
  const inactiveCompanies = companies.filter(c => !c.isActive).length;
  const uniqueCities = [...new Set(companies.map(c => c.city).filter(Boolean))].length;

  const getZatcaPhaseColor = (phase) => {
    switch(phase) {
      case "Phase 1": return "success";
      case "Phase 2": return "warning";
      default: return "default";
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          Company Management
        </Typography>
        <Tooltip title="Refresh">
          <IconButton onClick={loadCompanies} disabled={loading}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#1976d2", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Total Companies</Typography>
              <Typography variant="h4">{totalCompanies}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#2e7d32", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Active</Typography>
              <Typography variant="h4">{activeCompanies}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#d32f2f", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Inactive</Typography>
              <Typography variant="h4">{inactiveCompanies}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#ed6c02", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Cities</Typography>
              <Typography variant="h4">{uniqueCities}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={5}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by company name, email, phone, city..."
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPage(0);
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: searchText && (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setSearchText("")}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid item xs={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>ZATCA Phase</InputLabel>
              <Select
                value={zatcaPhaseFilter}
                label="ZATCA Phase"
                onChange={(e) => {
                  setZatcaPhaseFilter(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="ALL">All Phases</MenuItem>
                <MenuItem value="Phase 1">Phase 1</MenuItem>
                <MenuItem value="Phase 2">Phase 2</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                label="Status"
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="ALL">All Status</MenuItem>
                <MenuItem value="ACTIVE">Active</MenuItem>
                <MenuItem value="INACTIVE">Inactive</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={3}>
            <Stack direction="row" spacing={1} justifyContent={{ xs: "flex-start", md: "flex-end" }}>
              {(searchText || zatcaPhaseFilter !== "ALL" || statusFilter !== "ALL") && (
                <Button
                  variant="outlined"
                  size="small"
                  onClick={clearFilters}
                  startIcon={<ClearIcon fontSize="small" />}
                >
                  Clear Filters
                </Button>
              )}
              <Typography variant="body2" color="text.secondary" sx={{ alignSelf: "center" }}>
                {filteredCompanies.length} company(s) found
              </Typography>
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {/* Table */}
      <TableContainer component={Paper}>
        <Table sx={{ minWidth: 800 }}>
          <TableHead sx={{ bgcolor: alpha("#1976d2", 0.08) }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 600 }}>ID</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Company Name</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Contact</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>City</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>ZATCA Phase</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Created</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography>Loading companies...</Typography>
                </TableCell>
              </TableRow>
            ) : paginatedCompanies.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No companies found</Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedCompanies.map((company) => (
                <TableRow key={company.companyId} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={500}>
                      {company.companyId}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <BusinessIcon fontSize="small" color="primary" />
                      <Typography variant="body2" fontWeight={500}>
                        {company.companyName}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Stack spacing={0.5}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                        <EmailIcon fontSize="small" sx={{ fontSize: 14, color: "#666" }} />
                        <Typography variant="body2" fontSize={13}>
                          {company.email}
                        </Typography>
                      </Box>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                        <PhoneIcon fontSize="small" sx={{ fontSize: 14, color: "#666" }} />
                        <Typography variant="body2" fontSize={13}>
                          {company.mobileNumber}
                        </Typography>
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    {company.city ? (
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                        <LocationCityIcon fontSize="small" sx={{ fontSize: 14, color: "#666" }} />
                        <Typography variant="body2" fontSize={13}>
                          {company.city}
                        </Typography>
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary" fontSize={13}>
                        -
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {company.zatcaPhase ? (
                      <Chip
                        label={company.zatcaPhase}
                        color={getZatcaPhaseColor(company.zatcaPhase)}
                        size="small"
                        sx={{ fontWeight: 500 }}
                      />
                    ) : (
                      <Chip
                        label="Not Set"
                        size="small"
                        variant="outlined"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    {company.isActive ? (
                      <Chip
                        icon={<CheckCircleIcon sx={{ fontSize: 14 }} />}
                        label="Active"
                        color="success"
                        size="small"
                      />
                    ) : (
                      <Chip
                        icon={<CancelIcon sx={{ fontSize: 14 }} />}
                        label="Inactive"
                        color="error"
                        size="small"
                        variant="outlined"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontSize={13}>
                      {company.createdAt ? new Date(company.createdAt).toLocaleDateString() : "-"}
                    </Typography>
                    {company.createdAt && (
                      <Typography variant="caption" color="text.secondary">
                        {new Date(company.createdAt).toLocaleTimeString()}
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        <TablePagination
          component="div"
          count={filteredCompanies.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 25, 50]}
          labelRowsPerPage="Companies per page:"
        />
      </TableContainer>
    </Box>
  );
}



// import { useEffect, useState } from "react";
// import axiosAuth from "../common/axiosAuth";
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableRow,
//   Typography,
//   Chip,
// } from "@mui/material";

// export default function AdminCompaniesPage() {
//   const [companies, setCompanies] = useState([]);
//   const defaultIsActive = true; // fallback

//   //Update the fetch and use companyId for consistency
//   useEffect(() => {
//     axiosAuth
//       .get("/api/users/companies")
//       .then((res) => {
//         // Ensure companyId exists and isActive defaults to true
//         const mapped = res.data.map((c) => ({
//           ...c,
//           id: c.companyId, // table key
//           isActive: c.isActive !== undefined ? c.isActive : true, // fallback
//         }));
//         setCompanies(mapped);
//       })
//       .catch((err) => console.error(err));
//   }, []);

//   return (
//     <>
//       <Typography
//         variant="h5"
//         sx={{ mb: 2 }}
//       >
//         All Registered Companies
//       </Typography>

//       <Table>
//         <TableHead>
//           <TableRow>
//             <TableCell>Company ID</TableCell>
//             <TableCell>Company Name</TableCell>
//             <TableCell>Email</TableCell>
//             <TableCell>Mobile</TableCell>
//             <TableCell>City</TableCell>
//             <TableCell>Zakat Phase</TableCell>
//             <TableCell>Active</TableCell>
//             <TableCell>Created At</TableCell>
//           </TableRow>
//         </TableHead>

//         <TableBody>
//           {companies.map((c) => (
//             <TableRow key={c.companyId}>
//               <TableCell>{c.companyId}</TableCell>
//               <TableCell>{c.companyName}</TableCell>
//               <TableCell>{c.email}</TableCell>
//               <TableCell>{c.mobileNumber}</TableCell>
//               <TableCell>{c.city || "-"}</TableCell>
//               <TableCell>{c.zatcaPhase || "-"}</TableCell>
//               <TableCell>
//                 {c.isActive !== undefined ? (
//                   c.isActive
//                 ) : defaultIsActive ? (
//                   <Chip
//                     label="Active"
//                     color="success"
//                     size="small"
//                   />
//                 ) : (
//                   <Chip
//                     label="Inactive"
//                     size="small"
//                     sx={{ backgroundColor: "#e0e0e0", color: "#616161" }}
//                   />
//                 )}
//               </TableCell>
//               <TableCell>
//                 {c.createdAt ? new Date(c.createdAt).toLocaleString() : "-"}
//               </TableCell>
//             </TableRow>
//           ))}
//         </TableBody>
//       </Table>
//     </>
//   );
// }
