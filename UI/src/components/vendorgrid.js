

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
      <h2>Vendor List</h2>
      <table>
        <tr>
          <td valign="top" width="50%">
  <MaterialReactTable
    columns={columns}
    data={vendors}

    
    enableGlobalFilter
    enableSorting
    enablePagination
    enableColumnResizing
enableColumnActions={false}
    layoutMode="grid-no-grow"

    initialState={{
        showGlobalFilter: true,
        pagination: {
            pageIndex: 0,
            pageSize: 10
        }
    }}

    muiTablePaperProps={{
        elevation: 4,
        sx: {
            backgroundColor: "#f8f5ff",
            borderRadius: "16px",
            overflow: "hidden",
        }
    }}

    muiTableHeadCellProps={{
        sx: {
            backgroundColor: "#ede7ff",
            color: "#5b21b6",
            fontWeight: 700,
            fontSize: "14px",
            borderBottom: "2px solid #d8b4fe",
        }
    }}

    muiTableBodyRowProps={({ row }) => ({
        sx: {
            backgroundColor:
                row.index % 2 === 0
                    ? "#ffffff"
                    : "#faf7ff",

            "&:hover": {
                backgroundColor: "#f1ebff",
            }
        }
    })}

    muiTopToolbarProps={{
        sx: {
            backgroundColor: "#f6f0ff",
        }
    }}

    muiBottomToolbarProps={{
        sx: {
            backgroundColor: "#f6f0ff",
        }
    }}

    muiSearchTextFieldProps={{
        placeholder: "Search Vendors...",
        sx: {
            backgroundColor: "#ffffff",
            borderRadius: "10px",
        }
    }}
/>
          </td>

          <td valign="top">
            
<div className="row mt-3">

    <div className="col-md-6">

        {selectedVendor && (
            <div className="vendor-details-card">

                <div className="card-title">
                    Vendor Details
                </div>

                <div className="detail-row">
                    <span>Name</span>
                    <strong>{selectedVendor.vendorName}</strong>
                </div>

                <div className="detail-row">
                    <span>Address 1</span>
                    <strong>{selectedVendor.address1}</strong>
                </div>

                <div className="detail-row">
                    <span>Address 2</span>
                    <strong>{selectedVendor.address2}</strong>
                </div>

                <div className="detail-row">
                    <span>Address 3</span>
                    <strong>{selectedVendor.address3}</strong>
                </div>

                <div className="detail-row">
                    <span>GST Number</span>
                    <strong>{selectedVendor.gstNumber}</strong>
                </div>

                <div className="detail-row">
                    <span>Contact No 1</span>
                    <strong>{selectedVendor.contactNo1}</strong>
                </div>

                <div className="detail-row">
                    <span>Contact No 2</span>
                    <strong>{selectedVendor.contactNo2}</strong>
                </div>

                
            </div>
        )}

    </div>

    <div className="col-md-6">

        <div className="goods-type-card">

            <div className="card-title">
                Goods Type
            </div>

            <Select
                isMulti
                options={goodsOptions}
                value={selectedGoodsTypes}
                onChange={setSelectedGoodsTypes}
                placeholder="Select Goods Type..."
            />

            <textarea
                className="comment-box"
                value={comments}
                onChange={(e) =>
                    setComments(e.target.value)
                }
                placeholder="Enter comments"
            />

            <button
                className="add-btn"
                onClick={handleAddGroupType}
            >
                Add Goods Type
            </button>

            <ul className="goods-list">
                {groupTypes.map((g, index) => (
                    <li key={index}>
                        {g.displayText}
                    </li>
                ))}
            </ul>

        </div>

    </div>

</div>


          </td>
        </tr>
      </table>
    </div>
  );
}

export default VendorGrid;