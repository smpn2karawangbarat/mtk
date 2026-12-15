/* ========================================
   TIMBANGAN.JS - Visualisasi Timbangan SVG
   ======================================== */

// Update timbangan display
function updateTimbangan(state) {
  const leftText = document.getElementById('left-text');
  const rightText = document.getElementById('right-text');
  const beam = document.getElementById('beam');
  const balanceText = document.getElementById('balance-text');
  
  // Update text
  const leftStr = termsToString(state.kiri.terms);
  const rightStr = termsToString(state.kanan.terms);
  
  leftText.textContent = leftStr;
  rightText.textContent = rightStr;
  
  // Update beam tilt (animasi keseimbangan)
  const leftVal = evaluateTerms(state.kiri.terms, state.x);
  const rightVal = evaluateTerms(state.kanan.terms, state.x);
  
  const diff = leftVal - rightVal;
  const tilt = Math.max(-15, Math.min(15, diff * 2)); // Max tilt ±15 degrees
  
  beam.style.transform = `rotate(${tilt}deg)`;
  beam.style.transformOrigin = '400px 200px';
  
  // Update balance text
  if (Math.abs(diff) < 0.001) {
    balanceText.textContent = 'SEIMBANG ✓';
    balanceText.setAttribute('fill', '#16a34a');
  } else if (diff > 0) {
    balanceText.textContent = 'KIRI LEBIH BERAT';
    balanceText.setAttribute('fill', '#dc2626');
  } else {
    balanceText.textContent = 'KANAN LEBIH BERAT';
    balanceText.setAttribute('fill', '#dc2626');
  }
}

// Evaluate terms with x value (for visualization only)
function evaluateTerms(terms, xVal) {
  return terms.reduce((sum, t) => {
    if (t.var === 'x') {
      return sum + t.coef * xVal;
    } else {
      return sum + t.coef;
    }
  }, 0);
}

// Animate celebration
function animateCelebration() {
  const svg = document.getElementById('timbangan-svg');
  
  // Create confetti elements
  for (let i = 0; i < 20; i++) {
    const confetti = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    confetti.setAttribute('r', '5');
    confetti.setAttribute('cx', 200 + Math.random() * 400);
    confetti.setAttribute('cy', '100');
    confetti.setAttribute('fill', ['#ec4899', '#fbbf24', '#3b82f6', '#10b981'][Math.floor(Math.random() * 4)]);
    
    svg.appendChild(confetti);
    
    // Animate
    const duration = 1000 + Math.random() * 500;
    const endX = Number(confetti.getAttribute('cx')) + (Math.random() - 0.5) * 100;
    const endY = 350 + Math.random() * 50;
    
    confetti.style.transition = `all ${duration}ms ease-out`;
    confetti.style.opacity = '0';
    
    setTimeout(() => {
      confetti.setAttribute('cx', String(endX));
      confetti.setAttribute('cy', String(endY));
    }, 50);
    
    setTimeout(() => {
      confetti.remove();
    }, duration + 100);
  }
  
  // Beam bounce
  const beam = document.getElementById('beam');
  beam.style.transition = 'transform 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55)';
  beam.style.transform = 'scale(1.1) rotate(0deg)';
  
  setTimeout(() => {
    beam.style.transform = 'scale(1) rotate(0deg)';
  }, 300);
}
