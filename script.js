// --- STATE & AUDIO ---
const completedMissions = new Set();
let modalCallback = null;

function playTone(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2); // G5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.setValueAtTime(175, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch (e) {}
}

function speak(text) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'id-ID';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  }
}

function showModal(isSuccess, title, message, btnText = 'Lanjut', callback = null, customIcon = null) {
  const modal = document.getElementById('feedback-modal');
  const card = document.getElementById('modal-card');
  const iconEl = document.getElementById('modal-icon');
  const titleEl = document.getElementById('modal-title');
  const msgEl = document.getElementById('modal-msg');
  const btnEl = document.getElementById('modal-btn');

  card.className = isSuccess ? 'modal-card' : 'modal-card error';
  iconEl.textContent = customIcon || (isSuccess ? '✅' : '❌');
  titleEl.textContent = title;
  titleEl.style.color = isSuccess ? '#198754' : '#d92b2b';
  msgEl.textContent = message;
  btnEl.textContent = btnText;
  modalCallback = callback;

  modal.classList.add('show');
  playTone(isSuccess ? 'success' : 'error');
  speak(message);
}

function closeModal() {
  document.getElementById('feedback-modal').classList.remove('show');
  if (modalCallback) {
    const cb = modalCallback;
    modalCallback = null;
    cb();
  }
}

function markMissionComplete(missionNum) {
  completedMissions.add(missionNum);
  document.getElementById('score-display').textContent = `⭐ Bintang: ${completedMissions.size}/6`;
  const card = document.getElementById(`card-game${missionNum}`);
  if (card) card.classList.add('completed');
  launchConfetti();
}

// --- NAVIGASI LAYAR & LANDING PAGE ---
function startAdventure() {
  playTone('success');
  speak('Ayo kita mulai petualangan mengenal Garuda Pancasila!');
  goMenu();
}

function goLanding() {
  document.body.classList.remove('map-mode');
  document.getElementById('main-header').classList.add('hidden');
  document.getElementById('game-container').classList.add('landing-mode');
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-landing').classList.add('active');
}

function goMenu() {
  document.body.classList.add('map-mode');
  document.getElementById('main-header').classList.remove('hidden');
  document.getElementById('game-container').classList.remove('landing-mode');
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-menu').classList.add('active');
}

function startScreen(screenId) {
  document.body.classList.remove('map-mode');
  document.getElementById('main-header').classList.remove('hidden');
  document.getElementById('game-container').classList.remove('landing-mode');
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');

  if (screenId === 'screen-game1') speak('Ketuk tirai merah untuk menemukan Lambang Negara Indonesia!');
  if (screenId === 'screen-game5') initGame5();
  if (screenId === 'screen-game6') initGame6();
}

// --- GAME 1: SINGKAP TIRAI MISTERI ---
  function openCurtain(num) {
    const box = document.getElementById(`curtain-${num}`);
    if (!box || box.classList.contains('opened')) return;
    box.classList.add('opened');

    setTimeout(() => {
      if (num === 1) {
        showModal(false, 'Tanda Silang!', 'Ini Lambang Malaysia. Yuk buka tirai lainnya!', 'Coba Lagi', null, '❌');
      } else if (num === 3) {
        showModal(false, 'Tanda Silang!', 'Ini Lambang Singapura, yuk cari Garuda Pancasila!', 'Coba Lagi', null, '❌');
      } else if (num === 2) {
        markMissionComplete(1);
        showModal(true, 'Hebat! Centang Hijau!', 'Hebat! Ini adalah Garuda Pancasila, lambang negara Indonesia!', 'Lanjut ke Peta Misi', goMenu, '✅');
      }
    }, 350);
  }

// --- GAME 2: BENGKEL ANATOMI GARUDA ---
let selectedAnatomyPiece = null;
let anatomySolvedCount = 0;

const anatomyInfo = {
  head: { icon: '🦅➡️', label: 'Kepala Garuda', desc: 'Kepala Burung Garuda menoleh ke sebelah kanan melambangkan kebaikan.' },
  wingL: { icon: '✨🪽', label: 'Sayap Kiri', desc: 'Sayap kiri memiliki 17 helai bulu.' },
  wingR: { icon: '🪽✨', label: 'Sayap Kanan', desc: 'Sayap kanan juga memiliki 17 helai bulu.' },
  shield: { icon: '🛡️', label: 'Perisai 5 Sila', desc: 'Perisai di dada memuat 5 simbol sila Pancasila.' },
  claws: { icon: '🐾📜', label: 'Cakar & Pita', desc: 'Cakar Garuda mencengkeram erat pita bertuliskan Bhinneka Tunggal Ika.' }
};

function dragPiece(ev, partId) {
  ev.dataTransfer.setData('text/plain', partId);
  selectedAnatomyPiece = partId;
}

function selectPiece(partId) {
  document.querySelectorAll('.puzzle-piece').forEach(p => p.classList.remove('selected'));
  selectedAnatomyPiece = partId;
  document.getElementById(`piece-${partId}`).classList.add('selected');
}

function allowDrop(ev) {
  ev.preventDefault();
}

function dropPiece(ev) {
  ev.preventDefault();
  const targetId = ev.currentTarget.getAttribute('data-target');
  const pieceId = ev.dataTransfer.getData('text/plain') || selectedAnatomyPiece;
  validateAnatomyMatch(pieceId, targetId, ev.currentTarget);
}

function tapSlot(targetId) {
  if (!selectedAnatomyPiece) {
    speak('Pilih salah satu potongan gambar di sebelah kanan terlebih dahulu!');
    return;
  }
  const slotEl = document.querySelector(`.drop-slot[data-target="${targetId}"]`);
  validateAnatomyMatch(selectedAnatomyPiece, targetId, slotEl);
}

function validateAnatomyMatch(pieceId, targetId, slotEl) {
  if (!pieceId || slotEl.classList.contains('filled')) return;

  if (pieceId === targetId) {
    playTone('success');
    const info = anatomyInfo[pieceId];
    slotEl.classList.add('filled');
    slotEl.innerHTML = `<div style="font-size:2rem;">${info.icon}</div><div>${info.label}</div>`;
    const pieceEl = document.getElementById(`piece-${pieceId}`);
    pieceEl.classList.remove('selected');
    pieceEl.classList.add('used');
    selectedAnatomyPiece = null;
    anatomySolvedCount++;
    speak(info.desc);

    if (anatomySolvedCount === 5) {
      markMissionComplete(2);
      setTimeout(() => {
        showModal(true, 'Garuda Berhasil Dirakit!', 'Hebat! Semua bagian tubuh Burung Garuda sudah terpasang lengkap!', 'Kembali ke Peta', goMenu, '🎉');
      }, 600);
    }
  } else {
    playTone('error');
    const pieceEl = document.getElementById(`piece-${pieceId}`);
    pieceEl.classList.add('shake');
    setTimeout(() => pieceEl.classList.remove('shake'), 400);
    speak('Coba pasangkan di bagian lain ya!');
  }
}

// --- GAME 3: SUSUN PITA SEMBOYAN ---
let semboyanStep = 1;

function pickSemboyanWord(orderNum, cleanWord) {
  if (orderNum === semboyanStep) {
    playTone('success');
    const slot = document.getElementById(`slot-${orderNum}`);
    slot.textContent = cleanWord;
    slot.classList.add('filled');

    const btn = document.getElementById(`btn-word-${orderNum}`);
    btn.textContent = cleanWord;
    btn.classList.add('solved');

    speak(cleanWord);
    semboyanStep++;

    if (semboyanStep > 3) {
      document.getElementById('semboyan-ribbon').classList.add('gold-shine');
      document.getElementById('teacher-semboyan-box').style.display = 'flex';
      markMissionComplete(3);
      setTimeout(() => {
        showModal(true, 'Semboyan Tersusun!', 'Luar biasa! Bhinneka Tunggal Ika artinya berbeda-beda tetapi tetap satu!', 'Kembali ke Peta', goMenu, '🌟');
      }, 700);
    }
  } else {
    playTone('error');
    const btn = document.getElementById(`btn-word-${orderNum}`);
    btn.classList.add('shake');
    setTimeout(() => btn.classList.remove('shake'), 400);
    speak(`Belum tepat! Ayo cari kata urutan nomor ${semboyanStep} terlebih dahulu.`);
  }
}

// --- GAME 4: KODE KEMERDEKAAN ---
let activeFeather = null;
let matchedFeatherCount = 0;

function selectFeather(id, expectedNum, bubbleText) {
  document.querySelectorAll('.match-item').forEach(el => el.classList.remove('active'));
  document.getElementById(`feather-${id}`).classList.add('active');
  activeFeather = { id, expectedNum };
  speak(bubbleText);
}

function selectNumber(numVal) {
  if (!activeFeather) {
    speak('Ketuk bagian bulu Garuda di sebelah kiri terlebih dahulu!');
    return;
  }

  if (activeFeather.expectedNum === numVal) {
    playTone('success');
    document.getElementById(`feather-${activeFeather.id}`).classList.remove('active');
    document.getElementById(`feather-${activeFeather.id}`).classList.add('matched');
    document.getElementById(`num-${numVal}`).classList.add('matched');
    activeFeather = null;
    matchedFeatherCount++;

    if (matchedFeatherCount === 4) {
      document.getElementById('independence-banner').style.display = 'block';
      markMissionComplete(4);
      setTimeout(() => {
        showModal(true, 'Kode Terpecahkan!', '17 - 8 - 1945 adalah Hari Kemerdekaan Indonesia!', 'Kembali ke Peta', goMenu, '🎆');
      }, 700);
    }
  } else {
    playTone('error');
    const numEl = document.getElementById(`num-${numVal}`);
    numEl.classList.add('shake');
    setTimeout(() => numEl.classList.remove('shake'), 400);
    speak('Ups, jumlah bulunya belum pas. Coba hitung lagi ya!');
  }
}

// --- GAME 5: MESIN SUARA SILA ---
const silaRounds = [
  {
    sila: 'Sila ke-1: Ketuhanan Yang Maha Esa',
    correct: 'Bintang Emas',
    hint: 'Ingat, simbol sila pertama adalah Bintang Emas yang bersinar.',
    options: [
      { name: 'Bintang Emas', icon: '⭐' },
      { name: 'Pohon Beringin', icon: '🌳' },
      { name: 'Rantai Emas', icon: '⛓️' }
    ]
  },
  {
    sila: 'Sila ke-2: Kemanusiaan yang Adil dan Beradab',
    correct: 'Rantai Emas',
    hint: 'Simbol sila kedua berbentuk mata rantai yang saling berkaitan.',
    options: [
      { name: 'Kepala Banteng', icon: '🐂' },
      { name: 'Rantai Emas', icon: '⛓️' },
      { name: 'Padi dan Kapas', icon: '🌾' }
    ]
  },
  {
    sila: 'Sila ke-3: Persatuan Indonesia',
    correct: 'Pohon Beringin',
    hint: 'Ingat, simbol sila ke-3 adalah pohon yang rindang tempat berteduh.',
    options: [
      { name: 'Bintang Emas', icon: '⭐' },
      { name: 'Padi dan Kapas', icon: '🌾' },
      { name: 'Pohon Beringin', icon: '🌳' }
    ]
  },
  {
    sila: 'Sila ke-4: Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan Perwakilan',
    correct: 'Kepala Banteng',
    hint: 'Simbol sila keempat adalah hewan yang suka berkumpul dan bermusyawarah.',
    options: [
      { name: 'Kepala Banteng', icon: '🐂' },
      { name: 'Bintang Emas', icon: '⭐' },
      { name: 'Pohon Beringin', icon: '🌳' }
    ]
  },
  {
    sila: 'Sila ke-5: Keadilan Sosial bagi Seluruh Rakyat Indonesia',
    correct: 'Padi dan Kapas',
    hint: 'Simbol sila kelima melambangkan kebutuhan pangan dan sandang.',
    options: [
      { name: 'Rantai Emas', icon: '⛓️' },
      { name: 'Padi dan Kapas', icon: '🌾' },
      { name: 'Kepala Banteng', icon: '🐂' }
    ]
  }
];

let currentSilaIdx = 0;

function initGame5() {
  currentSilaIdx = 0;
  renderSilaRound();
}

function renderSilaRound() {
  const data = silaRounds[currentSilaIdx];
  document.getElementById('sila-progress').textContent = `Ronde ${currentSilaIdx + 1}/5`;
  document.getElementById('sila-prompt-text').textContent = data.sila;

  const grid = document.getElementById('sila-options-grid');
  grid.innerHTML = '';
  data.options.forEach(opt => {
    const btn = document.createElement('div');
    btn.className = 'symbol-choice-btn';
    btn.innerHTML = `<span class="symbol-emoji">${opt.icon}</span><span class="symbol-label">${opt.name}</span>`;
    btn.onclick = () => checkSilaAnswer(opt.name);
    grid.appendChild(btn);
  });
  speakCurrentSila();
}

function speakCurrentSila() {
  speak(silaRounds[currentSilaIdx].sila);
}

function checkSilaAnswer(chosen) {
  const data = silaRounds[currentSilaIdx];
  if (chosen === data.correct) {
    if (currentSilaIdx < silaRounds.length - 1) {
      showModal(true, 'Benar Sekali! 👍', `Rangga dan Cinta senang! ${data.correct} adalah simbol yang tepat.`, 'Soal Berikutnya', () => {
        currentSilaIdx++;
        renderSilaRound();
      }, '👍');
    } else {
      markMissionComplete(5);
      showModal(true, 'Hebat Semua Sila Benar!', 'Kamu berhasil menebak kelima simbol sila Pancasila dengan tepat!', 'Kembali ke Peta', goMenu, '🏆');
    }
  } else {
    showModal(false, 'Ups, Belum Tepat!', `Ibu Guru memberi petunjuk: ${data.hint}`, 'Coba Pilih Lagi', null, '🤔');
  }
}

// --- GAME 6: CERMIN SIKAP BAIK ---
const mirrorRounds = [
  {
    icon: '🙏🍽️',
    scene: 'Berdoa bersama sebelum makan.',
    correct: 'Bintang Emas (Sila 1)',
    explanation: 'Berdoa adalah wujud syukur kepada Tuhan Yang Maha Esa sesuai Sila ke-1.',
    hint: 'Perhatikan gambar anak yang sedang berdoa kepada Tuhan.',
    options: [
      { name: 'Bintang Emas (Sila 1)', icon: '⭐' },
      { name: 'Pohon Beringin (Sila 3)', icon: '🌳' },
      { name: 'Kepala Banteng (Sila 4)', icon: '🐂' }
    ]
  },
  {
    icon: '🚲🤝',
    scene: 'Menolong teman yang terjatuh dari sepeda.',
    correct: 'Rantai Emas (Sila 2)',
    explanation: 'Menolong sesama adalah sikap kemanusiaan yang adil dan beradab sesuai Sila ke-2.',
    hint: 'Membantu teman yang kesusahan adalah sikap kemanusiaan.',
    options: [
      { name: 'Padi & Kapas (Sila 5)', icon: '🌾' },
      { name: 'Rantai Emas (Sila 2)', icon: '⛓️' },
      { name: 'Bintang Emas (Sila 1)', icon: '⭐' }
    ]
  },
  {
    icon: '🧹🏫',
    scene: 'Gotong royong melakukan piket kelas bersama teman-teman.',
    correct: 'Pohon Beringin (Sila 3)',
    explanation: 'Bekerja sama membersihkan kelas menjaga persatuan sesuai Sila ke-3.',
    hint: 'Bekerja bersama-sama menunjukkan persatuan di kelas.',
    options: [
      { name: 'Kepala Banteng (Sila 4)', icon: '🐂' },
      { name: 'Bintang Emas (Sila 1)', icon: '⭐' },
      { name: 'Pohon Beringin (Sila 3)', icon: '🌳' }
    ]
  },
  {
    icon: '🙋‍♂️🗳️',
    scene: 'Bermusyawarah bersama untuk memilih ketua kelas.',
    correct: 'Kepala Banteng (Sila 4)',
    explanation: 'Berdiskusi dan bermusyawarah mengambil keputusan bersama sesuai Sila ke-4.',
    hint: 'Berdiskusi bersama adalah ciri musyawarah pada Sila ke-4.',
    options: [
      { name: 'Kepala Banteng (Sila 4)', icon: '🐂' },
      { name: 'Rantai Emas (Sila 2)', icon: '⛓️' },
      { name: 'Padi & Kapas (Sila 5)', icon: '🌾' }
    ]
  }
];

let currentMirrorIdx = 0;

function initGame6() {
  currentMirrorIdx = 0;
  renderMirrorRound();
}

function renderMirrorRound() {
  const data = mirrorRounds[currentMirrorIdx];
  document.getElementById('mirror-progress').textContent = `Ronde ${currentMirrorIdx + 1}/4`;
  document.getElementById('mirror-icon').textContent = data.icon;
  document.getElementById('mirror-text').textContent = data.scene;

  const grid = document.getElementById('mirror-options-grid');
  grid.innerHTML = '';
  data.options.forEach(opt => {
    const btn = document.createElement('div');
    btn.className = 'symbol-choice-btn';
    btn.innerHTML = `<span class="symbol-emoji">${opt.icon}</span><span class="symbol-label">${opt.name}</span>`;
    btn.onclick = () => checkMirrorAnswer(opt.name);
    grid.appendChild(btn);
  });
  speakCurrentMirror();
}

function speakCurrentMirror() {
  speak(mirrorRounds[currentMirrorIdx].scene);
}

function checkMirrorAnswer(chosen) {
  const data = mirrorRounds[currentMirrorIdx];
  if (chosen === data.correct) {
    launchConfetti();
    if (currentMirrorIdx < mirrorRounds.length - 1) {
      showModal(true, 'Cermin Bersinar! ✨', data.explanation, 'Gambar Berikutnya', () => {
        currentMirrorIdx++;
        renderMirrorRound();
      }, '🌟');
    } else {
      markMissionComplete(6);
      showModal(true, 'Anak Pancasila Hebat!', 'Selamat! Kamu sudah menyelesaikan semua misi mengenal Garuda Pancasila!', 'Selesai & Lihat Peta', goMenu, '🎉');
    }
  } else {
    showModal(false, 'Amati Cermin Lagi Ya!', data.hint, 'Coba Lagi', null, '❌');
  }
}

// --- CONFETTI EFFECT ---
function launchConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const pieces = [];
  const colors = ['#d92b2b', '#f5b700', '#28a745', '#2b7de9', '#ff6b6b'];

  for (let i = 0; i < 80; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      w: Math.random() * 10 + 6,
      h: Math.random() * 10 + 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      speedY: Math.random() * 4 + 2,
      speedX: Math.random() * 2 - 1
    });
  }

  let frame = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      p.y += p.speedY;
      p.x += p.speedX;
    });
    frame++;
    if (frame < 120) {
      requestAnimationFrame(draw);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  draw();
}