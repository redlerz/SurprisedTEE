const sharp = require('sharp');
const path = require('path');

// Create neon ring icon with t-shirt (like the reference image)
const createNeonRingIconSVG = (size) => {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <!-- Neon glow filter -->
    <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="8" result="blur1"/>
      <feGaussianBlur stdDeviation="16" result="blur2"/>
      <feMerge>
        <feMergeNode in="blur2"/>
        <feMergeNode in="blur1"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    
    <!-- T-shirt glow -->
    <filter id="teeGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="6" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  
  <!-- Dark background with rounded corners -->
  <rect width="512" height="512" fill="#0a0a0a" rx="100"/>
  
  <!-- Neon ring circle (outline only) -->
  <circle 
    cx="256" 
    cy="256" 
    r="170" 
    fill="none" 
    stroke="#FF3366" 
    stroke-width="6"
    filter="url(#neonGlow)"
  />
  
  <!-- Inner subtle glow ring -->
  <circle 
    cx="256" 
    cy="256" 
    r="170" 
    fill="none" 
    stroke="#FF3366" 
    stroke-width="2"
    opacity="0.5"
  />
  
  <!-- T-shirt icon (pink, matching the circle) -->
  <g transform="translate(256, 265)" filter="url(#teeGlow)">
    <path d="
      M-65 -95 
      L-100 -60 
      L-100 -15 
      L-65 -32 
      L-65 100 
      Q-65 110 -55 110 
      L55 110 
      Q65 110 65 100 
      L65 -32 
      L100 -15 
      L100 -60 
      L65 -95 
      L38 -95 
      Q22 -72 0 -72 
      Q-22 -72 -38 -95 
      Z
    " fill="#FF3366" stroke="none"/>
    
    <!-- Collar (darker pink/maroon) -->
    <ellipse cx="0" cy="-84" rx="38" ry="14" fill="#8B1538"/>
  </g>
</svg>`;
};

// Generate icons
async function generateNeonRingIcons() {
  const outputDir = path.join(__dirname, '..', 'assets', 'images');
  const downloadDir = '/app/backend/static/downloads';
  
  console.log('🎨 Generating neon ring SURPRISEtee icons...\n');

  const sizes = [
    { name: 'icon.png', size: 1024 },
    { name: 'adaptive-icon.png', size: 1024 },
  ];

  for (const { name, size } of sizes) {
    const svgContent = createNeonRingIconSVG(size);
    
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

  console.log('\n🎉 Neon ring icon generation complete!');
}

generateNeonRingIcons().catch(console.error);
