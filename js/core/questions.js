/*
 * Soru servisi: oyunlar soruları sadece buradan ister.
 * Şu an yerel veri dosyalarını (js/data/*) kullanıyor; ileride aynı async fonksiyonlar
 * bir API'den (ör. fetch('/api/questions/quiz?cat=...')) veri çekecek şekilde değiştirilebilir.
 */
(function () {
  const D = window.GameData;

  function shuffleOptions(q) {
    const order = U.shuffle(q.o.map((_, i) => i));
    return { q: q.q, o: order.map((i) => q.o[i]), a: order.indexOf(q.a), cat: q.cat, level: q.level, step: q.step, qid: q.qid };
  }

  let lastPassaparola = -1;

  const ALPHABET = Array.from('ABCÇDEFGHIİJKLMNOÖPRSŞTUÜVYZ');
  const lowerTR = (s) => String(s).toLocaleLowerCase('tr-TR');

  window.QuestionService = {
    async passaparolaSet(diff = 2) {
      const bank = D.ppBank || {};
      const hasBank = ALPHABET.every((l) => Array.isArray(bank[l]) && bank[l].length > 0);
      if (!hasBank) {
        const sets = D.passaparola;
        let i = U.rand(0, sets.length - 1);
        if (sets.length > 1 && i === lastPassaparola) i = (i + 1) % sets.length;
        lastPassaparola = i;
        return sets[i];
      }

      const seen = (window.Store && Store.get('seenPassaparola', {})) || {};
      const result = ALPHABET.map((L) => {
        const allForL = bank[L];
        let indices = [];
        for (let k = 0; k < allForL.length; k++) {
          if (allForL[k][2] === diff) indices.push(k);
        }
        if (!indices.length) indices = allForL.map((_, k) => k);

        const key = `${diff}:${L}`;
        const used = Array.isArray(seen[key]) ? seen[key] : [];
        const usedSet = new Set(used);
        let candidates = indices.filter((k) => !usedSet.has(k));
        if (!candidates.length) {
          const last = used[used.length - 1];
          seen[key] = [];
          candidates = indices.filter((k) => indices.length === 1 || k !== last);
        }
        const pick = candidates[U.rand(0, candidates.length - 1)];
        const list = Array.isArray(seen[key]) ? seen[key] : [];
        list.push(pick);
        seen[key] = list;

        const [rawAns, clue] = allForL[pick];
        const answers = rawAns.split('|');
        const t = lowerTR(answers[0]).startsWith(lowerTR(L)) ? 'b' : 'i';
        return { l: L, t, q: clue, a: answers };
      });
      if (window.Store) Store.set('seenPassaparola', seen);
      return result;
    },

    async quizCategories() {
      return D.quiz.map((c) => ({ id: c.id, name: c.name, icon: c.icon, count: c.questions.length }));
    },

    async quizQuestions(catId, n) {
      const pool = catId === 'mix'
        ? D.quiz.flatMap((c) => c.questions.map((q) => Object.assign({ cat: c.name }, q)))
        : (D.quiz.find((c) => c.id === catId) || D.quiz[0]).questions.map((q) => Object.assign({ cat: '' }, q));
      return U.sample(pool, n).map(shuffleOptions);
    },

    async trueFalse() { return U.shuffle(D.truefalse); },

    async words() { return U.shuffle(D.words); },

    async millionaire() {
      const tiers = D.millionaire.tiers;
      const seen = (window.Store && Store.get('seenMillionaire', {})) || {};
      let changed = false;

      const picked = tiers.map((pool, idx) => {
        const used = Array.isArray(seen[idx]) ? seen[idx] : [];
        const usedSet = new Set(used);
        let candidates = [];
        for (let qi = 0; qi < pool.length; qi++) {
          if (!usedSet.has(qi)) candidates.push(qi);
        }
        // Deste bittiğinde sıfırla; son görülen soruyu hemen tekrarlama
        if (!candidates.length) {
          const last = used[used.length - 1];
          seen[idx] = [];
          changed = true;
          for (let qi = 0; qi < pool.length; qi++) {
            if (pool.length === 1 || qi !== last) candidates.push(qi);
          }
        }
        const qid = candidates[U.rand(0, candidates.length - 1)];
        return shuffleOptions(Object.assign({ level: idx + 1, step: idx + 1, qid }, pool[qid]));
      });

      if (changed && window.Store) Store.set('seenMillionaire', seen);
      return picked;
    },

    markMillionaireSeen(stepIdx, qid) {
      if (!window.Store || typeof qid !== 'number') return;
      const seen = Store.get('seenMillionaire', {});
      const list = Array.isArray(seen[stepIdx]) ? seen[stepIdx] : [];
      if (!list.includes(qid)) {
        list.push(qid);
        seen[stepIdx] = list;
        Store.set('seenMillionaire', seen);
      }
    },

    async flags() { return U.shuffle(D.flags); },
    async hangman() {
      const pool = D.hangman;
      if (!window.Store) return U.shuffle(pool);
      const seen = Store.get('seenHangman', []);
      const usedSet = new Set(seen);
      const unseen = [];
      const rest = [];
      for (let i = 0; i < pool.length; i++) {
        (usedSet.has(pool[i].w) ? rest : unseen).push(pool[i]);
      }
      const ordered = U.shuffle(unseen).concat(U.shuffle(rest));
      const nextSeen = (unseen.length < 5 ? [] : seen).concat(ordered.slice(0, 5).map((x) => x.w));
      Store.set('seenHangman', nextSeen);
      return ordered;
    },
    async wordleWord() { return D.wordle[U.rand(0, D.wordle.length - 1)]; },
    async taboo() { return U.shuffle(D.taboo); },
    async timeline() { return U.shuffle(D.timeline); },
  };
})();
