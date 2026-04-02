// server.js - Global Platform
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
// Serve static files from public folder
app.use(express.static('public'));

// Serve index.html at root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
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
  console.log(`🌍 Server running on port ${PORT}`);
});
