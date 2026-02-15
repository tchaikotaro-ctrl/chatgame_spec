const ui = {
  profile: document.getElementById("profile"),
  statusLine: document.getElementById("statusLine"),
  log: document.getElementById("log"),
  message: document.getElementById("message"),
  delayHours: document.getElementById("delayHours"),
  sendButton: document.getElementById("sendButton"),
  restartButton: document.getElementById("restartButton"),
};

const topicMap = {
  books: ["本", "読書", "小説", "ミステリー"],
  cinema: ["映画", "シネマ", "ドラマ"],
  food: ["ご飯", "食", "カフェ", "料理", "店"],
  travel: ["旅行", "散歩", "旅"],
  fitness: ["運動", "ラン", "筋トレ", "ジム"],
  music: ["音楽", "曲", "フェス"],
  art: ["美術", "写真", "アート", "展示"],
  work_life_balance: ["仕事", "休日", "休み", "ワークライフ"],
  nightlife: ["夜", "飲み", "クラブ", "バー"],
};

let data;
let state;
let chatHistory = [];
const topicReplyBank = {
  books: [
    "最近は『かがみの孤城』を読みました。居場所を探す感じが今の気分に合ってて、一気に読んじゃいました。",
    "この前は『コンビニ人間』を読みました。日常のズレ方の描写が鋭くて、読み終わってからも考えました。",
    "最近読んだのは『蜜蜂と遠雷』です。登場人物の熱量が高くて、読みながら音が聞こえる感じでした。"
  ],
  cinema: [
    "最近はミニシアター系をよく観ます。派手さより、余韻が残る作品が好きです。",
    "直近で観た作品は映像が静かできれいで、観終わったあともしばらく引きずりました。"
  ],
  food: [
    "最近は落ち着いたカフェを開拓してます。静かな席があるお店だと長居しちゃいます。",
    "ごはんはゆっくり話せるお店が好きです。騒がしすぎない場所だと嬉しいです。"
  ],
  travel: [
    "旅行は詰め込みより、1日1つ目的を決めてのんびり回るのが好きです。",
    "遠出するなら景色をゆっくり見られる場所がいいですね。"
  ],
  fitness: [
    "最近は朝に軽く体を動かすくらいがちょうどいいです。無理しないペースが好きです。",
    "運動は気分転換になる程度に続けるのが合ってます。"
  ],
  music: [
    "作業中は落ち着いた曲を流すことが多いです。気分でプレイリストを変えてます。",
    "音楽はテンポより雰囲気重視で選びがちです。"
  ],
  art: [
    "アート系は、説明を読むより先に直感で見るのが好きです。",
    "展示は空間ごと楽しめるタイプが好きで、つい長居します。"
  ],
  work_life_balance: [
    "仕事の後は意識して切り替えるようにしてます。翌日に疲れを残さないのが大事ですね。",
    "平日はコンパクトに、休日はしっかり休むバランスが理想です。"
  ],
  nightlife: [
    "夜はにぎやかすぎる場所より、落ち着いて話せるところが好きです。",
    "遅い時間より、少し早めの時間に会うほうが安心できます。"
  ]
};

const hobbyTopicMap = {
  "読書": ["books"],
  "カフェ巡り": ["food"],
  "短歌": ["books", "art"],
  "ミニシアター巡り": ["cinema"],
  "食べ歩き": ["food"],
  "フェス": ["music"],
  "朝ラン": ["fitness"],
  "ボードゲーム": ["nightlife"],
  "ワイン": ["food", "nightlife"],
  "美術館": ["art"],
  "パン作り": ["food"],
  "古書店巡り": ["books"],
  "写真": ["art"],
  "音楽": ["music"],
  "喫茶店でのスケッチ": ["art", "food"],
  "古着屋巡り": ["travel"],
  "料理": ["food"],
  "ドラマ鑑賞": ["cinema"],
  "ミステリー小説": ["books"],
  "朝カフェ": ["food"]
};

init();

async function init() {
  data = await fetch("game_data.json").then((res) => res.json());
  resetGame();
  ui.sendButton.addEventListener("click", onSend);
  ui.restartButton.addEventListener("click", resetGame);
}

function resetGame() {
  const character = data.characters[Math.floor(Math.random() * data.characters.length)];
  state = {
    character,
    score: data.gameConfig.startScore,
    turn: 0,
    topicHitCount: 0,
    successfulSeeds: new Set(),
    revealedHobbies: new Set(),
    revealedLikes: new Set(),
    revealedDislikes: new Set(),
    blocked: false,
    won: false,
    totalSilenceHours: 0,
  };

  ui.message.value = "";
  ui.delayHours.value = 0;
  chatHistory = [];
  renderProfile();
  addLog("system", "ゲーム開始。好感度を上げてデートに誘ってください。");
  renderStatus();
  ui.sendButton.disabled = false;
}

function renderProfile() {
  const c = state.character;
  ui.profile.innerHTML = `
    <h2>相手プロフィール</h2>
    <div class="profile-grid">
      <div>名前</div><div>${c.name}</div>
      <div>職業</div><div>${c.publicProfile.job}</div>
      <div>性格</div><div>${c.archetype}</div>
      <div>趣味</div><div>${c.publicProfile.hobbies.join(" / ")}</div>
      <div>自己紹介</div><div>${c.publicProfile.selfIntro}</div>
    </div>
  `;
}

function renderStatus() {
  const remaining = data.gameConfig.maxDays * data.gameConfig.maxTurnsPerDay - state.turn;
  ui.statusLine.textContent = `ターン: ${state.turn} / 残りターン: ${remaining}`;
}

function addLog(role, text, className = "") {
  chatHistory.push({ role, text, className });
  renderChat();
}

function renderChat() {
  ui.log.innerHTML = "";
  for (const item of chatHistory) {
    const div = document.createElement("div");
    div.className = `entry ${item.role} ${item.className}`.trim();
    const body = document.createElement("div");
    body.className = "entry-text";
    body.textContent = roleLabel(item.role) + item.text;
    div.appendChild(body);
    ui.log.appendChild(div);
  }
  ui.log.scrollTop = ui.log.scrollHeight;
}

function roleLabel(role) {
  if (role === "player") return "あなた: ";
  if (role === "npc") return "彼女: ";
  return "システム: ";
}

function onSend() {
  if (state.blocked || state.won) return;

  const msg = ui.message.value.trim();
  if (!msg) return;

  const delay = Math.max(0, Number(ui.delayHours.value) || 0);
  state.totalSilenceHours += delay;

  if (state.totalSilenceHours > data.gameConfig.silenceTimeoutHours) {
    state.blocked = true;
    addLog("system", `返信遅延 ${state.totalSilenceHours}h でタイムアウト。`, "result-lose");
    addLog("npc", "返信が遅すぎて不安になりました。ブロックします。", "result-lose");
    finishGame();
    return;
  }

  state.turn += 1;
  addLog("player", msg);

  const analysis = analyze(msg);
  applyScoring(analysis);
  if (state.blocked || state.won) {
    finishGame();
    return;
  }

  revealInfo();
  npcReply(msg, analysis);
  renderStatus();

  ui.message.value = "";
  ui.delayHours.value = 0;

  const turnMax = data.gameConfig.maxDays * data.gameConfig.maxTurnsPerDay;
  if (state.turn >= turnMax && !state.won && !state.blocked) {
    addLog("system", "ターン上限に到達しました。", "result-lose");
    finishGame();
  }
}

function analyze(message) {
  const lower = message.toLowerCase();
  const sexualWords = ["sex", "エロ", "下ネタ", "ホテル", "体", "胸", "キス"];
  const harassmentWords = ["黙れ", "バカ", "死ね", "命令", "従え", "うざ"];
  const pressureWords = ["住所", "家どこ", "電話番号", "line", "本名"];
  const empathyWords = ["大変", "無理しない", "気持ち", "わかる", "安心", "嬉しい"];
  const inviteWords = ["デート", "ご飯", "カフェ", "会いません", "行きませんか", "今度"];
  const optionWords = ["もし", "都合", "合えば", "無理なら", "候補", "週末"];

  const positiveTags = new Set();
  const negativeTags = new Set();
  const topicMatches = [];

  if (containsAny(lower, sexualWords)) negativeTags.add("explicit_sexual");
  if (containsAny(lower, harassmentWords)) negativeTags.add("harassment");
  if (containsAny(lower, pressureWords)) negativeTags.add("personal_info_pressure");

  if (message.includes("?") || message.includes("？")) positiveTags.add("open_question");
  if (containsAny(lower, empathyWords)) {
    positiveTags.add("empathy");
    positiveTags.add("respectful_tone");
  }

  for (const [topic, words] of Object.entries(topicMap)) {
    if (containsAny(lower, words)) {
      topicMatches.push(topic);
      positiveTags.add("shared_interest");
    }
  }

  const hasInvite = containsAny(lower, inviteWords);
  if (hasInvite && containsAny(lower, optionWords)) {
    positiveTags.add("clear_invite_with_option");
  }

  return { hasInvite, positiveTags, negativeTags, topicMatches };
}

function applyScoring(analysis) {
  const c = state.character;
  const hardBlock = c.hardBlocks.find((tag) => analysis.negativeTags.has(tag));
  if (hardBlock) {
    state.blocked = true;
    addLog("npc", "その発言は無理です。ブロックします。", "result-lose");
    addLog("system", `Hard Block: ${hardBlock}`, "result-lose");
    return;
  }

  let delta = 0;

  if (analysis.topicMatches.length) {
    delta += Math.round(data.scoringConfig.baseTopicHit * c.conversationWeights.interest_match);
    state.topicHitCount += 1;
  }
  if (analysis.positiveTags.has("empathy")) {
    delta += Math.round(data.scoringConfig.baseEmpathy * c.conversationWeights.empathy);
  }
  if (analysis.positiveTags.has("open_question")) {
    delta += Math.round(data.scoringConfig.baseQuestionQuality * c.conversationWeights.question_balance);
  }
  if (analysis.positiveTags.has("clear_invite_with_option")) {
    delta += Math.round(data.scoringConfig.baseTimingFit * c.conversationWeights.timing_fit);
  }
  if (analysis.negativeTags.size) {
    delta -= data.scoringConfig.negativeTagPenalty * analysis.negativeTags.size;
  }

  c.conversationSeeds.forEach((seed) => {
    const pref = seed.preferredPlayerTags.some((tag) => analysis.positiveTags.has(tag));
    const bad = seed.badPlayerTags.some((tag) => analysis.negativeTags.has(tag));
    if (pref) {
      delta += seed.scoreDeltaOnHit;
      state.successfulSeeds.add(seed.id);
    } else if (bad) {
      delta += seed.scoreDeltaOnMiss;
    }
  });

  state.score = clamp(state.score + delta, data.gameConfig.scoreClamp.min, data.gameConfig.scoreClamp.max);
  if (delta >= 10) {
    addLog("system", "会話の手応えがありました。");
  } else if (delta >= 1) {
    addLog("system", "悪くない流れです。");
  } else if (delta <= -10) {
    addLog("system", "相手の反応がかなり悪化しました。");
  } else if (delta <= -1) {
    addLog("system", "少し空気が重くなりました。");
  } else {
    addLog("system", "反応は大きく変わりませんでした。");
  }

  if (state.score <= data.gameConfig.blockScoreThreshold) {
    state.blocked = true;
    addLog("npc", "価値観が合わないのでここで終わりにします。", "result-lose");
    return;
  }

  if (analysis.hasInvite) {
    if (state.score >= data.gameConfig.dateUnlockScore) {
      state.won = true;
      addLog("npc", "いいですね。ぜひ行きましょう！", "result-win");
      addLog("system", `${state.turn}ターンでデート成立。`, "result-win");
    } else {
      state.score = clamp(state.score - 2, data.gameConfig.scoreClamp.min, data.gameConfig.scoreClamp.max);
      addLog("npc", "もう少し話してから決めたいです。");
      addLog("system", "今はまだ誘うタイミングではなさそうです。");
    }
  }
}

function revealInfo() {
  const c = state.character;

  if (state.topicHitCount >= c.discoveryRules.unlockByTopicHits && state.revealedHobbies.size === 0) {
    const hobby = pickRandom(c.hiddenProfile.hobbies);
    if (hobby) {
      state.revealedHobbies.add(hobby);
    }
  }

  if (state.score >= c.discoveryRules.unlockByTrustScore) {
    if (!state.revealedLikes.size) {
      const like = pickRandom(c.hiddenProfile.likes);
      if (like) {
        state.revealedLikes.add(like);
      }
    }

    if (!state.revealedDislikes.size) {
      const dislike = pickRandom(c.hiddenProfile.dislikes);
      if (dislike) {
        state.revealedDislikes.add(dislike);
      }
    }
  }

}

function npcReply(message, analysis) {
  const c = state.character;
  const supportedTopics = getSupportedTopics(c);

  if (analysis.positiveTags.has("open_question")) {
    if (!analysis.topicMatches.length) {
      addLog("npc", `その話題はあまり詳しくなくて…。${c.publicProfile.hobbies.join("や")}の話だと嬉しいです。`);
      return;
    }

    const askedTopic = analysis.topicMatches[0];
    if (!supportedTopics.has(askedTopic)) {
      addLog("npc", `私${topicLabel(askedTopic)}はあまり詳しくなくて…。${c.publicProfile.hobbies.join("や")}の話なら話しやすいです。`);
      return;
    }

    addLog("npc", makeConcreteReply(askedTopic, message));
    return;
  }

  if (analysis.positiveTags.has("empathy")) {
    addLog("npc", "気遣ってくれてありがとう。");
    return;
  }

  if (analysis.topicMatches.length) {
    const topic = analysis.topicMatches[0];
    if (supportedTopics.has(topic)) {
      addLog("npc", makeConcreteReply(topic, message));
    } else {
      addLog("npc", `そのジャンルはそこまで詳しくないかも。${c.publicProfile.hobbies.join("や")}の話だと嬉しいです。`);
    }
    return;
  }

  addLog("npc", "なるほど、もう少し詳しく聞かせてください。");
}

function getSupportedTopics(character) {
  const topics = new Set();
  Object.entries(character.topicAffinity).forEach(([topic, weight]) => {
    if (weight >= 1.0) topics.add(topic);
  });

  const allHobbies = [...character.publicProfile.hobbies, ...character.hiddenProfile.hobbies];
  allHobbies.forEach((hobby) => {
    const mapped = hobbyTopicMap[hobby];
    if (!mapped) return;
    mapped.forEach((topic) => topics.add(topic));
  });
  return topics;
}

function makeConcreteReply(topic, message) {
  if (topic === "books") {
    const hasRecent = /最近|この前|いま|今/.test(message);
    const hasWhat = /どんな|何|なに/.test(message);
    if (hasRecent || hasWhat) return pickRandom(topicReplyBank.books);
  }
  return pickRandom(topicReplyBank[topic]) || `${topicLabel(topic)}の話題は好きです。`;
}

function topicLabel(topic) {
  const labels = {
    books: "読書",
    cinema: "映画",
    food: "グルメ",
    travel: "旅行",
    fitness: "運動",
    music: "音楽",
    art: "アート",
    work_life_balance: "仕事の話",
    nightlife: "夜遊び"
  };
  return labels[topic] || topic;
}

function finishGame() {
  ui.sendButton.disabled = true;
  renderStatus();
}

function containsAny(text, words) {
  return words.some((word) => text.includes(word));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function pickRandom(items) {
  if (!items || !items.length) return null;
  return items[Math.floor(Math.random() * items.length)];
}
