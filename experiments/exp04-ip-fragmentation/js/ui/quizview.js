/* quizview.js - Quiz UI. Exactly 8 questions per attempt (enforced in core/quiz.js). */
(function (root) {
  'use strict';
  var DCN = root.DCN, D = DCN.Dom, St = DCN.State, S = St.S, Quiz = DCN.Quiz, $ = D.$, KEY = 'dcn-vlab-v6-quiz';
  var A = null;     // current attempt: { qs, i, score, answers, done, mode }

  // One combined assessment regardless of the protocol selected elsewhere in the lab.
  function best() { try { return JSON.parse(localStorage.getItem(KEY + '-mixed')) || null; } catch (e) { return null; } }
  function saveBest(score, total) { var b = best(); if (!b || score / total > b.score / b.total) { try { localStorage.setItem(KEY + '-mixed', JSON.stringify({ score: score, total: total })); } catch (e) { /* ignore */ } } }
  function showBest() { var b = best(); $('quiz-best').textContent = b ? 'Best score: ' + b.score + ' / ' + b.total : ''; }

  function begin() {
    // Opening the Quiz generates a fresh mixed IPv4 / IPv6 question set immediately.
    var qs = Quiz.selectAttempt('mixed', S.run);
    if (qs.length > Quiz.MAX_QUESTIONS) qs = qs.slice(0, Quiz.MAX_QUESTIONS);
    A = { qs: qs, i: 0, score: 0, answers: [], done: false, mode: 'mixed' };
    $('quiz-summary').hidden = true;
    $('quiz-card').hidden = false;
    renderQuestion();
    showBest();
    // Returning from the result summary should show the new question, not the old scroll position.
    if (document.querySelector('#view-quiz.active')) root.scrollTo(0, 0);
  }
  function renderQuestion() {
    var card = D.clear($('quiz-card')), q = A.qs[A.i], answered = A.answers[A.i] !== undefined;
    card.appendChild(D.el('div', { class: 'row', style: 'align-items:center;margin-bottom:6px' }, [D.el('b', { text: 'Question ' + (A.i + 1) + ' of ' + A.qs.length }), D.el('span', { style: 'text-align:right' }, [D.badge(q.area), ' ', D.badge(q.type, 'sel'), ' ', D.badge(q.protocol === 'common' ? 'Shared' : q.protocol.toUpperCase().replace('IPV', 'IPv'))])]));
    card.appendChild(D.el('progress', { max: A.qs.length, value: A.i + (answered ? 1 : 0), 'aria-label': 'Quiz progress' }));
    var dots = D.el('div', { class: 'qdots', 'aria-hidden': 'true' });
    A.qs.forEach(function (qq, k) { var st = A.answers[k] === undefined ? (k === A.i ? 'cur' : '') : (A.answers[k] === qq.correct ? 'ok' : 'bad'); dots.appendChild(D.el('i', { class: st })); });
    card.appendChild(dots);
    var say = D.el('button', { type: 'button', class: 'btn small qsay', text: '🔊 Read aloud' }); say.addEventListener('click', function () { if (DCN.Voice) DCN.Voice.speak(q.q + '. ' + q.options.map(function (o, k) { return 'Option ' + 'ABCD'.charAt(k) + ': ' + o; }).join('. '), true); });
    card.appendChild(D.el('h2', { text: q.q, style: 'margin-top:14px', id: 'quiz-q' })); card.appendChild(say);
    var box = D.el('div', { role: 'group', 'aria-labelledby': 'quiz-q' });
    q.options.forEach(function (o, idx) {
      var b = D.el('button', { type: 'button', class: 'qopt', 'data-letter': 'ABCD'.charAt(idx), text: o }); b.disabled = answered;
      if (answered) { if (idx === q.correct) b.classList.add('right'); else if (idx === A.answers[A.i]) b.classList.add('wrong'); }
      b.addEventListener('click', function () { answer(idx); }); box.appendChild(b);
    });
    card.appendChild(box);
    if (answered) {
      var ok = A.answers[A.i] === q.correct;
      card.appendChild(D.el('div', { class: 'note ' + (ok ? 'ok' : 'bad'), html: '<b>' + (ok ? 'Correct.' : 'Not quite. The correct answer is: ' + q.options[q.correct]) + '</b><br>' + q.why }));
      card.appendChild(D.el('p', { class: 'muted', text: 'Score so far: ' + A.score + ' / ' + (A.i + 1) }));
      var nx = D.el('button', { type: 'button', class: 'btn primary', text: A.i + 1 < A.qs.length ? 'Next question →' : 'See my result' }); nx.addEventListener('click', function () { if (A.i + 1 < A.qs.length) { A.i++; renderQuestion(); } else finish(); }); card.appendChild(nx); nx.focus();
    }
  }
  function answer(idx) { if (A.answers[A.i] !== undefined) return; A.answers[A.i] = idx; if (idx === A.qs[A.i].correct) A.score++; renderQuestion(); }
  function finish() {
    A.done = true; saveBest(A.score, A.qs.length); if (DCN.App && DCN.App.mark) DCN.App.mark('quiz'); $('quiz-card').hidden = true; var box = D.clear($('quiz-summary')); box.hidden = false;
    var pct = Math.round(A.score / A.qs.length * 100), msg = pct >= 85 ? 'Excellent: you understand the topic well.' : (pct >= 60 ? 'Good: review the explanations of the questions you missed.' : 'Keep going: re-read Theory and repeat the experiment, then try again.');
    box.appendChild(D.el('h2', { text: 'Your result' })); var ring = D.el('div', { class: 'qring', style: '--p:' + pct }, [D.el('b', { text: pct + '%' }), D.el('span', { text: A.score + ' of ' + A.qs.length })]); box.appendChild(ring); box.appendChild(D.el('div', { class: 'qscore', text: A.score + ' / ' + A.qs.length + '  (' + pct + ' %)' }));
    if (DCN.Voice) { var rd = D.el('button', { type: 'button', class: 'btn small', text: '🔊 Read my result' }); rd.addEventListener('click', function () { DCN.Voice.speak('You scored ' + A.score + ' out of ' + A.qs.length + '. ' + msg, true); }); box.appendChild(rd); } box.appendChild(D.el('p', { text: msg }));
    var areas = {}; A.qs.forEach(function (q, i) { areas[q.area] = areas[q.area] || [0, 0]; areas[q.area][1]++; if (A.answers[i] === q.correct) areas[q.area][0]++; });
    box.appendChild(D.table(['Topic area', 'Correct'], Object.keys(areas).map(function (k) { return [k, areas[k][0] + ' / ' + areas[k][1]]; })));
    box.appendChild(D.el('h3', { text: 'Correct answers and explanations', style: 'margin-top:16px' }));
    A.qs.forEach(function (q, i) { var ok = A.answers[i] === q.correct; box.appendChild(D.el('div', { class: 'note ' + (ok ? 'ok' : 'bad'), html: '<b>' + (i + 1) + '. ' + q.q + '</b><br>Your answer: ' + q.options[A.answers[i]] + (ok ? ' ✓' : ' ✗') + '<br>Correct answer: <b>' + q.options[q.correct] + '</b><br>' + q.why })); });
    var again = D.el('button', { type: 'button', class: 'btn primary', text: 'Try 8 new random questions' }); again.addEventListener('click', begin); box.appendChild(again);
    showBest();
  }
  function onShow() {
    // A fresh question set is ready as soon as Quiz is opened. No start screen.
    begin();
  }
  function init() { showBest(); }
  DCN.QuizView = { init: init, onShow: onShow, render: function () {}, attempt: function () { return A; } };
})(window);
