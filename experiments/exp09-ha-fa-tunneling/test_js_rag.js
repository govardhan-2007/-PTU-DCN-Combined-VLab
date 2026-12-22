const fs = require('fs');

global.window = {};
require('./Mobile_IP_Virtual_Lab/shinchi/frontend/js/shinchi-kb-data.js');

const greetingsKB = global.window.SHINCHI_KB_GREETINGS || [];
const technicalKB = global.window.SHINCHI_KB_TECHNICAL || [];

console.log('Loaded Greetings:', greetingsKB.length);
console.log('Loaded Technical:', technicalKB.length);

const SYNONYMS = {
  "triangular": "triangle",
  "routing": "route",
  "routed": "route",
  "routes": "route",
  "tunneling": "tunnel",
  "tunneled": "tunnel",
  "tunnels": "tunnel",
  "encapsulating": "encapsulation",
  "encapsulated": "encapsulation",
  "encapsulate": "encapsulation",
  "decapsulating": "decapsulation",
  "decapsulated": "decapsulation",
  "decapsulate": "decapsulation",
  "registering": "registration",
  "registered": "registration",
  "registers": "registration",
  "discovering": "discovery",
  "discovered": "discovery",
  "discovers": "discovery",
  "ha": "home agent",
  "fa": "foreign agent",
  "mn": "mobile node",
  "cn": "correspondent node",
  "coa": "care of address"
};

const STOP_WORDS = {
  "what": 1, "is": 1, "a": 1, "an": 1, "the": 1, "in": 1, "and": 1, "or": 1, "of": 1,
  "how": 1, "does": 1, "do": 1, "to": 1, "for": 1, "explain": 1, "tell": 1, "me": 1,
  "about": 1, "can": 1, "you": 1, "are": 1, "it": 1, "its": 1, "with": 1, "by": 1,
  "at": 1, "on": 1, "from": 1, "as": 1, "please": 1, "give": 1, "define": 1, "describe": 1,
  "briefly": 1, "detail": 1, "details": 1, "overview": 1, "work": 1, "works": 1,
  "which": 1, "why": 1, "who": 1, "where": 1, "when": 1
};

function stemWord(w) {
  w = String(w || "").toLowerCase().trim();
  if (SYNONYMS[w]) w = SYNONYMS[w];
  var suffixes = ["ing", "tions", "tion", "ular", "ulate", "ulation", "ments", "ment", "ity", "ers", "er", "ed", "es", "s"];
  for (var i = 0; i < suffixes.length; i++) {
    var s = suffixes[i];
    if (w.length > s.length + 3 && w.slice(-s.length) === s) {
      var base = w.slice(0, -s.length);
      return SYNONYMS[base] || base;
    }
  }
  return w;
}

function normQuery(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function getTokens(s) {
  var words = normQuery(s).split(" ").filter(function(w) { return w.length > 0; });
  var stems = words.filter(function(w) { return !STOP_WORDS[w]; }).map(stemWord);
  return { words: words, stems: stems };
}

function extractCoreSubject(s) {
  return normQuery(s).replace(/^(what\s+is\s+(a\s+|an\s+|the\s+)?|what\s+are\s+(the\s+)?|explain\s+(the\s+)?|define\s+(the\s+)?|how\s+does\s+(an?\s+|the\s+)?|how\s+is\s+(an?\s+|the\s+)?|describe\s+(the\s+)?|why\s+(is|are|can\s*t|do|does)\s+)/i, "")
    .replace(/\(ha\)|\(fa\)|\(mn\)|\(cn\)|\(coa\)/gi, "")
    .trim();
}

function retrieve(query) {
  var qNorm = normQuery(query);
  var qT = getTokens(query);
  var qWords = qT.words;
  var qStems = qT.stems;
  var qCore = extractCoreSubject(qNorm);
  var qCoreT = getTokens(qCore);
  var qCoreStems = qCoreT.stems;

  // 1. Greetings scoring
  var bestG = null;
  var bestGScore = 0;
  for (var gi = 0; gi < greetingsKB.length; gi++) {
    var g = greetingsKB[gi];
    var gScore = 0;
    var examples = g.user_examples || [];
    for (var ei = 0; ei < examples.length; ei++) {
      var exNorm = normQuery(examples[ei]);
      if (qNorm === exNorm) {
        gScore = Math.max(gScore, 300);
      } else if (exNorm.split(" ").length > 1 && (" " + qNorm + " ").indexOf(" " + exNorm + " ") !== -1) {
        gScore = Math.max(gScore, 160);
      }
    }
    var gKeywords = g.keywords || [];
    for (var ki = 0; ki < gKeywords.length; ki++) {
      var kwNorm = normQuery(gKeywords[ki]);
      if (kwNorm === qNorm) {
        gScore = Math.max(gScore, 250);
      } else if ((" " + qNorm + " ").indexOf(" " + kwNorm + " ") !== -1) {
        gScore += 60;
      } else if (qWords.indexOf(kwNorm) !== -1) {
        gScore += 40;
      }
    }
    if (gScore > bestGScore) {
      bestGScore = gScore;
      bestG = g;
    }
  }

  // 2. Technical scoring
  var bestM = null;
  var bestMScore = 0;
  for (var mi = 0; mi < technicalKB.length; mi++) {
    var rec = technicalKB[mi];
    var recQ = rec.question || "";
    var recQNorm = normQuery(recQ);
    var recT = getTokens(recQ);
    var recWords = recT.words;
    var recStems = recT.stems;
    var recCore = extractCoreSubject(recQNorm);
    var recCoreT = getTokens(recCore);
    var recCoreStems = recCoreT.stems;

    var mScore = 0;

    // Exact title match
    if (qNorm === recQNorm) {
      mScore += 500;
    }

    // Core subject match
    if (qCore && recCore) {
      if (qCore === recCore) {
        mScore += 350;
      } else if (qCore.length >= 4 && (" " + recCore + " ").indexOf(" " + qCore + " ") !== -1) {
        mScore += 200;
      } else if (recCore.length >= 4 && (" " + qCore + " ").indexOf(" " + recCore + " ") !== -1) {
        mScore += 180;
      }

      if (qCoreStems.length > 0) {
        var allCore = qCoreStems.every(function(qs) { return recCoreStems.indexOf(qs) !== -1; });
        if (allCore) {
          mScore += 250;
          if (qCoreStems.length <= 2 && /what is|explain|what are|define/i.test(recQNorm)) {
            mScore += 120;
          }
        }
      }
    }

    // Stem matching
    var stemMatches = 0;
    for (var si = 0; si < qStems.length; si++) {
      if (recStems.indexOf(qStems[si]) !== -1) stemMatches++;
    }
    if (stemMatches > 0) {
      mScore += stemMatches * 60;
      if (qStems.length > 0 && stemMatches === qStems.length) {
        mScore += 150;
      }
    }

    // Keyword matching
    var keywords = rec.keywords || [];
    for (var kwi = 0; kwi < keywords.length; kwi++) {
      var kw = normQuery(keywords[kwi]);
      var kwT = getTokens(kw);
      var kwStems = kwT.stems;

      if (kw === qNorm || (qCore && kw === qCore)) {
        mScore += 300;
      } else if (kw.length >= 3 && (" " + qNorm + " ").indexOf(" " + kw + " ") !== -1) {
        mScore += 160;
      } else if (kwStems.length > 0 && kwStems.every(function(ks) { return qStems.indexOf(ks) !== -1; })) {
        mScore += 120;
      } else {
        for (var qsi = 0; qsi < qStems.length; qsi++) {
          if (kwStems.indexOf(qStems[qsi]) !== -1) {
            mScore += 35;
            break;
          }
        }
      }
    }

    // Deep body match
    if (mScore < 100 && qStems.length >= 2) {
      var ansNorm = normQuery(rec.answer || "");
      var ansT = getTokens(ansNorm);
      var ansMatches = 0;
      for (var asi = 0; asi < qStems.length; asi++) {
        if (ansT.stems.indexOf(qStems[asi]) !== -1) ansMatches++;
      }
      if (ansMatches >= 2) {
        mScore += ansMatches * 15;
      }
    }

    if (mScore > bestMScore) {
      bestMScore = mScore;
      bestM = rec;
    }
  }

  if (bestGScore >= 100 && bestGScore > bestMScore) {
    return { type: "GREETING", id: bestG.id, desc: bestG.intent, score: bestGScore };
  }
  if (bestMScore >= 160) {
    return { type: "TECH", id: bestM.id, desc: bestM.question, score: bestMScore };
  }
  if (bestGScore >= 60) {
    return { type: "GREETING", id: bestG.id, desc: bestG.intent, score: bestGScore };
  }
  if (bestMScore >= 120) {
    return { type: "TECH", id: bestM.id, desc: bestM.question, score: bestMScore };
  }
  return { type: "FALLBACK", id: null, desc: "Out of KB", score: 0 };
}

const tests = [
  "Explain Tunneling",
  "What is Tunneling?",
  "What is Triangle Routing?",
  "What is Triangular Routing?",
  "What is Mobile IP?",
  "Hi",
  "Hello Shinchi",
  "How are you?",
  "What is Home Agent?",
  "What is Foreign Agent?",
  "What is Care-of Address?",
  "What is CoA?",
  "Encapsulation vs Decapsulation",
  "Explain Packet Delivery",
  "How does agent discovery work?",
  "What is reverse tunneling?",
  "Why is Mobile IP needed?",
  "What is quantum computing?",
  "Tell me a joke",
  "Who are you?",
  "What is the capital of France?",
  "How do I bake a cake?"
];

tests.forEach(function(q) {
  var res = retrieve(q);
  console.log(q.padEnd(32) + " => " + res.type + " : " + (res.id || "-") + " (" + res.desc.slice(0, 36) + ") [" + res.score + "]");
});
