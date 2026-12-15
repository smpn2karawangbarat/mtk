/* ========================================
   GENERATOR.JS - Generator Soal Aljabar
   ======================================== */

// Helper: Random non-zero dalam rentang [min, max] (lewati 0)
function randomNonZero(rand, min, max) {
  let val = Math.floor(rand() * (max - min + 1)) + min;
  if (val === 0) {
    val = rand() > 0.5 ? 1 : -1;
  }
  return val;
}

// Generate soal berdasarkan level
function generateSoal(level, soalKe = 1) {
  // Seed unik: kombinasi level + soalKe + timestamp + random
  // Ini memastikan soal selalu berbeda setiap kali dipanggil
  const seed = level * 10000 + soalKe * 100 + Date.now() % 1000 + Math.random();
  const random = seededRandom(seed);
  
  switch(level) {
    case 1: return generateLevel1(random);
    case 2: return generateLevel2(random);
    case 3: return generateLevel3(random);
    case 4: return generateLevel4(random);
    case 5: return generateLevel5(random);
    default: return generateLevel1(random);
  }
}

// Seeded random untuk reproducibility
function seededRandom(seed) {
  let s = seed;
  return function() {
    s = Math.sin(s) * 10000;
    return s - Math.floor(s);
  };
}

// Level 1: x + a = b atau ax = b
function generateLevel1(rand) {
  const type = rand() > 0.5 ? 'add' : 'mult';
  
  if (type === 'add') {
    const x = Math.floor(rand() * 20) + 1;
    const a = randomNonZero(rand, -10, 10); // -10 to 10, skip 0
    const b = x + a;
    return {
      soal: `x ${a >= 0 ? '+ ' + a : '- ' + Math.abs(a)} = ${b}`,
      x: x,
      kiri: { terms: [{ coef: 1, var: 'x' }, { coef: a, var: '' }] },
      kanan: { terms: [{ coef: b, var: '' }] },
      langkahOptimal: 1,
      targetWaktu: 30
    };
  } else {
    const x = Math.floor(rand() * 10) + 1;
    const a = Math.floor(rand() * 9) + 2;
    const b = a * x;
    return {
      soal: `${a}x = ${b}`,
      x: x,
      kiri: { terms: [{ coef: a, var: 'x' }] },
      kanan: { terms: [{ coef: b, var: '' }] },
      langkahOptimal: 1,
      targetWaktu: 30
    };
  }
}

// Level 2: 2-langkah dengan bilangan positif/negatif (ax + b = c)
function generateLevel2(rand) {
  const x = Math.floor(rand() * 10) + 1;
  const a = Math.floor(rand() * 4) + 2;
  const b = randomNonZero(rand, -10, 10); // Skip 0
  const c = a * x + b;
  
  return {
    soal: `${a}x ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)} = ${c}`,
    x: x,
    kiri: { terms: [{ coef: a, var: 'x' }, { coef: b, var: '' }] },
    kanan: { terms: [{ coef: c, var: '' }] },
    langkahOptimal: 2,
    targetWaktu: 40
  };
}

// Level 3: 2-langkah dengan koefisien x negatif (-ax + b = c)
function generateLevel3(rand) {
  const x = Math.floor(rand() * 10) + 1;
  const a = -(Math.floor(rand() * 4) + 2); // -2 to -5
  const b = Math.floor(rand() * 15) + 5; // 5 to 19 (always positive, non-zero)
  const c = a * x + b;
  
  return {
    soal: `${a}x ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)} = ${c}`,
    x: x,
    kiri: { terms: [{ coef: a, var: 'x' }, { coef: b, var: '' }] },
    kanan: { terms: [{ coef: c, var: '' }] },
    langkahOptimal: 2,
    targetWaktu: 50
  };
}

// Level 4: Pecahan (x/a + b = c)
function generateLevel4(rand) {
  const a = Math.floor(rand() * 4) + 2;
  const x = (Math.floor(rand() * 10) + 1) * a; // Pastikan habis dibagi
  const b = Math.floor(rand() * 5) + 1; // 1 to 5 (non-zero)
  const c = x/a + b;
  
  return {
    soal: `x/${a} ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)} = ${c}`,
    x: x,
    kiri: { terms: [{ coef: 1/a, var: 'x' }, { coef: b, var: '' }] },
    kanan: { terms: [{ coef: c, var: '' }] },
    langkahOptimal: 2,
    targetWaktu: 60
  };
}

// Level 5: Variabel 2 ruas (ax + b = cx + d)
function generateLevel5(rand) {
  const x = Math.floor(rand() * 10) + 1;
  const a = Math.floor(rand() * 4) + 2;
  const c = Math.floor(rand() * (a-1)) + 1;
  const b = randomNonZero(rand, -10, 10); // Skip 0
  const d = a*x + b - c*x;
  
  return {
    soal: `${a}x ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)} = ${c}x ${d >= 0 ? '+ ' + d : '- ' + Math.abs(d)}`,
    x: x,
    kiri: { terms: [{ coef: a, var: 'x' }, { coef: b, var: '' }] },
    kanan: { terms: [{ coef: c, var: 'x' }, { coef: d, var: '' }] },
    langkahOptimal: 3,
    targetWaktu: 70
  };
}

// Format terms ke string untuk display (format aljabar standar)
function termsToString(terms) {
  if (!terms || terms.length === 0) return '0';
  
  let result = [];
  
  for (let i = 0; i < terms.length; i++) {
    const t = terms[i];
    if (t.coef === 0) continue;
    
    let str = '';
    
    if (t.var === 'x') {
      // Format standar: hilangkan angka 1 di depan x
      if (t.coef === 1) {
        str = 'x';
      } else if (t.coef === -1) {
        str = '-x';
      } else {
        str = t.coef + 'x';
      }
    } else {
      str = String(t.coef);
    }
    
    // Tambah tanda + untuk term positif setelah term pertama
    if (i > 0 && t.coef > 0) {
      str = '+ ' + str;
    } else if (i > 0 && t.coef < 0) {
      str = '- ' + Math.abs(t.coef) + (t.var === 'x' ? 'x' : '');
    }
    
    result.push(str);
  }
  
  return result.join(' ') || '0';
}

// Simplify terms (combine like terms)
function simplifyTerms(terms) {
  const xTerm = terms.filter(t => t.var === 'x').reduce((sum, t) => sum + t.coef, 0);
  const constTerm = terms.filter(t => t.var === '').reduce((sum, t) => sum + t.coef, 0);
  
  const result = [];
  if (xTerm !== 0) result.push({ coef: xTerm, var: 'x' });
  if (constTerm !== 0 || result.length === 0) result.push({ coef: constTerm, var: '' });
  
  return result;
}

// Apply operation to both sides
function applyOperation(state, op, value, isX) {
  const newState = JSON.parse(JSON.stringify(state)); // Deep clone
  
  const term = { coef: value, var: isX ? 'x' : '' };
  
  if (op === '+') {
    newState.kiri.terms.push(term);
    newState.kanan.terms.push(term);
  } else if (op === '-') {
    newState.kiri.terms.push({ coef: -term.coef, var: term.var });
    newState.kanan.terms.push({ coef: -term.coef, var: term.var });
  } else if (op === '×') {
    if (isX) return null; // Tidak boleh × dengan x
    newState.kiri.terms = newState.kiri.terms.map(t => ({ coef: t.coef * value, var: t.var }));
    newState.kanan.terms = newState.kanan.terms.map(t => ({ coef: t.coef * value, var: t.var }));
  } else if (op === '÷') {
    if (isX) return null; // Tidak boleh ÷ dengan x
    if (value === 0) return null; // Tidak boleh bagi 0
    newState.kiri.terms = newState.kiri.terms.map(t => ({ coef: t.coef / value, var: t.var }));
    newState.kanan.terms = newState.kanan.terms.map(t => ({ coef: t.coef / value, var: t.var }));
  }
  
  newState.kiri.terms = simplifyTerms(newState.kiri.terms);
  newState.kanan.terms = simplifyTerms(newState.kanan.terms);
  
  return newState;
}

// Check if solved (kiri = x, kanan = konstanta)
function isSolved(state) {
  const kiri = state.kiri.terms;
  const kanan = state.kanan.terms;
  
  return kiri.length === 1 && 
         kiri[0].var === 'x' && 
         Math.abs(kiri[0].coef - 1) < 0.001 &&
         kanan.length === 1 &&
         kanan[0].var === '';
}

// Get hint
function getHint(state) {
  const kiri = state.kiri.terms;
  const kanan = state.kanan.terms;
  
  // Cek konstanta di kiri
  const constLeft = kiri.find(t => t.var === '');
  if (constLeft && constLeft.coef !== 0) {
    return `Hilangkan konstanta ${constLeft.coef} di ruas kiri dengan ${constLeft.coef > 0 ? 'mengurangi' : 'menambahkan'} ${Math.abs(constLeft.coef)} pada kedua ruas.`;
  }
  
  // Cek x di kanan
  const xRight = kanan.find(t => t.var === 'x');
  if (xRight && xRight.coef !== 0) {
    return `Hilangkan suku ${xRight.coef}x di ruas kanan dengan mengurangkan ${xRight.coef}x pada kedua ruas.`;
  }
  
  // Cek koefisien x di kiri
  const xLeft = kiri.find(t => t.var === 'x');
  if (xLeft && Math.abs(xLeft.coef) !== 1) {
    return `Bagi kedua ruas dengan ${xLeft.coef} agar koefisien x menjadi 1.`;
  }
  
  return 'Lanjutkan operasi untuk menyederhanakan persamaan!';
}
