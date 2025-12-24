const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function createGiftScreenshot() {
  const outputDir = path.join(__dirname, '..', 'assets', 'screenshots');
  
  // Screenshot 3: Gift Cards (fixed XML entities)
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
    <circle cx="210" cy="360" r="50" fill="#00D4AA" fill-opacity="0.2"/>
    <text x="210" y="380" font-family="Arial" font-size="48" fill="#00D4AA" text-anchor="middle">★</text>
    <text x="210" y="480" font-family="Arial Black, Arial" font-size="72" font-weight="900" fill="#FFFFFF" text-anchor="middle">3</text>
    <text x="210" y="530" font-family="Arial" font-size="22" fill="#666" text-anchor="middle">months</text>
    <text x="210" y="580" font-family="Arial" font-size="16" fill="#555" text-anchor="middle">1 tee every month</text>
    <text x="210" y="660" font-family="Arial Black, Arial" font-size="36" font-weight="700" fill="#00D4AA" text-anchor="middle">$74.99</text>
    
    <!-- Gift Card 2: 6 Months (Selected) -->
    <rect x="390" y="280" width="300" height="420" rx="30" fill="#151515" stroke="#7C4DFF" stroke-width="4"/>
    <circle cx="540" cy="360" r="50" fill="#7C4DFF" fill-opacity="0.2"/>
    <text x="540" y="380" font-family="Arial" font-size="48" fill="#7C4DFF" text-anchor="middle">★</text>
    <text x="540" y="480" font-family="Arial Black, Arial" font-size="72" font-weight="900" fill="#FFFFFF" text-anchor="middle">6</text>
    <text x="540" y="530" font-family="Arial" font-size="22" fill="#666" text-anchor="middle">months</text>
    <text x="540" y="580" font-family="Arial" font-size="16" fill="#555" text-anchor="middle">1 tee every month</text>
    <text x="540" y="660" font-family="Arial Black, Arial" font-size="36" font-weight="700" fill="#7C4DFF" text-anchor="middle">$149.99</text>
    <circle cx="620" cy="310" r="22" fill="#7C4DFF"/>
    <text x="620" y="318" font-family="Arial" font-size="20" fill="#FFFFFF" text-anchor="middle">✓</text>
    
    <!-- Gift Card 3: 12 Months -->
    <rect x="720" y="280" width="300" height="420" rx="30" fill="#151515" stroke="#FF3366" stroke-width="3"/>
    <circle cx="870" cy="360" r="50" fill="#FF3366" fill-opacity="0.2"/>
    <text x="870" y="380" font-family="Arial" font-size="48" fill="#FF3366" text-anchor="middle">★</text>
    <text x="870" y="480" font-family="Arial Black, Arial" font-size="72" font-weight="900" fill="#FFFFFF" text-anchor="middle">12</text>
    <text x="870" y="530" font-family="Arial" font-size="22" fill="#666" text-anchor="middle">months</text>
    <text x="870" y="580" font-family="Arial" font-size="16" fill="#555" text-anchor="middle">1 tee every month</text>
    <text x="870" y="660" font-family="Arial Black, Arial" font-size="36" font-weight="700" fill="#FF3366" text-anchor="middle">$249.99</text>
    
    <!-- Continue Button -->
    <rect x="60" y="800" width="960" height="100" rx="50" fill="url(#purpleGrad)"/>
    <text x="540" y="865" font-family="Arial Black, Arial" font-size="36" font-weight="700" fill="#FFFFFF" text-anchor="middle">Next</text>
    
    <!-- Message -->
    <text x="540" y="1050" font-family="Arial" font-size="36" fill="#FFFFFF" text-anchor="middle">Give the gift of surprise</text>
    <text x="540" y="1120" font-family="Arial" font-size="28" fill="#666" text-anchor="middle">Perfect for birthdays, holidays and more</text>
    
    <!-- Features -->
    <rect x="150" y="1250" width="780" height="200" rx="30" fill="#151515"/>
    <text x="540" y="1330" font-family="Arial" font-size="24" fill="#FFFFFF" text-anchor="middle">They get a unique code to redeem</text>
    <text x="540" y="1380" font-family="Arial" font-size="24" fill="#666" text-anchor="middle">No address needed - they choose their size!</text>
    
    <!-- Bottom nav bar -->
    <rect x="0" y="1770" width="1080" height="150" fill="#000000"/>
    <text x="270" y="1850" font-family="Arial" font-size="28" fill="#666" text-anchor="middle">Home</text>
    <text x="540" y="1850" font-family="Arial" font-size="28" fill="#666" text-anchor="middle">Tees</text>
    <text x="810" y="1850" font-family="Arial" font-size="28" fill="#FF3366" text-anchor="middle">Gift</text>
  </svg>`;

  try {
    await sharp(Buffer.from(giftSVG))
      .resize(1080, 1920)
      .png()
      .toFile(path.join(outputDir, 'screenshot_3_gift.png'));
    console.log('✅ Generated screenshot_3_gift.png');
  } catch (error) {
    console.error('❌ Failed:', error.message);
  }
}

createGiftScreenshot().catch(console.error);
