
import React, { useState, useEffect } from "react";
import Select from "react-select";
import "../css/invoice.css";

function Invoice({ invoiceNumber: editInvoiceNumber, onBack }) {

  const emptyDetailRow = {
    product: "",
    hsnNumber: "",
    quantity: "",
    unit: "",
    MRP: "",
    gst: "",
    amount: "",
    availableQty: "",
    taxAmount: ""
  };

  const [invoiceFor, setinvoiceFor] = useState("");
  const [buyerAddress, setbuyerAddress] = useState("");
  const [invoiceNumber, setinvoiceNumber] = useState("");
  const [date, setDate] = useState("");

  const [details, setDetails] = useState([
    { ...emptyDetailRow }
  ]);

  const [productOptions, setProductOptions] = useState([]);
  const [loadingInvoice, setLoadingInvoice] = useState(false);

  const API_BASE_URL = process.env.REACT_APP_API_URL;

  // EDIT LOGIC
  const isEditMode = Boolean(editInvoiceNumber);

  // Fetch product options
  useEffect(() => {
    fetch(`${API_BASE_URL}/Inventory/GetAvailableStock`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({})
    })
      .then(res => res.json())
      .then(data => {
        const mappedOptions = data.map(item => ({
          value: item.inventoryId,
          label: item.goods_ServiceDesc,
          gstPercent: item.gstPercent,
          availableQty: item.availableQty,
          hsnNumber: item.hsnSac,
          MRP: item.mrp
        }));

        setProductOptions(mappedOptions);
      })
      .catch(err => console.error("Error fetching products:", err));
  }, []);

  // EDIT LOGIC: Fetch existing invoice
  useEffect(() => {

    if (!editInvoiceNumber) return;

    const fetchInvoice = async () => {
      try {
        setLoadingInvoice(true);

        const response = await fetch(
          `${API_BASE_URL}/Sales/GetInvoiceByNumber`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              invoiceNumber: editInvoiceNumber
            })
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch invoice");
        }

        const data = await response.json();

        // Populate invoice header
        setinvoiceFor(data.buyerName || "");
        setbuyerAddress(data.buyerAddress || "");
        setinvoiceNumber(data.invoiceNumber || "");

        setDate(
          data.invoiceDate
            ? new Date(data.invoiceDate).toISOString().split("T")[0]
            : ""
        );

        // Populate invoice details
        const mappedDetails = (data.details || []).map(item => {

          const selectedProduct = productOptions.find(
            p => p.value === item.inventoryId
          );

          return {
            product: selectedProduct || {
              value: item.inventoryId,
              label: item.goods_ServiceDesc || item.productName || "",
              gstPercent: item.gst,
              availableQty: item.availableQty || 0,
              hsnNumber: item.hsnNumber,
              MRP: item.pricePerUnit
            },

            hsnNumber: item.hsnNumber || "",
            quantity: item.quantity || "",
            unit: item.unit || "",
            MRP: item.pricePerUnit || "",
            gst: item.gst || "",
            amount: item.netAmount || "",
            availableQty: selectedProduct?.availableQty || item.availableQty || "",
            taxAmount: item.taxAmount || ""
          };
        });

        setDetails(
          mappedDetails.length > 0
            ? mappedDetails
            : [{ ...emptyDetailRow }]
        );

      } catch (error) {
        console.error("Error fetching invoice:", error);
        alert("Unable to load invoice details.");
      } finally {
        setLoadingInvoice(false);
      }
    };

    fetchInvoice();

  }, [editInvoiceNumber, productOptions]);

  // Handle row changes
  const handleDetailChange = (index, field, value) => {

    const newDetails = [...details];
    newDetails[index] = { ...newDetails[index] };

    newDetails[index][field] = value;

    if (field === "product" && value) {
      newDetails[index].gst = value.gstPercent;
      newDetails[index].availableQty = value.availableQty;
      newDetails[index].hsnNumber = value.hsnNumber;
      newDetails[index].MRP = value.MRP;
    }

    const qty = parseFloat(newDetails[index].quantity) || 0;
    const price = parseFloat(newDetails[index].MRP) || 0;
    const gstPercent = parseFloat(newDetails[index].gst) || 0;

    if (qty > 0 && price > 0) {

      const netAmount = qty * price;
      const baseRate = netAmount / (1 + (gstPercent / 100));
      const gstAmount = netAmount - baseRate;

      newDetails[index].taxAmount = gstAmount;
      newDetails[index].amount = netAmount.toFixed(2);

    } else {
      newDetails[index].amount = "";
      newDetails[index].taxAmount = "";
    }

    setDetails(newDetails);
  };

  const addRow = () => {
    setDetails([
      ...details,
      { ...emptyDetailRow }
    ]);
  };

  const removeRow = (index) => {
    const newDetails = details.filter((_, i) => i !== index);

    setDetails(
      newDetails.length > 0
        ? newDetails
        : [{ ...emptyDetailRow }]
    );
  };

  // Build common payload for CREATE and EDIT
  const buildInvoicePayload = () => {

    return {
      buyerName: invoiceFor,
      buyerAddress,
      invoiceNumber,
      invoiceDate: new Date(date).toISOString(),
      consigneeId: 1,

      invoiceTotal: details.reduce(
        (sum, d) => sum + (parseFloat(d.amount) || 0),
        0
      ),

      status: "A",

      details: details.map(d => ({
        inventoryId: d.product?.value || 0,
        hsnNumber: d.hsnNumber,
        quantity: parseFloat(d.quantity) || 0,
        unit: d.unit,
        pricePerUnit: parseFloat(d.MRP) || 0,
        gst: parseFloat(d.gst) || 0,
        discount: 0,
        netAmount: parseFloat(d.amount) || 0,
        taxAmount: parseFloat(d.taxAmount) || 0
      }))
    };
  };

  // CREATE / UPDATE
  const handleSubmit = async () => {

    if (!date) {
      alert("Please select invoice date.");
      return;
    }

    const payload = buildInvoicePayload();

    const gstFlag = payload.details.some(
      d => (parseFloat(d.gst) || 0) > 0
    ) ? 1 : 0;

    try {

      // EDIT LOGIC: Separate API for updating
      const apiUrl = isEditMode
        ? `${API_BASE_URL}/Sales/UpdateInvoice`
        : `${API_BASE_URL}/Sales/CreateInvoice`;

      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`Error: ${response.status}`);
      }

      const result = await response.json();

      const invNo = isEditMode
        ? invoiceNumber
        : result.invoiceNumber;

      alert(
        isEditMode
          ? "Invoice updated successfully!"
          : `Invoice created successfully, Invoice Number: ${invNo}`
      );

      // Generate report
      const reportResponse = await fetch(
        `${API_BASE_URL}/Sales/GetInvoiceReport`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            invoiceNumber: invNo,
            gstFlag
          })
        }
      );

      if (!reportResponse.ok) {
        throw new Error("Report generation failed");
      }

      if (!isEditMode) {
        setinvoiceFor("");
        setbuyerAddress("");
        setDate("");
        setDetails([{ ...emptyDetailRow }]);
      }

      const blob = await reportResponse.blob();
      const url = window.URL.createObjectURL(blob);

      window.open(url, "_blank");

      // Return to invoice dashboard after edit
      if (isEditMode && onBack) {
        onBack();
      }

    } catch (error) {
      console.error("Failed:", error);
      alert("Failed to save invoice or generate report.");
    }
  };

  if (loadingInvoice) {
    return <div className="invoice-container">Loading invoice details...</div>;
  }

  return (
    <div className="invoice-container">

      <div className="invoice-page-head">
        <h2>{isEditMode ? "Edit Invoice" : "Create Invoice"}</h2>
      </div>
      <section className="invoice-top-card" aria-label="Invoice details">
        <div className="invoice-top-grid">
          <div className="form-group">
            <label htmlFor="invoice-buyer">Buyer</label>
            <input id="invoice-buyer" type="text" value={invoiceFor} placeholder="Enter buyer name"
              autoComplete="off" onChange={(e) => setinvoiceFor(e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="invoice-number">Invoice Number</label>
            <input id="invoice-number" type="text" value={invoiceNumber} placeholder="Auto generated" disabled readOnly />
          </div>
          <div className="form-group">
            <label htmlFor="invoice-date">Invoice Date</label>
            <input id="invoice-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="form-group invoice-address-group">
            <label htmlFor="invoice-buyer-address">Buyer Address</label>
            <textarea id="invoice-buyer-address" name="buyerAddress" value={buyerAddress} rows={2}
              placeholder="Enter buyer address" onChange={(e) => setbuyerAddress(e.target.value)} />
          </div>
        </div>
      </section>

      <h3 className="invoice-details-title">Details</h3>

      <div className="table-scroll">
      <table className="details-grid">
        <thead>
          <tr>
            <th>S.No</th>
            <th>Product</th>
            <th>HSN Number</th>
            <th>Available Qty</th>
            <th>Required Qty</th>
            <th>Unit</th>
            <th>MRP [Per Unit]</th>
            <th>GST %</th>
            <th>Amount</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {details.map((row, index) => (
            <tr key={index}>

              <td>{index + 1}</td>

              <td>
                <Select
                  options={productOptions}
                  value={row.product}
                  onChange={(selected) =>
                    handleDetailChange(index, "product", selected)
                  }
                  placeholder="Select or type product..."
                  isClearable
                  classNamePrefix="react-select"
                  menuPortalTarget={document.body}
                />
              </td>

              <td>
                <input
                  type="text"
                  value={row.hsnNumber}
                  onChange={(e) =>
                    handleDetailChange(index, "hsnNumber", e.target.value)
                  }
                />
              </td>

              <td>
                <span className="available-qty-label">
                  {row.availableQty}
                </span>
              </td>

              <td>
                <input
                  type="number"
                  value={row.quantity}
                  onChange={(e) =>
                    handleDetailChange(index, "quantity", e.target.value)
                  }
                />
              </td>

              <td>
                <input
                  type="text"
                  value={row.unit}
                  onChange={(e) =>
                    handleDetailChange(index, "unit", e.target.value)
                  }
                />
              </td>

              <td>
                <input
                  type="number"
                  value={row.MRP}
                  onChange={(e) =>
                    handleDetailChange(index, "MRP", e.target.value)
                  }
                />
              </td>

              <td>
                <input
                  type="number"
                  value={row.gst}
                  onChange={(e) =>
                    handleDetailChange(index, "gst", e.target.value)
                  }
                />
              </td>

              <td>
                <input
                  type="text"
                  value={row.amount}
                  readOnly
                />
              </td>

              <td>
                <button
                  className="remove-btn"
                  onClick={() => removeRow(index)}
                >
                  Remove
                </button>
              </td>

            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <button className="add-btn" onClick={addRow}>
        + Add Row
      </button>

      <div className="submit-container">

        {isEditMode && (
          <button
            type="button"
            className="remove-btn"
            onClick={onBack}
          >
            Cancel
          </button>
        )}

        <button className="submit-btn" onClick={handleSubmit}>
          {isEditMode ? "Update Invoice" : "Submit Invoice"}
        </button>

      </div>

    </div>
  );
}

export default Invoice;
