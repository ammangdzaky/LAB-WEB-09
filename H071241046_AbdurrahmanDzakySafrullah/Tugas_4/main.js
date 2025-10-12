let balance = 5000;
let currentBet = 0;
let deck = [];
let playerHand = [];
let botHand = [];
let discardPile = [];
let currentPlayer = "player";
let playerUnoPressed = false;
let botUnoPressed = false;
let unoTimer = null;
let pendingWildCard = null;

const colors = ["red", "blue", "green", "yellow"];
const numbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const actions = ["skip", "reverse", "draw2"];

function initDeck() {
  deck = []; 

  colors.forEach((color) => {
    deck.push({ color, value: 0, type: "number" });
    for (let i = 1; i <= 9; i++) {
      deck.push({ color, value: i, type: "number" });
      deck.push({ color, value: i, type: "number" });
    }
  }); 

  colors.forEach((color) => {
    actions.forEach((action) => {
      deck.push({ color, value: action, type: "action" });
      deck.push({ color, value: action, type: "action" });
    });
  }); 

  for (let i = 0; i < 4; i++) {
    deck.push({ color: "wild", value: "wild", type: "wild" });
  } 

  for (let i = 0; i < 4; i++) {
    deck.push({ color: "wild", value: "draw4", type: "wild" });
  }

  shuffleDeck();
}

function shuffleDeck() {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
}

function dealCards() {
  playerHand = [];
  botHand = [];

  for (let i = 0; i < 7; i++) {
    playerHand.push(deck.pop());
    botHand.push(deck.pop());
  } 

  let firstCard = deck.pop();
  while (firstCard.type === "wild") {
    deck.unshift(firstCard);
    shuffleDeck();
    firstCard = deck.pop();
  }
  discardPile = [firstCard]; 

  if (firstCard.type === "action") {
    addMessage(`Kartu pertama: ${getCardDisplay(firstCard)}`, "info");
    if (firstCard.value === "draw2") {
      addMessage("Anda mengambil 2 kartu!", "warning");
      playerHand.push(deck.pop());
      playerHand.push(deck.pop());
      currentPlayer = "bot";
    } else if (firstCard.value === "skip" || firstCard.value === "reverse") {
      currentPlayer = "bot";
    }
  }
}

function getCardImageName(card) {
  let color = card.color;
  let value = card.value;

  if (card.type === "number") {
    return `${color}_${value}.png`;
  }

  if (card.type === "action") {
    let actionName = value === "draw2" ? "plus2" : value;
    return `${color}_${actionName}.png`;
  }

  if (card.type === "wild") {
    if (value === "draw4") {
      return `plus_4.png`;
    }
    return `wild.png`;
  }

  return "card_back.png";
}

function getCardDisplay(card) {
  if (card.type === "number") return `${card.value}`;
  if (card.value === "draw2") return `+2`;
  if (card.value === "draw4") return `+4 WILD`;
  if (card.value === "wild") return `WILD`;
  if (card.value === "skip") return `SKIP`;
  if (card.value === "reverse") return `REVERSE`;
  return card.value;
}

function renderCard(card, canPlay, isPlayerCard) {
  const disabled = !canPlay && isPlayerCard ? "disabled" : "";
  const size = isPlayerCard ? "player-card" : ""; // 
  const cardSrc = `assets/${getCardImageName(card)}`;

  return `<div class="card ${size} ${disabled}">
              <img src="${cardSrc}" alt="Kartu UNO ${card.color} ${card.value}">
          </div>`;
}

function renderGame() {
  // Update info
  document.getElementById("balance").textContent = balance;
  document.getElementById("bet").textContent = currentBet;
  document.getElementById("turn").textContent = currentPlayer === "player" ? "Anda" : "Bot";
  document.getElementById("deckCount").textContent = deck.length; // Render bot hand (hanya tampilkan punggung kartu)

  const botHandEl = document.getElementById("botHand");
  botHandEl.innerHTML = "";
  for (let i = 0; i < botHand.length; i++) {
    const cardEl = document.createElement("div");
    cardEl.className = "bot-card";
    cardEl.innerHTML = `<img src="assets/card_back.png" alt="Punggung Kartu">`;
    botHandEl.appendChild(cardEl);
  } 

  const discardEl = document.getElementById("discardPile");
  if (discardPile.length > 0) {
    
    discardEl.innerHTML = renderCard(
      discardPile[discardPile.length - 1],
      false,
      false
    );
  } 

  const playerHandEl = document.getElementById("playerHand");
  playerHandEl.innerHTML = "";
  playerHand.forEach((card, index) => {
    const canPlay = canPlayCard(card);
    const cardEl = document.createElement("div");
    cardEl.innerHTML = renderCard(card, canPlay, true);
    cardEl.onclick = () => playCard(index);
    playerHandEl.appendChild(cardEl);
  }); 

  if (playerHand.length === 1 && !playerUnoPressed) {
    document.getElementById("unoButton").classList.add("show");
    if (!unoTimer) {
      startUnoTimer();
    }
  } else {
    document.getElementById("unoButton").classList.remove("show");
  }
}

function canPlayCard(card) {
  if (currentPlayer !== "player") return false;

  const topCard = discardPile[discardPile.length - 1];

  if (card.type === "wild") {
    // Wild Draw 4 hanya bisa dimainkan jika tidak ada kartu lain
    if (card.value === "draw4") {
      const hasPlayableCard = playerHand.some(
        (c) =>
          c !== card &&
          (c.color === topCard.color ||
            c.value === topCard.value ||
            c.value === "wild")
      );
      return !hasPlayableCard;
    }
    return true;
  }

  return card.color === topCard.color || card.value === topCard.value;
}

function playCard(index) {
  if (currentPlayer !== "player") return;

  const card = playerHand[index];
  if (!canPlayCard(card)) return;

  playerHand.splice(index, 1);
  discardPile.push(card);

  addMessage(`Anda memainkan ${getCardDisplay(card)} ${card.color}`, "success");

  if (card.type === "wild") {
    pendingWildCard = card;
    document.getElementById("colorModal").classList.add("show");
    return;
  }

  executeCardAction(card);
  checkWinCondition();

  if (playerHand.length === 0) return;

  renderGame();

  if (currentPlayer === "bot") {
    setTimeout(botTurn, 1000);
  }
}

function chooseColor(color) {
  document.getElementById("colorModal").classList.remove("show");

  if (pendingWildCard) {
    discardPile[discardPile.length - 1] = { ...pendingWildCard, color };
    addMessage(`Anda memilih warna ${color}`, "info");

    if (pendingWildCard.value === "draw4") {
      addMessage("Bot mengambil 4 kartu!", "warning");
      for (let i = 0; i < 4; i++) {
        if (deck.length > 0) botHand.push(deck.pop());
      }
    }

    pendingWildCard = null;
    checkWinCondition();

    if (playerHand.length === 0) return;

    renderGame();

    setTimeout(botTurn, 1000);
  }
}

function executeCardAction(card) {
  if (card.value === "skip" || card.value === "reverse") {
    addMessage("Bot dilewati!", "info");
    currentPlayer = "player";
  } else if (card.value === "draw2") {
    addMessage("Bot mengambil 2 kartu!", "warning");
    for (let i = 0; i < 2; i++) {
      if (deck.length > 0) botHand.push(deck.pop());
    }
    currentPlayer = "player";
  } else {
    currentPlayer = "bot";
  }
}

function drawCard() {
  if (currentPlayer !== "player") return;

  if (deck.length === 0) {
    reshuffleDeck();
  }

  if (deck.length > 0) {
    const card = deck.pop();
    playerHand.push(card);
    addMessage("Anda mengambil kartu", "info"); // Cek apakah kartu yang baru diambil bisa dimainkan

    const canPlayDrawnCard = canPlayCard(card); // Render dulu agar kartu terlihat
    renderGame();
    if (canPlayDrawnCard) {
      addMessage(
        "Kartu bisa dimainkan! Mainkan kartu yang baru diambil.",
        "success"
      );
    } else {
      // Jika kartu yang diambil tidak bisa dimainkan, giliran pindah ke bot
      currentPlayer = "bot";
      setTimeout(botTurn, 1000);
    }
  }
}

function reshuffleDeck() {
  if (discardPile.length > 1) {
    const topCard = discardPile.pop();
    deck = [...discardPile];
    discardPile = [topCard];
    shuffleDeck();
    addMessage("Deck dikocok ulang!", "info");
  }
}

function botTurn() {
  if (currentPlayer !== "bot") return;

  addMessage("Giliran Bot...", "info"); // Bot mencari kartu yang bisa dimainkan

  const topCard = discardPile[discardPile.length - 1];
  let playableCards = botHand.filter((card) => {
    if (card.type === "wild") {
      if (card.value === "draw4") {
        const hasOther = botHand.some(
          (c) =>
            c !== card &&
            (c.color === topCard.color ||
              c.value === topCard.value ||
              c.value === "wild")
        );
        return !hasOther;
      }
      return true;
    }
    return card.color === topCard.color || card.value === topCard.value;
  });

  if (playableCards.length > 0) {
    // Bot memilih kartu (prioritas: aksi > angka tinggi > wild)
    playableCards.sort((a, b) => {
      if (a.type === "action" && b.type !== "action") return -1;
      if (a.type !== "action" && b.type === "action") return 1;
      if (a.type === "number" && b.type === "number") return b.value - a.value;
      return 0;
    });

    const selectedCard = playableCards[0];
    const cardIndex = botHand.indexOf(selectedCard);

    botHand.splice(cardIndex, 1);
    discardPile.push(selectedCard);

    addMessage(
      `Bot memainkan ${getCardDisplay(selectedCard)} ${selectedCard.color}`,
      "warning"
    );

    if (selectedCard.type === "wild") {
      // Bot memilih warna yang paling banyak di tangannya
      const colorCount = { red: 0, blue: 0, green: 0, yellow: 0 };
      botHand.forEach((card) => {
        if (colors.includes(card.color)) colorCount[card.color]++;
      });
      const chosenColor = Object.keys(colorCount).reduce((a, b) =>
        colorCount[a] > colorCount[b] ? a : b
      );

      discardPile[discardPile.length - 1] = {
        ...selectedCard,
        color: chosenColor,
      };
      addMessage(`Bot memilih warna ${chosenColor}`, "info");

      if (selectedCard.value === "draw4") {
        addMessage("Anda mengambil 4 kartu!", "error");
        for (let i = 0; i < 4; i++) {
          if (deck.length > 0) playerHand.push(deck.pop());
        }
      }

      currentPlayer = "player";
    } else if (
      selectedCard.value === "skip" ||
      selectedCard.value === "reverse"
    ) {
      addMessage("Anda dilewati!", "warning");
      currentPlayer = "bot";
      setTimeout(botTurn, 1000);
      return;
    } else if (selectedCard.value === "draw2") {
      addMessage("Anda mengambil 2 kartu!", "error");
      for (let i = 0; i < 2; i++) {
        if (deck.length > 0) playerHand.push(deck.pop());
      }
      currentPlayer = "bot";
      setTimeout(botTurn, 1000);
      return;
    } else {
      currentPlayer = "player";
    }
  } else {
    // Bot mengambil kartu
    if (deck.length === 0) reshuffleDeck();

    if (deck.length > 0) {
      const card = deck.pop();
      botHand.push(card);
      addMessage("Bot mengambil kartu", "info"); // Cek apakah kartu bisa dimainkan

      if (
        card.color === topCard.color ||
        card.value === topCard.value ||
        card.type === "wild"
      ) {
        setTimeout(botTurn, 500);
        return;
      }
    }

    currentPlayer = "player";
  } // Cek UNO untuk bot

  if (botHand.length === 1) {
    if (!botUnoPressed) {
      const callChance = Math.random();
      if (callChance > 0.3) {
        // 70% bot akan memanggil UNO
        botUnoPressed = true;
        addMessage("Bot memanggil UNO!", "warning");
      } else {
        addMessage("Bot lupa memanggil UNO! Anda bisa tangkap!", "success");
        setTimeout(() => {
          if (!botUnoPressed && botHand.length === 1) {
            addMessage("Bot terkena penalti +2 kartu!", "error");
            botHand.push(deck.pop());
            botHand.push(deck.pop());
            renderGame();
          }
        }, 3000);
      }
    }
  }

  checkWinCondition();
  renderGame();
}

function startUnoTimer() {
  unoTimer = setTimeout(() => {
    if (playerHand.length === 1 && !playerUnoPressed) {
      addMessage("Anda lupa memanggil UNO! Penalti +2 kartu!", "error");
      playerHand.push(deck.pop());
      playerHand.push(deck.pop());
      renderGame();
    }
    unoTimer = null;
  }, 5000);
}

function callUno() {
  if (playerHand.length === 1) {
    playerUnoPressed = true;
    addMessage("UNO! Anda memanggil tepat waktu!", "success");
    clearTimeout(unoTimer);
    unoTimer = null;
    renderGame();
  } else if (botHand.length === 1 && !botUnoPressed) {
    addMessage("Anda menangkap Bot! Bot +2 kartu!", "success");
    botHand.push(deck.pop());
    botHand.push(deck.pop());
    botUnoPressed = true;
    renderGame();
  }
}

function checkWinCondition() {
  if (playerHand.length === 0) {
    balance += currentBet;
    addMessage(`🎉 ANDA MENANG! +${currentBet}`, "success");
    document.getElementById("gameOverTitle").textContent = "🎉 KEMENANGAN!";
    document.getElementById(
      "gameOverMessage"
    ).textContent = `Anda menang ${currentBet}! Saldo baru: ${balance}`;
    setTimeout(() => {
      document.getElementById("gameOverModal").classList.toggle("show");
    }, 1000);
    return true;
  } else if (botHand.length === 0) {
    balance -= currentBet;
    addMessage(`😢 BOT MENANG! -${currentBet}`, "error");

    if (balance <= 0) {
      document.getElementById("gameOverTitle").textContent = "💔 GAME OVER";
      document.getElementById("gameOverMessage").textContent =
        "Saldo Anda habis! Permainan akan direset.";
    } else {
      document.getElementById("gameOverTitle").textContent = "😢 BOT MENANG";
      document.getElementById(
        "gameOverMessage"
      ).textContent = `Anda kalah ${currentBet}. Saldo tersisa: ${balance}`;
    }

    setTimeout(() => {
      document.getElementById("gameOverModal").classList.add("show");
    }, 1000);
    return true;
  }
  return false;
}

function addMessage(text, type = "info") {
  const log = document.getElementById("messageLog");
  const msg = document.createElement("div");
  msg.className = `message ${type}`;
  msg.textContent = text;
  log.appendChild(msg);
  log.scrollTop = log.scrollHeight; // Batasi jumlah pesan

  if (log.children.length > 20) {
    log.removeChild(log.firstChild);
  }
}

function startGame() {
  const betInput = document.getElementById("betInput");
  const bet = parseInt(betInput.value);

  if (!bet || bet < 100) {
    alert("Taruhan minimal $100!");
    return;
  }

  if (bet > balance) {
    alert("Saldo tidak cukup!");
    return;
  }

  currentBet = bet;
  document.getElementById("betModal").classList.remove("show");

  initDeck();
  dealCards();

  currentPlayer = "player";
  playerUnoPressed = false;
  botUnoPressed = false;

  addMessage("🎮 Permainan dimulai!", "success");
  addMessage(`Taruhan: ${currentBet}`, "info");

  renderGame();
}

function resetGame() {
  document.getElementById("gameOverModal").classList.remove("show");

  if (balance <= 0) {
    balance = 5000;
    addMessage("💰 Saldo direset ke $5000", "success");
  }

  document.getElementById("modalBalance").textContent = balance;
  document.getElementById("betInput").value = "";
  document.getElementById("betModal").classList.add("show");
}

// Inisialisasi
window.onload = function () {
  document.getElementById("modalBalance").textContent = balance;
  document.getElementById("betModal").classList.add("show");
};
