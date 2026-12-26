import React, { useEffect, useState } from "react";
import "../css/showProduct.css";
import noImage from "../images/noImage.jpg";

const API_BASE_URL = process.env.REACT_APP_API_URL;

const ShowProduct = ({ onClose, cart, setCart }) => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState(["All"]);
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await fetch(
                    `${API_BASE_URL}/Inventory/GetAvailableStock`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({})
                    }
                );

                if (!response.ok) {
                    throw new Error("Unable to fetch products");
                }

                const data = await response.json();

                setProducts(data);

                const uniqueCategories = [
                    ...new Set(
                        data.map(p => (p.goodsType || "").trim())
                            .filter(Boolean)
                    )
                ];

                setCategories(["All", ...uniqueCategories]);
            } catch (err) {
                console.error("Error fetching products:", err);
                setError("Unable to load products.");
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    const getProductImage = (productImage) => {
        if (!productImage) return noImage;

        return `data:image/jpeg;base64,${productImage}`;
    };

    const getSellingPrice = (product) => {
        return Number(product.sellingPrice ?? product.mrp);
    };

    const addToCart = (product) => {
        setCart(prevCart => {
            const existingProduct = prevCart.find(
                item => item.inventoryId === product.inventoryId
            );

            if (existingProduct) {
                return prevCart.map(item =>
                    item.inventoryId === product.inventoryId
                        ? {
                            ...item,
                            quantity: item.quantity + 1
                        }
                        : item
                );
            }

            return [
                ...prevCart,
                {
                    ...product,
                    sellingPrice: getSellingPrice(product),
                    quantity: 1
                }
            ];
        });
    };

    const filteredProducts =
        selectedCategory === "All"
            ? products
            : products.filter(
                p => (p.goodsType || "").trim() === selectedCategory
            );

    const cartCount = (cart || []).reduce(
        (total, item) => total + item.quantity,
        0
    );

    return (
        <div className="show-product-page">

            <div className="show-product-header">
                <div>
                    <h2>Explore Our Furniture Collection</h2>
                    <p>Quality Furniture at Affordable Prices</p>
                </div>

                <div className="show-product-header-actions">
                    <span className="show-product-cart-count">
                        🛒 {cartCount} Items
                    </span>

                    <button
                        type="button"
                        className="show-product-back-btn"
                        onClick={onClose}
                    >
                        ← Back to Home
                    </button>
                </div>
            </div>

            <div className="show-product-filter">
                <label htmlFor="productCategory">
                    Category:
                </label>

                <select
                    id="productCategory"
                    value={selectedCategory}
                    onChange={e => setSelectedCategory(e.target.value)}
                >
                    {categories.map(cat => (
                        <option key={cat} value={cat}>
                            {cat}
                        </option>
                    ))}
                </select>
            </div>

            {loading && (
                <p className="show-product-message">
                    Loading products...
                </p>
            )}

            {error && (
                <p className="show-product-message">
                    {error}
                </p>
            )}

            {!loading && !error && (
                <div className="show-product-grid">
                    {filteredProducts.length === 0 ? (
                        <p>No products available.</p>
                    ) : (
                        filteredProducts.map(item => {
                            const mrp = Number(item.mrp);
                            const sellingPrice = getSellingPrice(item);

                            const hasDiscount =
                                item.sellingPrice != null &&
                                mrp !== sellingPrice;

                            return (
                                <div
                                    className="show-product-card"
                                    key={item.inventoryId}
                                >
                                    <div className="show-product-image-box">
                                        <img
                                            src={getProductImage(
                                                item.productImage
                                            )}
                                            alt={item.goods_ServiceDesc}
                                            onError={e => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = noImage;
                                            }}
                                        />
                                    </div>

                                    <div className="show-product-details">
                                        <span className="show-product-category">
                                            {item.goodsType}
                                        </span>

                                        <h3>{item.goods_ServiceDesc}</h3>

                                        <div className="show-product-prices">
                                            {hasDiscount ? (
                                                <>
                                                    <span className="show-product-mrp">
                                                        ₹{mrp.toLocaleString("en-IN")}
                                                    </span>

                                                    <span className="show-product-selling-price">
                                                        ₹{sellingPrice.toLocaleString("en-IN")}
                                                    </span>
                                                </>
                                            ) : (
                                                <span className="show-product-selling-price">
                                                    ₹{sellingPrice.toLocaleString("en-IN")}
                                                </span>
                                            )}
                                        </div>

                                        <button
                                            type="button"
                                            className="show-product-add-cart-btn"
                                            onClick={() => addToCart(item)}
                                        >
                                            🛒 Add to Cart
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
};

export default ShowProduct;