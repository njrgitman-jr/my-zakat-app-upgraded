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
import FilterListIcon from "@mui/icons-material/FilterList";
import RefreshIcon from "@mui/icons-material/Refresh";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await axiosAuth.get("/api/users/all");
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Filter users
  const filteredUsers = users.filter((user) => {
    // Search filter
    const searchLower = searchText.toLowerCase();
    if (searchLower) {
      const matchesSearch =
        (user.name?.toLowerCase().includes(searchLower)) ||
        (user.email?.toLowerCase().includes(searchLower)) ||
        (user.role?.toLowerCase().includes(searchLower)) ||
        (user.Company?.companyName?.toLowerCase().includes(searchLower));
      if (!matchesSearch) return false;
    }

    // Role filter
    if (roleFilter !== "ALL" && user.role !== roleFilter) return false;

    // Status filter
    if (statusFilter === "ACTIVE" && !user.isActive) return false;
    if (statusFilter === "INACTIVE" && user.isActive) return false;

    return true;
  });

  // Pagination
  const paginatedUsers = filteredUsers.slice(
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
    setRoleFilter("ALL");
    setStatusFilter("ALL");
    setPage(0);
  };

  // Stats
  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.isActive).length;
  const adminCount = users.filter(u => u.role === "ADMIN").length;
  const userCount = users.filter(u => u.role === "USER").length;

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 600 }}>
          User Management
        </Typography>
        <Tooltip title="Refresh">
          <IconButton onClick={loadUsers} disabled={loading}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#1976d2", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Total Users</Typography>
              <Typography variant="h4">{totalUsers}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#2e7d32", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Active</Typography>
              <Typography variant="h4">{activeUsers}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#d32f2f", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Admins</Typography>
              <Typography variant="h4">{adminCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#ed6c02", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Regular Users</Typography>
              <Typography variant="h4">{userCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by name, email, role, company..."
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
              <InputLabel>Role</InputLabel>
              <Select
                value={roleFilter}
                label="Role"
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="ALL">All Roles</MenuItem>
                <MenuItem value="ADMIN">Admin</MenuItem>
                <MenuItem value="USER">User</MenuItem>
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

          <Grid item xs={12} md={4}>
            <Stack direction="row" spacing={1} justifyContent={{ xs: "flex-start", md: "flex-end" }}>
              {(searchText || roleFilter !== "ALL" || statusFilter !== "ALL") && (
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
                {filteredUsers.length} user(s) found
              </Typography>
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {/* Table */}
      <TableContainer component={Paper}>
        <Table sx={{ minWidth: 650 }}>
          <TableHead sx={{ bgcolor: alpha("#1976d2", 0.08) }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 600 }}>ID</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Company</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Role</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Last Login</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography>Loading users...</Typography>
                </TableCell>
              </TableRow>
            ) : paginatedUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No users found</Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedUsers.map((user) => (
                <TableRow key={user.id} hover>
                  <TableCell>{user.id}</TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={500}>
                      {user.name || "-"}
                    </Typography>
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Chip
                      label={user.Company?.companyName || "-"}
                      size="small"
                      variant="outlined"
                      sx={{ fontSize: 12 }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={user.role}
                      color={user.role === "ADMIN" ? "error" : "primary"}
                      size="small"
                      sx={{ fontWeight: 500 }}
                    />
                  </TableCell>
                  <TableCell>
                    {user.isActive ? (
                      <Chip
                        icon={<CheckCircleIcon sx={{ fontSize: 14 }} />}
                        label="Active"
                        color="success"
                        size="small"
                      />
                    ) : (
                      <Chip
                        icon={<BlockIcon sx={{ fontSize: 14 }} />}
                        label="Inactive"
                        size="small"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontSize={13}>
                      {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "-"}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        <TablePagination
          component="div"
          count={filteredUsers.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 25, 50]}
          labelRowsPerPage="Users per page:"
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

// export default function AdminUsersPage() {
//   const [users, setUsers] = useState([]);

//   useEffect(() => {
//     axiosAuth
//       .get("/api/users/all")
//       .then((res) => setUsers(res.data))
//       .catch((err) => console.error(err));
//   }, []);

//   return (
//     <>
//       <Typography
//         variant="h5"
//         sx={{ mb: 2 }}
//       >
//         All Users (ADMIN Only)
//       </Typography>

//       <Table>
//         <TableHead>
//           <TableRow>
//             <TableCell>ID</TableCell>
//             <TableCell>Name</TableCell>
//             <TableCell>Email</TableCell>
//             <TableCell>Company Name</TableCell>

//             <TableCell>Role</TableCell>
//             <TableCell>Active</TableCell>
//             {/* <TableCell>Created At</TableCell> */}
//             <TableCell>Last Login</TableCell>
//           </TableRow>
//         </TableHead>

//         <TableBody>
//           {users.map((u) => (
//             <TableRow key={u.id}>
//               <TableCell>{u.id}</TableCell>
//               <TableCell>{u.name}</TableCell>
//               <TableCell>{u.email}</TableCell>
//               <TableCell>{u.Company ? u.Company.companyName : "-"}</TableCell>

//               <TableCell>
//                 <Chip
//                   label={u.role}
//                   color={u.role === "ADMIN" ? "error" : "primary"}
//                   size="small"
//                 />
//               </TableCell>
//               <TableCell>
//                 {u.isActive ? (
//                   <Chip
//                     label="Active"
//                     color="success"
//                     size="small"
//                   />
//                 ) : (
//                   <Chip
//                     label="Inactive"
//                     size="small"
//                   />
//                 )}
//               </TableCell>
//               {/* <TableCell>
//                 {u.createdAt ? new Date(u.createdAt).toLocaleString() : "-"}
//               </TableCell> */}
//               <TableCell>
//                 {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "-"}
//               </TableCell>
//             </TableRow>
//           ))}
//         </TableBody>
//       </Table>
//     </>
//   );
// }
