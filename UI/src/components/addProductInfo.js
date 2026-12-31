import React, { useState, useEffect, useRef } from "react";
import "../css/addProductInfo.css";

const AddProductInfo = ({
  isOpen,
  onClose,
  productId,
  API_BASE_URL,
}) => {
  const [productName, setProductName] = useState("");
  const [mrp, setMRP] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [comments, setComments] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [loadError, setLoadError] = useState("");

  const fileInputRef = useRef(null);

  // Load product details when popup opens
  useEffect(() => {
    if (!isOpen || productId == null) return;

    const controller = new AbortController();

    const loadProduct = async () => {
      setProductName("");
      setMRP("");
      setSellingPrice("");
      setComments("");
      setImage(null);
      setPreview("");
      setLoadError("");
      setFetching(true);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/Inventory/GetProductInfo/${productId}`,
          {
            method: "GET",
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            `Unable to fetch product information (${response.status})`
          );
        }

        const data = await response.json();

        if (controller.signal.aborted) return;

        setProductName(data.productName ?? "");
        setMRP(data.mrp ?? "");
        setSellingPrice(data.sellingPrice ?? "");
        setComments(data.comments ?? "");

        if (data.productImage) {
          setPreview(
            `data:image/jpeg;base64,${data.productImage}`
          );
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Error fetching product:", error);
          setLoadError("Unable to load product information");
        }
      } finally {
        if (!controller.signal.aborted) {
          setFetching(false);
        }
      }
    };

    loadProduct();

    return () => controller.abort();
  }, [isOpen, productId, API_BASE_URL]);

  // Handle image upload
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      alert("Please select a JPG or PNG image");
      e.target.value = "";
      return;
    }

    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      alert("Image size must be between 1 byte and 5 MB");
      e.target.value = "";
      return;
    }

    setImage(file);

    const reader = new FileReader();

    reader.onloadend = () => {
      setPreview(reader.result);
    };

    reader.readAsDataURL(file);
  };

  // Save updated product details
  const handleSave = async () => {
    if (productId == null) {
      alert("Invalid Product ID");
      return;
    }

    if (loading || fetching || loadError) return;

    const isValidPrice = (value) =>
      value === "" ||
      (
        Number.isFinite(Number(value)) &&
        Number(value) >= 0
      );

    if (!isValidPrice(mrp)) {
      alert("Please enter a valid MRP");
      return;
    }

    if (!isValidPrice(sellingPrice)) {
      alert("Please enter a valid Selling Price");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();

      formData.append("Id", String(productId));
      formData.append("Comments", comments);

      if (mrp !== "") {
        formData.append("MRP", String(mrp));
      }

      if (sellingPrice !== "") {
        formData.append(
          "SellingPrice",
          String(sellingPrice)
        );
      }

      // Send image only if a new one is selected
      if (image) {
        formData.append("ProductImage", image);
      }

      const response = await fetch(
        `${API_BASE_URL}/Inventory/UpdateProductInfo`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
          errorText || "Failed to update product information"
        );
      }

      alert("Product information updated successfully");
      onClose();

    } catch (error) {
      console.error("Error updating product:", error);
      alert(error.message || "Error updating product information");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="product-popup-overlay">
      <div
        className="product-popup"
        role="dialog"
        aria-modal="true"
        aria-label="Product Information"
      >
        {/* Header */}
        <div className="product-popup-header">
          <h3>
            {productName || "Product Information"}
          </h3>

          <button
            type="button"
            className="product-popup-close"
            onClick={onClose}
            aria-label="Close"
            disabled={loading}
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="product-popup-body">
          {fetching ? (
            <p>Loading product information...</p>
          ) : loadError ? (
            <p role="alert">{loadError}</p>
          ) : (
            <>
              {/* Product ID */}
              <label htmlFor="product-id">
                Product ID
              </label>

              <input
                id="product-id"
                type="text"
                value={productId ?? ""}
                readOnly
              />

              {/* Product Image */}
              <label htmlFor="product-image">
                Product Image
              </label>

              <div className="product-image-preview">
                {preview ? (
                  <img
                    src={preview}
                    alt={productName || "Product preview"}
                  />
                ) : (
                  <span>No Image Available</span>
                )}
              </div>

              <input
                id="product-image"
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleImageChange}
                disabled={loading}
              />

              {/* MRP */}
              <label htmlFor="product-mrp">
                MRP (₹)
              </label>

              <input
                id="product-mrp"
                type="number"
                value={mrp}
                onChange={(e) =>
                  setMRP(e.target.value)
                }
                min="0"
                step="0.01"
                placeholder="Enter MRP"
                disabled={loading}
              />

              {/* Selling Price */}
              <label htmlFor="product-selling-price">
                Selling Price (₹)
              </label>

              <input
                id="product-selling-price"
                type="number"
                value={sellingPrice}
                onChange={(e) =>
                  setSellingPrice(e.target.value)
                }
                min="0"
                step="0.01"
                placeholder="Enter Selling Price"
                disabled={loading}
              />

              {/* Product Description */}
              <label htmlFor="product-description">
                Product Description
              </label>

              <textarea
                id="product-description"
                rows="3"
                value={comments}
                onChange={(e) =>
                  setComments(e.target.value)
                }
                placeholder="Enter product description..."
                disabled={loading}
              />
            </>
          )}
        </div>

        {/* Footer */}
        <div className="product-popup-footer">
          <button
            type="button"
            className="product-btn-cancel"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>

          <button
            type="button"
            className="product-btn-save"
            onClick={handleSave}
            disabled={
              loading ||
              fetching ||
              !!loadError
            }
          >
            {loading ? "Updating..." : "Save / Update"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddProductInfo;