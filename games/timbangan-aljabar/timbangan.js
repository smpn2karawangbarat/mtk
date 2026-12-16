/* ========================================
   TIMBANGAN.JS - Visualisasi Timbangan SVG (PhET Style)
   ======================================== */

// Update timbangan display
function updateTimbangan(state) {
  const leftText = document.getElementById('left-text');
  const rightText = document.getElementById('right-text');
  const beam = document.getElementById('beam');
  const balanceText = document.getElementById('balance-text');
  
  // Update text dengan styling PhET
  // innerHTML + termsToHTML agar pecahan tampil susun atas-bawah (1/3 x)
  leftText.innerHTML = termsToHTML(state.kiri.terms);
  rightText.innerHTML = termsToHTML(state.kanan.terms);
  
  // Update beam tilt (animasi keseimbangan)
  const leftVal = evaluateTerms(state.kiri.terms, state.x);
  const rightVal = evaluateTerms(state.kanan.terms, state.x);
  
  const diff = leftVal - rightVal;
  const tilt = Math.abs(diff) < 1e-4 ? 0 : Math.max(-10, Math.min(10, diff * 1.5)); // Max tilt ±10 degrees
  
  beam.style.transform = `rotate(${tilt}deg)`;
  beam.style.transformOrigin = '200px 150px';
  
  // Update balance text & arrow
  if (Math.abs(diff) < 1e-4) {
    balanceText.textContent = '⬆ SEIMBANG';
    balanceText.setAttribute('fill', '#16a34a');
  } else {
    balanceText.textContent = '⚠ TIDAK SEIMBANG';
    balanceText.setAttribute('fill', '#ef4444');
  }
}

// Format terms untuk display (dengan visual kotak & lingkaran)
function formatTermsForDisplay(terms) {
  if (!terms || terms.length === 0) return '0';
  
  let parts = [];
  
  for (let i = 0; i < terms.length; i++) {
    const t = terms[i];
    if (t.coef === 0) continue;
    
    let str = '';
    
    if (t.var === 'x') {
      // Variabel x (kotak biru)
      if (Math.abs(t.coef) === 1) {
        str = t.coef === 1 ? 'x' : '-x';
      } else {
        str = t.coef + 'x';
      }
      str = '🟦' + str; // Indikator kotak biru
    } else {
      // Konstanta (koin kuning)
      str = '🟨' + t.coef;
    }
    
    if (i > 0 && t.coef > 0) {
      str = '+' + str;
    }
    
    parts.push(str);
  }
  
  return parts.join(' ') || '0';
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
  for (let i = 0; i < 30; i++) {
    const confetti = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    confetti.setAttribute('r', Math.random() * 5 + 3);
    confetti.setAttribute('cx', 80 + Math.random() * 240);
    confetti.setAttribute('cy', '40');
    confetti.setAttribute('fill', ['#ec4899', '#fbbf24', '#3b82f6', '#10b981', '#8b5cf6'][Math.floor(Math.random() * 5)]);
    
    svg.appendChild(confetti);
    
    // Animate
    const duration = 1000 + Math.random() * 500;
    const endX = Number(confetti.getAttribute('cx')) + (Math.random() - 0.5) * 150;
    const endY = 180 + Math.random() * 30;
    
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
  beam.style.transition = 'transform 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55)';
  beam.style.transform = 'scale(1.1) rotate(0deg)';
  
  setTimeout(() => {
    beam.style.transform = 'scale(1) rotate(0deg)';
  }, 400);
}
