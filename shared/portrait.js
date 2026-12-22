/* Fresno Unified Portrait of a Learner: the learner competencies each activity builds.
   Names and "I can" wording are quoted from the district's Portrait of a Learner
   (FUSD_Portrait_Of_A_Learner.pdf). Each game lists the competencies a job builds
   in js/game.js ("portrait" on each job, plus modePortrait). Only list a competency
   where the activity really asks students to use it. */
(function () {
  const { h, t } = KIT;
  const ATTRS = {
    think:   { color: "#2D6CDF", bg: "#E8F0FE", mark: "?" },
    comm:    { color: "#0E8A9A", bg: "#E0F5F7", mark: "“" },
    empathy: { color: "#D93A3F", bg: "#FDECEC", mark: "♥" },
    digital: { color: "#5C6BC0", bg: "#ECEEFB", mark: "@" },
    adapt:   { color: "#2E9E5B", bg: "#E3F6EA", mark: "↻" },
    collab:  { color: "#E07B00", bg: "#FFF1DE", mark: "✦" }
  };
  KIT.PORTRAIT = ATTRS;
  KIT.PORTRAIT_ORDER = ["think", "comm", "empathy", "digital", "adapt", "collab"];

  /* Which competencies an activity builds: a job id, "daily", or "shift" */
  KIT.portraitFor = function (id) {
    const G = KIT.GAME || {};
    const job = (G.jobs || []).find((j) => j.id === id);
    if (job && job.portrait) return job.portrait;
    return (G.modePortrait && G.modePortrait[id]) || [];
  };

  KIT.portraitMark = (id) => h("span", { class: "por-mark", style: `background:${ATTRS[id].color}`, "aria-hidden": "true" }, ATTRS[id].mark);
  /* Small colored pills: job cards, finish screens, game chooser */
  KIT.portraitPills = (ids) => h("span", { class: "por-pills" },
    ids.map((id) => h("span", { class: "por-pill", style: `--c:${ATTRS[id].color};--bg:${ATTRS[id].bg}` }, KIT.portraitMark(id), t("por_" + id))));
  /* Name plus the district's "I can" sentence, inside the What you're learning popover */
  KIT.portraitItems = (ids) => ids.map((id) => h("div", { class: "por-item" }, KIT.portraitMark(id), h("span", {}, h("b", {}, t("por_" + id)), " " + t("por_" + id + "_ican"))));
  /* Full district wording for teacher pages */
  KIT.portraitTeacherList = () => h("ul", { class: "por-teach" }, KIT.PORTRAIT_ORDER.map((id) =>
    h("li", {}, KIT.portraitMark(id), h("span", {}, h("b", {}, t("por_" + id)), " " + t("por_" + id + "_full")))));

  KIT_addStrings({
    en: {
      por_title: "Portrait of a Learner",
      por_grew: "You grew in:",
      por_think: "Critical Thinking",
      por_think_ican: "I can carefully examine information, understand it, and make informed decisions to solve problems effectively with efficiency.",
      por_think_full: "As a Fresno Unified learner, I can carefully examine information, understand it, and make informed decisions to solve problems effectively with efficiency. I can ask questions, recognize biases, check the facts, and consider different perspectives to find the best solutions.",
      por_comm: "Communication",
      por_comm_ican: "I can share ideas, feelings, and information with others through speaking, writing, active listening, and body language.",
      por_comm_full: "As a Fresno Unified learner, I can communicate clearly through multiple modes of communication, share ideas, feelings, and information with others through speaking, writing, active listening, and body language. I can understand others better and they can better understand me with clear and direct communication.",
      por_empathy: "Empathy",
      por_empathy_ican: "I can find ways to value others and their feelings.",
      por_empathy_full: "As a Fresno Unified learner, I can find ways to value others and their feelings. I can build stronger relationships by being kind, by caring about others' wellbeing, and by supporting others' experiences and perspectives.",
      por_digital: "Digital Literacy",
      por_digital_ican: "I can use technology safely and effectively.",
      por_digital_full: "As a Fresno Unified learner, I can use technology safely and effectively, I can understand, evaluate, and utilize evolving digital tools and media to make informed choices in online spaces. I can discern information and data, protect my privacy and the privacy of others, and manage digital resources responsibly and ethically in everyday life.",
      por_adapt: "Adaptability",
      por_adapt_ican: "I can adjust to new situations, challenges, or changes with a growth mindset and flexible thinking.",
      por_adapt_full: "As a Fresno Unified learner, I can adjust to new situations, challenges, or changes with a growth mindset and flexible thinking. I can stay resilient and thrive in any situation, even when things do not go as planned.",
      por_collab: "Collaboration",
      por_collab_ican: "I can work effectively with others by sharing ideas, actively listening, and contributing to a common goal.",
      por_collab_full: "As a Fresno Unified learner, I can work effectively with others by sharing ideas, actively listening, and contributing to a common goal. I can embrace teamwork to improve outcomes through cooperation, consensus building, and respect.",
      teach_portrait: "<b>Portrait of a Learner:</b> each job shows the Fresno Unified Portrait of a Learner competencies it builds, inside the Standard button, on the job cards, and on the finish screen. Critical Thinking and Adaptability come up most. Empathy shows up in the Tiny House Challenge, where students design a safe home for a family. Communication shows up in the Daily Job, where the class compares and talks about the same problems. Collaboration and Digital Literacy aren't claimed yet, because students play these games alone."
    },
    es: {
      por_title: "Retrato de un Estudiante",
      por_grew: "Creciste en:",
      por_think: "Pensamiento crítico",
      por_think_ican: "Puedo examinar la información con cuidado, entenderla y tomar decisiones informadas para resolver problemas de manera eficaz y eficiente.",
      por_think_full: "Como estudiante de Fresno Unified, puedo examinar la información con cuidado, entenderla y tomar decisiones informadas para resolver problemas de manera eficaz y eficiente. Puedo hacer preguntas, reconocer prejuicios, verificar los hechos y considerar diferentes perspectivas para encontrar las mejores soluciones.",
      por_comm: "Comunicación",
      por_comm_ican: "Puedo compartir ideas, sentimientos e información con otros al hablar, escribir, escuchar activamente y con el lenguaje corporal.",
      por_comm_full: "Como estudiante de Fresno Unified, puedo comunicarme con claridad de muchas maneras y compartir ideas, sentimientos e información con otros al hablar, escribir, escuchar activamente y con el lenguaje corporal. Puedo entender mejor a los demás y ellos me pueden entender mejor con una comunicación clara y directa.",
      por_empathy: "Empatía",
      por_empathy_ican: "Puedo encontrar maneras de valorar a los demás y sus sentimientos.",
      por_empathy_full: "Como estudiante de Fresno Unified, puedo encontrar maneras de valorar a los demás y sus sentimientos. Puedo construir relaciones más fuertes al ser amable, al preocuparme por el bienestar de los demás y al apoyar sus experiencias y perspectivas.",
      por_digital: "Alfabetización digital",
      por_digital_ican: "Puedo usar la tecnología de manera segura y eficaz.",
      por_digital_full: "Como estudiante de Fresno Unified, puedo usar la tecnología de manera segura y eficaz, y puedo entender, evaluar y utilizar herramientas y medios digitales en evolución para tomar decisiones informadas en espacios en línea. Puedo distinguir información y datos, proteger mi privacidad y la de los demás, y manejar los recursos digitales de manera responsable y ética en la vida diaria.",
      por_adapt: "Adaptabilidad",
      por_adapt_ican: "Puedo adaptarme a situaciones nuevas, retos o cambios con una mentalidad de crecimiento y un pensamiento flexible.",
      por_adapt_full: "Como estudiante de Fresno Unified, puedo adaptarme a situaciones nuevas, retos o cambios con una mentalidad de crecimiento y un pensamiento flexible. Puedo mantenerme resiliente y salir adelante en cualquier situación, aun cuando las cosas no salen como lo planeé.",
      por_collab: "Colaboración",
      por_collab_ican: "Puedo trabajar bien con otros al compartir ideas, escuchar activamente y contribuir a una meta común.",
      por_collab_full: "Como estudiante de Fresno Unified, puedo trabajar bien con otros al compartir ideas, escuchar activamente y contribuir a una meta común. Puedo trabajar en equipo para mejorar los resultados por medio de la cooperación, los acuerdos y el respeto.",
      teach_portrait: "<b>Retrato de un Estudiante:</b> cada trabajo muestra las competencias del Retrato de un Estudiante de Fresno Unified que desarrolla, dentro del botón Estándar, en las tarjetas de trabajo y en la pantalla final. Las que más aparecen son Pensamiento crítico y Adaptabilidad. La Empatía aparece en el Reto de la casita, donde los estudiantes diseñan una casa segura para una familia. La Comunicación aparece en el Trabajo del día, donde la clase compara y habla de los mismos problemas. Todavía no se incluyen Colaboración ni Alfabetización digital, porque los estudiantes juegan estos juegos solos."
    }
  });
})();
