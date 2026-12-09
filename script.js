
(() => {
  "use strict";

  // ---------------------------------------------------------
  // 1. API CONFIGURATION
  // ---------------------------------------------------------

  const API_BASE = "https://mansik-santulan-score-6987.onrender.com";

  const form = document.getElementById("predict-form");
  const submitBtn = document.getElementById("submit-btn");
  const resetBtn = document.getElementById("reset-btn");
  const errorRetryBtn = document.getElementById("error-retry-btn");

  const stateIdle = document.getElementById("state-idle");
  const stateLoading = document.getElementById("state-loading");
  const stateResult = document.getElementById("state-result");
  const stateError = document.getElementById("state-error");

  const scoreNumberEl = document.getElementById("score-number");
  const scoreBandEl = document.getElementById("score-band");
  const scoreContextEl = document.getElementById("score-context");
  const gaugeFill = document.getElementById("gauge-fill");
  const errorCopyEl = document.getElementById("error-copy");

  // Stop safely if the main form is missing.
  if (!form) {
    console.error("Prediction form not found. Check its HTML ID.");
    return;
  }

  // ---------------------------------------------------------
  // 2. DRAW GAUGE TICKS
  // ---------------------------------------------------------

  function drawTicks() {
    document.querySelectorAll(".gauge-ticks").forEach((g) => {
      g.innerHTML = "";

      const cx = 120;
      const cy = 140;
      const rOuter = 100;
      const rInner = 90;

      for (let i = 0; i <= 10; i += 2) {
        const angle = Math.PI - (i / 10) * Math.PI;

        const x1 = cx + rOuter * Math.cos(angle);
        const y1 = cy - rOuter * Math.sin(angle);

        const x2 = cx + rInner * Math.cos(angle);
        const y2 = cy - rInner * Math.sin(angle);

        const line = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "line"
        );

        line.setAttribute("x1", x1.toFixed(1));
        line.setAttribute("y1", y1.toFixed(1));
        line.setAttribute("x2", x2.toFixed(1));
        line.setAttribute("y2", y2.toFixed(1));

        g.appendChild(line);
      }
    });
  }

  drawTicks();

  // ---------------------------------------------------------
  // 3. STRESS LEVEL SEGMENTED CONTROL
  // ---------------------------------------------------------

  const segGroup = document.getElementById("stress_level_group");
  const stressHiddenInput = document.getElementById("stress_level");

  if (segGroup && stressHiddenInput) {
    segGroup.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        segGroup.querySelectorAll(".seg-btn").forEach((b) => {
          b.classList.remove("active");
        });

        btn.classList.add("active");
        stressHiddenInput.value = btn.dataset.value;

        clearFieldError(stressHiddenInput);
      });
    });
  }

  // ---------------------------------------------------------
  // 4. FIELD ERROR HELPERS
  // ---------------------------------------------------------

  function fieldWrapper(input) {
    return input?.closest(".field");
  }

  function setFieldError(input, message) {
    const wrap = fieldWrapper(input);

    if (!wrap) return;

    wrap.classList.add("field-error");

    const msgEl = wrap.querySelector(".error-msg");

    if (msgEl) {
      msgEl.textContent = message;
    }
  }

  function clearFieldError(input) {
    const wrap = fieldWrapper(input);

    if (!wrap) return;

    wrap.classList.remove("field-error");

    const msgEl = wrap.querySelector(".error-msg");

    if (msgEl) {
      msgEl.textContent = "";
    }
  }

  function clearAllErrors() {
    form.querySelectorAll(".field").forEach((field) => {
      field.classList.remove("field-error");
    });

    form.querySelectorAll(".error-msg").forEach((msg) => {
      msg.textContent = "";
    });
  }

  // ---------------------------------------------------------
  // 5. FORM VALIDATION
  // ---------------------------------------------------------

  function validate(payload) {
    const errors = [];

    const numericChecks = [
      ["age", 10, 100],
      ["avg_daily_usage_hours", 0, 24],
      ["daily_unlocks", 0, Infinity],
      ["study_hours", 0, 24],
      ["physical_activity_hours", 0, 24],
      ["sleep_hours_per_night", 0, 24]
    ];

    numericChecks.forEach(([key, min, max]) => {
      const input = document.getElementById(key);
      const val = payload[key];

      if (!input) return;

      if (val === "" || val === null || Number.isNaN(val)) {
        errors.push([input, "This field is required."]);
      } else if (val < min || val > max) {
        errors.push([
          input,
          `Must be between ${min} and ${max === Infinity ? "0+" : max}.`
        ]);
      }
    });

    [
      "gender",
      "country",
      "academic_level",
      "most_used_platform",
      "purpose_of_use"
    ].forEach((key) => {
      const input = document.getElementById(key);

      if (!input) return;

      if (!payload[key] || String(payload[key]).trim() === "") {
        errors.push([input, "This field is required."]);
      }
    });

    if (!payload.stress_level && stressHiddenInput) {
      errors.push([stressHiddenInput, "Pick a stress level."]);
    }

    return errors;
  }

  // ---------------------------------------------------------
  // 6. COLLECT FORM DATA
  // ---------------------------------------------------------

  function collectPayload() {
    const fd = new FormData(form);

    return {
      age: fd.get("age") === ""
        ? NaN
        : parseInt(fd.get("age"), 10),

      gender: fd.get("gender") || "",

      country: (fd.get("country") || "").trim(),

      academic_level: fd.get("academic_level") || "",

      most_used_platform: fd.get("most_used_platform") || "",

      purpose_of_use: fd.get("purpose_of_use") || "",

      avg_daily_usage_hours: fd.get("avg_daily_usage_hours") === ""
        ? NaN
        : parseFloat(fd.get("avg_daily_usage_hours")),

      daily_unlocks: fd.get("daily_unlocks") === ""
        ? NaN
        : parseInt(fd.get("daily_unlocks"), 10),

      study_hours: fd.get("study_hours") === ""
        ? NaN
        : parseFloat(fd.get("study_hours")),

      physical_activity_hours: fd.get("physical_activity_hours") === ""
        ? NaN
        : parseFloat(fd.get("physical_activity_hours")),

      sleep_hours_per_night: fd.get("sleep_hours_per_night") === ""
        ? NaN
        : parseFloat(fd.get("sleep_hours_per_night")),

      stress_level: fd.get("stress_level") || ""
    };
  }

  // ---------------------------------------------------------
  // 7. UI STATE MANAGEMENT
  // ---------------------------------------------------------

  function showState(name) {
    const states = {
      idle: stateIdle,
      loading: stateLoading,
      result: stateResult,
      error: stateError
    };

    Object.values(states).forEach((el) => {
      if (el) el.hidden = true;
    });

    if (states[name]) {
      states[name].hidden = false;
    }
  }

  function setSubmitting(isSubmitting) {
    if (!submitBtn) return;

    submitBtn.disabled = isSubmitting;
    submitBtn.classList.toggle("loading", isSubmitting);
  }

  // ---------------------------------------------------------
  // 8. SCORE INTERPRETATION
  // ---------------------------------------------------------

  function bandFor(score) {
    if (score < 4) {
      return {
        label: "Signal: strained",
        context:
          "Your responses suggest elevated strain right now. Small shifts in sleep or screen time can go a long way."
      };
    }

    if (score < 7) {
      return {
        label: "Signal: balanced",
        context:
          "Your rhythm looks fairly steady, with some room to recover and reset."
      };
    }

    return {
      label: "Signal: strong",
      context:
        "Your habits point to a well-supported baseline. Keep making room for rest and activities you enjoy."
    };
  }

  // ---------------------------------------------------------
  // 9. RENDER PREDICTION RESULT
  // ---------------------------------------------------------

  function renderResult(score) {
    if (
      typeof score !== "number" ||
      !Number.isFinite(score)
    ) {
      renderError(
        "Unexpected response",
        "The API returned an invalid score."
      );
      return;
    }

    const clamped = Math.max(0, Math.min(10, score));

    const { label, context } = bandFor(clamped);

    if (scoreNumberEl) {
      scoreNumberEl.textContent = clamped.toFixed(2);
    }

    if (scoreBandEl) {
      scoreBandEl.textContent = label;
    }

    if (scoreContextEl) {
      scoreContextEl.textContent = context;
    }

    // Animate the gauge.
    if (gaugeFill && typeof gaugeFill.getTotalLength === "function") {
      const arcLength = gaugeFill.getTotalLength();

      gaugeFill.style.strokeDasharray = String(arcLength);
      gaugeFill.style.transition = "none";
      gaugeFill.style.strokeDashoffset = String(arcLength);

      requestAnimationFrame(() => {
        gaugeFill.style.transition = "";

        const offset = arcLength * (1 - clamped / 10);

        gaugeFill.style.strokeDashoffset = String(offset);
      });
    }

    updatePersonalizedInsights();

    showState("result");
  }

  // ---------------------------------------------------------
  // 10. ERROR DISPLAY
  // ---------------------------------------------------------

  function renderError(label, copy) {
    if (errorCopyEl) {
      errorCopyEl.textContent = `${label}: ${copy}`;
    }

    showState("error");
  }

  // ---------------------------------------------------------
  // 11. SERVER VALIDATION ERRORS
  // ---------------------------------------------------------

  function applyServerValidationErrors(detail) {
    if (!Array.isArray(detail)) return false;

    let matched = false;

    detail.forEach((err) => {
      const field = Array.isArray(err.loc)
        ? err.loc[err.loc.length - 1]
        : null;

      const input = field
        ? document.getElementById(field)
        : null;

      const target = field === "stress_level"
        ? stressHiddenInput
        : input;

      if (target) {
        setFieldError(target, err.msg || "Invalid value.");
        matched = true;
      }
    });

    return matched;
  }

  // ---------------------------------------------------------
  // 12. FORM SUBMISSION
  // ---------------------------------------------------------

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    clearAllErrors();

    const payload = collectPayload();

    const clientErrors = validate(payload);

    if (clientErrors.length > 0) {
      clientErrors.forEach(([input, message]) => {
        if (input) {
          setFieldError(input, message);
        }
      });

      clientErrors[0][0]?.focus?.();

      return;
    }

    setSubmitting(true);

    showState("loading");

    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify(payload)
      });

      // Handle validation errors.
      if (res.status === 422) {
        const body = await res.json().catch(() => null);

        const matched = body &&
          applyServerValidationErrors(body.detail);

        renderError(
          "Check your inputs",
          matched
            ? "The API rejected a few fields. Details are marked on the form."
            : "The API rejected this submission. Please review your inputs."
        );

        return;
      }

      // Handle other server errors.
      if (!res.ok) {
        let detailMsg = `The API responded with status ${res.status}.`;

        const body = await res.json().catch(() => null);

        if (body && typeof body.detail === "string") {
          detailMsg = body.detail;
        }

        renderError("Prediction failed", detailMsg);

        return;
      }

      // Read successful response.
      const data = await res.json();

      if (
        typeof data.predicted_mental_health_score !== "number" ||
        !Number.isFinite(data.predicted_mental_health_score)
      ) {
        renderError(
          "Unexpected response",
          "The API responded, but the score was missing or invalid."
        );

        return;
      }

      renderResult(data.predicted_mental_health_score);

    } catch (err) {
      console.error("Prediction request failed:", err);

      renderError(
        "Can't reach the server",
        "Couldn't connect to the prediction server. Please check your internet connection and try again."
      );

    } finally {
      setSubmitting(false);
    }
  });

  // ---------------------------------------------------------
  // 13. LIVE CLEAR FORM ERRORS
  // ---------------------------------------------------------

  form.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("input", () => {
      clearFieldError(el);
    });

    el.addEventListener("change", () => {
      clearFieldError(el);
    });
  });

  // ---------------------------------------------------------
  // 14. RESET FORM
  // ---------------------------------------------------------

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      form.reset();

      clearAllErrors();

      if (stressHiddenInput) {
        stressHiddenInput.value = "";
      }

      if (segGroup) {
        segGroup.querySelectorAll(".seg-btn").forEach((btn) => {
          btn.classList.remove("active");
        });
      }

      // Hide previous personalized insights.
      const insightSection = document.getElementById(
        "personalized-insights"
      );

      if (insightSection) {
        insightSection.hidden = true;
      }

      showState("idle");
    });
  }

  // ---------------------------------------------------------
  // 15. RETRY AFTER ERROR
  // ---------------------------------------------------------

  if (errorRetryBtn) {
    errorRetryBtn.addEventListener("click", () => {
      showState("idle");
    });
  }

  // ---------------------------------------------------------
  // 16. PERSONALIZED WELLNESS INSIGHTS
  // ---------------------------------------------------------

  function updatePersonalizedInsights() {
    const section = document.getElementById(
      "personalized-insights"
    );

    if (!section) return;

    const sleepInput = document.getElementById(
      "sleep_hours_per_night"
    );

    const screenInput = document.getElementById(
      "avg_daily_usage_hours"
    );

    const activityInput = document.getElementById(
      "physical_activity_hours"
    );

    if (!sleepInput || !screenInput || !activityInput) return;

    const sleep = Number(sleepInput.value);
    const screen = Number(screenInput.value);
    const activity = Number(activityInput.value);

    const sleepInsight =
      sleep < 7
        ? "Your reported sleep duration is on the shorter side. Consider making room for a consistent rest routine."
        : "Your reported sleep duration is a useful part of understanding your daily routine.";

    const screenInsight =
      screen >= 6
        ? "You reported spending several hours on screens. Consider taking regular breaks away from your devices."
        : "Notice how screen time fits into your daily routine and make time for offline activities too.";

    const activityInsight =
      activity < 1
        ? "You reported limited physical activity. A comfortable walk or gentle movement could be one small option."
        : "You've included physical activity in your routine. Keep choosing activities that feel comfortable.";

    const suggestion =
      sleep < 7
        ? "Try creating a relaxing bedtime routine."
        : screen >= 6
          ? "Try taking a short screen break during your day."
          : activity < 1
            ? "Consider making a little time for movement."
            : "Keep making space for rest, hobbies and activities you enjoy.";

    const sleepEl = document.getElementById("insight-sleep");
    const screenEl = document.getElementById("insight-screen");
    const activityEl = document.getElementById("insight-activity");
    const suggestionEl = document.getElementById("insight-suggestion");

    if (!sleepEl || !screenEl || !activityEl || !suggestionEl) {
      return;
    }

    sleepEl.textContent = sleepInsight;
    screenEl.textContent = screenInsight;
    activityEl.textContent = activityInsight;
    suggestionEl.textContent = suggestion;

    section.hidden = false;
  }

  // ---------------------------------------------------------
  // 17. WEEKLY WELLNESS DASHBOARD
  // ---------------------------------------------------------

  const habitChecks = document.querySelectorAll(".habit-check");

  const progressText = document.getElementById(
    "habit-progress-text"
  );

  const progressFill = document.getElementById(
    "habit-progress-fill"
  );

  const completedHabits = document.getElementById(
    "completed-habits"
  );

  const summaryMessage = document.getElementById(
    "summary-message"
  );

  const dailyInsight = document.getElementById(
    "daily-insight"
  );

  const weeklyChart = document.getElementById(
    "weekly-chart"
  );

  const chartNote = document.querySelector(".chart-note");

  const HABIT_STORAGE_KEY = "mindfulSpaceWellnessHistory";

  // ---------------------------------------------------------
  // 18. DATE HELPER
  // ---------------------------------------------------------

  function getDateKey(date = new Date()) {
    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  // ---------------------------------------------------------
  // 19. LOCAL STORAGE
  // ---------------------------------------------------------

  function getWellnessHistory() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(HABIT_STORAGE_KEY)
      );

      return saved && typeof saved === "object" && !Array.isArray(saved)
        ? saved
        : {};

    } catch {
      return {};
    }
  }

  function saveWellnessHistory(history) {
    try {
      localStorage.setItem(
        HABIT_STORAGE_KEY,
        JSON.stringify(history)
      );

    } catch (err) {
      console.warn("Unable to save wellness history:", err);
    }
  }

  // Load saved history.
  const history = getWellnessHistory();

  // Restore today's saved habits.
  const todayKey = getDateKey();

  const todayData = history[todayKey];

  if (todayData && Array.isArray(todayData.checked)) {
    habitChecks.forEach((checkbox, index) => {
      checkbox.checked = Boolean(todayData.checked[index]);
    });
  }

  // ---------------------------------------------------------
  // 20. DAILY WELLNESS MESSAGE
  // ---------------------------------------------------------

  function updateWellnessInsight(count) {
    if (!dailyInsight) return;

    if (count === 0) {
      dailyInsight.textContent =
        "Start with one small thing that feels manageable today. There is no need to rush.";

    } else if (count === 1) {
      dailyInsight.textContent =
        "You've made a start. Remember to give yourself space for rest and little breaks.";

    } else if (count === 2) {
      dailyInsight.textContent =
        "You're making room for helpful habits. Keep choosing what feels manageable.";

    } else if (count === 3) {
      dailyInsight.textContent =
        "Three habits checked! Make sure you leave some time for yourself, too.";

    } else {
      dailyInsight.textContent =
        "You've checked in on all four habits today. Take a moment to appreciate your effort.";
    }
  }

  // ---------------------------------------------------------
  // 21. WEEKLY CHART
  // ---------------------------------------------------------

  function updateWeeklyChart() {
    if (!weeklyChart) return;

    const columns = weeklyChart.querySelectorAll(
      ".chart-column"
    );

    columns.forEach((column, index) => {
      const date = new Date();

      date.setDate(date.getDate() - (6 - index));

      const key = getDateKey(date);

      const dayName = date.toLocaleDateString("en", {
        weekday: "short"
      });

      const savedCount = history[key]?.count ?? 0;

      const count = Math.max(
        0,
        Math.min(4, Number(savedCount) || 0)
      );

      const bar = column.querySelector(".chart-bar");

      const label = column.querySelector("span");

      if (bar) {
        bar.style.height = `${Math.max(count * 25, 4)}%`;

        bar.title = `${count} of 4 habits completed`;
      }

      if (label) {
        label.textContent = dayName;
      }
    });

    if (chartNote) {
      chartNote.textContent =
        "Each bar represents the number of habits completed that day.";
    }
  }

  // ---------------------------------------------------------
  // 22. UPDATE HABIT DASHBOARD
  // ---------------------------------------------------------

  function updateHabitDashboard() {
    const checkedCount = document.querySelectorAll(
      ".habit-check:checked"
    ).length;

    const totalHabits = habitChecks.length;

    const percentage = totalHabits
      ? (checkedCount / totalHabits) * 100
      : 0;

    if (progressText) {
      progressText.textContent =
        `${checkedCount} / ${totalHabits}`;
    }

    if (progressFill) {
      progressFill.style.width = `${percentage}%`;
    }

    if (completedHabits) {
      completedHabits.textContent = checkedCount;
    }

    if (summaryMessage) {
      if (checkedCount === 0) {
        summaryMessage.textContent =
          "Your progress starts with one small step.";

      } else if (checkedCount === totalHabits) {
        summaryMessage.textContent =
          "You've completed all today's check-in habits!";

      } else {
        summaryMessage.textContent =
          "You're making progress. Keep going at your own pace.";
      }
    }

    updateWellnessInsight(checkedCount);

    // Always use the current local date when saving.
    const currentTodayKey = getDateKey();

    const currentHistory = getWellnessHistory();

    currentHistory[currentTodayKey] = {
      count: checkedCount,

      checked: Array.from(habitChecks).map(
        (checkbox) => checkbox.checked
      )
    };

    saveWellnessHistory(currentHistory);

    // Update in-memory history for the weekly chart.
    Object.assign(history, currentHistory);

    updateWeeklyChart();
  }

  // ---------------------------------------------------------
  // 23. HABIT CHECKBOX EVENTS
  // ---------------------------------------------------------

  habitChecks.forEach((checkbox) => {
    checkbox.addEventListener(
      "change",
      updateHabitDashboard
    );
  });

  // ---------------------------------------------------------
  // 24. INITIAL DASHBOARD LOAD
  // ---------------------------------------------------------

  updateHabitDashboard();

})();
