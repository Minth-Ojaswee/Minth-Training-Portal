"use client";

import { useState, useSyncExternalStore } from "react";

const fallbackQuestions = [
  {
    question: "What is the primary purpose of a layered process audit?",
    options: [
      "Verify that critical process steps are being performed consistently",
      "Replace the production schedule",
      "Complete employee performance reviews",
    ],
    answer: 0,
  },
  {
    question: "What should an auditor review before beginning an audit?",
    options: [
      "The approved checklist and the process to be observed",
      "Only the final product inspection record",
      "The previous shift's employee attendance",
    ],
    answer: 0,
  },
  {
    question: "How should audit findings be documented?",
    options: [
      "By recording only findings that are already corrected",
      "By recording the actual observation, location, and required follow-up",
      "By discussing them verbally without a written record",
    ],
    answer: 1,
  },
  {
    question: "What should happen after a process deviation is identified?",
    options: [
      "Ignore it until the next scheduled audit",
      "Assign containment and corrective follow-up",
      "Change the checklist to remove the requirement",
    ],
    answer: 1,
  },
  {
    question: "Who should conduct follow-up on audit findings?",
    options: [
      "The assigned responsible owner with management verification",
      "Only the original auditor",
      "No one unless the defect occurs twice",
    ],
    answer: 0,
  },
];

export default function QualityAwarenessQuiz({
  courseId,
  lessonId,
  onSubmit,
}: {
  courseId: string;
  lessonId?: number;
  onSubmit?: () => void;
}) {
  const examSnapshot = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("storage", onStoreChange);
      window.addEventListener("exam-questions-updated", onStoreChange);
      return () => {
        window.removeEventListener("storage", onStoreChange);
        window.removeEventListener("exam-questions-updated", onStoreChange);
      };
    },
    () => localStorage.getItem("exam-questions") || "{}",
    () => "{}",
  );

  let questions: typeof fallbackQuestions = [];
  if (courseId !== "lpa" && lessonId) {
    try {
      const bank = JSON.parse(examSnapshot);
      questions = (bank[courseId]?.[lessonId] as typeof fallbackQuestions | undefined) || [];
    } catch {
      questions = [];
    }
  }

  const activeQuestions = courseId === "lpa"
    ? fallbackQuestions
    : questions;
  const [selected, setSelected] = useState<(number | null)[]>(activeQuestions.map(() => null));
  const [submitted, setSubmitted] = useState(false);

  const score = activeQuestions.reduce(
    (total, question, index) => total + (selected[index] === question.answer ? 1 : 0),
    0,
  );

  function submitQuiz() {
    setSubmitted(true);
    if (score === activeQuestions.length) onSubmit?.();
  }

  return (
    <section className="section-block quiz-section" aria-labelledby="quality-quiz-heading">
      <div className="section-heading">
        <div>
          <p className="eyebrow">KNOWLEDGE CHECK</p>
          <h2 id="quality-quiz-heading">Quality Awareness Quiz</h2>
        </div>
        {submitted && (
          <strong className="quiz-score">
            {score === activeQuestions.length
              ? `Passed: ${score}/${activeQuestions.length}`
              : `Score: ${score}/${activeQuestions.length} - Retake required`}
          </strong>
        )}
      </div>

      <div className="quiz-list">
        {activeQuestions.length === 0 && (
          <p className="quiz-empty">No knowledge-check questions have been added for this course yet.</p>
        )}

        {activeQuestions.map((question, questionIndex) => (
          <fieldset className="quiz-question" key={question.question}>
            <legend>{questionIndex + 1}. {question.question}</legend>
            <div className="quiz-options">
              {question.options.map((option, optionIndex) => {
                const isCorrect = submitted && optionIndex === question.answer;
                const isIncorrect = submitted && selected[questionIndex] === optionIndex && optionIndex !== question.answer;

                return (
                  <label
                    className={`quiz-option${isCorrect ? " correct" : ""}${isIncorrect ? " incorrect" : ""}`}
                    key={option}
                  >
                    <input
                      type="radio"
                      name={`question-${questionIndex}`}
                      checked={selected[questionIndex] === optionIndex}
                      onChange={() => {
                        setSelected((current) => current.map((value, index) =>
                          index === questionIndex ? optionIndex : value
                        ));
                        setSubmitted(false);
                      }}
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}

        <button
          className="primary-button quiz-submit"
          type="button"
          disabled={activeQuestions.length === 0 || selected.some((answer) => answer === null)}
          onClick={submitQuiz}
        >
          {submitted && score < activeQuestions.length ? "Retake quiz" : "Submit quiz"}
        </button>
      </div>
    </section>
  );
}
