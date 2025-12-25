const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Create circular icon with t-shirt
const createCircularIconSVG = (size) => {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0a0a0a"/>
      <stop offset="100%" style="stop-color:#151515"/>
    </linearGradient>
    <linearGradient id="circleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#FF3366"/>
      <stop offset="100%" style="stop-color:#FF6B8A"/>
    </linearGradient>
    <linearGradient id="teeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#FFFFFF"/>
      <stop offset="100%" style="stop-color:#F0F0F0"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="8" flood-color="#FF3366" flood-opacity="0.5"/>
    </filter>
    <filter id="innerShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="#000000" flood-opacity="0.3"/>
    </filter>
  </defs>
  
  <!-- Rounded square background -->
  <rect width="512" height="512" fill="url(#bgGrad)" rx="110"/>
  
  <!-- Outer circle glow -->
  <circle cx="256" cy="256" r="195" fill="none" stroke="#FF3366" stroke-width="2" opacity="0.3"/>
  
  <!-- Main pink circle -->
  <circle cx="256" cy="256" r="175" fill="url(#circleGrad)" filter="url(#shadow)"/>
  
  <!-- Inner circle highlight -->
  <circle cx="256" cy="256" r="165" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2"/>
  
  <!-- T-shirt icon (white on pink) -->
  <g transform="translate(256, 265)" filter="url(#innerShadow)">
    <!-- T-shirt shape -->
    <path d="
      M-70 -100 
      L-105 -65 
      L-105 -15 
      L-70 -35 
      L-70 110 
      Q-70 120 -60 120 
      L60 120 
      Q70 120 70 110 
      L70 -35 
      L105 -15 
      L105 -65 
      L70 -100 
      L40 -100 
      Q25 -75 0 -75 
      Q-25 -75 -40 -100 
      Z
    " fill="url(#teeGrad)" stroke="none"/>
    
    <!-- Collar -->
    <ellipse cx="0" cy="-88" rx="40" ry="16" fill="#FF3366"/>
  </g>
</svg>`;
};

// Generate icons
async function generateCircularIcons() {
  const outputDir = path.join(__dirname, '..', 'assets', 'images');
  const downloadDir = '/app/backend/static/downloads';
  
  console.log('🎨 Generating circular SURPRISEtee icons...\n');

  const sizes = [
    { name: 'icon.png', size: 1024 },
    { name: 'adaptive-icon.png', size: 1024 },
  ];

  for (const { name, size } of sizes) {
    const svgContent = createCircularIconSVG(size);
    
    try {
      // Save to assets/images
      await sharp(Buffer.from(svgContent))
        .resize(size, size)
        .png()
        .toFile(path.join(outputDir, name));
      
      // Also save to downloads folder
      await sharp(Buffer.from(svgContent))
        .resize(size, size)
        .png()
        .toFile(path.join(downloadDir, name));
      
      console.log(`✅ Generated ${name} (${size}x${size})`);
    } catch (error) {
      console.error(`❌ Failed to generate ${name}:`, error.message);
    }
  }

  console.log('\n🎉 Circular icon generation complete!');
}

generateCircularIcons().catch(console.error);
