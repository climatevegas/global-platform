// server.js - Global Platform with embedded HTML
const express = require('express');
const bcrypt = require('bcrypt');
const sqlite3 = require('sqlite3').verbose();
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const geoip = require('geoip-lite');
const i18n = require('i18n');
const path = require('path');
const fs = require('fs');

const app = express();

// i18n setup
i18n.configure({
  locales: ['en-US', 'zh-CN', 'hi', 'es', 'pt-BR', 'ru', 'ja', 'de', 'fr', 'it'],
  directory: path.join(__dirname, 'locales'),
  defaultLocale: 'en-US',
  objectNotation: true,
  updateFiles: false
});

app.use(helmet());
app.use(express.json());
app.use(i18n.init);

// EMBEDDED HTML - No external file needed
const HTML_CONTENT = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Global Marketplace</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f7fafc; color: #2d3748; line-height: 1.6; }
    .header { background: white; border-bottom: 1px solid #e2e8f0; padding: 12px 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
    .logo { font-size: 24px; font-weight: 700; color: #667eea; }
    .selectors { display: flex; gap: 8px; }
    select { padding: 8px 12px; border: 1px solid #e2e8f0; border-radius: 6px; background: white; font-size: 14px; }
    .ad-banner { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 24px; text-align: center; }
    .ad-label { font-size: 11px; text-transform: uppercase; opacity: 0.9; margin-bottom: 12px; }
    .ad-headline { font-size: 32px; font-weight: 700; margin-bottom: 12px; }
    .ad-body { font-size: 16px; margin-bottom: 20px; opacity: 0.95; }
    .ad-cta { display: inline-block; padding: 12px 28px; background: white; color: #667eea; text-decoration: none; border-radius: 8px; font-weight: 600; cursor: pointer; border: none; font-size: 16px; }
    .products { padding: 40px 24px; max-width: 1200px; margin: 0 auto; }
    .section-title { font-size: 24px; margin-bottom: 24px; }
    .products-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 20px; }
    .product-card { background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.05); transition: transform 0.2s; }
    .product-card:hover { transform: translateY(-4px); box-shadow: 0 8px 16px rgba(0,0,0,0.1); }
    .product-image { width: 100%; height: 180px; object-fit: cover; background: #f7fafc; }
    .product-info { padding: 16px; }
    .product-name { font-size: 16px; font-weight: 600; margin-bottom: 6px; }
    .product-desc { font-size: 14px; color: #718096; margin-bottom: 12px; }
    .product-price { font-size: 20px; font-weight: 700; color: #667eea; }
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: none; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
    .modal-overlay.active { display: flex; }
    .modal { background: white; border-radius: 16px; width: 100%; max-width: 440px; max-height: 90vh; overflow-y: auto; }
    .modal-header { padding: 20px 20px 0; display: flex; justify-content: space-between; align-items: center; }
    .modal-title { font-size: 22px; font-weight: 700; }
    .modal-close { width: 32px; height: 32px; border: none; background: #f7fafc; border-radius: 50%; cursor: pointer; font-size: 18px; }
    .modal-body { padding: 20px; }
    .form-group { margin-bottom: 16px; }
    label { display: block; margin-bottom: 4px; font-size: 14px; font-weight: 500; color: #4a5568; }
    input { width: 100%; padding: 10px 14px; border: 2px solid #e2e8f0; border-radius: 8px; font-size: 15px; }
    input:focus { outline: none; border-color: #667eea; }
    .hint { font-size: 12px; color: #718096; margin-top: 4px; }
    .password-strength { height: 4px; background: #e2e8f0; border-radius: 2px; margin-top: 8px; overflow: hidden; }
    .strength-bar { height: 100%; width: 0%; transition: all 0.3s; }
    .weak { background: #f56565; width: 33%; }
    .medium { background: #ed8936; width: 66%; }
    .strong { background: #48bb78; width: 100%; }
    .checkbox { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 14px; }
    .checkbox input { width: auto; margin-top: 2px; }
    .checkbox label { margin: 0; font-size: 13px; color: #718096; font-weight: 400; }
    .checkbox a { color: #667eea; }
    .submit-btn { width: 100%; padding: 12px; background: #667eea; color: white; border: none; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer; }
    .submit-btn:hover { background: #5a67d8; }
    .submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .error { color: #f56565; font-size: 13px; margin-top: 4px; display: none; }
    .error.visible { display: block; }
    .success { background: #c6f6d5; color: #22543d; padding: 12px; border-radius: 8px; margin-bottom: 16px; display: none; }
    .success.visible { display: block; }
    @media (max-width: 640px) { .ad-headline { font-size: 24px; } .header { flex-direction: column; align-items: stretch; } .selectors { justify-content: center; } }
  </style>
</head>
<body>
  <header class="header">
    <div class="logo">🌍 GlobalMarket</div>
    <div class="selectors">
      <select id="countrySelect" onchange="changeCountry(this.value)">
        <option value="US">🇺🇸 US</option>
        <option value="CN">🇨🇳 CN</option>
        <option value="IN">🇮🇳 IN</option>
        <option value="BR">🇧🇷 BR</option>
        <option value="RU">🇷🇺 RU</option>
        <option value="JP">🇯🇵 JP</option>
        <option value="DE">🇩🇪 DE</option>
        <option value="GB">🇬🇧 GB</option>
        <option value="FR">🇫🇷 FR</option>
        <option value="IT">🇮🇹 IT</option>
      </select>
      <select id="langSelect" onchange="changeLang(this.value)">
        <option value="en-US">English</option>
        <option value="zh-CN">中文</option>
        <option value="hi">हिन्दी</option>
        <option value="es">Español</option>
        <option value="pt-BR">Português</option>
        <option value="ru">Русский</option>
        <option value="ja">日本語</option>
        <option value="de">Deutsch</option>
        <option value="fr">Français</option>
        <option value="it">Italiano</option>
      </select>
    </div>
  </header>

  <div class="ad-banner" id="adBanner">
    <div class="ad-label">Advertisement</div>
    <h1 class="ad-headline" id="adHeadline">Welcome to GlobalMarket</h1>
    <p class="ad-body" id="adBody">Discover products from around the world</p>
    <button class="ad-cta" onclick="openRegister()">Sign Up</button>
  </div>

  <section class="products">
    <h2 class="section-title">Featured Products</h2>
    <div class="products-grid" id="productsGrid">Loading...</div>
  </section>

  <div class="modal-overlay" id="modal" onclick="closeModal(event)">
    <div class="modal" onclick="event.stopPropagation()">
      <div class="modal-header">
        <h2 class="modal-title">Create Account</h2>
        <button class="modal-close" onclick="closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="success" id="successMsg">Account created successfully!</div>
        <form id="regForm" onsubmit="handleSubmit(event)">
          <div class="form-group">
            <label>Full Name</label>
            <input type="text" id="name" required placeholder="John Doe">
            <div class="error" id="nameError">Name too short</div>
          </div>
          <div class="form-group">
            <label>Phone Number</label>
            <input type="tel" id="phone" required placeholder="+1 (555) 123-4567">
            <div class="error" id="phoneError">Invalid phone</div>
          </div>
          <div class="form-group">
            <label>Email Address</label>
            <input type="email" id="email" required placeholder="john@example.com">
            <div class="error" id="emailError">Invalid email</div>
          </div>
          <div class="form-group">
            <label>Password</label>
            <input type="password" id="password" required minlength="8" placeholder="8+ characters">
            <div class="password-strength"><div class="strength-bar" id="strengthBar"></div></div>
            <div class="hint">At least 8 characters</div>
            <div class="error" id="passwordError">Password too short</div>
          </div>
          <div class="checkbox">
            <input type="checkbox" id="terms" required>
            <label for="terms">I agree to the <a href="#">Terms</a> and <a href="#">Privacy Policy</a></label>
          </div>
          <div class="checkbox">
            <input type="checkbox" id="marketing">
            <label for="marketing">Send me promotional emails</label>
          </div>
          <button type="submit" class="submit-btn" id="submitBtn">Create Account</button>
        </form>
      </div>
    </div>
  </div>

  <script>
    let currentCountry = 'US';
    let currentLang = 'en-US';

    async function init() {
      loadAd();
      loadProducts();
    }

    async function loadAd() {
      try {
        const res = await fetch('/api/ads?country=' + currentCountry + '&lang=' + currentLang);
        const ad = await res.json();
        document.getElementById('adHeadline').textContent = ad.headline;
        document.getElementById('adBody').textContent = ad.body;
      } catch (e) {
        console.error('Failed to load ad:', e);
      }
    }

    async function loadProducts() {
      try {
        const res = await fetch('/api/products?country=' + currentCountry + '&lang=' + currentLang);
        const data = await res.json();
        const grid = document.getElementById('productsGrid');
        grid.innerHTML = data.products.map(function(p) {
          return '<div class="product-card"><img src="' + p.image_url + '" class="product-image" alt="' + p.name + '"><div class="product-info"><div class="product-name">' + p.name + '</div><div class="product-desc">' + p.description + '</div><div class="product-price">' + p.price_formatted + '</div></div></div>';
        }).join('');
      } catch (e) {
        console.error('Failed to load products:', e);
      }
    }

    function changeCountry(c) {
      currentCountry = c;
      loadAd();
      loadProducts();
    }

    function changeLang(l) {
      currentLang = l;
      loadAd();
      loadProducts();
    }

    function openRegister() {
      document.getElementById('modal').classList.add('active');
    }

    function closeModal(e) {
      if (!e || e.target === document.getElementById('modal')) {
        document.getElementById('modal').classList.remove('active');
      }
    }

    document.getElementById('password').addEventListener('input', function(e) {
      const val = e.target.value;
      const bar = document.getElementById('strengthBar');
      bar.className = 'strength-bar';
      if (val.length >= 12 && /[A-Z]/.test(val) && /[0-9]/.test(val)) {
        bar.classList.add('strong');
      } else if (val.length >= 8) {
        bar.classList.add('medium');
      } else if (val.length > 0) {
        bar.classList.add('weak');
      }
    });

    async function handleSubmit(e) {
      e.preventDefault();
      document.querySelectorAll('.error').forEach(function(el) { el.classList.remove('visible'); });
      
      const btn = document.getElementById('submitBtn');
      btn.disabled = true;
      btn.textContent = 'Creating...';

      const data = {
        name: document.getElementById('name').value,
        phone: document.getElementById('phone').value,
        email: document.getElementById('email').value,
        password: document.getElementById('password').value,
        country_code: currentCountry,
        consent_marketing: document.getElementById('marketing').checked,
        consent_gdpr: false
      };

      try {
        const res = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        
        const result = await res.json();
        
        if (result.success) {
          document.getElementById('successMsg').classList.add('visible');
          document.getElementById('regForm').reset();
          setTimeout(closeModal, 2000);
        } else {
          if (result.errors) {
            result.errors.forEach(function(err) {
              const el = document.getElementById(err.field + 'Error');
              if (el) {
                el.textContent = err.message;
                el.classList.add('visible');
              }
            });
          } else {
            alert(result.error || 'Registration failed');
          }
        }
      } catch (err) {
        alert('Network error. Please try again.');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Create Account';
      }
    }

    init();
  </script>
</body>
</html>`;

// Serve HTML at root
app.get('/', (req, res) => {
  res.send(HTML_CONTENT);
});

// Create data directory
const DATA_DIR = './data';
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new sqlite3.Database(path.join(DATA_DIR, 'global_platform.db'));

// Initialize database
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS countries (
    code CHAR(2) PRIMARY KEY, name TEXT, phone_prefix TEXT, 
    currency_code CHAR(3), language_codes TEXT
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS languages (
    code CHAR(5) PRIMARY KEY, name TEXT, native_name TEXT, is_rtl BOOLEAN DEFAULT 0
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY, sku TEXT UNIQUE, base_price DECIMAL(10,2),
    image_url TEXT, is_active BOOLEAN DEFAULT 1
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS product_translations (
    id INTEGER PRIMARY KEY, product_id INTEGER, language_code CHAR(5),
    name TEXT, description TEXT, marketing_copy TEXT
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS ad_campaigns (
    id INTEGER PRIMARY KEY, name TEXT, type TEXT,
    target_countries TEXT, target_languages TEXT, is_active BOOLEAN DEFAULT 1
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS ad_variants (
    id INTEGER PRIMARY KEY, campaign_id INTEGER, language_code CHAR(5),
    country_code CHAR(2), headline TEXT, body TEXT, cta_text TEXT,
    image_url TEXT, audio_script TEXT, landing_page_path TEXT
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, country_code CHAR(2), language_preference CHAR(5) DEFAULT 'en-US',
    name TEXT, phone TEXT, email TEXT UNIQUE, password_hash TEXT,
    marketing_consent BOOLEAN DEFAULT 0, gdpr_consent BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Seed sample data
  const countries = [
    ['US', 'United States', '+1', 'USD', 'en-US'],
    ['CN', 'China', '+86', 'CNY', 'zh-CN'],
    ['IN', 'India', '+91', 'INR', 'hi,en-IN'],
    ['BR', 'Brazil', '+55', 'BRL', 'pt-BR'],
    ['RU', 'Russia', '+7', 'RUB', 'ru'],
    ['JP', 'Japan', '+81', 'JPY', 'ja'],
    ['DE', 'Germany', '+49', 'EUR', 'de'],
    ['GB', 'United Kingdom', '+44', 'GBP', 'en-GB'],
    ['FR', 'France', '+33', 'EUR', 'fr'],
    ['IT', 'Italy', '+39', 'EUR', 'it']
  ];
  
  const stmt = db.prepare('INSERT OR IGNORE INTO countries VALUES (?,?,?,?,?)');
  countries.forEach(c => stmt.run(c));
  stmt.finalize();

  const languages = [
    ['en-US', 'English', 'English', 0],
    ['zh-CN', 'Chinese', '简体中文', 0],
    ['hi', 'Hindi', 'हिन्दी', 0],
    ['es', 'Spanish', 'Español', 0],
    ['pt-BR', 'Portuguese', 'Português', 0],
    ['ru', 'Russian', 'Русский', 0],
    ['ja', 'Japanese', '日本語', 0],
    ['de', 'German', 'Deutsch', 0],
    ['fr', 'French', 'Français', 0],
    ['it', 'Italian', 'Italiano', 0]
  ];
  
  const stmt2 = db.prepare('INSERT OR IGNORE INTO languages VALUES (?,?,?,?)');
  languages.forEach(l => stmt2.run(l));
  stmt2.finalize();

  const products = [
    ['TECH-001', 299.99, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400'],
    ['FASH-001', 89.99, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400'],
    ['HOME-001', 149.99, 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400']
  ];
  
  const stmt3 = db.prepare('INSERT OR IGNORE INTO products (sku, base_price, image_url) VALUES (?,?,?)');
  products.forEach(p => stmt3.run(p));
  stmt3.finalize();

  const translations = [
    [1, 'en-US', 'Wireless Headphones', 'Premium wireless headphones', 'Experience premium sound'],
    [1, 'zh-CN', '无线耳机', '高级无线耳机', '体验优质音质'],
    [2, 'en-US', 'Cotton T-Shirt', '100% organic cotton', 'Comfortable and sustainable'],
    [3, 'en-US', 'Smart Home Hub', 'Control your home', 'Make your home smarter']
  ];
  
  const stmt4 = db.prepare('INSERT OR IGNORE INTO product_translations (product_id, language_code, name, description, marketing_copy) VALUES (?,?,?,?,?)');
  translations.forEach(t => stmt4.run(t));
  stmt4.finalize();

  const campaigns = [
    ['Summer Sale', 'banner', '["US","GB","AU"]', '["en-US","en-GB"]'],
    ['Spring Festival', 'banner', '["CN","SG"]', '["zh-CN"]']
  ];
  
  const stmt5 = db.prepare('INSERT OR IGNORE INTO ad_campaigns (name, type, target_countries, target_languages) VALUES (?,?,?,?)');
  campaigns.forEach(c => stmt5.run(c));
  stmt5.finalize();

  const variants = [
    [1, 'en-US', 'US', 'Summer Sale: 50% Off', 'Amazing deals on everything', 'Shop Now', '/ads/summer.jpg', '/promo', 'Summer sale! Fifty percent off everything. Shop now!'],
    [2, 'zh-CN', 'CN', '春节大促销', '精选商品低至五折', '立即选购', '/ads/cny.jpg', '/promo', '春节大促销开始啦！立即选购！']
  ];
  
  const stmt6 = db.prepare('INSERT OR IGNORE INTO ad_variants (campaign_id, language_code, country_code, headline, body, cta_text, image_url, landing_page_path, audio_script) VALUES (?,?,?,?,?,?,?,?,?)');
  variants.forEach(v => stmt6.run(v));
  stmt6.finalize();
});

// Geo detection
const detectLocale = (req, res, next) => {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const geo = geoip.lookup(ip);
  
  let locale = req.query.lang || req.headers['accept-language']?.split(',')[0] || 'en-US';
  
  if (geo?.country) {
    const map = {
      'US': 'en-US', 'CN': 'zh-CN', 'IN': 'hi', 'BR': 'pt-BR',
      'RU': 'ru', 'JP': 'ja', 'DE': 'de', 'GB': 'en-GB',
      'FR': 'fr', 'IT': 'it'
    };
    locale = map[geo.country] || locale;
  }
  
  req.setLocale(locale);
  req.userCountry = geo?.country || 'US';
  req.userLanguage = locale;
  next();
};

app.use(detectLocale);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.ip,
  handler: (req, res) => {
    res.status(429).json({ error: 'Too many attempts, please try again later' });
  }
});

// Products endpoint
app.get('/api/products', (req, res) => {
  const country = req.query.country || req.userCountry;
  const lang = req.userLanguage;
  
  db.all(`
    SELECT p.id, p.sku, p.image_url,
      COALESCE(pt.name, 'Product') as name,
      COALESCE(pt.description, '') as description,
      p.base_price as price, 'USD' as currency
    FROM products p
    LEFT JOIN product_translations pt ON p.id = pt.product_id AND pt.language_code = ?
    WHERE p.is_active = 1
    LIMIT 20
  `, [lang], (err, products) => {
    if (err) return res.status(500).json({ error: err.message });
    
    res.json({
      products: products.map(p => ({
        ...p,
        price_formatted: new Intl.NumberFormat(lang, {
          style: 'currency', currency: p.currency
        }).format(p.price)
      })),
      meta: { country, language: lang }
    });
  });
});

// Ads endpoint
app.get('/api/ads', (req, res) => {
  const country = req.userCountry;
  const lang = req.userLanguage;
  
  db.get(`
    SELECT av.* FROM ad_variants av
    JOIN ad_campaigns ac ON av.campaign_id = ac.id
    WHERE ac.is_active = 1
      AND (av.country_code = ? OR av.country_code IS NULL)
      AND (av.language_code = ? OR av.language_code IS NULL)
    ORDER BY RANDOM() LIMIT 1
  `, [country, lang], (err, ad) => {
    if (err || !ad) {
      return res.json({
        headline: 'Welcome to GlobalMarket',
        body: 'Discover products from around the world',
        cta: 'Start Shopping',
        image_url: 'https://via.placeholder.com/800x400/667eea/ffffff?text=Welcome',
        landing_page: '/products'
      });
    }
    
    res.json({
      id: ad.id,
      headline: ad.headline,
      body: ad.body,
      cta: ad.cta_text,
      image_url: ad.image_url,
      landing_page: ad.landing_page_path,
      audio_script: ad.audio_script
    });
  });
});

// Registration config
app.get('/api/register/config', (req, res) => {
  const country = req.userCountry;
  const isEU = ['DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'IE'].includes(country);
  
  res.json({
    country,
    language: req.userLanguage,
    fields: {
      name: { required: true, label: 'Full Name' },
      phone: { required: true, label: 'Phone Number', placeholder: getPhonePlaceholder(country) },
      email: { required: true, label: 'Email Address' },
      password: { required: true, label: 'Password', min_length: 8 }
    },
    consent: {
      terms: 'I agree to the Terms of Service and Privacy Policy',
      marketing: 'Send me promotional emails',
      gdpr: isEU ? 'I consent to data processing under GDPR' : null
    }
  });
});

function getPhonePlaceholder(country) {
  const map = {
    'US': '+1 (555) 123-4567', 'CN': '+86 138 1234 5678', 'IN': '+91 98765 43210',
    'GB': '+44 7700 900000', 'DE': '+49 151 12345678', 'FR': '+33 6 12 34 56 78',
    'JP': '+81 90-1234-5678', 'BR': '+55 11 91234-5678', 'RU': '+7 912 345-67-89',
    'IT': '+39 312 345 6789'
  };
  return map[country] || '+1 (555) 123-4567';
}

// Registration endpoint
app.post('/api/register', limiter, async (req, res) => {
  const { name, phone, email, password, country_code, consent_marketing, consent_gdpr } = req.body;
  const country = country_code || req.userCountry;
  const lang = req.userLanguage;
  
  const errors = [];
  if (!name || name.length < 2) errors.push({ field: 'name', message: 'Name too short' });
  if (!email?.includes('@')) errors.push({ field: 'email', message: 'Invalid email' });
  if (password.length < 8) errors.push({ field: 'password', message: 'Password must be 8+ characters' });
  
  if (errors.length > 0) {
    return res.status(400).json({ success: false, errors });
  }
  
  try {
    const hash = await bcrypt.hash(password, 12);
    
    const stmt = db.prepare(`
      INSERT INTO users (country_code, language_preference, name, phone, email, password_hash, marketing_consent, gdpr_consent)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(country, lang, name, phone, email, hash, consent_marketing ? 1 : 0, consent_gdpr ? 1 : 0, function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(409).json({ success: false, error: 'Email already registered' });
        }
        throw err;
      }
      
      res.json({
        success: true,
        message: 'Account created! Please verify your email.',
        user_id: this.lastID
      });
    });
    
    stmt.finalize();
  } catch (error) {
    res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    version: '1.0.0',
    password_policy: '8 characters minimum',
    timestamp: new Date().toISOString()
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('🌍 Server running on port ' + PORT);
});
