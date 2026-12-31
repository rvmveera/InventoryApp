import { useState, useEffect } from "react";
import { Carousel, Container, Row, Col } from "react-bootstrap";
import "bootstrap/dist/css/bootstrap.min.css"; // imported once (was duplicated)

import LoginForm from "./user-login";
import UserRegistration from "./user-registration";
import "../css/Home.css";
import logo from "../images/logo.jpg";
import chair from "../images/chair.jpg";
import sofa from "../images/sofa.jpg";
import table from "../images/table.jpg";

import AddVendorForm from "./addvendor";
import VendorGrid from "./vendorgrid";
import PurchaseForm from "./purchase";
import GoodsGST from "./goodsGST";
import VendorPayments from "./vendorpayment";
import Estimate from "./estimate";
import Invoice from "./invoice";
import ViewEditInvoice from "./viewEditInvoice";
import AddInventoryPrice from "./addInventoryPrice";
import ViewInventory from "./viewInventory";
import ReturnInvoice from "./returnInvoice";
import ShowProduct from "./showProducts";
import Cart from "./cart";

function Home() {
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [vendorOpen, setVendorOpen] = useState(false);
  const [salesOpen, setSalesOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState("");

  const [showVendorForm, setShowVendorForm] = useState(false);
  const [showVendorGrid, setShowVendorGrid] = useState(false);
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [showGoodsGST, setShowGoodsGST] = useState(false);
  const [showVendorPayments, setShowVendorPayments] = useState(false);
  const [showEstimate, setShowEstimate] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [showViewEditInvoice, setShowViewEditInvoice] = useState(false);
  const [showAddInventoryPrice, setShowAddInventoryPrice] = useState(false);
  const [showViewInventory, setShowViewInventory] = useState(false);
  const [showReturnInvoice, setShowReturnInvoice] = useState(false);

  const [showProduct, setShowProduct] = useState(false);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  /* Mobile header hamburger menu (CSS shows the button only below 768px) */
  const [navOpen, setNavOpen] = useState(false);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  /* Restore login */
  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("username");
    if (token && user) {
      setIsLoggedIn(true);
      setUsername(user);
    }
  }, []);

  /* Close the login/register modal with the Escape key */
  useEffect(() => {
    if (!modal) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setModal(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);

  /* Mobile menu: Escape closes it, and it auto-closes when the screen
     grows to iPad/laptop size so it never stays open in the wide header */
  useEffect(() => {
    if (!navOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [navOpen]);

  /* Reset every section, including shop/cart (gaps in the original) */
  const resetSections = () => {
    setShowVendorForm(false);
    setShowVendorGrid(false);
    setShowPurchaseForm(false);
    setShowGoodsGST(false);
    setShowVendorPayments(false);
    setShowEstimate(false);
    setShowInvoice(false);
    setShowAddInventoryPrice(false);
    setShowViewInventory(false);
    setShowReturnInvoice(false);
    setShowViewEditInvoice(false);
    setShowProduct(false);
    setShowCart(false);
  };

  const goHome = () => {
    setNavOpen(false);
    resetSections();
  };

  const handleLoginSuccess = (user) => {
    setIsLoggedIn(true);
    setUsername(user.username || user);
    setModal(null);
    setNavOpen(false);
    resetSections();
    setShowViewInventory(true);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    setIsLoggedIn(false);
    setUsername("");
    setInventoryOpen(false);
    setVendorOpen(false);
    setSalesOpen(false);
    setNavOpen(false);
    resetSections();
  };

  /* Header actions also close the mobile menu panel */
  const openCart = () => {
    setNavOpen(false);
    setShowCart(true);
  };
  const openModal = (name) => {
    setNavOpen(false);
    setModal(name);
  };

  /* Open one admin section at a time */
  const openSection = (setter) => {
    resetSections();
    setter(true);
  };

  const sidebarMenus = [
    {
      label: "Inventory Management",
      open: inventoryOpen,
      toggle: () => {
        setInventoryOpen(!inventoryOpen);
        setVendorOpen(false);
        setSalesOpen(false);
      },
      items: [
        ["Goods Type GST", () => openSection(setShowGoodsGST)],
        ["Purchase Goods / Services", () => { openSection(setShowPurchaseForm); setInventoryOpen(false); }],
        ["Add Inventory Price", () => { openSection(setShowAddInventoryPrice); setInventoryOpen(false); }],
        ["View Inventory List", () => { openSection(setShowViewInventory); setInventoryOpen(false); }],
      ],
    },
    {
      label: "Sales",
      open: salesOpen,
      toggle: () => {
        setSalesOpen(!salesOpen);
        setInventoryOpen(false);
        setVendorOpen(false);
      },
      items: [
        ["Estimation", () => openSection(setShowEstimate)],
        ["Create Invoice", () => openSection(setShowInvoice)],
        ["View/ Edit Invoice", () => openSection(setShowViewEditInvoice)],
        ["Return Invoice", () => openSection(setShowReturnInvoice)],
      ],
    },
    {
      label: "Vendor",
      open: vendorOpen,
      toggle: () => {
        setVendorOpen(!vendorOpen);
        setInventoryOpen(false);
        setSalesOpen(false);
      },
      items: [
        ["Add Vendor", () => { openSection(setShowVendorForm); setVendorOpen(false); }],
        ["View Vendors", () => { openSection(setShowVendorGrid); setVendorOpen(false); }],
        ["Make Payments", () => { openSection(setShowVendorPayments); setVendorOpen(false); }],
      ],
    },
  ];

  return (
    <>
      {/* ================= TOP NAVBAR ================= */}
      <nav className="navbar veera-header" aria-label="Main navigation">
        <div className="nav-left">
          <button type="button" className="nav-logo-btn" onClick={goHome} aria-label="Veera Enterprises — home">
            <img src={logo} alt="Veera Enterprises logo" className="nav-logo" />
          </button>
          <div className="company-info">
            <h2>Veera Enterprises</h2>
            <p>Quality Furniture</p>
          </div>
        </div>

        {/* Hamburger — visible only on mobile (<768px) via CSS */}
        <button
          type="button"
          className={`nav-toggle ${navOpen ? "open" : ""}`}
          aria-expanded={navOpen}
          aria-controls="veera-nav-menu"
          aria-label={navOpen ? "Close menu" : "Open menu"}
          onClick={() => setNavOpen(!navOpen)}
        >
          <span className="nav-toggle-bar" aria-hidden="true" />
          <span className="nav-toggle-bar" aria-hidden="true" />
          <span className="nav-toggle-bar" aria-hidden="true" />
        </button>

        <div id="veera-nav-menu" className={`nav-menu-group ${navOpen ? "open" : ""}`}>
          <button type="button" className="nav-item" onClick={goHome}>
            Home
          </button>

          <button
            type="button"
            className="nav-item nav-cart-btn"
            onClick={openCart}
            aria-label={`View cart, ${cartCount} items`}
          >
            My Cart 🛒
            {cartCount > 0 && <span className="nav-cart-count">{cartCount}</span>}
          </button>

          {!isLoggedIn ? (
            <>
              <button type="button" className="nav-item nav-login" onClick={() => openModal("login")}>
                Login
              </button>
              <button type="button" className="nav-item nav-register" onClick={() => openModal("register")}>
                Register
              </button>
            </>
          ) : (
            <>
              <span className="nav-item nav-welcome" title={`Welcome, ${username}`}>
                Welcome, {username}
              </span>
              <button type="button" className="nav-item nav-logout" onClick={handleLogout}>
                Logout
              </button>
            </>
          )}
        </div>
      </nav>

      {/* Cart (guest shopping) */}
      {!isLoggedIn && showCart && (
        <Cart
          items={cart}
          setItems={setCart}
          navigate={(path) => {
            if (path === "#/shop") setShowCart(false);
          }}
          onClose={() => setShowCart(false)}
        />
      )}

      {/* ================= SIDEBAR (only when logged in) ================= */}
      {isLoggedIn && (
        <aside className="sidebar" aria-label="Admin menu">
          {sidebarMenus.map((menu) => (
            <div key={menu.label} className={`dropdown-parent ${menu.open ? "open" : ""}`}>
              <button
                type="button"
                className="nav-link"
                aria-expanded={menu.open}
                aria-haspopup="true"
                onClick={menu.toggle}
              >
                {menu.label} ▾
              </button>
              {menu.open && (
                <div className="dropdown">
                  {menu.items.map(([label, action]) => (
                    <button key={label} type="button" className="dropdown-item" onClick={action}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </aside>
      )}

      {/* ================= SHOP (guest) / MAIN CONTENT ================= */}
      {!isLoggedIn && showProduct ? (
        <ShowProduct cart={cart} setCart={setCart} onClose={() => setShowProduct(false)} />
      ) : (
        <main className={`main-content ${!isLoggedIn ? "landing" : ""}`}>
          {isLoggedIn && showVendorForm && <AddVendorForm />}
          {isLoggedIn && showVendorGrid && <VendorGrid refreshTrigger={showVendorGrid} />}
          {isLoggedIn && showPurchaseForm && <PurchaseForm />}
          {isLoggedIn && showVendorPayments && <VendorPayments />}
          {isLoggedIn && showAddInventoryPrice && <AddInventoryPrice />}
          {isLoggedIn && showViewInventory && <ViewInventory />}
          {isLoggedIn && showGoodsGST && <GoodsGST />}
          {isLoggedIn && showEstimate && <Estimate />}
          {isLoggedIn && showInvoice && <Invoice />}
          {isLoggedIn && showViewEditInvoice && <ViewEditInvoice />}
          {isLoggedIn && showReturnInvoice && <ReturnInvoice />}

          {/* ================= LANDING PAGE (when not logged in) ================= */}
          {!isLoggedIn && (
            <>
              <section className="hero">
                <div className="hero-content">
                  <div className="hero-text">
                    <h1>
                      <span className="freehand">Welcome to</span>
                      <br />
                      VEERA ENTERPRISES
                    </h1>
                    <p>
                      QUALITY FURNITURE. AFFORDABLE PRICES. TRUSTED SERVICE.
                      <br />
                      Transform your home and workspace with stylish, durable and comfortable
                      furniture that reflects your taste and lifestyle.
                    </p>
                    <div className="hero-buttons">
                      <button
                        type="button"
                        className="shop-now-btn"
                        onClick={() => setShowProduct(true)}
                      >
                        <span className="shop-btn-icon" aria-hidden="true">🛍️</span>
                        <span>Shop Now without login</span>
                        <span className="shop-btn-arrow" aria-hidden="true">➜</span>
                      </button>
                    </div>
                  </div>

                  <div className="hero-carousel">
                    <Container fluid className="p-0">
                      <Row className="justify-content-center">
                        <Col md={10} lg={12}>
                          <Carousel fade interval={3000} className="custom-carousel shadow-lg rounded">
                            <Carousel.Item>
                              <img className="d-block w-100" src={chair} alt="Chair collection at Veera Enterprises" />
                              <Carousel.Caption>
                                <h3>Manage Your Inventory</h3>
                                <p>Track goods and services seamlessly.</p>
                              </Carousel.Caption>
                            </Carousel.Item>
                            <Carousel.Item>
                              <img className="d-block w-100" src={sofa} alt="Sofa collection at Veera Enterprises" />
                              <Carousel.Caption>
                                <h3>Vendor Management</h3>
                                <p>Add vendors and manage payments easily.</p>
                              </Carousel.Caption>
                            </Carousel.Item>
                            <Carousel.Item>
                              <img className="d-block w-100" src={table} alt="Table collection at Veera Enterprises" />
                              <Carousel.Caption>
                                <h3>Sales &amp; Invoices</h3>
                                <p>Create estimates, invoices, and returns.</p>
                              </Carousel.Caption>
                            </Carousel.Item>
                          </Carousel>
                        </Col>
                      </Row>
                    </Container>
                  </div>
                </div>
              </section>

              <section className="products">
                <h2>Our Categories</h2>
                <div className="cards">
                  <article className="card"><h3>Living Room</h3><p>Sofas, Chairs &amp; More</p></article>
                  <article className="card"><h3>Bedroom</h3><p>Beds, Wardrobes &amp; More</p></article>
                  <article className="card"><h3>Dining Room</h3><p>Dining Tables &amp; Chairs</p></article>
                  <article className="card"><h3>Office Furniture</h3><p>Tables, Chairs &amp; Desks</p></article>
                  <article className="card"><h3>Storage</h3><p>Cabinets &amp; Shelves</p></article>
                  <article className="card"><h3>Used Furniture</h3><p>Quality Used Items</p></article>
                </div>
              </section>

              <section className="about">
                <h2>Why Choose Us?</h2>
                <ul className="benefits">
                  <li>⭐ Premium Quality: High-quality materials for long-lasting use.</li>
                  <li>💰 Affordable Price: Best furniture at budget-friendly prices.</li>
                  <li>🤝 Trusted Service: We value our customers and provide best service.</li>
                  <li>🚚 Delivery &amp; Setup: Safe delivery and professional setup.</li>
                  <li>😊 Customer Satisfaction: Your satisfaction is our top priority.</li>
                </ul>
              </section>

              <footer>
                <div className="footer-banner">
                  <h2>Furnish Your Dreams With Veera Enterprises</h2>
                  <p>Stylish Designs. Unmatched Quality. Trusted by Thousands.</p>
                  <a href="tel:+919751007779" className="btn">Visit Our Store</a>
                </div>
                <div className="footer">
                  <div>
                    <h3>Veera Enterprises</h3>
                    <p>02/02M STV Kumaran Complex, Thammampatti Main Road, Malliakarai, Attur, Salem - 636107</p>
                    <p>📞 <a href="tel:+919751007779">+91 97510 07779</a></p>
                    <p>🕒 Mon-Sat 9:00 AM - 8:00 PM, Sun 10:00 AM - 2:00 PM</p>
                  </div>
                  <div>
                    <h3>Quick Links</h3>
                    <ul>
                      <li><button type="button" className="footer-link" onClick={goHome}>Home</button></li>
                      <li><button type="button" className="footer-link" onClick={() => setShowProduct(true)}>Shop Products</button></li>
                      <li><a href="tel:+919751007779">Contact Us</a></li>
                      <li><a href="https://wa.me/919751007779" target="_blank" rel="noreferrer">Get a Quote on WhatsApp</a></li>
                    </ul>
                  </div>
                  <div>
                    <h3>Product Links</h3>
                    <ul>
                      {["Living Room", "Bedroom", "Dining Room", "Office Furniture", "Storage", "Used Furniture"].map((name) => (
                        <li key={name}>
                          <button type="button" className="footer-link" onClick={() => setShowProduct(true)}>
                            {name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="bottom">
                  © 2026 Veera Enterprises. All Rights Reserved.
                  <br />
                  Designed with ♥ for Better Living.
                </div>
              </footer>
            </>
          )}
        </main>
      )}

      {/* ================= MODAL ================= */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div
            className="modal-content"
            role="dialog"
            aria-modal="true"
            aria-label={modal === "login" ? "Login" : "Register"}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="close-btn"
              aria-label="Close"
              onClick={() => setModal(null)}
            >
              ✕
            </button>
            {modal === "login" && <LoginForm onLoginSuccess={handleLoginSuccess} />}
            {modal === "register" && <UserRegistration onSuccess={() => setModal(null)} />}
          </div>
        </div>
      )}
    </>
  );
}

export default Home;
