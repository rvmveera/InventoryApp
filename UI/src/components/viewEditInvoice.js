import React, { useEffect, useMemo, useState } from "react";
import { MaterialReactTable } from "material-react-table";
import { Box, IconButton, Tooltip } from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import EditIcon from "@mui/icons-material/Edit";
import "../css/viewEditInvoice.css";
import Invoice from "./invoice";

const API_BASE_URL = process.env.REACT_APP_API_URL;

const ViewEditInvoice = () => {
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(false);
const [showInvoice, setShowInvoice] = useState(false);
const [selectedInvoice, setSelectedInvoice] = useState(null);

    useEffect(() => {
        getInvoices();
    }, []);

    const getInvoices = async () => {
        try {
            setLoading(true);

            const response = await fetch(`${API_BASE_URL}/Sales/GetAllInvoices`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    }
                }
            );

            if (!response.ok) {
                throw new Error("Failed to load invoices");
            }

            const data = await response.json();

            setInvoices(data);
        }
        catch (error) {
            console.error("Error loading invoices:", error);
        }
        finally {
            setLoading(false);
        }
    };

    const handlePrint = async (invNo) => {
        console.log("Print Invoice :", invNo);
const gstFlag = invNo?.toUpperCase().includes("G") ? 1 : 0;

        const reportResponse = await fetch(`${API_BASE_URL}/Sales/GetInvoiceReport`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoiceNumber: invNo, gstFlag : gstFlag })
    });

    if (!reportResponse.ok) {
      throw new Error(`Report Error: ${reportResponse.status}`);
    }

    // If API returns a PDF blob
    const blob = await reportResponse.blob();
    const url = window.URL.createObjectURL(blob);
    window.open(url, "_blank"); // opens the PDF in a new tab
    };

    const handleEdit = (invoiceNumber) => {
        setSelectedInvoice(invoiceNumber);
        setShowInvoice(true);
    };

    

    const columns = useMemo(
        () => [
            {
                accessorKey: "invoiceNumber",
                header: "Invoice No",
                
                Cell: ({ cell }) => (
                    <span                        
                        onClick={() =>
                            handleEdit(cell.getValue())
                        }
                    >
                        {cell.getValue()}
                    </span>
                )
            },
            {
                accessorKey: "buyerName",
                header: "Customer Name",
                size: 300
            },
            {
                accessorKey: "invoiceDate",
                header: "Invoice Date",
                
                Cell: ({ cell }) =>
                    new Date(cell.getValue())
                        .toLocaleDateString("en-GB")
            },
            {
                accessorKey: "invoiceTotal",
                header: "Amount",
                
                Cell: ({ cell }) => (
                    <span className="amount-cell">
                        ₹ {Number(cell.getValue()).toLocaleString()}
                    </span>
                )
            },
            {
                id: "actions",
                header: "Actions",
                
                enableColumnFilter: false,
                enableSorting: false,
                Cell: ({ row }) => (
                    <Box
                        sx={{
                            display: "flex",
                            gap: "8px"
                        }}
                    >
                        <Tooltip title="Print Invoice">
                            <IconButton
                                color="primary"
                                size="small"
                                onClick={() =>
                                    handlePrint(
                                        row.original.invoiceNumber
                                    )
                                }
                            >
                                <PrintIcon />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Edit Invoice">
                            <IconButton
                                color="secondary"
                                size="small"
                                onClick={() =>
                                    handleEdit(
                                        row.original.invoiceNumber
                                    )
                                }
                            >
                                <EditIcon />
                            </IconButton>
                        </Tooltip>
                    </Box>
                )
            }
        ],
        []
    );
    if (showInvoice) {
        return (
            <Invoice
                invoiceNumber={selectedInvoice}
            />
        );
    }

    return (
        <div className="invoice-page">
            <div className="dashboard-header">
                <h3>Invoice Dashboard</h3>
                <p>Today's & Weekly Invoices</p>
            </div>

            <MaterialReactTable
                columns={columns}
                data={invoices}
                state={{ isLoading: loading }}                
                enableGlobalFilter
                enableSorting
                enablePagination
                enableDensityToggle
                enableColumnActions={false}
                enableColumnOrdering
                enableColumnResizing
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
        width: "100%",
        maxWidth: "100%",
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
        placeholder: "Search Invoices...",
        sx: {
            backgroundColor: "#ffffff",
            borderRadius: "10px",
        }
    }}
/>
        </div>
    );
};

export default ViewEditInvoice;