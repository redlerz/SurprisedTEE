const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Create screenshot frames/mockups
async function createPlayStoreScreenshots() {
  const outputDir = path.join(__dirname, '..', 'assets', 'screenshots');
  
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  console.log('📱 Creating Play Store marketing screenshots...\n');

  // Screenshot 1: Hero/Home Screen mockup
  const heroSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="bgGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" style="stop-color:#1a1a1a"/>
        <stop offset="100%" style="stop-color:#0a0a0a"/>
      </linearGradient>
      <linearGradient id="pinkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" style="stop-color:#FF3366"/>
        <stop offset="100%" style="stop-color:#FF6B6B"/>
      </linearGradient>
      <filter id="glow">
        <feGaussianBlur stdDeviation="15" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    
    <!-- Background -->
    <rect width="1080" height="1920" fill="url(#bgGrad)"/>
    
    <!-- Header text -->
    <text x="540" y="180" font-family="Arial Black, Arial" font-size="48" font-weight="900" fill="#666" text-anchor="middle" letter-spacing="8">MYSTERY TEES. MONTHLY DROPS.</text>
    
    <!-- Logo circle -->
    <circle cx="540" cy="450" r="120" fill="#1a1a1a" stroke="#FF3366" stroke-width="4"/>
    <g transform="translate(540, 450) scale(0.7)" filter="url(#glow)">
      <path d="M-90 -130 L-130 -90 L-130 -30 L-90 -50 L-90 140 Q-90 155 -75 155 L75 155 Q90 155 90 140 L90 -50 L130 -30 L130 -90 L90 -130 L50 -130 Q30 -100 0 -100 Q-30 -100 -50 -130 Z" fill="url(#pinkGrad)"/>
      <ellipse cx="0" cy="-115" rx="50" ry="20" fill="#0a0a0a"/>
    </g>
    
    <!-- Brand Name -->
    <text x="540" y="700" font-family="Arial Black, Arial" font-size="96" font-weight="900" fill="#FFFFFF" text-anchor="middle" letter-spacing="10">SURPRISE</text>
    <text x="540" y="800" font-family="Arial Black, Arial" font-size="96" font-weight="900" fill="#FF3366" text-anchor="middle" letter-spacing="10">tee</text>
    
    <!-- CTA Button -->
    <rect x="260" y="920" width="560" height="100" rx="50" fill="url(#pinkGrad)"/>
    <text x="540" y="985" font-family="Arial Black, Arial" font-size="36" font-weight="800" fill="#FFFFFF" text-anchor="middle" letter-spacing="4">⚡ DROP ME TEES</text>
    
    <!-- Stats section -->
    <rect x="100" y="1120" width="880" height="140" rx="30" fill="#151515"/>
    <text x="280" y="1180" font-family="Arial Black, Arial" font-size="48" font-weight="800" fill="#FFFFFF" text-anchor="middle">1-3</text>
    <text x="280" y="1220" font-family="Arial" font-size="20" fill="#666" text-anchor="middle" letter-spacing="2">TEES/MO</text>
    <text x="540" y="1180" font-family="Arial Black, Arial" font-size="48" font-weight="800" fill="#FFFFFF" text-anchor="middle">XS-3XL</text>
    <text x="540" y="1220" font-family="Arial" font-size="20" fill="#666" text-anchor="middle" letter-spacing="2">SIZES</text>
    <text x="800" y="1180" font-family="Arial Black, Arial" font-size="48" font-weight="800" fill="#FFFFFF" text-anchor="middle">100%</text>
    <text x="800" y="1220" font-family="Arial" font-size="20" fill="#666" text-anchor="middle" letter-spacing="2">SURPRISE</text>
    
    <!-- Dividers -->
    <rect x="410" y="1150" width="2" height="80" fill="#333"/>
    <rect x="670" y="1150" width="2" height="80" fill="#333"/>
    
    <!-- How it works section -->
    <text x="540" y="1380" font-family="Arial Black, Arial" font-size="28" font-weight="700" fill="#666" text-anchor="middle" letter-spacing="6">HOW IT WORKS</text>
    
    <!-- Steps -->
    <circle cx="280" cy="1520" r="60" fill="#FF336620"/>
    <text x="280" y="1540" font-family="Arial" font-size="40" fill="#FF3366" text-anchor="middle">📏</text>
    <text x="280" y="1620" font-family="Arial" font-size="24" font-weight="600" fill="#FFFFFF" text-anchor="middle">Pick size</text>
    
    <circle cx="540" cy="1520" r="60" fill="#00D4AA20"/>
    <text x="540" y="1540" font-family="Arial" font-size="40" fill="#00D4AA" text-anchor="middle">💳</text>
    <text x="540" y="1620" font-family="Arial" font-size="24" font-weight="600" fill="#FFFFFF" text-anchor="middle">Subscribe</text>
    
    <circle cx="800" cy="1520" r="60" fill="#7C4DFF20"/>
    <text x="800" y="1540" font-family="Arial" font-size="40" fill="#7C4DFF" text-anchor="middle">🎁</text>
    <text x="800" y="1620" font-family="Arial" font-size="24" font-weight="600" fill="#FFFFFF" text-anchor="middle">Unwrap</text>
    
    <!-- Arrows -->
    <text x="410" y="1520" font-family="Arial" font-size="24" fill="#444" text-anchor="middle">→</text>
    <text x="670" y="1520" font-family="Arial" font-size="24" fill="#444" text-anchor="middle">→</text>
    
    <!-- Bottom nav bar -->
    <rect x="0" y="1770" width="1080" height="150" fill="#000000"/>
    <circle cx="180" cy="1840" r="25" fill="transparent" stroke="#FF3366" stroke-width="3"/>
    <text x="180" y="1845" font-family="Arial" font-size="24" fill="#FF3366" text-anchor="middle">🏠</text>
    <text x="380" y="1845" font-family="Arial" font-size="24" fill="#666" text-anchor="middle">👕</text>
    <text x="580" y="1845" font-family="Arial" font-size="24" fill="#666" text-anchor="middle">🎁</text>
    <text x="780" y="1845" font-family="Arial" font-size="24" fill="#666" text-anchor="middle">👤</text>
  </svg>`;

  // Screenshot 2: Subscription Plans
  const plansSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="bgGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" style="stop-color:#0a0a0a"/>
        <stop offset="100%" style="stop-color:#0a0a0a"/>
      </linearGradient>
      <linearGradient id="pinkGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" style="stop-color:#FF3366"/>
        <stop offset="100%" style="stop-color:#FF6B6B"/>
      </linearGradient>
    </defs>
    
    <rect width="1080" height="1920" fill="url(#bgGrad2)"/>
    
    <!-- Progress bar -->
    <rect x="60" y="80" width="200" height="8" rx="4" fill="#FF3366"/>
    <rect x="280" y="80" width="200" height="8" rx="4" fill="#333"/>
    <rect x="500" y="80" width="200" height="8" rx="4" fill="#333"/>
    <rect x="720" y="80" width="200" height="8" rx="4" fill="#333"/>
    
    <!-- Title -->
    <text x="60" y="220" font-family="Arial Black, Arial" font-size="64" font-weight="800" fill="#FFFFFF">How many tees?</text>
    
    <!-- Plan Cards -->
    <!-- Starter -->
    <rect x="60" y="320" width="300" height="400" rx="30" fill="#151515" stroke="#333" stroke-width="3"/>
    <text x="210" y="420" font-family="Arial Black, Arial" font-size="96" font-weight="900" fill="#FFFFFF" text-anchor="middle">1</text>
    <text x="210" y="470" font-family="Arial" font-size="24" fill="#666" text-anchor="middle">tee/mo</text>
    <text x="210" y="580" font-family="Arial Black, Arial" font-size="40" font-weight="700" fill="#00D4AA" text-anchor="middle">$29.99</text>
    
    <!-- Regular (Popular) -->
    <rect x="390" y="320" width="300" height="400" rx="30" fill="#1a1a1a" stroke="#FF3366" stroke-width="4"/>
    <rect x="480" y="295" width="120" height="40" rx="15" fill="#FF3366"/>
    <text x="540" y="322" font-family="Arial Black, Arial" font-size="18" font-weight="800" fill="#FFFFFF" text-anchor="middle">POPULAR</text>
    <text x="540" y="420" font-family="Arial Black, Arial" font-size="96" font-weight="900" fill="#FFFFFF" text-anchor="middle">2</text>
    <text x="540" y="470" font-family="Arial" font-size="24" fill="#666" text-anchor="middle">tees/mo</text>
    <text x="540" y="580" font-family="Arial Black, Arial" font-size="40" font-weight="700" fill="#00D4AA" text-anchor="middle">$44.99</text>
    <circle cx="620" cy="360" r="22" fill="#FF3366"/>
    <text x="620" y="368" font-family="Arial" font-size="20" fill="#000" text-anchor="middle">✓</text>
    
    <!-- Super -->
    <rect x="720" y="320" width="300" height="400" rx="30" fill="#151515" stroke="#333" stroke-width="3"/>
    <text x="870" y="420" font-family="Arial Black, Arial" font-size="96" font-weight="900" fill="#FFFFFF" text-anchor="middle">3</text>
    <text x="870" y="470" font-family="Arial" font-size="24" fill="#666" text-anchor="middle">tees/mo</text>
    <text x="870" y="580" font-family="Arial Black, Arial" font-size="40" font-weight="700" fill="#00D4AA" text-anchor="middle">$69.99</text>
    
    <!-- Continue Button -->
    <rect x="60" y="820" width="960" height="100" rx="50" fill="url(#pinkGrad2)"/>
    <text x="540" y="885" font-family="Arial Black, Arial" font-size="36" font-weight="700" fill="#FFFFFF" text-anchor="middle">Next →</text>
    
    <!-- Benefits -->
    <text x="540" y="1100" font-family="Arial" font-size="32" fill="#666" text-anchor="middle">✨ Every tee is a surprise</text>
    <text x="540" y="1170" font-family="Arial" font-size="32" fill="#666" text-anchor="middle">🚚 Free shipping included</text>
    <text x="540" y="1240" font-family="Arial" font-size="32" fill="#666" text-anchor="middle">❌ Cancel anytime</text>
    
    <!-- Bottom nav -->
    <rect x="0" y="1770" width="1080" height="150" fill="#000000"/>
  </svg>`;

  // Screenshot 3: Gift Cards
  const giftSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <defs>
      <linearGradient id="purpleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#7C4DFF"/>
        <stop offset="100%" style="stop-color:#448AFF"/>
      </linearGradient>
    </defs>
    
    <rect width="1080" height="1920" fill="#0a0a0a"/>
    
    <!-- Title -->
    <text x="60" y="180" font-family="Arial Black, Arial" font-size="64" font-weight="800" fill="#FFFFFF">Pick a gift</text>
    
    <!-- Gift Card 1: 3 Months -->
    <rect x="60" y="280" width="300" height="420" rx="30" fill="#151515" stroke="#00D4AA" stroke-width="3"/>
    <circle cx="210" cy="360" r="50" fill="#00D4AA20"/>
    <text x="210" y="375" font-family="Arial" font-size="40" fill="#00D4AA" text-anchor="middle">🎁</text>
    <text x="210" y="460" font-family="Arial Black, Arial" font-size="72" font-weight="900" fill="#FFFFFF" text-anchor="middle">3</text>
    <text x="210" y="510" font-family="Arial" font-size="22" fill="#666" text-anchor="middle">months</text>
    <text x="210" y="560" font-family="Arial" font-size="16" fill="#555" text-anchor="middle">1 tee every month</text>
    <text x="210" y="640" font-family="Arial Black, Arial" font-size="36" font-weight="700" fill="#00D4AA" text-anchor="middle">$74.99</text>
    
    <!-- Gift Card 2: 6 Months -->
    <rect x="390" y="280" width="300" height="420" rx="30" fill="#151515" stroke="#7C4DFF" stroke-width="4"/>
    <circle cx="540" cy="360" r="50" fill="#7C4DFF20"/>
    <text x="540" y="375" font-family="Arial" font-size="40" fill="#7C4DFF" text-anchor="middle">🎁</text>
    <text x="540" y="460" font-family="Arial Black, Arial" font-size="72" font-weight="900" fill="#FFFFFF" text-anchor="middle">6</text>
    <text x="540" y="510" font-family="Arial" font-size="22" fill="#666" text-anchor="middle">months</text>
    <text x="540" y="560" font-family="Arial" font-size="16" fill="#555" text-anchor="middle">1 tee every month</text>
    <text x="540" y="640" font-family="Arial Black, Arial" font-size="36" font-weight="700" fill="#7C4DFF" text-anchor="middle">$149.99</text>
    <circle cx="620" cy="310" r="22" fill="#7C4DFF"/>
    <text x="620" y="318" font-family="Arial" font-size="20" fill="#000" text-anchor="middle">✓</text>
    
    <!-- Gift Card 3: 12 Months -->
    <rect x="720" y="280" width="300" height="420" rx="30" fill="#151515" stroke="#FF3366" stroke-width="3"/>
    <circle cx="870" cy="360" r="50" fill="#FF336620"/>
    <text x="870" y="375" font-family="Arial" font-size="40" fill="#FF3366" text-anchor="middle">🎁</text>
    <text x="870" y="460" font-family="Arial Black, Arial" font-size="72" font-weight="900" fill="#FFFFFF" text-anchor="middle">12</text>
    <text x="870" y="510" font-family="Arial" font-size="22" fill="#666" text-anchor="middle">months</text>
    <text x="870" y="560" font-family="Arial" font-size="16" fill="#555" text-anchor="middle">1 tee every month</text>
    <text x="870" y="640" font-family="Arial Black, Arial" font-size="36" font-weight="700" fill="#FF3366" text-anchor="middle">$249.99</text>
    
    <!-- Continue Button -->
    <rect x="60" y="800" width="960" height="100" rx="50" fill="url(#purpleGrad)"/>
    <text x="540" y="865" font-family="Arial Black, Arial" font-size="36" font-weight="700" fill="#FFFFFF" text-anchor="middle">Next →</text>
    
    <!-- Message -->
    <text x="540" y="1050" font-family="Arial" font-size="36" fill="#FFFFFF" text-anchor="middle">🎁 Give the gift of surprise</text>
    <text x="540" y="1120" font-family="Arial" font-size="28" fill="#666" text-anchor="middle">Perfect for birthdays, holidays & more</text>
    
    <!-- Bottom nav -->
    <rect x="0" y="1770" width="1080" height="150" fill="#000000"/>
  </svg>`;

  // Screenshot 4: Success/Confirmation
  const successSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
    <rect width="1080" height="1920" fill="#0a0a0a"/>
    
    <!-- Success icon -->
    <circle cx="540" cy="400" r="100" fill="#00D4AA20"/>
    <circle cx="540" cy="400" r="80" fill="#00D4AA"/>
    <text x="540" y="420" font-family="Arial" font-size="64" fill="#FFFFFF" text-anchor="middle">✓</text>
    
    <!-- Title -->
    <text x="540" y="600" font-family="Arial Black, Arial" font-size="72" font-weight="900" fill="#FFFFFF" text-anchor="middle">You're in!</text>
    <text x="540" y="680" font-family="Arial" font-size="32" fill="#666" text-anchor="middle">Your first surprise drops soon</text>
    
    <!-- Details Card -->
    <rect x="100" y="800" width="880" height="350" rx="30" fill="#151515"/>
    
    <circle cx="200" cy="900" r="30" fill="#FF336620"/>
    <text x="200" y="910" font-family="Arial" font-size="28" fill="#FF3366" text-anchor="middle">👕</text>
    <text x="280" y="910" font-family="Arial" font-size="28" fill="#FFFFFF">2 tees/month</text>
    
    <circle cx="200" cy="1000" r="30" fill="#7C4DFF20"/>
    <text x="200" y="1010" font-family="Arial" font-size="28" fill="#7C4DFF" text-anchor="middle">📏</text>
    <text x="280" y="1010" font-family="Arial" font-size="28" fill="#FFFFFF">Size L</text>
    
    <circle cx="200" cy="1100" r="30" fill="#00D4AA20"/>
    <text x="200" y="1110" font-family="Arial" font-size="28" fill="#00D4AA" text-anchor="middle">✉️</text>
    <text x="280" y="1110" font-family="Arial" font-size="28" fill="#FFFFFF">Confirmation sent to email</text>
    
    <!-- Done Button -->
    <rect x="200" y="1300" width="680" height="90" rx="45" fill="transparent" stroke="#444" stroke-width="3"/>
    <text x="540" y="1360" font-family="Arial" font-size="32" font-weight="600" fill="#FFFFFF" text-anchor="middle">Done</text>
    
    <!-- Bottom nav -->
    <rect x="0" y="1770" width="1080" height="150" fill="#000000"/>
  </svg>`;

  const screenshots = [
    { name: 'screenshot_1_home.png', svg: heroSVG },
    { name: 'screenshot_2_plans.png', svg: plansSVG },
    { name: 'screenshot_3_gift.png', svg: giftSVG },
    { name: 'screenshot_4_success.png', svg: successSVG },
  ];

  for (const { name, svg } of screenshots) {
    try {
      await sharp(Buffer.from(svg))
        .resize(1080, 1920)
        .png()
        .toFile(path.join(outputDir, name));
      console.log(`✅ Generated ${name}`);
    } catch (error) {
      console.error(`❌ Failed to generate ${name}:`, error.message);
    }
  }

  console.log('\n🎉 Play Store screenshots complete!');
  console.log(`📁 Screenshots saved to: ${outputDir}`);
}

createPlayStoreScreenshots().catch(console.error);
