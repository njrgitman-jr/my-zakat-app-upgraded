// client/src/pages/LandingLogin.jsx

import { Button, CircularProgress, Stack, Typography } from "@mui/material";

import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormControl from "@mui/material/FormControl";
import FormLabel from "@mui/material/FormLabel";

import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { useState } from "react";
import { useNavigate } from "react-router-dom";

import SummaryApi from "../common/SummaryApi";
import "../landing/styles.css";
import axiosAuth from "../common/axiosAuth";
// Add this import at the top with other imports
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import Collapse from "@mui/material/Collapse";
export default function LandingLogin() {
  const navigate = useNavigate();
  const [logo, setLogo] = useState(""); // Base64 string

  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [activeFAQ, setActiveFAQ] = useState(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

// Register states (match Settings.model)
  const [registerEmail, setRegisterEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [vatNumber, setVatNumber] = useState("");
  const [crNumber, setCrNumber] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [street, setStreet] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [buildingNumber, setBuildingNumber] = useState("");
  const [additionalNumber, setAdditionalNumber] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");

  const [zakatPhase, setZakatPhase] = useState(""); // required
  const [revenueRange, setRevenueRange] = useState(""); // required
  const [hasAccountingSystem, setHasAccountingSystem] = useState(""); // required boolean

  const [loading, setLoading] = useState(false);

  const isValidEmail = (email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  };
  const isValidMobileNumber = (mobile) => {
    // Starts with 05 and exactly 10 digits
    const regex = /^05\d{8}$/;
    return regex.test(mobile);
  };

  const resetRegisterForm = () => {
    setRegisterEmail("");
    setCompanyName("");
    setVatNumber("");
    setCrNumber("");
    setCity("");
    setDistrict("");
    setStreet("");
    setPostalCode("");
    setBuildingNumber("");
    setAdditionalNumber("");
    setMobileNumber("");
  };
  const handleLogoChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      alert("الرجاء اختيار صورة فقط");
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      setLogo(reader.result); // Base64 string
    };

    reader.readAsDataURL(file);
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    // Validate email & mobile
    if (!isValidEmail(registerEmail)) {
      alert("الرجاء إدخال بريد إلكتروني صحيح");
      return;
    }
    if (!isValidMobileNumber(mobileNumber)) {
      alert("رقم الجوال يجب أن يبدأ بـ 05 ويتكون من 10 أرقام");
      return;
    }

    try {
      // Prepare data exactly for backend
      const dataToSend = {
        email: registerEmail,
        companyName,
        vatNumber: vatNumber || null, // <-- already done
        crNumber: crNumber || null,
        city: city || null,
        district: district || null,
        street: street || null,
        postalCode: postalCode || null,
        buildingNumber: buildingNumber || null,
        additionalNumber: additionalNumber || null,
        mobileNumber,
        logo: logo || null,
        zatcaPhase: zakatPhase,
        revenueRange,
        hasAccountingSystem: hasAccountingSystem === true, // <-- ensure boolean
      };

      console.log("Sending to URL:", SummaryApi.users.registerCompany.url);
      console.log("Sending DATA:", dataToSend);

      // Send request to backend
      const response = await axiosAuth.post(
        SummaryApi.users.registerCompany.url,
        dataToSend
      );

      // Success feedback
      toast.success("تم تسجيل الطلب بنجاح! سيتم التواصل معكم قريباً.");

      // Reset form
      resetRegisterForm();
      setRegisterOpen(false);
    } catch (error) {
      console.error("AXIOS ERROR FULL:", error);

      if (error.response && error.response.data) {
        console.error("BACKEND RESPONSE:", error.response.data);
        setError(error.response.data.message);
      } else {
        setError(error.message);
      }
    }
  };

const handleLogin = async (e) => {
  e.preventDefault();
  setError("");
  setLoading(true);
  localStorage.setItem("showSettingsAlert", "true");

  if (!isValidEmail(email)) {
    setError("الرجاء إدخال بريد إلكتروني صحيح");
    setLoading(false);
    return;
  }

  try {
    const response = await axiosAuth.post(SummaryApi.users.login.url, {
      email,
      password,
    });

    const { token, user } = response.data;

    localStorage.setItem("token", token || "");
    localStorage.setItem("userName", user?.name || "");
    localStorage.setItem("userEmail", user?.email || email);
    localStorage.setItem("userRole", user?.role || "USER");
    localStorage.setItem("loggedIn", "true");
    
    // ✅ ADD THIS LINE - Set flag to show settings alert
    localStorage.setItem("showSettingsAlert", "true");

    navigate("/dashboard");
  } catch (err) {
    setError(err.response?.data?.message || "فشل تسجيل الدخول");
  } finally {
    setLoading(false);
  }
};
  const toggleFAQ = (index) => {
    setActiveFAQ(activeFAQ === index ? null : index);
  };

  return (
    <div dir="rtl">
      {/* ================= HEADER ================= */}
      <header className="header">
        <div className="container header-content">
          <div className="logo">
            <div className="logo-icon">e</div>
            e-Invoice
          </div>

          <nav className="nav-desktop">
            <button
              className="nav-link btn-pro"
              onClick={() => {
                const section = document.getElementById("about");
                section?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              عن المشروع
            </button>
            <button
              className="nav-link btn-pro"
              onClick={() => {
                const section = document.getElementById("features");
                section?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              المميزات
            </button>

            <button
              className="nav-link  btn-pro"
              onClick={() => {
                const section = document.getElementById("faq");
                section?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              الأسئلة الشائعة
            </button>
          </nav>

          <div className="header-actions">
            <button
              className="btn btn-outline"
              onClick={() => setLoginOpen(true)}
            >
              دخول
            </button>
            <button
              className="btn btn-primary"
              onClick={() => setRegisterOpen(true)}
            >
              تسجيل جديد
            </button>
          </div>
        </div>
      </header>

      {/* ================= HERO ================= */}
      <section className="hero">
        <div className="hero-background"></div>
        <div className="hero-overlay"></div>

        <div className="container">
          <div className="hero-content">
            <div className="badge">
              متوافق مع متطلبات الزكاة والضريبة والجمارك
            </div>

            <h1 className="hero-title">
              فاتورة إلكترونية
              <span className="gradient-text">موثوقة وآمنة</span>
            </h1>

            <p className="hero-subtitle">
              منصة متكاملة لإصدار الفواتير الإلكترونية مع الامتثال الكامل
              لمتطلبات هيئة الزكاة والضريبة والجمارك. المرحلة الأولى والثانية .
            </p>

            <div className="hero-features">
              <div className="feature-item">
                <span className="feature-icon">✓</span>
                إصدار فواتير فورية
              </div>

              <div className="feature-item">
                <span className="feature-icon">✓</span>
                تكامل سهل مع أنظمتك
              </div>

              <div className="feature-item">
                <span className="feature-icon">✓</span>
                أمان عالي المستوى
              </div>

              <div className="feature-item">
                <span className="feature-icon">✓</span>
                دعم فني 24/7
              </div>
            </div>

            <div className="hero-buttons">
              <button
                className="btn btn-primary btn-lg"
                onClick={() => {
                  setLoginOpen(false);
                  setRegisterOpen(true);
                }}
              >
                ابدأ الآن
              </button>

              {/* <a
                href="#about"
                className="btn btn-outline btn-lg"
              >
                اعرف المزيد
              </a> */}
            </div>
            <div className="hero-trust">
              <p className="trust-label">موثوق من قبل آلاف الشركات</p>

              <div className="trust-stats">
                <div className="stat">
                  <div className="stat-value">10K+</div>
                  <div className="stat-label">مستخدم نشط</div>
                </div>

                <div className="stat">
                  <div className="stat-value">99.9%</div>
                  <div className="stat-label">توفر الخدمة</div>
                </div>

                <div className="stat">
                  <div className="stat-value">24/7</div>
                  <div className="stat-label">دعم فني</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= ABOUT ================= */}
      <section
        id="about"
        className="about"
      >
        <div className="container">
          <div className="section-header">
            <h2>عن منصة الفاتورة الإلكترونية</h2>
            <p>
              منصة متخصصة في تقديم حلول الفاتورة الإلكترونية المتوافقة مع
              متطلبات هيئة الزكاة والضريبة والجمارك السعودية
            </p>
          </div>

          <div className="about-content">
            <div className="about-text">
              <h3>حل شامل للفاتورة الإلكترونية</h3>

              <p>
                نحن نوفر منصة متكاملة تساعد الشركات والمتاجر على إصدار فواتير
                إلكترونية موثوقة وآمنة، مع الامتثال الكامل لمتطلبات هيئة الزكاة
                والضريبة والجمارك.
              </p>

              <p>
                المرحلة الأولى والثانية من متطلبات التحول الرقمي متاحة لجميع
                المستخدمين، مما يسهل عملية الامتثال والتحول الرقمي.
              </p>

              <div className="about-features">
                <div className="about-feature">
                  <div className="feature-dot"></div>
                  <div>
                    <h4>متوافق تماماً</h4>
                    <p>متوافق مع جميع متطلبات هيئة الزكاة والضريبة والجمارك</p>
                  </div>
                </div>

                <div className="about-feature">
                  <div className="feature-dot"></div>
                  <div>
                    <h4>سهل الاستخدام</h4>
                    <p>واجهة بسيطة وسهلة الاستخدام لا تتطلب خبرة تقنية</p>
                  </div>
                </div>

                <div className="about-feature">
                  <div className="feature-dot"></div>
                  <div>
                    <h4>دعم شامل</h4>
                    <p>فريق دعم فني متخصص متاح 24/7 لمساعدتك</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="about-image">
              <img
                src="/images/features-illustration.png"
                alt="منصة الفاتورة الإلكترونية"
              />
            </div>
          </div>
          {/* ===== ABOUT SMALL FEATURES (⚡ 🔒 📊 👥) ===== */}
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-card-icon">⚡</div>
              <h3>سرعة عالية</h3>
              <p>إصدار الفواتير بسرعة فائقة دون تأخير</p>
            </div>

            <div className="feature-card">
              <div className="feature-card-icon">🔒</div>
              <h3>أمان عالي</h3>
              <p>تشفير قوي وحماية كاملة للبيانات</p>
            </div>

            <div className="feature-card">
              <div className="feature-card-icon">📊</div>
              <h3>تقارير شاملة</h3>
              <p>تقارير تفصيلية وتحليلات متقدمة</p>
            </div>

            <div className="feature-card">
              <div className="feature-card-icon">👥</div>
              <h3>دعم متخصص</h3>
              <p>فريق دعم متخصص متاح دائماً</p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FEATURES ================= */}
      <section
        id="features"
        className="features"
      >
        <div className="container">
          <div className="section-header">
            <h2>المميزات الرئيسية</h2>
            <p>
              منصة متكاملة توفر كل ما تحتاجه لإصدار فواتير إلكترونية موثوقة
              وآمنة
            </p>
          </div>

          <div className="features-grid mb-extra">
            <div className="feature-card">
              <div className="feature-card-icon">📄</div>
              <h3>إصدار فوري</h3>
              <p>إنشاء فواتير إلكترونية خلال ثوانٍ.</p>
            </div>

            <div className="feature-card">
              <div className="feature-card-icon">🔐</div>
              <h3>حماية البيانات</h3>
              <p>نظام أمان متكامل لحماية معلوماتك.</p>
            </div>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-card-icon">✓</div>
              <h3>المرحلة الأولى </h3>
              <p>
                إصدار الفواتير الإلكترونية البسيطة والمعقدة دون أي تكاليف إضافية
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-card-icon">☁</div>
              <h3>المرحلة الثانية</h3>
              <p>
                التوافق الكامل مع متطلبات الربط المباشر مع هيئة الزكاة والضريبة
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-card-icon">🔐</div>
              <h3>أمان عالي المستوى</h3>
              <p>تشفير من الدرجة العسكرية وحماية كاملة لبيانات فواتيرك</p>
            </div>

            <div className="feature-card">
              <div className="feature-card-icon">⚡</div>
              <h3>سرعة فائقة</h3>
              <p>معالجة الفواتير بسرعة البرق مع ضمان الموثوقية العالية</p>
            </div>
          </div>
          {/* ===== ZATCA COMPLIANCE SECTION ===== */}
          <div
            className="compliance-section"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "40px",
              marginTop: "60px",
            }}
          >
            <div
              className="compliance-text"
              style={{ flex: 1 }}
            >
              <h3>متوافق مع متطلبات الزكاة والضريبة والجمارك</h3>

              <p>
                منصتنا متوافقة تماماً مع جميع متطلبات هيئة الزكاة والضريبة
                والجمارك السعودية، بما في ذلك المرحلة الأولى والثانية من متطلبات
                الفاتورة الإلكترونية.
              </p>

              <ul
                className="compliance-list"
                style={{ marginTop: "20px" }}
              >
                <li>دعم الفواتير البسيطة والمعقدة</li>
                <li>التوافق مع معايير UBL 2.1</li>
                <li>دعم التوقيع الرقمي</li>
                <li>ربط مباشر مع ZATCA</li>
              </ul>
            </div>

            <div
              className="compliance-image"
              style={{ flex: 1 }}
            >
              <img
                src="/images/compliance-badge.png"
                alt="ZATCA Compliance"
                style={{ width: "100%", maxWidth: "400px" }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section
        id="faq"
        className="faq"
      >
        <div className="container">
          <div className="section-header">
            <h2>الأسئلة الشائعة</h2>
            <p>إجابات على أكثر الأسئلة التي يطرحها مستخدمونا</p>
          </div>

          <div className="faq-items">
            {[
              // {
              //   question: "هل المنصة مجانية فعلاً؟",
              //   answer:
              //     "نعم، المرحلة الأولى والثانية متاحة  بالكامل دون أي رسوم خفية.",
              // },
              {
                question:
                  "هل المنصة متوافقة مع متطلبات هيئة الزكاة والضريبة والجمارك؟",
                answer:
                  "نعم، المنصة متوافقة بالكامل مع جميع متطلبات هيئة الزكاة والضريبة والجمارك بما في ذلك المرحلة الأولى والثانية.",
              },
              {
                question: "كيف يمكنني البدء؟",
                answer:
                  "يمكنك التسجيل  والبدء فوراً في إصدار الفواتير الإلكترونية خلال دقائق.",
              },
              {
                question: "هل يمكنني ربط المنصة مع نظام المحاسبة الخاص بي؟",
                answer:
                  "نعم، نوفر واجهات API متكاملة لتسهيل عملية الربط مع أنظمة المحاسبة وأنظمة ERP المختلفة.",
              },
              {
                question: "ما هي الدعم الفني المتاح؟",
                answer:
                  "نوفر دعم فني متاح 24/7 عبر البريد الإلكتروني والهاتف لمساعدتك في أي وقت.",
              },
              {
                question: "هل بيانات فواتيري آمنة؟",
                answer:
                  "نعم، نستخدم تشفير من الدرجة العسكرية وأفضل ممارسات الأمان لحماية بيانات فواتيرك. جميع البيانات مخزنة على خوادم آمنة مع نسخ احتياطية منتظمة.",
              },
            ].map((item, index) => (
              <div
                key={index}
                className={`faq-item ${activeFAQ === index ? "active" : ""}`}
              >
                <button
                  className="faq-question"
                  onClick={() => toggleFAQ(index)}
                >
                  {item.question}
                  <span className="faq-icon">⌄</span>
                </button>
                <div className="faq-answer">{item.answer}</div>
              </div>
            ))}
          </div>
          <div className="faq-cta">
            <h3>هل لديك سؤال آخر؟</h3>
            <p>
              فريق الدعم الفني لدينا متاح دائماً للإجابة على جميع استفساراتك
            </p>
            <button
              className="btn btn-white btn-lg"
              onClick={() => {
                setLoginOpen(false);
                setRegisterOpen(true);
              }}
            >
              تواصل معنا
            </button>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            {/* Logo + Description */}
            <div className="footer-col">
              <h2 className="footer-logo">e-Invoice</h2>
              <p>
                منصة متكاملة لإصدار الفواتير الإلكترونية المتوافقة مع متطلبات
                هيئة الزكاة والضريبة والجمارك السعودية.
              </p>

              <div className="social-icons">
                <span>f</span>
                <span>𝕏</span>
                <span>in</span>
              </div>
            </div>

            {/* Quick Links */}
            <div className="footer-col">
              <h4>الروابط السريعة</h4>
              <ul>
                <li>
                  <button
                    className="footer-link"
                    onClick={() => {
                      document
                        .getElementById("about")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    عن المشروع
                  </button>
                </li>

                <li>
                  <button
                    className="footer-link"
                    onClick={() => {
                      document
                        .getElementById("features")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    المميزات
                  </button>
                </li>

                <li>
                  <button
                    className="footer-link"
                    onClick={() => {
                      document
                        .getElementById("faq")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    الأسئلة الشائعة
                  </button>
                </li>
              </ul>
            </div>

            {/* Resources */}
            <div className="footer-col">
              <h4>الموارد</h4>
              <ul>
                <li>التوثيق</li>
                <li>واجهات برمجية</li>
                <li>دليل المستخدم</li>
                <li>مدونة المشروع</li>
              </ul>
            </div>

            {/* Contact */}
            <div className="footer-col">
              <h4>تواصل معنا</h4>
              <p>البريد الإلكتروني: Info@misk-it.com</p>
              <p>الهانف: 6956 301 53 966+</p>
              <p>العنوان: الرياض، المملكة العربية السعودية</p>
            </div>
          </div>

          <div className="footer-bottom">
            <p>© 2024 e-Invoice. جميع الحقوق محفوظة.</p>
            <div className="footer-links">
              <span>سياسة الخصوصية</span>
              <span>شروط الخدمة</span>
              <span>سياسة الكوكيز</span>
            </div>
          </div>
        </div>
      </footer>

      {/* ================= LOGIN MODAL ================= */}
      <div className={`modal ${loginOpen ? "active" : ""}`}>
        <div className={`modal-overlay ${loginOpen ? "active" : ""}`}></div>

        <div className="modal-content">
          <button
            className="modal-close"
            onClick={() => setLoginOpen(false)}
          >
            ×
          </button>

          <div className="modal-body">
            <h2>دخول</h2>

            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label>البريد الإلكتروني</label>
                <input
                  type="email"
                  required
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>كلمة المرور</label>
                <input
                  type="password"
                  required
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {error && <p style={{ color: "red" }}>{error}</p>}

              <button
                type="submit"
                className="btn btn-primary w-full"
                disabled={loading} // disable while loading
              >
                {loading ? (
                  <CircularProgress
                    size={24}
                    color="inherit"
                  />
                ) : (
                  "دخول"
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* ================= SIGNUP MODAL ================= */}
      <div className={`modal ${registerOpen ? "active" : ""}`}>
        {/* Overlay is static — NO click to close */}
        <div className={`modal-overlay ${registerOpen ? "active" : ""}`}></div>

        <div className="modal-content">
          {/* Close button always visible top-left */}
          <button
            className="modal-close"
            onClick={() => setRegisterOpen(false)}
          >
            ×
          </button>

          {/* Scrollable wrapper */}
          <div className="modal-body">
            <h2>تسجيل جديد</h2>

            <form onSubmit={handleSignup}>
              <div className="form-group">
                <label>اسم الشركة</label>
                <input
                  type="text"
                  required
                  value={companyName} // <-- bind value
                  onChange={(e) => setCompanyName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <FormControl
                  component="fieldset"
                  required
                >
                  <FormLabel component="legend">مرحلة الزكاة</FormLabel>
                  <RadioGroup
                    value={zakatPhase}
                    onChange={(e) => setZakatPhase(e.target.value)}
                  >
                    <FormControlLabel
                      value="المرحلة الاولي"
                      control={<Radio />}
                      label="المرحلة الاولي"
                    />
                    <FormControlLabel
                      value="المرحلة الثانية"
                      control={<Radio />}
                      label="المرحلة الثانية"
                    />
                  </RadioGroup>
                </FormControl>
              </div>

              <div className="form-group">
                <FormControl
                  component="fieldset"
                  required
                >
                  <FormLabel component="legend">
                    ايرادات السنة السابقة
                  </FormLabel>
                  <RadioGroup
                    value={revenueRange}
                    onChange={(e) => setRevenueRange(e.target.value)}
                  >
                    <FormControlLabel
                      value="من صفر الى 350 ألف"
                      control={<Radio />}
                      label="من صفر الى 350 ألف"
                    />
                    <FormControlLabel
                      value="من 350 ألف الى 1 مليون"
                      control={<Radio />}
                      label="من 350 ألف الى 1 مليون"
                    />
                    <FormControlLabel
                      value="أكثر من 1 مليون"
                      control={<Radio />}
                      label="أكثر من 1 مليون"
                    />
                  </RadioGroup>
                </FormControl>
              </div>

              <div className="form-group">
                <FormControl
                  component="fieldset"
                  required
                >
                  <FormLabel component="legend">هل لديك نظام محاسبي؟</FormLabel>
                  <RadioGroup
                    value={hasAccountingSystem.toString()} // convert boolean to string
                    onChange={(e) =>
                      setHasAccountingSystem(e.target.value === "true")
                    }
                  >
                    <FormControlLabel
                      value="true"
                      control={<Radio />}
                      label="نعم"
                    />
                    <FormControlLabel
                      value="false"
                      control={<Radio />}
                      label="لا"
                    />
                  </RadioGroup>
                </FormControl>
              </div>

              <div className="form-group">
                <label>شعار الشركة </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                />
              </div>

              <div className="form-group">
                <label>البريد الإلكتروني</label>
                <input
                  type="email"
                  value={registerEmail} // ← bind to state
                  onChange={(e) => setRegisterEmail(e.target.value)} // ← update state on typing
                  // placeholder="البريد الإلكتروني"
                />
              </div>

              <div className="form-group">
                <label>رقم الضريبي (VAT)</label>
                <input
                  type="text"
                  value={vatNumber}
                  maxLength={12} // limits to 12 characters
                  onChange={(e) => setVatNumber(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>السجل التجاري (CR)</label>
                <input
                  type="text"
                  value={crNumber} // <-- bind value
                  maxLength={30} // limits to 50 characters
                  onChange={(e) => setCrNumber(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>المدينة</label>
                <input
                  type="text"
                  value={city} // <-- bind value
                  maxLength={100} // limits to 100 characters
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>الحي</label>
                <input
                  type="text"
                  value={district} // <-- bind value
                  maxLength={100} // limits to 100 characters
                  onChange={(e) => setDistrict(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>الشارع</label>
                <input
                  type="text"
                  value={street} // <-- bind value
                  maxLength={100} // limits to 100 characters
                  onChange={(e) => setStreet(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>الرمز البريدي</label>
                <input
                  type="text"
                  value={postalCode} // <-- bind value
                  maxLength={20} // limits to 20 characters
                  onChange={(e) => setPostalCode(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>رقم المبنى</label>
                <input
                  type="text"
                  value={buildingNumber} // <-- bind value
                  maxLength={20}
                  onChange={(e) => setBuildingNumber(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>الرقم الإضافي</label>
                <input
                  type="text"
                  value={additionalNumber} // <-- bind value
                  maxLength={20}
                  onChange={(e) => setAdditionalNumber(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>رقم الجوال</label>
                <input
                  type="text"
                  required
                  value={mobileNumber}
                  maxLength={10}
                  placeholder="05XXXXXXXX"
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "");
                    setMobileNumber(value);
                  }}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary w-full"
              >
                تسجيل الطلب
              </button>
            </form>

            <Stack
              direction="row"
              spacing={2}
              alignItems="center"
              justifyContent="flex-start"
              className="form-footer"
            >
              <Typography variant="body2">لديك حساب بالفعل؟</Typography>

              <Button
                variant="outlined"
                size="small"
                onClick={() => {
                  setRegisterOpen(false);
                  setLoginOpen(true);
                }}
              >
                تسجيل دخول
              </Button>
            </Stack>
          </div>
        </div>
      </div>
      <div>
        {/* ...existing JSX */}
        <ToastContainer
          position="top-right"
          autoClose={5000} // auto close after 5s
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl
          pauseOnFocusLoss
          draggable
          pauseOnHover
        />
      </div>
    </div>
  );
}
