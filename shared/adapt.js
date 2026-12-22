/* Adaptive difficulty for regular play.
   Each math skill ("track", like perimeter or fractions) has 4 levels:
   0 Starter, 1 Apprentice (grade-level, where everyone starts), 2 Skilled, 3 Expert.
   - 2 first-try answers in a row on a skill: that skill moves up a level.
   - An answer that had to be shown (3 misses): it moves down a level.
   - Solving with a hint: no change, the streak starts over.
   Jobs pick their numbers with KIT.adapt.pick(track, [L0, L1, L2, L3]).
   Levels are saved per game in this browser only, and cleared by Reset progress. */
(function () {
  const { h, t, store } = KIT;
  const MAX = 3, START = 1, STREAK = 2;
  const rec = (track) => (store.s.adapt[track] = store.s.adapt[track] || { level: START, streak: 0 });

  KIT.adapt = {
    MAX, START, STREAK,
    level: (track) => rec(track).level,
    pick: (track, table) => table[Math.min(rec(track).level, table.length - 1)],
    /* wrong = wrong answers before getting it (3 means the answer was shown). Returns +1, -1, or 0. */
    record(track, wrong) {
      const r = rec(track);
      let change = 0;
      if (wrong === 0) {
        r.streak++;
        if (r.streak >= STREAK && r.level < MAX) { r.level++; r.streak = 0; change = 1; }
      } else {
        r.streak = 0;
        if (wrong >= 3 && r.level > 0) { r.level--; change = -1; }
      }
      store.save();
      return change;
    },
    /* Small badge: four bars and the level name */
    badge(track, change) {
      const lv = rec(track).level;
      return h("span", { class: "lvl" + (change > 0 ? " bump-up" : change < 0 ? " bump-down" : ""), title: t("lvl_help"), "aria-label": t("lvl_aria", { name: t("lvl_" + lv) }) },
        h("span", { class: "lvl-bars", "aria-hidden": "true" }, [0, 1, 2, 3].map((i) => h("i", { class: i <= lv ? "on" : "" }))),
        h("span", { class: "lvl-name" }, t("lvl_" + lv)));
    }
  };

  KIT_addStrings({
    en: {
      lvl_0: "Starter", lvl_1: "Apprentice", lvl_2: "Skilled", lvl_3: "Expert",
      lvl_aria: "Level: {name}",
      lvl_help: "Your level changes as you play. Get 2 right in a row to level up.",
      lvl_up: "⬆ Level up! You're now {name}. The next problems get harder.",
      lvl_down: "Let's practice at {name} level for a bit. You'll level back up soon!",
      lvl_board: "Level: {name}",
      lvl_up_shift: "⬆ Harder jobs coming!",
      teach_adapt: "<b>Adaptive difficulty:</b> each math skill has 4 levels: Starter, Apprentice, Skilled, and Expert. Students start at Apprentice, which uses grade-level numbers. Two first-try answers in a row move that skill up a level, and needing the answer shown moves it down one. Higher levels use bigger numbers and, where it fits, the next step in the standard, like 2-digit by 2-digit area, adding three fractions, or 3-digit division. The level shows next to the round number. Levels are saved only in this browser and clear with Reset progress."
    },
    es: {
      lvl_0: "Inicial", lvl_1: "Aprendiz", lvl_2: "Avanzado", lvl_3: "Experto",
      lvl_aria: "Nivel: {name}",
      lvl_help: "Tu nivel cambia mientras juegas. Contesta 2 bien seguidas para subir de nivel.",
      lvl_up: "⬆ ¡Subiste de nivel! Ahora eres nivel {name}. Los próximos problemas serán más difíciles.",
      lvl_down: "Practiquemos un rato en el nivel {name}. ¡Pronto volverás a subir!",
      lvl_board: "Nivel: {name}",
      lvl_up_shift: "⬆ ¡Vienen trabajos más difíciles!",
      teach_adapt: "<b>Dificultad adaptable:</b> cada destreza de matemáticas tiene 4 niveles: Inicial, Aprendiz, Avanzado y Experto. Los estudiantes empiezan en Aprendiz, con números de su grado. Dos respuestas correctas al primer intento seguidas suben esa destreza un nivel, y si hay que mostrar la respuesta, baja un nivel. Los niveles más altos usan números más grandes y, cuando tiene sentido, el siguiente paso del estándar, como área de 2 dígitos por 2 dígitos, sumar tres fracciones o división de 3 dígitos. El nivel aparece junto al número de ronda. Los niveles se guardan solo en este navegador y se borran con Borrar progreso."
    }
  });
})();
