
import { useEffect, useState } from "react";
import "./App.css";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const slides = [
  {
    tag: "SMART FARMING · HEALTHIER CROPS",
    title: "Grow healthier.\nFarm smarter.",
    description:
      "Understand crop health, explore plant diseases, and make better farming decisions with CropCare AI.",
    label: "AI-POWERED AGRICULTURE",
    image:
      "https://images.unsplash.com/photo-1497250681960-ef046c08a56e?auto=format&fit=crop&w=2200&q=90",
    theme: "botanical",
  },
  {
    tag: "KNOW YOUR CROPS BETTER",
    title: "Every field\nhas a story.",
    description:
      "Explore plant health, learn about common crop diseases, and discover smarter ways to care for your crops.",
    label: "PLANT HEALTH AWARENESS",
    image:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=2200&q=90",
    theme: "farmland",
  },
  {
    tag: "A GREENER TOMORROW STARTS TODAY",
    title: "Technology\nmeets nature.",
    description:
      "Bring technology closer to agriculture and make crop care easier, smarter, and more accessible.",
    label: "THE FUTURE OF FARMING",
    image:
      "https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=2200&q=90",
    theme: "innovation",
  },
];

function App() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [section, setSection] = useState("home");

  const [authMode, setAuthMode] = useState("login");
  const [showAuth, setShowAuth] = useState(false);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [showScanResult, setShowScanResult] = useState(false);
  const [detectionResult, setDetectionResult] = useState(null);
  const [diseaseInfo, setDiseaseInfo] = useState(null);
  const [diseaseInfoLoading, setDiseaseInfoLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const currentSlide = slides[activeSlide];

  // Automatic slideshow.
  useEffect(() => {
    if (paused) return;

    const interval = setInterval(() => {
      setActiveSlide((previous) => (previous + 1) % slides.length);
    }, 5500);

    return () => clearInterval(interval);
  }, [paused]);

  // Toast notification.
  useEffect(() => {
    if (!toast) return;

    const timeout = setTimeout(() => setToast(null), 4000);

    return () => clearTimeout(timeout);
  }, [toast]);

  const notify = (message, type = "success") => {
    setToast({ message, type });
  };

  // Restore an existing login session.
  useEffect(() => {
    const savedToken = localStorage.getItem("cropcare_token");

    if (!savedToken) return;

    fetch(`${API_BASE}/api/auth/profile`, {
      headers: {
        Authorization: `Bearer ${savedToken}`,
      },
    })
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Session expired");
        }

        setUser(data.user || data);
      })
      .catch(() => {
        localStorage.removeItem("cropcare_token");
        setUser(null);
      });
  }, []);

  // Close dialogs with Escape.
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowAuth(false);
        setShowScanResult(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Release image preview URL when it changes or component unmounts.
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // Re-trigger section animations whenever a section enters the viewport.
  useEffect(() => {
    const elements = document.querySelectorAll(".scroll-scene");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("scene-visible");
          } else {
            entry.target.classList.remove("scene-visible");
          }
        });
      },
      {
        threshold: 0.18,
        rootMargin: "0px 0px -50px 0px",
      }
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);

  const scrollTo = (id, sectionName) => {
    setSection(sectionName);

    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const goHome = () => {
    setSection("home");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const openAuth = (mode) => {
    setAuthMode(mode);
    setAuthError("");
    setName("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setShowAuth(true);
  };

  const changeSlide = (direction) => {
    setActiveSlide(
      (previous) => (previous + direction + slides.length) % slides.length
    );
  };

  // Login and registration.
  const handleAuth = async (event) => {
    event.preventDefault();
    setAuthError("");

    if (!email.trim() || !password.trim()) {
      setAuthError("Please fill in all required fields.");
      return;
    }

    if (authMode === "register" && !name.trim()) {
      setAuthError("Please enter your name.");
      return;
    }

    if (password.length < 6) {
      setAuthError("Password must contain at least 6 characters.");
      return;
    }

    setAuthLoading(true);

    try {
      let response;
      let data;

      if (authMode === "register") {
        response = await fetch(`${API_BASE}/api/auth/register`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
          }),
        });

        data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Registration failed.");
        }
      }

      response = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      const authToken = data.token || data.accessToken;

      if (!authToken) {
        throw new Error(
          "The server did not return an authentication token."
        );
      }

      localStorage.setItem("cropcare_token", authToken);

      setUser(
        data.user || {
          name: name.trim() || email.split("@")[0],
          email,
        }
      );

      setShowAuth(false);
      setSection("dashboard");

      notify(
        authMode === "register"
          ? `Welcome to the green side, ${name.trim()}!`
          : "Welcome back! Your dashboard is ready."
      );

      setTimeout(() => {
        document.getElementById("dashboard")?.scrollIntoView({
          behavior: "smooth",
        });
      }, 150);
    } catch (error) {
      setAuthError(error.message || "Something went wrong.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("cropcare_token");
    setUser(null);
    setSection("home");
    goHome();
    notify("You have been logged out successfully.");
  };

  // Image upload.
  const handleFile = (file) => {
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      notify("Please select a JPG, PNG or WEBP image.", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      notify("Image size must be less than 5 MB.", "error");
      return;
    }

    setSelectedFile(file);
    setPreview(URL.createObjectURL(file));
    setShowScanResult(false);
    setDetectionResult(null);
    setDiseaseInfo(null);
    setScanProgress(0);
  };

  const removeImage = () => {
    setSelectedFile(null);
    setPreview("");
    setScanProgress(0);
    setShowScanResult(false);
    setDetectionResult(null);
    setDiseaseInfo(null);
  };

  // REAL AI IMAGE DETECTION.
  const startScan = async () => {
    if (!user) {
      openAuth("login");
      notify("Please log in to continue.", "error");
      return;
    }

    if (!selectedFile) {
      notify("Please upload a leaf image first.", "error");
      return;
    }

    const token = localStorage.getItem("cropcare_token");

    if (!token) {
      notify("Your session has expired. Please log in again.", "error");
      setUser(null);
      openAuth("login");
      return;
    }

    setIsScanning(true);
    setScanProgress(20);
    setShowScanResult(false);
    setDetectionResult(null);

    try {
      const formData = new FormData();

      formData.append("image", selectedFile);

      setScanProgress(50);

      const response = await fetch(`${API_BASE}/api/detections`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      setScanProgress(80);

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "AI detection failed.");
      }

      if (!data.detection) {
        throw new Error("The server did not return a detection result.");
      }

      setDetectionResult(data.detection);
      setDiseaseInfo(null);
      setDiseaseInfoLoading(true);

      // Fetch the matching disease information from the backend.
      try {
        const plantName = encodeURIComponent(data.detection.cropName);
        const diseaseName = encodeURIComponent(data.detection.diseaseName);

        const infoResponse = await fetch(
          `${API_BASE}/api/disease-info?plantName=${plantName}&diseaseName=${diseaseName}`
        );

        const infoData = await infoResponse.json();

        if (infoResponse.ok && infoData.success) {
          setDiseaseInfo(infoData.disease);
        }
      } catch (infoError) {
        // The AI prediction is still valid even if detailed information is unavailable.
        console.error("Disease information error:", infoError);
      } finally {
        setDiseaseInfoLoading(false);
      }

      setScanProgress(100);
      setShowScanResult(true);

      notify("AI detection completed successfully!");
    } catch (error) {
      console.error("AI detection error:", error);

      notify(
        error.message || "Could not analyse the image.",
        "error"
      );
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="app-shell">
      {/* NAVIGATION */}
      <header className="navbar">
        <button
          className="brand"
          onClick={goHome}
          aria-label="CropCare AI home"
        >
          <span className="brand-icon">✳</span>
          <span className="brand-name">
            CropCare<span className="brand-highlight">AI</span>
          </span>
        </button>

        <nav className="nav-links" aria-label="Main navigation">
          <button
            className={section === "home" ? "nav-link active" : "nav-link"}
            onClick={goHome}
          >
            Home
          </button>

          <button
            className={section === "dashboard" ? "nav-link active" : "nav-link"}
            onClick={() => {
              if (!user) {
                openAuth("login");
                return;
              }

              scrollTo("dashboard", "dashboard");
            }}
          >
            Dashboard
          </button>

          <button
            className={section === "detect" ? "nav-link active" : "nav-link"}
            onClick={() => scrollTo("detection", "detect")}
          >
            Crop Scan
          </button>

          <button
            className={section === "about" ? "nav-link active" : "nav-link"}
            onClick={() => scrollTo("about", "about")}
          >
            About
          </button>
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="user-greeting">
                Hello, {user.name || user.email?.split("@")[0]}
              </span>

              <button
                className="nav-signup"
                onClick={handleLogout}
              >
                Log out <span>↗</span>
              </button>
            </>
          ) : (
            <>
              <button
                className="nav-login"
                onClick={() => openAuth("login")}
              >
                Log in
              </button>

              <button
                className="nav-signup"
                onClick={() => openAuth("register")}
              >
                Get started <span>↗</span>
              </button>
            </>
          )}
        </div>
      </header>

      <main>
        {/* HERO SLIDESHOW */}
        <section className="hero-section" id="home">
          <div
            className={`hero-panel hero-slide-${currentSlide.theme}`}
            style={{
              "--slide-image": `url("${currentSlide.image}")`,
            }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setPaused(false);
              }
            }}
          >
            <div className="hero-copy" key={activeSlide}>
              <span className="eyebrow">
                <span className="eyebrow-dot" />
                {currentSlide.tag}
              </span>

              <h1>
                {currentSlide.title.split("\n").map((line, index) => (
                  <span key={index}>
                    {line}
                    {index === 0 && <br />}
                  </span>
                ))}
              </h1>

              <p>{currentSlide.description}</p>

              <div className="hero-buttons">
                <button
                  className="primary-button"
                  onClick={() => {
                    if (!user) {
                      openAuth("register");
                    } else {
                      scrollTo("detection", "detect");
                    }
                  }}
                >
                  Explore CropCare <span>↗</span>
                </button>

                <button
                  className="text-button"
                  onClick={() => scrollTo("about", "about")}
                >
                  Discover more <span>→</span>
                </button>
              </div>

              <div className="hero-caption">
                <span>{String(activeSlide + 1).padStart(2, "0")} — 03</span>
                <span className="caption-line" />
                <span>{currentSlide.label}</span>
              </div>
            </div>

            <div className="hero-art" aria-hidden="true" />

            <div className="hero-background-number">
              0{activeSlide + 1}
            </div>

            <div className="slide-controls">
              <button
                className="slide-arrow"
                onClick={() => changeSlide(-1)}
                aria-label="Previous slide"
              >
                ←
              </button>

              <div className="slide-dots">
                {slides.map((slide, index) => (
                  <button
                    key={slide.theme}
                    className={
                      activeSlide === index
                        ? "slide-dot selected"
                        : "slide-dot"
                    }
                    onClick={() => setActiveSlide(index)}
                    aria-label={`Go to slide ${index + 1}`}
                  />
                ))}
              </div>

              <button
                className="slide-arrow"
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? "Resume slideshow" : "Pause slideshow"}
              >
                {paused ? "▶" : "Ⅱ"}
              </button>

              <button
                className="slide-arrow"
                onClick={() => changeSlide(1)}
                aria-label="Next slide"
              >
                →
              </button>
            </div>

            <div className="hero-side-label">
              CROPCARE AI / SMART AGRICULTURE
            </div>

            <div className="hero-bottom-note">
              <span>01</span>
              <span>GROW WITH KNOWLEDGE</span>
            </div>
          </div>
        </section>

        {/* INTRO STRIP */}
        <section className="intro-strip scroll-scene">
          <div className="intro-title">
            <span className="section-kicker">A SMARTER WAY TO GROW</span>
            <h2>Rooted in nature. Powered by knowledge.</h2>
          </div>

          <p>
            Explore plant health, learn about crops, and discover how
            technology can support smarter agricultural awareness.
          </p>
        </section>

        {/* DASHBOARD */}
        <section
          className="dashboard-section scroll-scene"
          id="dashboard"
        >
          <div className="section-heading">
            <div>
              <span className="section-kicker">
                YOUR CROPCARE SPACE · 01
              </span>

              <h2>
                Welcome to your
                <br />
                <em>growing journey.</em>
              </h2>
            </div>

            <div className="heading-aside">
              <p>
                Explore your CropCare tools and keep your crop-care journey
                organized in one place.
              </p>
            </div>
          </div>

          <div className="stats-grid">
            <article className="stat-card stat-dark">
              <span className="stat-icon">✳</span>
              <span className="stat-label">01 / CROP HEALTH</span>

              <h3>Explore plant health</h3>

              <p>
                Upload a leaf image and analyse its health using AI-powered
                crop disease detection.
              </p>

              <button
                className="stat-arrow"
                onClick={() => scrollTo("detection", "detect")}
                aria-label="Open crop scan"
              >
                ↗
              </button>
            </article>

            <article className="stat-card stat-light">
              <span className="stat-icon">⌁</span>
              <span className="stat-label">02 / LEARN</span>

              <h3>Learn about crops</h3>

              <p>
                Build awareness of common plant problems and discover
                practical crop-care information.
              </p>

              <button
                className="stat-arrow"
                onClick={() => scrollTo("about", "about")}
                aria-label="About CropCare"
              >
                ↗
              </button>
            </article>

            <article className="stat-card stat-yellow">
              <span className="stat-icon">✿</span>
              <span className="stat-label">03 / DISCOVER</span>

              <h3>Technology for growers</h3>

              <p>
                Explore how technology and agriculture can work together
                to make information easier to access.
              </p>

              <button
                className="stat-arrow"
                onClick={() => scrollTo("about", "about")}
                aria-label="Discover more"
              >
                ↗
              </button>
            </article>
          </div>
        </section>

        {/* CROP SCAN */}
        <section
          className="detection-section scroll-scene"
          id="detection"
        >
          <div className="detection-heading">
            <div>
              <span className="section-kicker">
                AI CROP DETECTION · 02
              </span>

              <h2>
                Take a closer look
                <br />
                at your <em>leaves.</em>
              </h2>

              <p>
                Upload a crop image and let CropCare AI analyse the plant
                using its pretrained disease detection model.
              </p>
            </div>

            <div className="scan-badge">
              <span />
              AI IMAGE ANALYSIS
            </div>
          </div>

          <div className="detection-layout">
            {/* IMAGE UPLOAD */}
            <div
              className={`upload-card ${dragging ? "drag-active" : ""}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                handleFile(event.dataTransfer.files?.[0]);
              }}
            >
              <div className="upload-card-top">
                <span className="upload-label">
                  01 / ADD YOUR IMAGE
                </span>

                <span className="upload-number">UPLOAD</span>
              </div>

              {preview ? (
                <>
                  <div className="image-preview">
                    <img
                      src={preview}
                      alt="Selected crop preview"
                    />

                    <button
                      className="remove-image"
                      onClick={removeImage}
                      aria-label="Remove selected image"
                    >
                      Remove image ×
                    </button>
                  </div>

                  <div className="selected-file">
                    <span>✓</span>
                    <span>{selectedFile?.name}</span>
                  </div>
                </>
              ) : (
                <div className="upload-empty">
                  <div className="upload-symbol">↑</div>

                  <h3>Drop your crop image here</h3>

                  <p>or choose an image from your device</p>

                  <label className="browse-button">
                    Choose image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) =>
                        handleFile(event.target.files?.[0])
                      }
                    />
                  </label>

                  <span className="file-hint">
                    JPG, PNG, WEBP · MAX 5 MB
                  </span>
                </div>
              )}
            </div>

            {/* SCAN PANEL */}
            <div className="analysis-card">
              <span className="upload-label">
                02 / AI ANALYSIS
              </span>

              <div className="analysis-illustration">✳</div>

              <h3>
                {isScanning
                  ? "Analysing your crop..."
                  : "Ready to analyse?"}
              </h3>

              <p>
                Your uploaded leaf image will be sent to the AI model
                to identify the plant and possible disease.
              </p>

              {isScanning ? (
                <div className="progress-area">
                  <div className="progress-label">
                    <span>AI image analysis</span>
                    <strong>{scanProgress}%</strong>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${scanProgress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <button
                  className="primary-button scan-button"
                  onClick={startScan}
                  disabled={!selectedFile}
                >
                  Analyse crop with AI <span>↗</span>
                </button>
              )}

              <span className="privacy-note">
                AI-powered prediction · Diagnosis saved to your account.
              </span>
            </div>
          </div>
        </section>

        {/* ABOUT */}
        <section
          className="about-section about-story scroll-scene"
          id="about"
        >
          <div className="about-story-image" aria-hidden="true" />
          <div className="about-story-shade" />

          <div className="about-copy about-story-copy">
            <span className="section-kicker">
              ABOUT CROPCARE AI · NATURE MEETS TECHNOLOGY
            </span>

            <h2>
              Better insights.
              <br />
              <em>Healthier</em> harvests.
            </h2>

            <p>
              CropCare AI brings agricultural awareness and digital
              technology together. Explore plant health information,
              learn about common crop problems, and make crop care
              easier to understand.
            </p>

            <button
              className="dark-button"
              onClick={() => scrollTo("detection", "detect")}
            >
              Explore the platform <span>↗</span>
            </button>

            <div className="about-story-caption">
              <span />
              SMARTER CROP CARE STARTS WITH KNOWLEDGE
            </div>
          </div>

          <div className="about-story-index">CROPCARE / 03</div>
          <div className="about-side-note">GROW · LEARN · THRIVE</div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-brand">
          <span className="brand-icon">✳</span>
          <span>
            CropCare<span>AI</span>
          </span>
        </div>

        <p>Growing a smarter, greener tomorrow.</p>

        <span className="footer-copy">
          © 2026 CropCare AI · College Project
        </span>

        <button className="footer-top" onClick={goHome}>
          Back to top ↑
        </button>
      </footer>

      {/* LOGIN / REGISTER MODAL */}
      {showAuth && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowAuth(false);
            }
          }}
        >
          <div className="auth-modal">
            <button
              className="modal-close"
              onClick={() => setShowAuth(false)}
              aria-label="Close"
            >
              ×
            </button>

            <div className="auth-visual">
              <div className="auth-visual-content">
                <span className="auth-logo">
                  <span>✳</span> CropCare AI
                </span>

                <div className="auth-big-leaf">✿</div>

                <span className="auth-side-label">
                  GROW · LEARN · THRIVE
                </span>

                <h2>
                  A little care
                  <br />
                  goes a long way.
                </h2>

                <p>
                  Join us in exploring a smarter approach to plant health
                  awareness.
                </p>

                <span className="auth-decoration">✳</span>
              </div>
            </div>

            <div className="auth-form-panel">
              <div className="auth-heading">
                <span className="section-kicker">
                  {authMode === "login"
                    ? "WELCOME BACK"
                    : "JOIN THE COMMUNITY"}
                </span>

                <h2>
                  {authMode === "login"
                    ? "Hello again."
                    : "Let's get growing."}
                </h2>

                <p>
                  {authMode === "login"
                    ? "Log in to continue your CropCare journey."
                    : "Create your account and get started."}
                </p>
              </div>

              <div className="auth-tabs">
                <button
                  className={
                    authMode === "login"
                      ? "auth-tab active"
                      : "auth-tab"
                  }
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError("");
                  }}
                >
                  Log in
                </button>

                <button
                  className={
                    authMode === "register"
                      ? "auth-tab active"
                      : "auth-tab"
                  }
                  onClick={() => {
                    setAuthMode("register");
                    setAuthError("");
                  }}
                >
                  Sign up
                </button>
              </div>

              <form className="auth-form" onSubmit={handleAuth}>
                {authMode === "register" && (
                  <label className="form-field">
                    <span>Your name</span>

                    <input
                      type="text"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      autoComplete="name"
                      required
                    />
                  </label>
                )}

                <label className="form-field">
                  <span>Email address</span>

                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </label>

                <label className="form-field">
                  <span>Password</span>

                  <div className="password-wrap">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="At least 6 characters"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete={
                        authMode === "login"
                          ? "current-password"
                          : "new-password"
                      }
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() =>
                        setShowPassword((value) => !value)
                      }
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </label>

                {authError && (
                  <div className="auth-error" role="alert">
                    <span>!</span> {authError}
                  </div>
                )}

                <button
                  className="auth-submit"
                  type="submit"
                  disabled={authLoading}
                >
                  {authLoading
                    ? "Please wait..."
                    : authMode === "login"
                      ? "Log in to CropCare"
                      : "Create my account"}

                  {!authLoading && <span>↗</span>}
                </button>
              </form>

              <p className="auth-switch">
                {authMode === "login"
                  ? "New to CropCare AI?"
                  : "Already have an account?"}

                <button
                  type="button"
                  onClick={() => {
                    setAuthMode((mode) =>
                      mode === "login" ? "register" : "login"
                    );
                    setAuthError("");
                  }}
                >
                  {authMode === "login"
                    ? " Create account"
                    : " Log in"}
                </button>
              </p>

              <span className="auth-terms">
                By continuing, you agree to use CropCare AI responsibly.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* AI DETECTION RESULT */}
      {showScanResult && detectionResult && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowScanResult(false);
            }
          }}
        >
          <div className="result-modal">
            <button
              className="modal-close"
              onClick={() => setShowScanResult(false)}
              aria-label="Close result"
            >
              ×
            </button>

            <div className="result-icon">✳</div>

            <span className="section-kicker">
              AI CROP ANALYSIS COMPLETED
            </span>

            <h2>Detection results</h2>

            <div className="image-preview">
              <img
                src={preview}
                alt="Analysed crop leaf"
              />
            </div>

            <div className="detection-result-details">
              <div>
                <span>IDENTIFIED PLANT</span>
                <h3>{detectionResult.cropName}</h3>
              </div>

              <div>
                <span>DETECTED CONDITION</span>
                <h3>{detectionResult.diseaseName}</h3>
              </div>

              <div>
                <span>AI CONFIDENCE</span>
                <h3>
                  {Number(detectionResult.confidence).toFixed(2)}%
                </h3>
              </div>

              <p className="result-disclaimer">
                This is an AI-generated prediction, not a confirmed
                agricultural diagnosis. Verify uncertain results
                before choosing a treatment.
              </p>

              <p className="result-saved">
                ✓ Your detection has been saved to your account.
              </p>
            </div>

            {/* MATCHING DISEASE INFORMATION */}
            <section className="disease-info-panel">
              <span className="section-kicker">UNDERSTAND THE CONDITION</span>
              <h3>About this plant disease</h3>

              {diseaseInfoLoading ? (
                <p>Loading disease information...</p>
              ) : diseaseInfo ? (
                <>
                  {diseaseInfo.overview && (
                    <p className="disease-overview">{diseaseInfo.overview}</p>
                  )}

                  {[
                    ["Symptoms", diseaseInfo.symptoms],
                    ["Possible causes", diseaseInfo.causes],
                    ["Natural management", diseaseInfo.naturalManagement],
                    ["Chemical management", diseaseInfo.chemicalManagement],
                    ["Precautions", diseaseInfo.precautions],
                  ].map(([heading, items]) =>
                    Array.isArray(items) && items.length > 0 ? (
                      <div className="disease-info-group" key={heading}>
                        <h4>{heading}</h4>
                        <ul>
                          {items.map((item, index) => (
                            <li key={`${heading}-${index}`}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null
                  )}

                  {Array.isArray(diseaseInfo.sources) && diseaseInfo.sources.length > 0 && (
                    <div className="disease-info-group">
                      <h4>Sources</h4>
                      <ul>
                        {diseaseInfo.sources.map((source, index) => {
                          const url = typeof source === "string" ? source : source?.url;
                          const label = typeof source === "string" ? source : source?.title || url;

                          return (
                            <li key={`source-${index}`}>
                              {url ? (
                                <a href={url} target="_blank" rel="noopener noreferrer">
                                  {label}
                                </a>
                              ) : (
                                label
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <p>
                  Detailed information is not available for this prediction yet.
                  The AI detection result has still been saved to your account.
                </p>
              )}
            </section>

            <button
              className="auth-submit"
              onClick={() => setShowScanResult(false)}
            >
              Done <span>✓</span>
            </button>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          className={`toast-message ${
            toast.type === "error" ? "toast-error" : ""
          }`}
          role="status"
        >
          <span className="toast-icon">
            {toast.type === "error" ? "!" : "✓"}
          </span>

          <span>{toast.message}</span>

          <button
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
