

import { useMemo } from "react";
import { MaterialReactTable } from "material-react-table";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";

import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import InfoIcon from "@mui/icons-material/Info";

import React, { useEffect, useState } from "react";
import Select from "react-select";   // ✅ react-select for multi dropdown
import "../css/vendorgrid.css";

function VendorGrid({ refreshTrigger }) {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [groupTypes, setGroupTypes] = useState([]);

  // ✅ Goods type options from API
  const [goodsOptions, setGoodsOptions] = useState([]);
  const [selectedGoodsTypes, setSelectedGoodsTypes] = useState([]);
  const [comments, setComments] = useState("");
  const [searchText, setSearchText] = useState("");

const API_BASE_URL = process.env.REACT_APP_API_URL;

  useEffect(() => {
    const fetchVendors = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/Vendors`);
        if (response.ok) {
          const data = await response.json();
          setVendors(data);
        }
      } catch (error) {
        console.error("Error fetching vendors:", error);
      } finally {
        setLoading(false);
      }
    };

    if (refreshTrigger) {
      fetchVendors();
    }
  }, [refreshTrigger]);

  // ✅ Fetch goods types for dropdown
  useEffect(() => {
    const fetchGoodsTypes = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/GoodsType/GetAllGoodsType`);
        if (response.ok) {
          const data = await response.json();
          const sorted = data.sort((a, b) => a.goodsType.localeCompare(b.goodsType));
          // react-select expects { value, label }
          const options = sorted.map(gt => ({
            value: gt.id,
            label: gt.goodsType
          }));
          setGoodsOptions(options);
        }
      } catch (error) {
        console.error("Error fetching goods types:", error);
      }
    };

    fetchGoodsTypes();
  }, []);

  const handleEdit = (vendor) => {
    alert(`Edit vendor: ${vendor.vendorName}`);
  };

  const handleDelete = async (vendorId) => {
    if (!window.confirm("Are you sure you want to delete this vendor?")) return;

    try {
      const response = await fetch(`${API_BASE_URL}/Vendors/${vendorId}`, {
        method: "DELETE",
      });
      if (response.ok) {
        setVendors(vendors.filter((v) => v.vendorId !== vendorId));
        alert("Vendor deleted successfully!");
      } else {
        alert("Failed to delete vendor.");
      }
    } catch (error) {
      console.error("Error deleting vendor:", error);
    }
  };

  const handleDetails = async (vendor) => {
  setSelectedVendor(vendor);
  try {
    const response = await fetch(
      `${API_BASE_URL}/Vendors/GetVendorGroupType?vendorId=${vendor.vendorId}`
    );
    if (response.ok) {
      const data = await response.json();

      // Transform data to only keep goodsTypeName + GST percent
      const formatted = data.map(item => ({
        displayText: `${item.goodsTypeName} GST :  (${item.gsTpercent}%)`
      }));

      setGroupTypes(formatted);
    } else {
      console.error("Failed to fetch goods type");
      setGroupTypes([]);
    }
  } catch (error) {
    console.error("Error fetching goods type:", error);
    setGroupTypes([]);
  }
};

  const closePopup = () => {
    setSelectedVendor(null);
  };



const handleAddGroupType = async () => {
  if (selectedGoodsTypes.length === 0 || !selectedVendor) return;

  try {
    // Build array of objects matching API input
    const payload = selectedGoodsTypes.map(g => ({
      vendorId: selectedVendor.vendorId,
      goodsTypeId: g.value,   // ✅ send each goodsTypeId separately
      comments: comments,
    }));

    const response = await fetch(`${API_BASE_URL}/Vendors/addVendorGoodsType`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      alert("Goods type added");
      setSelectedGoodsTypes([]);
      setComments("");
      handleDetails(selectedVendor);
    }
  } catch (error) {
    console.error("Error while adding Goods type:", error);
  }
};

  

const filteredVendors = useMemo(() => {
  const q = searchText.trim().toLowerCase();
  if (!q) return vendors;
  return vendors.filter((v) =>
    [v.vendorName, v.address1, v.contactNo1, v.contactNo2]
      .filter(Boolean).join(" ").toLowerCase().includes(q)
  );
}, [vendors, searchText]);

const columns = useMemo(
  () => [
    {
      accessorKey: "vendorName",
      header: "Vendor Name",
      size: 180,
    },
    {
      accessorKey: "address1",
      header: "Address 1",
      size: 150,
    },
    {
      accessorKey: "contactNo1",
      header: "Contact No 1",
      size: 140,
    },
    {
      accessorKey: "contactNo2",
      header: "Contact No 2",
      size: 140,
    },
    {
      id: "actions",
      header: "Actions",
      size: 140,
      enableSorting: false,
      enableColumnFilter: false,

      Cell: ({ row }) => (
        <Box
          sx={{
            display: "flex",
            gap: "4px",
          }}
        >
          <Tooltip title="Edit Vendor">
            <IconButton
              color="primary"
              size="small"
              onClick={() => handleEdit(row.original)}
            >
              <EditIcon />
            </IconButton>
          </Tooltip>

          <Tooltip title="Delete Vendor">
            <IconButton
              color="error"
              size="small"
              onClick={() =>
                handleDelete(row.original.vendorId)
              }
            >
              <DeleteIcon />
            </IconButton>
          </Tooltip>

          <Tooltip title="Details">
            <IconButton
              color="secondary"
              size="small"
              onClick={() =>
                handleDetails(row.original)
              }
            >
              <InfoIcon />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ],
  [vendors]
);
if (loading) return <p>Loading vendors...</p>;

  return (
    <div className="vendor-grid">
      <div className="vendor-page-head">
        <div>
          <h2>Vendor List</h2>
          <p className="vendor-page-sub">Search a vendor, then tap the info icon to view details and add goods types.</p>
        </div>
        <span className="vendor-count">{vendors.length} vendor{vendors.length === 1 ? "" : "s"}</span>
      </div>

      <section className="vendor-search-card" aria-label="Search vendors">
        <label htmlFor="vendor-search">Search Vendor</label>
        <div className="vendor-search-row">
          <input id="vendor-search" type="search" value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Type vendor name, address or contact number..." />
          {searchText && (
            <button type="button" className="vendor-clear-btn" onClick={() => setSearchText("")}>Clear</button>
          )}
        </div>
        <p className="vendor-search-result">
          Showing {filteredVendors.length} of {vendors.length} vendor{vendors.length === 1 ? "" : "s"}
          {searchText ? <> for “{searchText}”</> : null}
        </p>
      </section>

      <div className="vendor-layout">
        <section className="vendor-table-card" aria-label="Vendor list">
          <div className="card-title">Vendors</div>
  <MaterialReactTable
    columns={columns}
    data={filteredVendors}
    enableTopToolbar={false}
    enableSorting
    enablePagination
    enableColumnResizing
    enableColumnActions={false}
    layoutMode="grid-no-grow"
    initialState={{ pagination: { pageIndex: 0, pageSize: 10 } }}
    muiTablePaperProps={{ elevation: 0, sx: { backgroundColor: "#ffffff", borderRadius: "12px", overflow: "hidden", boxShadow: "none" } }}
    muiTableHeadCellProps={{ sx: { backgroundColor: "#6A0DAD", color: "#ffffff", fontWeight: 700, fontSize: "14px", whiteSpace: "nowrap" } }}
    muiTableBodyRowProps={({ row }) => ({ sx: { backgroundColor: row.index % 2 === 0 ? "#ffffff" : "#f8f9fa", "&:hover": { backgroundColor: "#EEDBFF" } } })}
    muiBottomToolbarProps={{ sx: { backgroundColor: "#ffffff", borderTop: "1px solid #EEDBFF" } }}
  />
        </section>
        <aside className="vendor-side">
          {selectedVendor ? (
            <div className="vendor-details-card">
              <div className="card-title">Vendor Details</div>
              <div className="detail-row"><span>Name</span><strong>{selectedVendor.vendorName || "-"}</strong></div>
              <div className="detail-row"><span>Address 1</span><strong>{selectedVendor.address1 || "-"}</strong></div>
              <div className="detail-row"><span>Address 2</span><strong>{selectedVendor.address2 || "-"}</strong></div>
              <div className="detail-row"><span>Address 3</span><strong>{selectedVendor.address3 || "-"}</strong></div>
              <div className="detail-row"><span>GST Number</span><strong>{selectedVendor.gstNumber || "-"}</strong></div>
              <div className="detail-row"><span>Contact No 1</span><strong>{selectedVendor.contactNo1 || "-"}</strong></div>
              <div className="detail-row"><span>Contact No 2</span><strong>{selectedVendor.contactNo2 || "-"}</strong></div>
            </div>
          ) : (
            <div className="vendor-details-card vendor-empty-card">
              <div className="card-title">Vendor Details</div>
              <p>Select the info icon in the vendor list to see vendor details here.</p>
            </div>
          )}
          <div className="goods-type-card">
            <div className="card-title">Add Goods Type</div>
            {!selectedVendor && <p className="vendor-helper">First select a vendor using the info icon, then add goods types here.</p>}
            <div className="form-group">
              <label htmlFor="vendor-goods-type">Select Goods Type</label>
              <Select inputId="vendor-goods-type" isMulti options={goodsOptions} value={selectedGoodsTypes}
                onChange={setSelectedGoodsTypes} placeholder="Select Goods Type..."
                classNamePrefix="react-select" menuPortalTarget={document.body} />
            </div>
            <div className="form-group">
              <label htmlFor="vendor-goods-comments">Comments</label>
              <textarea id="vendor-goods-comments" className="comment-box" value={comments}
                onChange={(e) => setComments(e.target.value)} placeholder="Enter comments" rows={3} />
            </div>
            <button type="button" className="add-btn vendor-add-btn" onClick={handleAddGroupType}
              disabled={!selectedVendor || selectedGoodsTypes.length === 0}>Add Goods Type</button>
            {groupTypes.length > 0 && (
              <ul className="goods-list">
                {groupTypes.map((g, index) => <li key={index}>{g.displayText}</li>)}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default VendorGrid;