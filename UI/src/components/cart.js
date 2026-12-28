import React, { useState } from "react";
import { inr, whatsappLink, enquiryText } from "./shop";
import "../css/cart.css";

export default function Cart({
    navigate,
    items = [],
    setItems,
    onClose
}) {

    // ==========================================
    // CUSTOMER DETAILS
    // ==========================================

    const [customerName, setcustomerName] = useState("");
    const [customerPhone, setcustomerPhone] = useState("");
    const [error, setError] = useState("");
const API_BASE_URL = process.env.REACT_APP_API_URL;
    // ==========================================
    // NORMALIZE CART ITEMS
    // ==========================================

    const cartItems = Array.isArray(items)
        ? items.map((item) => ({
            ...item,

            id: item.id ?? item.inventoryId,

            name:
                item.name ??
                item.productName ??
                item.goods_ServiceDesc ??
                item.goods_serviceDesc ??
                "Product",

            price: Number(
                item.price ??
                item.sellingPrice ??
                0
            ),

            qty: Number(
                item.qty ??
                item.quantity ??
                1
            ),

           imageUrl:
    item.imageUrl ||
    (item.productImage
        ? `data:image/jpeg;base64,${item.productImage}`
        : "")
        }))
        : [];

    // ==========================================
    // CART TOTAL
    // ==========================================

    const total = cartItems.reduce(
        (sum, item) =>
            sum + item.price * item.qty,
        0
    );

    const totalQuantity = cartItems.reduce(
        (sum, item) => sum + item.qty,
        0
    );

    // ==========================================
    // UPDATE QUANTITY
    // ==========================================

    const setQty = (id, qty) => {

        if (qty < 1 || typeof setItems !== "function") {
            return;
        }

        setItems((prev) =>
            prev.map((item) => {

                const itemId =
                    item.id ?? item.inventoryId;

                if (itemId !== id) {
                    return item;
                }

                if ("quantity" in item && !("qty" in item)) {
                    return {
                        ...item,
                        quantity: qty
                    };
                }

                return {
                    ...item,
                    qty: qty
                };
            })
        );
    };

    // ==========================================
    // REMOVE PRODUCT
    // ==========================================

    const remove = (id) => {

        if (typeof setItems !== "function") {
            return;
        }

        setItems((prev) =>
            prev.filter(
                (item) =>
                    (item.id ?? item.inventoryId) !== id
            )
        );
    };

    // ==========================================
    // CLEAR CART
    // ==========================================

    const clear = () => {

        if (typeof setItems !== "function") {
            return;
        }

        setItems([]);
    };

    // ==========================================
    // CONTINUE SHOPPING
    // ==========================================

    const continueShopping = () => {

        if (typeof navigate === "function") {
            navigate("#/shop");
        } else if (typeof onClose === "function") {
            onClose();
        }
    };

    // ==========================================
    // WHATSAPP ENQUIRY
    // ==========================================


    const saveWAEnquiry = async () => {
    try {
        const payload = {
            name: customerName.trim(),
            phone: customerPhone.trim(),
            items: cartItems.map(item => ({
                inventoryId: Number(item.inventoryId),
                count: Number(item.quantity),
                price: Number(item.price)
            }))
        };

        const response = await fetch(
            `${API_BASE_URL}/Users/SaveWAEnquiry`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }
        );

        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(
                result.message || "Failed to save enquiry"
            );
        }

        return result;
    }
    catch (error) {
        console.error("Error saving WhatsApp enquiry:", error);
        alert(error.message);
        return null;
    }
};

    const send = () => {

        setError("");

        if (cartItems.length === 0) {
            setError("Your cart is empty.");
            return;
        }

        try {
            
            // Call api to store the enquiries
            saveWAEnquiry();

            const message = enquiryText(
                cartItems,
                customerName.trim()
            );

            const url = whatsappLink(message);

            window.open(
                url,
                "_blank",
                "noopener,noreferrer"
            );

        } catch (err) {

            console.error(
                "WhatsApp enquiry error:",
                err
            );

            setError(
                "Unable to open WhatsApp. Please try again."
            );
        }
    };

    // ==========================================
    // EMPTY CART
    // ==========================================

    if (cartItems.length === 0) {

        return (
            <main className="ve-cart-page">

                <div className="ve-cart-container">

                    <div className="ve-cart-empty">

                        <div className="ve-cart-empty-icon">
                            🛒
                        </div>

                        <h1>
                            Your Enquiry Basket is Empty
                        </h1>

                        <p>
                            Discover beautiful furniture for
                            your home and office. Add your
                            favourite products to request
                            a quotation.
                        </p>

                        <button
                            type="button"
                            className="ve-cart-btn ve-cart-btn-primary"
                            onClick={continueShopping}
                        >
                            Explore Our Collection →
                        </button>

                    </div>

                </div>

            </main>
        );
    }

    // ==========================================
    // CART PAGE
    // ==========================================

    return (

        <main className="ve-cart-page">

            <div className="ve-cart-container">

                {/* PAGE HEADER */}

                <div className="ve-cart-header">

                    <span className="ve-cart-eyebrow">
                        VEERA ENTERPRISES · QUALITY FURNITURE
                    </span>

                    <h1>Your Enquiry Basket</h1>

                    <p>
                        Review your selected furniture and
                        send us an enquiry. No account or
                        online payment required.
                    </p>

                </div>

                {/* MAIN LAYOUT */}

                <div className="ve-cart-layout">

                    {/* LEFT SIDE - PRODUCTS */}

                    <section className="ve-cart-products">

                        <div className="ve-cart-section-heading">

                            <div>

                                <h2>Selected Products</h2>

                                <span>
                                    {cartItems.length} product
                                    {cartItems.length !== 1 ? "s" : ""}
                                    {" "}in your basket
                                </span>

                            </div>

                            <button
                                type="button"
                                className="ve-cart-continue"
                                onClick={continueShopping}
                            >
                                + Add More Products
                            </button>

                        </div>

                        {/* PRODUCT LIST */}

                        <div className="ve-cart-items">

                            {cartItems.map((item) => (

                                <article
                                    className="ve-cart-item"
                                    key={item.id}
                                >

                                    {/* PRODUCT IMAGE */}

                                    <div className="ve-cart-image">

                                        {item.imageUrl ? (

                                            <img
                                                src={item.imageUrl}
                                                alt={item.name}
                                                loading="lazy"
                                            />

                                        ) : (

                                            <span className="ve-cart-no-image">
                                                🪑
                                            </span>

                                        )}

                                    </div>

                                    {/* PRODUCT DETAILS */}

                                    <div className="ve-cart-item-details">

                                        <div className="ve-cart-item-top">

                                            <div>

                                                <span className="ve-cart-product-label">
                                                    QUALITY FURNITURE
                                                </span>

                                                <h3>
                                                    {item.name}
                                                </h3>

                                            </div>

                                            <button
                                                type="button"
                                                className="ve-cart-remove"
                                                onClick={() =>
                                                    remove(item.id)
                                                }
                                                aria-label={`Remove ${item.name}`}
                                            >
                                                ✕
                                            </button>

                                        </div>

                                        {/* UNIT PRICE */}

                                        <p className="ve-cart-unit-price">
                                            {inr(item.price)} / unit
                                        </p>

                                        {/* QUANTITY AND SUBTOTAL */}

                                        <div className="ve-cart-item-bottom">

                                            <div className="ve-cart-quantity">

                                                <button
                                                    type="button"
                                                    disabled={
                                                        item.qty <= 1 ||
                                                        typeof setItems !== "function"
                                                    }
                                                    onClick={() =>
                                                        setQty(
                                                            item.id,
                                                            item.qty - 1
                                                        )
                                                    }
                                                >
                                                    −
                                                </button>

                                                <span>
                                                    {item.qty}
                                                </span>

                                                <button
                                                    type="button"
                                                    disabled={
                                                        typeof setItems !== "function"
                                                    }
                                                    onClick={() =>
                                                        setQty(
                                                            item.id,
                                                            item.qty + 1
                                                        )
                                                    }
                                                >
                                                    +
                                                </button>

                                            </div>

                                            <div className="ve-cart-line-total">

                                                <small>Subtotal</small>

                                                <strong>
                                                    {inr(
                                                        item.price *
                                                        item.qty
                                                    )}
                                                </strong>

                                            </div>

                                        </div>

                                    </div>

                                </article>

                            ))}

                        </div>

                        {/* CART FOOTER */}

                        <div className="ve-cart-list-footer">

                            <button
                                type="button"
                                className="ve-cart-clear"
                                onClick={clear}
                                disabled={
                                    typeof setItems !== "function"
                                }
                            >
                                🗑 Clear Basket
                            </button>

                            <span>
                                Prices subject to final confirmation
                            </span>

                        </div>

                    </section>

                    {/* RIGHT SIDE - ENQUIRY SUMMARY */}

                    <aside className="ve-cart-summary">

                        <div className="ve-cart-summary-header">

                            <span className="ve-cart-summary-icon">
                                ✦
                            </span>

                            <div>

                                <h2>Enquiry Summary</h2>

                                <p>
                                    You're one step closer
                                    to your furniture.
                                </p>

                            </div>

                        </div>

                        <div className="ve-cart-summary-body">

                            {/* PRODUCT COUNT */}

                            <div className="ve-cart-summary-row">

                                <span>Products</span>

                                <strong>
                                    {cartItems.length}
                                </strong>

                            </div>

                            {/* TOTAL QUANTITY */}

                            <div className="ve-cart-summary-row">

                                <span>Total Quantity</span>

                                <strong>
                                    {totalQuantity}
                                </strong>

                            </div>

                            {/* TOTAL AMOUNT */}

                            <div className="ve-cart-total-box">

                                <span>
                                    Estimated Total
                                </span>

                                <strong>
                                    {inr(total)}
                                </strong>

                                <small>
                                    Final price and availability
                                    will be confirmed by our team.
                                </small>

                            </div>

                            {/* CUSTOMER DETAILS */}

                            <div className="ve-cart-customer">

                                <h3>Your Contact Details</h3>

                                <label htmlFor="ve-customer-name">
                                    Full Name
                                  
                                </label>

                                <input
                                    id="ve-customer-name"
                                    type="text"
                                    placeholder="Enter your name"
                                    value={customerName}
                                    maxLength={150}
                                    required
                                    onChange={(e) =>
                                        setcustomerName(e.target.value)
                                    }
                                />

                                <label htmlFor="ve-customer-phone">
                                    Mobile Number
                                   
                                </label>

                                <input
                                    id="ve-customer-phone"
                                    type="tel"
                                    inputMode="tel"
                                    placeholder="Enter your mobile number"
                                    value={customerPhone}
                                    maxLength={15}
                                    required
                                    onChange={(e) =>
                                        setcustomerPhone(e.target.value)
                                    }
                                />

                            </div>

                            {/* ERROR MESSAGE */}

                            {error && (

                                <p
                                    className="ve-cart-error"
                                    role="alert"
                                >
                                    {error}
                                </p>

                            )}

                            {/* WHATSAPP BUTTON */}

                            <button
                                type="button"
                                className="ve-cart-btn ve-cart-btn-whatsapp"
                                onClick={send}
                            >
                                💬 Send Enquiry on WhatsApp
                            </button>

                            {/* TRUST LABELS */}

                            <div className="ve-cart-trust">

                                <span>
                                    ✓ No Login Required
                                </span>

                                <span>
                                    ✓ No Online Payment
                                </span>

                                <span>
                                    ✓ Personal Assistance
                                </span>

                            </div>

                        </div>

                    </aside>

                </div>

                {/* INFORMATION BANNER */}

                <div className="ve-cart-info-banner">

                    <div className="ve-cart-info-icon">
                        ⓘ
                    </div>

                    <div>

                        <strong>
                            How does the enquiry process work?
                        </strong>

                        <p>
                            Send your enquiry through WhatsApp.
                            Our team will confirm product
                            availability, pricing and delivery
                            details before you place your order.
                        </p>

                    </div>

                </div>

            </div>

        </main>
    );
}