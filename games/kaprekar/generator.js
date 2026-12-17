/* ========================================
   GENERATOR.JS - Generator Soal Kaprekar
   ======================================== */

// Seeded random untuk reproducibility
function seededRandom(seed) {
  let s = seed;
  return function() {
    s = Math.sin(s) * 10000;
    return s - Math.floor(s);
  };
}

// Generate soal Kaprekar berdasarkan level
function generateSoal(level, soalKe = 1) {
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

// Generate bilangan 4-digit dengan langkah tertentu menuju 6174
function generate4DigitWithSteps(rand, minSteps, maxSteps) {
  const candidates = [
    // 1-3 langkah
    { num: 3524, steps: 3 }, { num: 2005, steps: 3 }, { num: 1234, steps: 3 },
    { num: 1000, steps: 3 }, { num: 1112, steps: 2 }, { num: 2111, steps: 2 },
    // 4-5 langkah
    { num: 1893, steps: 4 }, { num: 7642, steps: 4 }, { num: 8974, steps: 5 },
    { num: 9998, steps: 5 }, { num: 5432, steps: 4 }, { num: 6789, steps: 4 },
    // 6-7 langkah
    { num: 1478, steps: 6 }, { num: 2967, steps: 7 }, { num: 8991, steps: 7 },
    { num: 7531, steps: 6 }, { num: 9521, steps: 6 }, { num: 8652, steps: 7 }
  ];
  
  const filtered = candidates.filter(c => c.steps >= minSteps && c.steps <= maxSteps);
  const chosen = filtered[Math.floor(rand() * filtered.length)];
  return chosen.num;
}

// Generate bilangan 3-digit dengan langkah tertentu menuju 495
function generate3DigitWithSteps(rand, minSteps, maxSteps) {
  const candidates = [
    { num: 123, steps: 3 }, { num: 234, steps: 3 }, { num: 345, steps: 3 },
    { num: 456, steps: 2 }, { num: 567, steps: 2 }, { num: 678, steps: 2 },
    { num: 100, steps: 1 }, { num: 200, steps: 1 }, { num: 532, steps: 3 },
    { num: 721, steps: 4 }, { num: 864, steps: 5 }, { num: 999, steps: 5 }
  ];
  
  const filtered = candidates.filter(c => c.steps >= minSteps && c.steps <= maxSteps);
  const chosen = filtered[Math.floor(rand() * filtered.length)];
  return chosen.num;
}

// Level 1: Bilangan 4-digit mudah (1-3 langkah)
function generateLevel1(rand) {
  const bilangan = generate4DigitWithSteps(rand, 1, 3);
  
  return {
    bilangan: bilangan,
    jenisBilangan: 4,
    konstanta: 6174,
    langkahOptimal: 3,
    targetWaktu: 60,
    hint: "Urutkan digit dari terbesar ke terkecil, lalu kurangkan dengan urutan terkecil ke terbesar."
  };
}

// Level 2: Bilangan 4-digit sedang (4-5 langkah)
function generateLevel2(rand) {
  const bilangan = generate4DigitWithSteps(rand, 4, 5);
  
  return {
    bilangan: bilangan,
    jenisBilangan: 4,
    konstanta: 6174,
    langkahOptimal: 5,
    targetWaktu: 90,
    hint: "Terus ulangi proses: urutkan descending, kurangi ascending."
  };
}

// Level 3: Bilangan 4-digit sulit (6-7 langkah)
function generateLevel3(rand) {
  const bilangan = generate4DigitWithSteps(rand, 6, 7);
  
  return {
    bilangan: bilangan,
    jenisBilangan: 4,
    konstanta: 6174,
    langkahOptimal: 7,
    targetWaktu: 120,
    hint: "Butuh kesabaran! Terus lanjutkan sampai menemukan 6174."
  };
}

// Level 4: Bilangan 3-digit menuju 495
function generateLevel4(rand) {
  const bilangan = generate3DigitWithSteps(rand, 1, 5);
  
  return {
    bilangan: bilangan,
    jenisBilangan: 3,
    konstanta: 495,
    langkahOptimal: 5,
    targetWaktu: 60,
    hint: "Untuk 3 digit, konstanta Kaprekar adalah 495."
  };
}

// Level 5: Campuran 3-digit dan 4-digit
function generateLevel5(rand) {
  const is4Digit = rand() > 0.5;
  
  if (is4Digit) {
    const bilangan = generate4DigitWithSteps(rand, 3, 7);
    return {
      bilangan: bilangan,
      jenisBilangan: 4,
      konstanta: 6174,
      langkahOptimal: 7,
      targetWaktu: 120,
      hint: "Bilangan 4 digit menuju 6174."
    };
  } else {
    const bilangan = generate3DigitWithSteps(rand, 1, 5);
    return {
      bilangan: bilangan,
      jenisBilangan: 3,
      konstanta: 495,
      langkahOptimal: 5,
      targetWaktu: 90,
      hint: "Bilangan 3 digit menuju 495."
    };
  }
}

// Generate soal untuk mode Duel (progresif level)
function generateDuelSoal(soalKe) {
  // Pola jenjang: 1→2→3→2→3→4→2→3→4→3→4→5→(3,4,5 rotasi)
  let level = 1;
  if (soalKe === 1) level = 1;
  else if (soalKe === 2) level = 2;
  else if (soalKe === 3) level = 3;
  else if (soalKe === 4) level = 2;
  else if (soalKe === 5) level = 3;
  else if (soalKe === 6) level = 4;
  else if (soalKe === 7) level = 2;
  else if (soalKe === 8) level = 3;
  else if (soalKe === 9) level = 4;
  else if (soalKe === 10) level = 3;
  else if (soalKe === 11) level = 4;
  else {
    const idx = (soalKe - 12) % 3;
    level = [3, 4, 5][idx];
  }
  
  return generateSoal(level, soalKe);
}

// Fungsi untuk menghitung langkah Kaprekar (untuk validasi)
function hitungKaprekar(bilangan, jenisBilangan) {
  const langkahList = [];
  let current = bilangan;
  const target = jenisBilangan === 4 ? 6174 : 495;
  const maxIterations = 10;
  
  for (let i = 0; i < maxIterations; i++) {
    if (current === target) break;
    
    // Pad dengan 0 di depan jika perlu
    let str = current.toString().padStart(jenisBilangan, '0');
    
    // Urutkan descending dan ascending
    const desc = parseInt(str.split('').sort((a, b) => b - a).join(''));
    const asc = parseInt(str.split('').sort((a, b) => a - b).join(''));
    
    const hasil = desc - asc;
    langkahList.push({ desc, asc, hasil });
    
    current = hasil;
    
    if (current === target) break;
  }
  
  return langkahList;
}
