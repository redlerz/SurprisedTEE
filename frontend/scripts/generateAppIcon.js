const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// T-shirt SVG path (simple, clean design)
const createTShirtSVG = (size, tshirtColor = '#FF3366', bgColor = '#000000') => {
  const scale = size / 512;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="tshirtGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#FF3366;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#FF6B6B;stop-opacity:1" />
    </linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="8" result="coloredBlur"/>
      <feMerge>
        <feMergeNode in="coloredBlur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  
  <!-- Background -->
  <rect width="512" height="512" fill="${bgColor}" rx="100" ry="100"/>
  
  <!-- T-shirt body -->
  <g transform="translate(256, 276)" filter="url(#glow)">
    <!-- Main body -->
    <path d="M-85 -120 L-85 140 Q-85 150 -75 150 L75 150 Q85 150 85 140 L85 -120" 
          fill="url(#tshirtGradient)" stroke="none"/>
    
    <!-- Left sleeve -->
    <path d="M-85 -120 L-140 -70 L-140 -20 Q-140 -10 -130 -10 L-85 -30 Z" 
          fill="url(#tshirtGradient)" stroke="none"/>
    
    <!-- Right sleeve -->
    <path d="M85 -120 L140 -70 L140 -20 Q140 -10 130 -10 L85 -30 Z" 
          fill="url(#tshirtGradient)" stroke="none"/>
    
    <!-- Collar (V-neck) -->
    <path d="M-35 -120 Q0 -80 35 -120" 
          fill="${bgColor}" stroke="none"/>
    
    <!-- Shoulder connection -->
    <path d="M-85 -120 L-35 -120 Q-55 -140 -85 -120" 
          fill="url(#tshirtGradient)" stroke="none"/>
    <path d="M85 -120 L35 -120 Q55 -140 85 -120" 
          fill="url(#tshirtGradient)" stroke="none"/>
  </g>
  
  <!-- Subtle shine effect -->
  <ellipse cx="210" cy="200" rx="30" ry="60" fill="rgba(255,255,255,0.1)" transform="rotate(-20)"/>
</svg>`;
};

// Create alternative icon design (more modern/rounded)
const createModernTShirtSVG = (size) => {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0a0a0a"/>
      <stop offset="100%" style="stop-color:#151515"/>
    </linearGradient>
    <linearGradient id="tee" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#FF3366"/>
      <stop offset="50%" style="stop-color:#FF4B7B"/>
      <stop offset="100%" style="stop-color:#FF6B8A"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="4" stdDeviation="12" flood-color="#FF3366" flood-opacity="0.4"/>
    </filter>
  </defs>
  
  <!-- Rounded background -->
  <rect width="512" height="512" fill="url(#bg)" rx="110"/>
  
  <!-- T-shirt icon -->
  <g transform="translate(256, 270)" filter="url(#shadow)">
    <!-- T-shirt shape (simplified, iconic) -->
    <path d="
      M-90 -130 
      L-130 -90 
      L-130 -30 
      L-90 -50 
      L-90 140 
      Q-90 155 -75 155 
      L75 155 
      Q90 155 90 140 
      L90 -50 
      L130 -30 
      L130 -90 
      L90 -130 
      L50 -130 
      Q30 -100 0 -100 
      Q-30 -100 -50 -130 
      Z
    " fill="url(#tee)" stroke="none"/>
    
    <!-- Collar detail -->
    <ellipse cx="0" cy="-115" rx="50" ry="20" fill="#0a0a0a"/>
  </g>
</svg>`;
};

// Generate all icon sizes
async function generateIcons() {
  const outputDir = path.join(__dirname, '..', 'assets', 'images');
  
  // Ensure output directory exists
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const sizes = [
    { name: 'icon.png', size: 1024 },
    { name: 'adaptive-icon.png', size: 1024 },
    { name: 'favicon.png', size: 48 },
    { name: 'splash-icon.png', size: 288 },
  ];

  console.log('🎨 Generating SURPRISEtee app icons...\n');

  for (const { name, size } of sizes) {
    const svgContent = createModernTShirtSVG(size);
    const outputPath = path.join(outputDir, name);
    
    try {
      await sharp(Buffer.from(svgContent))
        .resize(size, size)
        .png()
        .toFile(outputPath);
      
      console.log(`✅ Generated ${name} (${size}x${size})`);
    } catch (error) {
      console.error(`❌ Failed to generate ${name}:`, error.message);
    }
  }

  // Generate Play Store feature graphic (1024x500)
  const featureGraphicSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
    <defs>
      <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#0a0a0a"/>
        <stop offset="100%" style="stop-color:#1a1a1a"/>
      </linearGradient>
      <linearGradient id="teeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#FF3366"/>
        <stop offset="100%" style="stop-color:#FF6B6B"/>
      </linearGradient>
    </defs>
    
    <!-- Background -->
    <rect width="1024" height="500" fill="url(#bgGrad)"/>
    
    <!-- T-shirt icon on left -->
    <g transform="translate(200, 250) scale(0.8)">
      <path d="
        M-90 -130 L-130 -90 L-130 -30 L-90 -50 L-90 140 Q-90 155 -75 155 
        L75 155 Q90 155 90 140 L90 -50 L130 -30 L130 -90 L90 -130 
        L50 -130 Q30 -100 0 -100 Q-30 -100 -50 -130 Z
      " fill="url(#teeGrad)"/>
      <ellipse cx="0" cy="-115" rx="50" ry="20" fill="#0a0a0a"/>
    </g>
    
    <!-- Brand text -->
    <text x="400" y="200" font-family="Arial Black, Arial" font-size="72" font-weight="900" fill="#FFFFFF" letter-spacing="8">SURPRISE</text>
    <text x="400" y="280" font-family="Arial Black, Arial" font-size="72" font-weight="900" fill="#FF3366" letter-spacing="8">tee</text>
    <text x="400" y="340" font-family="Arial" font-size="24" fill="#666666" letter-spacing="3">MYSTERY TEES. MONTHLY DROPS.</text>
  </svg>`;

  try {
    await sharp(Buffer.from(featureGraphicSVG))
      .resize(1024, 500)
      .png()
      .toFile(path.join(outputDir, 'feature-graphic.png'));
    console.log('✅ Generated feature-graphic.png (1024x500)');
  } catch (error) {
    console.error('❌ Failed to generate feature graphic:', error.message);
  }

  console.log('\n🎉 Icon generation complete!');
}

generateIcons().catch(console.error);
