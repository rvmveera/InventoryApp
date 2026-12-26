import React, { useEffect, useState } from "react";
import "../css/viewInventory.css"; // optional CSS file
import noImage from "../images/noImage.jpg";
import AddProductInfo from "./addProductInfo";


const ViewInventory = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
const API_BASE_URL = process.env.REACT_APP_API_URL;
const [showProductPopup, setShowProductPopup] = useState(false);
const [selectedProductId, setSelectedProductId] = useState(null);

const fetchInventory = () => {
    fetch(`${API_BASE_URL}/Inventory/GetAvailableStock`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({})
    })
    .then(response => {
        if (!response.ok) {
            throw new Error("Network response was not ok");
        }
        return response.json();
    })
    .then(data => {
        setProducts(data);

        // Extract unique categories and prepend "All"
        const uniqueCategories = [
            ...new Set(data.map(p => p.goodsType.trim()))
        ];

        setCategories(["All", ...uniqueCategories]);
    })
    .catch(error => console.error("Error fetching stock:", error));
};

useEffect(() => {
    fetchInventory();
}, []);


  const handleProductInfo = (id) => {
  setSelectedProductId(id);
  setShowProductPopup(true);
};



  // Filter products based on selected category
  const filteredProducts =
    selectedCategory === "All"
      ? products
      : products.filter(
          p => p.goodsType.trim() === selectedCategory.trim()
        );

         // Convert Base64 image to displayable image
  const getProductImage = (productImage) => {
    if (!productImage) {
      return noImage;
    }

    return `data:image/jpeg;base64,${productImage}`;
  };

  return (
    <div>
<h2>Product Inventory</h2>

      {/* Dropdown on top */}
      <select
        value={selectedCategory}
        onChange={e => setSelectedCategory(e.target.value)}
        className="category-dropdown"
      >
        {categories.map((cat, idx) => (
          <option key={idx} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      {/* Product grid */}
      <div className="grid-container">
        {filteredProducts.map((item, index) => (
          <div key={index} className="tile">
           <img
              src={getProductImage(item.productImage)}
              className="tile-image"
              alt={item.goods_ServiceDesc}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = noImage;
              }}
            />
            <div className="tile-details">
              <h3>Category: {item.goodsType}</h3>
              <p>Product: {item.goods_ServiceDesc}</p>
              <p>Count : {item.availableQty}</p>
            <div>
  <span
  style={{
    textDecoration:
      item.sellingPrice != null &&
      Number(item.mrp) !== Number(item.sellingPrice)
        ? "line-through"
        : "none",
    color: "#888"
  }}
>
  ₹{item.mrp}
</span>

{item.sellingPrice != null &&
  Number(item.mrp) !== Number(item.sellingPrice) && (
    <span
      style={{
        color: "green",
        fontWeight: "bold",
        marginLeft: "10px"
      }}
    >
      ₹{item.sellingPrice}
    </span>
)}
</div>
             <button className="product-info-btn"
  type="button"
  onClick={() => handleProductInfo(item.inventoryId)}
>
  Add/ View Product Info
</button>
            </div>
          </div>
        ))}
      </div>

       {/* ADD PRODUCT INFO POPUP HERE */}
      <AddProductInfo
        isOpen={showProductPopup}
        productId={selectedProductId}
        API_BASE_URL={API_BASE_URL}
        onClose={() => {
          setShowProductPopup(false);
          fetchInventory();
        }}
      />
    </div>
  );
};

export default ViewInventory;
