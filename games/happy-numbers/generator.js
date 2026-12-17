/* ========================================
   GENERATOR.JS - Generator Soal Happy Numbers
   ======================================== */

// Seeded random untuk reproducibility
function seededRandom(seed) {
  let s = seed;
  return function() {
    s = Math.sin(s) * 10000;
    return s - Math.floor(s);
  };
}

// Generate soal Happy Numbers berdasarkan level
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

// Happy numbers list (1-100)
const happyNumbers = [1, 7, 10, 13, 19, 23, 28, 31, 32, 44, 49, 68, 70, 79, 82, 86, 91, 94, 97, 100];

function isHappyNumber(n) {
  return happyNumbers.includes(n);
}

// Level 1: Identifikasi cepat 1-20 (Happy atau Sad)
function generateLevel1(rand) {
  const bilangan = Math.floor(rand() * 20) + 1;
  const isHappy = happyNumbers.includes(bilangan);
  
  return {
    bilangan: bilangan,
    jenisLevel: 'identifikasi',
    isHappy: isHappy,
    langkahOptimal: 0, // Tidak perlu hitung langkah
    targetWaktu: 10,
    hint: "Happy number akan mencapai 1, Sad number akan berulang dalam siklus."
  };
}

// Level 2: Hitung manual 1 digit (1-9)
function generateLevel2(rand) {
  const bilangan = Math.floor(rand() * 9) + 1;
  const isHappy = happyNumbers.includes(bilangan);
  const steps = hitungHappySteps(bilangan);
  
  return {
    bilangan: bilangan,
    jenisLevel: 'hitung',
    isHappy: isHappy,
    langkahOptimal: steps.length,
    targetWaktu: 30,
    hint: "Hitung kuadrat setiap digit, lalu jumlahkan."
  };
}

// Level 3: Hitung manual 2 digit (10-99)
function generateLevel3(rand) {
  const bilangan = Math.floor(rand() * 90) + 10;
  const isHappy = happyNumbers.includes(bilangan);
  const steps = hitungHappySteps(bilangan);
  
  return {
    bilangan: bilangan,
    jenisLevel: 'hitung',
    isHappy: isHappy,
    langkahOptimal: steps.length,
    targetWaktu: 60,
    hint: "Pisahkan digit, kuadratkan masing-masing, lalu jumlahkan."
  };
}

// Level 4: Challenge 3 digit (100-999)
function generateLevel4(rand) {
  const bilangan = Math.floor(rand() * 900) + 100;
  const steps = hitungHappySteps(bilangan);
  const isHappy = steps[steps.length - 1] === 1;
  
  return {
    bilangan: bilangan,
    jenisLevel: 'hitung',
    isHappy: isHappy,
    langkahOptimal: steps.length,
    targetWaktu: 90,
    hint: "Untuk 3 digit: a² + b² + c² = hasil. Terus ulangi."
  };
}

// Level 5: Mixed speed (campuran 1-3 digit, identifikasi cepat)
function generateLevel5(rand) {
  const type = rand();
  
  if (type < 0.4) {
    // 1 digit
    const bilangan = Math.floor(rand() * 9) + 1;
    const isHappy = happyNumbers.includes(bilangan);
    return {
      bilangan: bilangan,
      jenisLevel: 'identifikasi',
      isHappy: isHappy,
      langkahOptimal: 0,
      targetWaktu: 15,
      hint: "Jawab cepat: Happy atau Sad?"
    };
  } else if (type < 0.7) {
    // 2 digit
    const bilangan = Math.floor(rand() * 90) + 10;
    const isHappy = happyNumbers.includes(bilangan);
    return {
      bilangan: bilangan,
      jenisLevel: 'identifikasi',
      isHappy: isHappy,
      langkahOptimal: 0,
      targetWaktu: 20,
      hint: "Jawab cepat: Happy atau Sad?"
    };
  } else {
    // 3 digit dengan hitung
    const bilangan = Math.floor(rand() * 100) + 100;
    const steps = hitungHappySteps(bilangan);
    const isHappy = steps[steps.length - 1] === 1;
    return {
      bilangan: bilangan,
      jenisLevel: 'hitung',
      isHappy: isHappy,
      langkahOptimal: steps.length,
      targetWaktu: 60,
      hint: "Hitung hingga menemukan 1 atau siklus."
    };
  }
}

// Generate soal untuk mode Duel (progresif level)
function generateDuelSoal(soalKe) {
  // Pola jenjang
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

// Fungsi untuk menghitung langkah Happy Number
function hitungHappySteps(bilangan) {
  const steps = [];
  let current = bilangan;
  const seen = new Set();
  const maxIterations = 20;
  
  for (let i = 0; i < maxIterations; i++) {
    if (current === 1) {
      steps.push(1);
      break;
    }
    
    if (seen.has(current)) {
      // Cycle detected (Sad number)
      steps.push(current);
      break;
    }
    
    seen.add(current);
    
    // Calculate sum of squares of digits
    const digits = current.toString().split('').map(d => parseInt(d));
    const sumOfSquares = digits.reduce((sum, d) => sum + d * d, 0);
    
    steps.push(sumOfSquares);
    current = sumOfSquares;
  }
  
  return steps;
}

// Fungsi untuk mendapatkan detail langkah (untuk UI)
function getDetailedSteps(bilangan) {
  const detailedSteps = [];
  let current = bilangan;
  const seen = new Set();
  const maxIterations = 20;
  
  for (let i = 0; i < maxIterations; i++) {
    if (current === 1) {
      detailedSteps.push({
        bilangan: current,
        digits: [1],
        squares: [1],
        sum: 1,
        isEnd: true,
        isHappy: true
      });
      break;
    }
    
    if (seen.has(current)) {
      detailedSteps.push({
        bilangan: current,
        digits: [],
        squares: [],
        sum: current,
        isEnd: true,
        isHappy: false,
        isCycle: true
      });
      break;
    }
    
    seen.add(current);
    
    const digits = current.toString().split('').map(d => parseInt(d));
    const squares = digits.map(d => d * d);
    const sum = squares.reduce((a, b) => a + b, 0);
    
    detailedSteps.push({
      bilangan: current,
      digits: digits,
      squares: squares,
      sum: sum,
      isEnd: false,
      isHappy: false
    });
    
    current = sum;
  }
  
  return detailedSteps;
}
