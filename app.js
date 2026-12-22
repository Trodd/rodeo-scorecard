(function () {
  "use strict";

  var STORAGE_KEY = "trucking-rodeo-scorecard-v1";
  var HISTORY_KEY = "trucking-rodeo-scorecard-history-v1";
  var LIBRARY_KEY = "trucking-rodeo-scorecard-library-v1";
  if (window.SCORECARD_PHONE_APP) {
    // Keep the phone app's scorecards apart from the shared app when both come from the same address.
    STORAGE_KEY += "-phone";
    HISTORY_KEY += "-phone";
    LIBRARY_KEY += "-phone";
  }
  var SCORECARD_FOLDER_NAME = "saves";
  var SCORECARD_FILE_FORMAT = "trucking-rodeo-scorecard";
  var SCORECARD_COPY_FORMAT = "trucking-rodeo-scorecard-copy";
  var LOCATION_FIELD_ID = "location";
  var HISTORY_LIMIT = 10;
  var stateNeedsMigration = false;
  var libraryNeedsMigration = false;
  var truckFilterValue = "";
  var locationFilterValue = "";
  var PRETRIP_CHECKLIST_GROUPS = [
    {
      id: "engine-start",
      name: "Engine start - all vehicles",
      items: [
        { id: "engine-seat-belt", name: "Seat belt" },
        { id: "engine-emergency-equipment", name: "Emergency equipment" },
        { id: "engine-safe-start", name: "Safe start" },
        { id: "engine-temperature-gauge", name: "Temperature gauge" },
        { id: "engine-oil-pressure", name: "Oil pressure gauge" },
        { id: "engine-ammeter-voltmeter", name: "Ammeter or voltmeter gauge" },
        { id: "engine-air-gauge", name: "Air gauge" },
        { id: "engine-lighting-indicators", name: "Lighting indicators" },
        { id: "engine-horns", name: "Horn(s)" },
        { id: "engine-heater-defroster", name: "Heater and defroster" },
        { id: "engine-windshield-mirrors", name: "Windshield and mirrors" },
        { id: "engine-wipers-washers", name: "Wipers and washers" },
        { id: "engine-parking-brake", name: "Parking brake" },
        { id: "engine-service-brake-abs", name: "Service brake / ABS" },
        { id: "engine-brake-check", name: "Air-brake or hydraulic-brake check" }
      ]
    },
    {
      id: "combination-coupling",
      name: "Combination vehicles - coupling checks",
      items: [
        { id: "truck-air-electric-lines", name: "Truck air and electrical lines / connectors" },
        { id: "truck-mounting-bolts", name: "Truck coupling mounting bolts" },
        { id: "truck-pintle-hook", name: "Pintle hook" },
        { id: "truck-hitch-release", name: "Hitch release lever" },
        { id: "truck-safety-devices", name: "Truck coupling safety devices" },
        { id: "trailer-air-electric-lines", name: "Trailer air and electrical lines / connectors" },
        { id: "trailer-tongue-storage", name: "Trailer tongue storage area" },
        { id: "trailer-tongue-drawbar", name: "Tongue or drawbar" },
        { id: "trailer-mounting-bolts", name: "Trailer coupling mounting bolts" },
        { id: "trailer-safety-devices", name: "Trailer coupling safety devices" },
        { id: "trailer-sliding-pintle", name: "Sliding pintle" },
        { id: "tractor-air-electric-lines", name: "Tractor air and electrical lines / connectors" },
        { id: "tractor-mounting-bolts", name: "Fifth-wheel mounting bolts" },
        { id: "tractor-platform", name: "Fifth-wheel platform" },
        { id: "tractor-locking-jaws", name: "Locking jaws or lever" },
        { id: "tractor-release-arm-latch", name: "Release arm and safety latch" },
        { id: "tractor-skid-plate", name: "Fifth-wheel skid plate" },
        { id: "tractor-sliding-pins", name: "Sliding fifth-wheel pins / clearance" },
        { id: "semi-air-electric-lines", name: "Semi-trailer air and electrical lines / connectors" },
        { id: "semi-kingpin", name: "Kingpin" },
        { id: "semi-apron", name: "Apron" },
        { id: "semi-gap", name: "Coupling gap" }
      ]
    },
    {
      id: "form-a-truck",
      name: "Form A - truck",
      items: [
        { id: "form-a-front-lights", name: "Front lights and reflectors" },
        { id: "form-a-oil-level", name: "Engine oil level" },
        { id: "form-a-coolant-level", name: "Coolant level" },
        { id: "form-a-power-steering", name: "Power steering fluid / belt / gear" },
        { id: "form-a-water-pump", name: "Water pump belt / gear" },
        { id: "form-a-alternator", name: "Alternator belt / gear" },
        { id: "form-a-air-compressor", name: "Air compressor belt / gear" },
        { id: "form-a-leaks-hoses", name: "Leaks and hoses" },
        { id: "form-a-steering-box", name: "Steering box and hoses" },
        { id: "form-a-steering-linkage", name: "Steering linkage" },
        { id: "form-a-front-tires", name: "Front tires" },
        { id: "form-a-front-rims", name: "Front rims" },
        { id: "form-a-front-lug-nuts", name: "Front lug nuts" },
        { id: "form-a-front-hub-seal", name: "Front hub oil seal" },
        { id: "form-a-front-springs-shocks", name: "Front springs and shocks" },
        { id: "form-a-front-spring-mounts", name: "Front spring mounts" },
        { id: "form-a-front-u-bolts", name: "Front U-bolts" },
        { id: "form-a-front-brake-lines", name: "Front brake hoses / lines" },
        { id: "form-a-front-brake-chamber", name: "Front brake chamber" },
        { id: "form-a-front-slack-adjuster", name: "Front slack adjuster and push rod" },
        { id: "form-a-front-brake-drum", name: "Front drum / lining or rotor / pad" }
      ]
    },
    {
      id: "form-b-fuel-underbody",
      name: "Form B - driver / fuel area and under vehicle",
      items: [
        { id: "form-b-door-mirror", name: "Driver door and mirror" },
        { id: "form-b-fuel-tank", name: "Fuel tank, caps, and leaks" },
        { id: "form-b-catwalk-steps", name: "Catwalk and steps" },
        { id: "form-b-lights", name: "Fuel-area lights and reflectors" },
        { id: "form-b-driveshaft", name: "Drive shaft" },
        { id: "form-b-exhaust", name: "Exhaust system" },
        { id: "form-b-frame", name: "Frame" },
        { id: "form-b-rear-tires", name: "Rear tires" },
        { id: "form-b-rear-rims", name: "Rear rims" },
        { id: "form-b-rear-lug-nuts", name: "Rear lug nuts" },
        { id: "form-b-rear-axle-seal", name: "Rear axle seal" },
        { id: "form-b-rear-spacers", name: "Spacers or budd spacing" },
        { id: "form-b-rear-springs-shocks", name: "Rear springs / air bags / shocks" },
        { id: "form-b-rear-suspension-mounts", name: "Rear spring / air mounts and torque arm" },
        { id: "form-b-rear-brake-lines", name: "Rear brake hoses / lines" },
        { id: "form-b-rear-brake-chamber", name: "Rear brake chamber" },
        { id: "form-b-rear-slack-adjuster", name: "Rear slack adjuster and push rod" },
        { id: "form-b-rear-brake-drum", name: "Rear drum / lining or rotor / pad" },
        { id: "form-b-rear-doors-lift", name: "Rear doors, ties, and lift" },
        { id: "form-b-splash-guards", name: "Splash guards" },
        { id: "form-b-rear-lights", name: "Rear lights, reflectors, tape, and ABS" }
      ]
    },
    {
      id: "form-c-trailer",
      name: "Form C - combination trailer / semi-trailer",
      items: [
        { id: "form-c-trailer-header", name: "Trailer header board or bulkhead" },
        { id: "form-c-trailer-front-lights", name: "Trailer-front lights and reflectors" },
        { id: "form-c-landing-gear", name: "Landing gear" },
        { id: "form-c-frame-tandem", name: "Frame and tandem release" },
        { id: "form-c-trailer-doors-lifts", name: "Trailer doors, ties, and lifts" },
        { id: "form-c-trailer-side-lights", name: "Trailer-side lights and reflectors" },
        { id: "form-c-trailer-tires", name: "Trailer tires" },
        { id: "form-c-trailer-rims", name: "Trailer rims" },
        { id: "form-c-trailer-lug-nuts", name: "Trailer lug nuts" },
        { id: "form-c-trailer-axle-seal", name: "Trailer axle / hub oil seal" },
        { id: "form-c-trailer-spacers", name: "Trailer spacers or budd spacing" },
        { id: "form-c-trailer-springs-shocks", name: "Trailer springs / air bags / shocks" },
        { id: "form-c-trailer-u-bolts", name: "Trailer U-bolts" },
        { id: "form-c-trailer-suspension-mounts", name: "Trailer spring / air mounts and torque arm" },
        { id: "form-c-trailer-brake-lines", name: "Trailer brake hoses / lines" },
        { id: "form-c-trailer-brake-chamber", name: "Trailer brake chamber" },
        { id: "form-c-trailer-slack-adjuster", name: "Trailer slack adjuster and push rod" },
        { id: "form-c-trailer-brake-drum", name: "Trailer drum / lining or rotor / pad" },
        { id: "form-c-rear-doors-lift", name: "Rear trailer doors, ties, and lift" },
        { id: "form-c-splash-guards", name: "Trailer splash guards" },
        { id: "form-c-rear-lights", name: "Rear trailer lights, reflectors, tape, and ABS" }
      ]
    }
  ];
  var DEFAULTS = {
    eventName: "Annual Trucking Rodeo",
    competitorLabel: "Competitor",
    scoringMode: "points",
    scoreEntryMode: "points",
    fields: [
      { id: "division", name: "Division" },
      { id: "truck", name: "Truck / Unit" },
      { id: LOCATION_FIELD_ID, name: "Location" }
    ],
    categories: [
      { id: "pre-trip", name: "Pre-trip", max: 100, presetPoints: 1, checklistGroups: PRETRIP_CHECKLIST_GROUPS },
      { id: "backing", name: "Backing", max: 100 },
      { id: "course", name: "Course", max: 100 },
      { id: "safety", name: "Safety", max: 100 }
    ],
    competitors: []
  };

  var library = loadLibrary();
  var activeLibraryId = library.activeId;
  var state = loadState();
  var history = loadHistory();
  var undoStack = history.undo;
  var redoStack = history.redo;
  var tableHead = document.getElementById("table-head");
  var tableBody = document.getElementById("table-body");
  var competitorDialog = document.getElementById("competitor-dialog");
  var addCompetitorDialog = document.getElementById("add-competitor-dialog");
  var currentCompetitorId = null;
  var editMode = false;
  // Phones and tablets are for scoring. Changing the card itself is done on a computer.
  // Goes by the kind of device: a computer can always edit, even with a touch screen or on the phone app's website.
  var isMobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    // iPads say they are a Mac, and Android tablets often say they are plain Linux.
    (/Macintosh|X11; Linux/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 && window.matchMedia("(pointer: coarse)").matches);
  var canEdit = !isMobileDevice;
  document.body.classList.toggle("phone-view", !canEdit);
  var saveTimer = null;
  var lastCheckpointKey = null;
  var lastCheckpointAt = 0;
  var draggedSectionId = null;
  var scorecardFolder = null;
  var scorecardFolderLabel = "";
  var rememberedFolder = null;
  var folderFileNames = new Set();
  var scorecardFiles = {};
  var writtenSignatures = {};
  var seenCards = {}; // The version of each card this page last shared with the computer.
  var fileQueue = Promise.resolve();

  function makeId() {
    return "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function updateEditModeControls() {
    document.body.classList.toggle("edit-mode", editMode);
    ["edit-mode-button", "edit-mode-score-button"].forEach(function (id) {
      var button = document.getElementById(id);
      button.textContent = editMode ? "Done editing" : "Edit score sheet";
      button.setAttribute("aria-pressed", String(editMode));
    });
  }

  function toggleEditMode() {
    editMode = canEdit && !editMode;
    render();
  }

  function isScorecardState(value) {
    return value && Array.isArray(value.fields) && Array.isArray(value.categories) && Array.isArray(value.competitors);
  }

  function ensureLocationField(scorecard) {
    if (!scorecard || !Array.isArray(scorecard.fields)) return false;
    var existing = scorecard.fields.some(function (field) {
      return field && (field.id === LOCATION_FIELD_ID || String(field.name || "").trim().toLowerCase() === "location");
    });
    if (existing) return false;
    var id = scorecard.fields.some(function (field) { return field && field.id === LOCATION_FIELD_ID; }) ? makeId() : LOCATION_FIELD_ID;
    scorecard.fields.push({ id: id, name: "Location" });
    scorecard.competitors.forEach(function (competitor) {
      if (!competitor.fields) competitor.fields = {};
      competitor.fields[id] = "";
    });
    return true;
  }

  function bundledScorecardLibrary() {
    var card = window.SCORECARD_INITIAL_CARD;
    if (!card || typeof card.id !== "string" || typeof card.title !== "string" || !isScorecardState(card.state)) {
      return { activeId: null, entries: [] };
    }
    return {
      activeId: card.id,
      entries: [{
        id: card.id,
        title: card.title,
        state: structuredClone(card.state),
        history: { undo: [], redo: [] },
        updatedAt: Number(card.updatedAt) || 0
      }]
    };
  }

  function loadLibrary() {
    try {
      var stored = localStorage.getItem(LIBRARY_KEY);
      if (!stored) return bundledScorecardLibrary();
      var parsed = JSON.parse(stored);
      if (!parsed || !Array.isArray(parsed.entries)) throw new Error("Saved scorecard library has an invalid format.");
      var entries = parsed.entries.filter(function (entry) {
        return entry && typeof entry.id === "string" && typeof entry.title === "string" && entry.title.trim() && isScorecardState(entry.state);
      }).map(function (entry) {
        var state = entry.state;
        var locationAdded = ensureLocationField(state);
        if (locationAdded) libraryNeedsMigration = true;
        return {
          id: entry.id,
          title: entry.title.trim(),
          state: state,
          history: {
            undo: entry.history && Array.isArray(entry.history.undo) ? entry.history.undo.slice(-HISTORY_LIMIT) : [],
            redo: entry.history && Array.isArray(entry.history.redo) ? entry.history.redo.slice(-HISTORY_LIMIT) : []
          },
          updatedAt: locationAdded ? Date.now() : Number(entry.updatedAt) || 0
        };
      });
      if (!entries.length) return bundledScorecardLibrary();
      var activeId = typeof parsed.activeId === "string" && entries.some(function (entry) { return entry.id === parsed.activeId; })
        ? parsed.activeId
        : null;
      return { activeId: activeId, entries: entries };
    } catch (error) {
      console.error("Could not load the scorecard library.", error);
      return bundledScorecardLibrary();
    }
  }

  function findLibraryEntry(id) {
    return library.entries.find(function (entry) { return entry.id === id; }) || null;
  }

  function uniqueLibraryTitle(base) {
    var title = String(base || "Scorecard").trim() || "Scorecard";
    if (!library.entries.some(function (entry) { return entry.title.toLowerCase() === title.toLowerCase(); })) return title;
    var suffix = 2;
    while (library.entries.some(function (entry) { return entry.title.toLowerCase() === (title + " (" + suffix + ")").toLowerCase(); })) suffix += 1;
    return title + " (" + suffix + ")";
  }

  function loadState() {
    try {
      var stored = localStorage.getItem(STORAGE_KEY);
      var activeEntry = findLibraryEntry(activeLibraryId);
      if (!stored && activeEntry) {
        var activeState = Object.assign(structuredClone(DEFAULTS), structuredClone(activeEntry.state));
        if (ensureLocationField(activeState)) stateNeedsMigration = true;
        return activeState;
      }
      if (!stored) return structuredClone(DEFAULTS);
      var parsed = JSON.parse(stored);
      if (!isScorecardState(parsed)) {
        throw new Error("Saved score sheet has an invalid format.");
      }
      var loaded = Object.assign(structuredClone(DEFAULTS), parsed);
      if (ensureLocationField(loaded)) stateNeedsMigration = true;
      loaded.categories = loaded.categories.map(function (category) {
        if (category.id === "pre-trip" && category.name === "Pre-trip" && !Array.isArray(category.checklistGroups)) {
          stateNeedsMigration = true;
          return Object.assign({}, category, { presetPoints: category.presetPoints == null ? 1 : category.presetPoints, checklistGroups: structuredClone(PRETRIP_CHECKLIST_GROUPS) });
        }
        return category;
      });
      return loaded;
    } catch (error) {
      console.error("Could not load the saved score sheet.", error);
      if (window.SCORECARD_INITIAL_CARD && isScorecardState(window.SCORECARD_INITIAL_CARD.state)) {
        return Object.assign(structuredClone(DEFAULTS), structuredClone(window.SCORECARD_INITIAL_CARD.state));
      }
      return structuredClone(DEFAULTS);
    }
  }

  function loadHistory() {
    try {
      var stored = localStorage.getItem(HISTORY_KEY);
      var activeEntry = findLibraryEntry(activeLibraryId);
      if (!stored && activeEntry) return structuredClone(activeEntry.history);
      if (!stored) return { undo: [], redo: [] };
      var parsed = JSON.parse(stored);
      return {
        undo: Array.isArray(parsed.undo) ? parsed.undo.slice(-HISTORY_LIMIT) : [],
        redo: Array.isArray(parsed.redo) ? parsed.redo.slice(-HISTORY_LIMIT) : []
      };
    } catch (error) {
      console.error("Could not load undo history.", error);
      return { undo: [], redo: [] };
    }
  }

  function checkpoint(label, key) {
    var now = Date.now();
    if (!key || key !== lastCheckpointKey || now - lastCheckpointAt > 900) {
      undoStack.push({ state: structuredClone(state), label: label });
      if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    }
    redoStack = [];
    lastCheckpointKey = key || null;
    lastCheckpointAt = now;
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    var undoEntry = undoStack[undoStack.length - 1];
    var redoEntry = redoStack[redoStack.length - 1];
    var undoLabel = undoEntry
      ? "Undo: " + undoEntry.label
      : "Nothing to undo";
    var redoLabel = redoEntry
      ? "Redo: " + redoEntry.label
      : "Nothing to redo";
    ["undo-button", "undo-score-button"].forEach(function (id) {
      var button = document.getElementById(id);
      button.disabled = !undoEntry || !editMode;
      button.title = undoLabel;
    });
    ["redo-button", "redo-score-button"].forEach(function (id) {
      var button = document.getElementById(id);
      button.disabled = !redoEntry || !editMode;
      button.title = redoLabel;
    });
  }

  function undo() {
    if (!editMode || !undoStack.length) return;
    var entry = undoStack[undoStack.length - 1];
    undoStack.pop();
    redoStack.push({ state: structuredClone(state), label: entry.label });
    state = structuredClone(entry.state);
    lastCheckpointKey = null;
    persist();
    render();
  }

  function redo() {
    if (!editMode || !redoStack.length) return;
    var entry = redoStack[redoStack.length - 1];
    redoStack.pop();
    undoStack.push({ state: structuredClone(state), label: entry.label });
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    state = structuredClone(entry.state);
    lastCheckpointKey = null;
    persist();
    render();
  }

  function writeLibrary() {
    try {
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
      syncScorecardFiles();
      return true;
    } catch (error) {
      console.error("Could not save the scorecard library.", error);
      document.getElementById("save-status").innerHTML = '<span class="status-dot" style="background:#e5a84c"></span> Scorecard library could not save';
      return false;
    }
  }

  function persist() {
    clearTimeout(saveTimer);
    saveTimer = null;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save the score sheet.", error);
      document.getElementById("save-status").innerHTML = '<span class="status-dot" style="background:#e5a84c"></span> Could not save';
      return false;
    }
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify({ undo: undoStack, redo: redoStack }));
    } catch (error) {
      console.error("Could not save undo history.", error);
      document.getElementById("save-status").innerHTML = '<span class="status-dot" style="background:#e5a84c"></span> Saved; undo history unavailable';
      updateHistoryButtons();
      return false;
    }
    if (activeLibraryId) {
      var entry = findLibraryEntry(activeLibraryId);
      if (!entry) {
        console.error("The active scorecard is missing from the library.");
        document.getElementById("save-status").innerHTML = '<span class="status-dot" style="background:#e5a84c"></span> Library entry unavailable';
        return false;
      }
      if (JSON.stringify(entry.state) !== JSON.stringify(state)) entry.updatedAt = Date.now();
      entry.state = structuredClone(state);
      entry.history = { undo: structuredClone(undoStack), redo: structuredClone(redoStack) };
      library.activeId = activeLibraryId;
      if (!writeLibrary()) {
        updateHistoryButtons();
        return false;
      }
    }
    document.getElementById("save-status").innerHTML = '<span class="status-dot"></span> Saved on this device';
    updateHistoryButtons();
    renderLibraryControls();
    if (isPhoneApp && phoneSync.address) {
      showPhoneSync();
      syncPhoneSoon();
    }
    return true;
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function partsFor(category) {
    return Array.isArray(category.parts) && category.parts.length
      ? category.parts
      : [{ id: category.id, name: "Score", max: category.max, legacy: true }];
  }

  function checklistItemsFor(category) {
    return (category.checklistGroups || []).reduce(function (items, group) {
      return items.concat(group.items || []);
    }, []);
  }

  function checkoffPoints(category) {
    return Number(category.presetPoints == null ? category.max : category.presetPoints) || 0;
  }

  // A checkbox can carry its own points (negative for a deduction); otherwise the section's points apply.
  function hasOwnPoints(item) {
    return item.points != null && Number.isFinite(Number(item.points));
  }

  function itemPoints(category, item) {
    return hasOwnPoints(item) ? Number(item.points) : checkoffPoints(category);
  }

  function pointsLabel(points) {
    var amount = formatScore(Math.abs(points));
    if (state.pointUnit) return (points < 0 ? "−" : "+") + amount + " " + state.pointUnit;
    return (points < 0 ? "−" : "") + amount + " pts";
  }

  function checklistColumnName(category, group, item) {
    return category.name + " - " + (hasOwnPoints(item) ? group.name + " - " + item.name + " (" + itemPoints(category, item) + ") checked" : item.name + " passed");
  }

  function scoreValue(competitor, part) {
    var value = Number(competitor.scores[part.id]);
    return Number.isFinite(value) ? value : 0;
  }

  function sectionScore(competitor, category) {
    if (state.scoreEntryMode === "checkoffs") {
      var checklistItems = checklistItemsFor(category);
      if (checklistItems.length) {
        var checks = competitor.checklistChecks && competitor.checklistChecks[category.id];
        var earned = checklistItems.reduce(function (sum, item) {
          return sum + (checks && checks[item.id] ? itemPoints(category, item) : 0);
        }, 0);
        var limit = category.limitedBy && state.categories.find(function (entry) { return entry.id === category.limitedBy; });
        // Deductions limited by another section can never take away more than that section earned.
        return limit && limit !== category && !limit.limitedBy ? Math.max(earned, -sectionScore(competitor, limit)) : earned;
      }
      return competitor.checks && competitor.checks[category.id] ? checkoffPoints(category) : 0;
    }
    return partsFor(category).reduce(function (sum, part) {
      return sum + scoreValue(competitor, part);
    }, 0);
  }

  function scoreOf(competitor) {
    return state.categories.reduce(function (sum, category) {
      return sum + sectionScore(competitor, category);
    }, Number(state.startingScore) || 0);
  }

  function sortedCompetitors() {
    return state.competitors.slice().sort(function (a, b) {
      var difference = scoreOf(a) - scoreOf(b);
      return state.scoringMode === "penalties" ? difference : -difference;
    });
  }

  function infoFieldForFilter(kind) {
    var id = kind === "truck" ? "truck" : LOCATION_FIELD_ID;
    var pattern = kind === "truck" ? /\b(truck|unit|vehicle)\b/i : /\b(location|yard|site)\b/i;
    return state.fields.find(function (field) {
      return field.id === id || pattern.test(field.name || "");
    }) || null;
  }

  function competitorFilterValue(competitor, field) {
    return field && competitor.fields ? String(competitor.fields[field.id] || "").trim() : "";
  }

  function renderFilterOptions(select, field, emptyLabel, selectedValue) {
    var seen = [];
    var values = state.competitors.map(function (competitor) {
      return competitorFilterValue(competitor, field);
    }).filter(function (value) {
      var key = value.toLocaleLowerCase();
      if (!value || seen.indexOf(key) !== -1) return false;
      seen.push(key);
      return true;
    }).sort(function (first, second) { return first.localeCompare(second); });
    select.innerHTML = '<option value="">' + escapeHtml(emptyLabel) + "</option>" +
      values.map(function (value) { return '<option value="' + escapeHtml(value) + '">' + escapeHtml(value) + "</option>"; }).join("");
    select.disabled = !field || values.length === 0;
    select.value = values.some(function (value) { return value === selectedValue; }) ? selectedValue : "";
    return select.value;
  }

  function renderRosterFilters() {
    var truckField = infoFieldForFilter("truck");
    var locationField = infoFieldForFilter("location");
    truckFilterValue = renderFilterOptions(document.getElementById("truck-filter"), truckField, "All trucks / units", truckFilterValue);
    locationFilterValue = renderFilterOptions(document.getElementById("location-filter"), locationField, "All locations", locationFilterValue);
    document.getElementById("clear-roster-filters").disabled = !truckFilterValue && !locationFilterValue;
  }

  function filteredCompetitors() {
    var truckField = infoFieldForFilter("truck");
    var locationField = infoFieldForFilter("location");
    return sortedCompetitors().filter(function (competitor) {
      var truckMatches = !truckFilterValue || competitorFilterValue(competitor, truckField) === truckFilterValue;
      var locationMatches = !locationFilterValue || competitorFilterValue(competitor, locationField) === locationFilterValue;
      return truckMatches && locationMatches;
    });
  }

  function renderLibraryControls() {
    var select = document.getElementById("scorecard-library-select");
    if (!select) return;
    var options = activeLibraryId ? "" : '<option value="">Current scorecard (not saved)</option>';
    library.entries.slice().sort(function (first, second) {
      return second.updatedAt - first.updatedAt;
    }).forEach(function (entry) {
      options += '<option value="' + escapeHtml(entry.id) + '">' + escapeHtml(entry.title) + "</option>";
    });
    select.innerHTML = options;
    select.value = activeLibraryId || "";
    document.getElementById("delete-scorecard-button").disabled = !activeLibraryId;
    document.getElementById("scorecard-library-status").textContent = activeLibraryId
      ? "This scorecard and its competitor scores are saved automatically."
      : "Current scorecard is not saved to the library yet.";
  }

  function saveCurrentToLibrary(title) {
    var cleanTitle = String(title || "").trim();
    if (!cleanTitle) {
      window.alert("Enter a title for this scorecard.");
      return false;
    }
    var duplicate = library.entries.find(function (entry) {
      return entry.id !== activeLibraryId && entry.title.toLowerCase() === cleanTitle.toLowerCase();
    });
    if (duplicate) {
      window.alert('A scorecard titled "' + duplicate.title + '" is already saved. Choose a different title.');
      return false;
    }
    var entry = findLibraryEntry(activeLibraryId);
    if (!entry) {
      entry = { id: makeId(), title: cleanTitle, state: structuredClone(state), history: { undo: [], redo: [] }, updatedAt: Date.now() };
      library.entries.push(entry);
      activeLibraryId = entry.id;
    }
    if (entry.title !== cleanTitle) entry.updatedAt = Date.now();
    entry.title = cleanTitle;
    library.activeId = activeLibraryId;
    if (!persist()) return false;
    renderLibraryControls();
    return true;
  }

  function saveScorecard() {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (!persist()) return;
    var entry = findLibraryEntry(activeLibraryId);
    var title = window.prompt("Title for this saved scorecard:", entry ? entry.title : state.eventName || "Scorecard");
    if (title === null) return;
    saveCurrentToLibrary(title);
  }

  function switchScorecard(id) {
    if (!id || id === activeLibraryId) {
      renderLibraryControls();
      return;
    }
    var target = findLibraryEntry(id);
    if (!target) {
      window.alert("That saved scorecard could not be found.");
      renderLibraryControls();
      return;
    }
    clearTimeout(saveTimer);
    saveTimer = null;
    if (!persist()) {
      renderLibraryControls();
      return;
    }
    if (!activeLibraryId && !saveCurrentToLibrary(uniqueLibraryTitle(state.eventName || "Current scorecard"))) {
      renderLibraryControls();
      return;
    }
    if (competitorDialog.open) competitorDialog.close();
    state = structuredClone(target.state);
    undoStack = target.history.undo.slice(-HISTORY_LIMIT);
    redoStack = target.history.redo.slice(-HISTORY_LIMIT);
    activeLibraryId = target.id;
    library.activeId = target.id;
    truckFilterValue = "";
    locationFilterValue = "";
    currentCompetitorId = null;
    editMode = false;
    lastCheckpointKey = null;
    lastCheckpointAt = 0;
    persist();
    render();
  }

  function newBlankScorecard() {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (!persist()) return;
    if (!activeLibraryId && !saveCurrentToLibrary(uniqueLibraryTitle(state.eventName || "Current scorecard"))) return;
    var title = window.prompt("Title for the new blank scorecard:", uniqueLibraryTitle("New scorecard"));
    if (title === null) return;
    title = title.trim();
    if (!title) {
      window.alert("Enter a title for the new scorecard.");
      return;
    }
    if (library.entries.some(function (entry) { return entry.title.toLowerCase() === title.toLowerCase(); })) {
      window.alert('A scorecard titled "' + title + '" is already saved. Choose a different title.');
      return;
    }
    var blankState = structuredClone(state);
    blankState.eventName = title;
    blankState.competitors = [];
    if (competitorDialog.open) competitorDialog.close();
    currentCompetitorId = null;
    editMode = false;
    truckFilterValue = "";
    locationFilterValue = "";
    state = blankState;
    undoStack = [];
    redoStack = [];
    lastCheckpointKey = null;
    lastCheckpointAt = 0;
    activeLibraryId = makeId();
    library.activeId = activeLibraryId;
    library.entries.push({
      id: activeLibraryId,
      title: title,
      state: structuredClone(state),
      history: { undo: [], redo: [] },
      updatedAt: Date.now()
    });
    persist();
    render();
  }

  function deleteSavedScorecard() {
    var entry = findLibraryEntry(activeLibraryId);
    if (!entry || !window.confirm('Remove "' + entry.title + '" from the scorecard library?' + (scorecardFolder ? " Its file in the saves folder will be deleted too." : "") + ' The current scorecard will stay open.')) return;
    var previousEntries = library.entries;
    var previousActiveId = activeLibraryId;
    library.entries = library.entries.filter(function (item) { return item.id !== activeLibraryId; });
    activeLibraryId = null;
    library.activeId = null;
    if (!writeLibrary()) {
      library.entries = previousEntries;
      activeLibraryId = previousActiveId;
      library.activeId = previousActiveId;
      renderLibraryControls();
      return;
    }
    removeScorecardFile(entry.id);
    persist();
    render();
  }

  // ---- Scorecard files: one JSON file per saved scorecard in the "saves" folder ----

  // Problems and install steps show all the time; ordinary status shows only while editing.
  function setFileStatus(message, isProblem, alwaysShow) {
    document.getElementById("app-notice").classList.toggle("is-needed", Boolean(isProblem || alwaysShow));
    var status = document.getElementById("scorecard-files-status");
    status.textContent = message;
    status.classList.toggle("is-problem", Boolean(isProblem));
  }

  // When served over HTTP, the saves folder is reached through the app server.
  // The installed phone app has no server: everything stays on the phone.
  var isPhoneApp = Boolean(window.SCORECARD_PHONE_APP);
  var usesAppServer = !isPhoneApp && /^https?:$/.test(location.protocol);

  async function serverRequest(path, options) {
    var response = await fetch("/api/saves" + path, Object.assign({ headers: { "X-Scorecard": "1" } }, options));
    if (!response.ok) throw new Error("The saves folder could not be reached (" + response.status + ").");
    return response;
  }

  var serverSavesFolder = {
    name: SCORECARD_FOLDER_NAME,
    values: async function* () {
      var files = await (await serverRequest("")).json();
      for (var index = 0; index < files.length; index += 1) {
        let file = files[index];
        yield { name: file.name, kind: file.kind, getFile: async function () { return new Blob([file.text]); } };
      }
    },
    getFileHandle: async function (name) {
      return {
        createWritable: async function () {
          var contents = "";
          return {
            write: async function (text) { contents = text; },
            close: async function () { await serverRequest("/" + encodeURIComponent(name), { method: "PUT", body: contents }); }
          };
        }
      };
    },
    removeEntry: async function (name) { await serverRequest("/" + encodeURIComponent(name), { method: "DELETE" }); }
  };

  function updateFolderButton() {
    document.getElementById("scorecard-folder-button").hidden = usesAppServer && Boolean(scorecardFolder);
    document.getElementById("scorecard-folder-button").textContent = scorecardFolder
      ? "Change folder"
      : rememberedFolder ? "Reconnect saves folder" : "Connect saves folder";
  }

  function folderStore(mode, action) {
    return new Promise(function (resolve, reject) {
      var request = indexedDB.open("trucking-rodeo-scorecard-files", 1);
      request.onupgradeneeded = function () { request.result.createObjectStore("handles"); };
      request.onerror = function () { reject(request.error); };
      request.onsuccess = function () {
        var database = request.result;
        try {
          var transaction = database.transaction("handles", mode);
          var result = action(transaction.objectStore("handles"));
          transaction.oncomplete = function () { database.close(); resolve(result.result); };
          transaction.onabort = function () { database.close(); reject(transaction.error); };
        } catch (error) {
          database.close();
          reject(error);
        }
      };
    });
  }

  function scorecardFileName(entry) {
    var base = entry.title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-").slice(0, 100).trim() || "Scorecard";
    if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(base)) base = "_" + base;
    var name = base + ".json";
    var suffix = 2;
    var own = scorecardFiles[entry.id];
    // Never take over a file that belongs to another scorecard or was put there by someone else.
    while (folderFileNames.has(name.toLowerCase()) && !(own && own.toLowerCase() === name.toLowerCase())) {
      name = base + " (" + suffix + ").json";
      suffix += 1;
    }
    return name;
  }

  function fileSignature(entry) {
    return entry.updatedAt + "|" + entry.title;
  }

  function scorecardFileText(card) {
    return JSON.stringify({ format: SCORECARD_FILE_FORMAT, version: 1, id: card.id, title: card.title, updatedAt: card.updatedAt, state: card.state }, null, 2);
  }

  function rememberSeenCards() {
    try { localStorage.setItem(LIBRARY_KEY + "-seen", JSON.stringify(seenCards)); } catch (error) { console.warn("Could not remember the shared scorecards.", error); }
  }

  // Saves through the computer. Drivers and scores sent by a phone in the meantime are kept.
  async function writeServerCard(entry) {
    for (var attempt = 0; attempt < 5; attempt += 1) {
      var signature = fileSignature(entry);
      var ours = stableText(entry.state);
      var card = { id: entry.id, title: entry.title, updatedAt: entry.updatedAt, state: JSON.parse(ours) };
      var previousName = scorecardFiles[entry.id];
      var name = scorecardFileName(entry);
      var version = "none";
      var current = null;
      if (previousName) {
        var response = await fetch("/api/saves/" + encodeURIComponent(previousName), { headers: { "X-Scorecard": "1" } });
        if (!response.ok && response.status !== 404) throw new Error("The saves folder could not be reached (" + response.status + ").");
        if (response.ok) {
          version = response.headers.get("X-Version") || "none";
          current = parseScorecardFile(await response.text());
        }
      }
      var seen = seenCards[entry.id];
      if (current && seen && (seen.behind || current.updatedAt !== seen.updatedAt)) {
        card.state = mergeChanges(JSON.parse(seen.text), current.state, card.state);
        card.updatedAt = Math.max(Date.now(), current.updatedAt + 1, entry.updatedAt + 1);
      }
      var sameFile = Boolean(previousName) && previousName.toLowerCase() === name.toLowerCase();
      var saved = await fetch("/api/saves/" + encodeURIComponent(name), {
        method: "PUT", headers: { "X-Scorecard": "1", "X-If-Version": sameFile ? version : "none" }, body: scorecardFileText(card)
      });
      if (saved.status === 409) {
        if (!sameFile) folderFileNames.add(name.toLowerCase());
        continue;
      }
      if (!saved.ok) throw new Error("The saves folder could not be reached (" + saved.status + ").");
      folderFileNames.add(name.toLowerCase());
      scorecardFiles[entry.id] = name;
      writtenSignatures[entry.id] = signature;
      // "behind" means the file now has more in it than this page shows; the next check brings that in.
      seenCards[entry.id] = { updatedAt: card.updatedAt, text: ours, behind: stableText(card.state) !== ours };
      rememberSeenCards();
      if (previousName && !sameFile) {
        await scorecardFolder.removeEntry(previousName);
        folderFileNames.delete(previousName.toLowerCase());
      }
      return;
    }
    throw new Error("The scorecard kept changing while it was being saved.");
  }

  // Works out what to take from the files on the computer, keeping changes made on this page.
  function takeServerCards(found) {
    if (state && activeLibraryId) persist();
    var merge = { cards: {} };
    Object.keys(found.cards).forEach(function (id) {
      var file = found.cards[id];
      var entry = findLibraryEntry(id);
      var seen = seenCards[id];
      var fileText = stableText(file.card.state);
      var fileUpdatedAt = file.card.updatedAt;
      scorecardFiles[id] = file.name;
      if (entry && seen && !seen.behind && fileUpdatedAt === seen.updatedAt) {
        if (stableText(entry.state) === seen.text && entry.title === file.card.title && !file.card.locationFieldAdded) writtenSignatures[id] = fileSignature(entry);
        return;
      }
      var card = file.card;
      var needsWriting = Boolean(card.locationFieldAdded);
      if (entry && seen) {
        if (stableText(entry.state) !== seen.text) {
          card = { id: id, title: entry.title, state: mergeChanges(JSON.parse(seen.text), card.state, structuredClone(entry.state)), updatedAt: Math.max(Date.now(), fileUpdatedAt + 1, entry.updatedAt + 1) };
          needsWriting = true;
        } else if (card.updatedAt <= entry.updatedAt) card = Object.assign({}, card, { updatedAt: entry.updatedAt + 1 });
      }
      merge.cards[id] = { name: file.name, card: card };
      if (needsWriting) delete writtenSignatures[id];
      else writtenSignatures[id] = fileSignature(card);
      seenCards[id] = { updatedAt: fileUpdatedAt, text: fileText, behind: false };
    });
    mergeScorecardFiles(merge);
    rememberSeenCards();
    return Object.keys(merge.cards).length;
  }

  // Shows scores sent by phones without reloading, but never while someone is typing or has a scorecard open.
  var lastServerChanges = null;
  function checkServerForScores() {
    var isBusy = function () {
      return document.hidden || document.querySelector("dialog[open]") || saveTimer || document.querySelector("input:focus:not([type=checkbox]), textarea:focus");
    };
    if (!scorecardFolder || isBusy()) return;
    fileQueue = fileQueue.then(async function () {
      try {
        var response = await fetch("/api/changes", { headers: { "X-Scorecard": "1" } });
        if (!response.ok) return;
        var changes = await response.text();
        if (changes === lastServerChanges) return;
        var found = await readScorecardFolder(serverSavesFolder);
        if (!scorecardFolder || isBusy()) return;
        found.names.forEach(function (name) { folderFileNames.add(name); });
        lastServerChanges = changes;
        if (takeServerCards(found)) render();
      } catch (error) {
        console.warn("Could not check for new scores.", error);
      }
    });
  }
  function watchServerForScores() {
    setInterval(checkServerForScores, 5000);
    window.addEventListener("focus", checkServerForScores);
  }

  // ---- Sending scores from the phone app to the computer ----
  var SYNC_KEY = LIBRARY_KEY + "-sync";
  var phoneSync = { address: "", sent: {}, at: 0 };
  var phoneSyncTimer = null;
  var phoneSyncRunning = false;
  var phoneSyncAgain = false;
  var phoneReadyText = "";
  var openedFromComputer = location.protocol === "http:" && location.pathname.indexOf("/phone/") === 0;
  if (isPhoneApp) {
    try { phoneSync = Object.assign(phoneSync, JSON.parse(localStorage.getItem(SYNC_KEY)) || {}); } catch (error) { console.warn("Could not read the sync settings.", error); }
    // Opened from the computer itself: the address is already known.
    if (openedFromComputer) phoneSync.address = location.host;
  }

  function driversToSend() {
    var waiting = [];
    library.entries.forEach(function (entry) {
      var sent = phoneSync.sent[entry.id] || {};
      entry.state.competitors.forEach(function (driver) {
        if (sent[driver.id] !== stableText(driver)) waiting.push({ entry: entry, driver: driver });
      });
    });
    return waiting;
  }

  function showPhoneSync(problem) {
    var waiting = driversToSend().length;
    var count = waiting + (waiting === 1 ? " driver" : " drivers");
    var text = "";
    if (phoneSync.address) {
      if (waiting) text = count + " waiting to be sent to the computer." + (problem ? " " + problem : "");
      else if (phoneSync.at) text = "Everything is on the computer. Last sent " + new Date(phoneSync.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + ".";
      else if (problem) text = problem;
      document.getElementById("save-status").innerHTML = '<span class="status-dot"' + (waiting ? ' style="background:#e5a84c"' : "") + "></span> " + (waiting ? "Saved on this phone · " + count + " to send" : phoneSync.at ? "Sent to the computer" : "Saved on this phone");
    }
    document.getElementById("scorecard-files-status").textContent = [phoneReadyText, text].filter(Boolean).join(" ");
  }

  // Puts one phone driver into the computer's copy of the card.
  function addPhoneDriver(cardState, entry, driver, fileIsNewer) {
    var sent = phoneSync.sent[entry.id] && phoneSync.sent[entry.id][driver.id];
    var index = cardState.competitors.findIndex(function (item) { return item.id === driver.id; });
    var ours = structuredClone(driver);
    if (index < 0) cardState.competitors.push(ours);
    else {
      var theirs = cardState.competitors[index];
      cardState.competitors[index] = mergeChanges(sent ? JSON.parse(sent) : fileIsNewer ? ours : theirs, theirs, ours);
    }
  }

  async function sendToComputer(wait) {
    var url = "http://" + phoneSync.address + "/api/saves";
    var request = async function (path, options) {
      var stop = new AbortController();
      var timer = setTimeout(function () { stop.abort(); }, wait);
      try { return await fetch(url + path, Object.assign({ headers: { "X-Scorecard": "1" }, cache: "no-store", signal: stop.signal }, options)); }
      finally { clearTimeout(timer); }
    };
    for (var attempt = 0; attempt < 5; attempt += 1) {
      var waiting = driversToSend();
      var response = await request("");
      if (!response.ok) throw new Error("The computer answered " + response.status);
      var files = await response.json();
      var retry = false;
      var ids = Array.from(new Set(waiting.map(function (item) { return item.entry.id; })));
      for (var index = 0; index < ids.length; index += 1) {
        var id = ids[index];
        var entry = findLibraryEntry(id);
        if (!entry) continue;
        var drivers = structuredClone(entry.state.competitors).filter(function (driver) { return (phoneSync.sent[id] || {})[driver.id] !== stableText(driver); });
        var match = null;
        files.forEach(function (file) {
          var card = file.kind === "file" && file.text ? parseScorecardFile(file.text) : null;
          if (card && card.id === id && (!match || match.card.updatedAt < card.updatedAt)) match = { name: file.name, version: file.version, card: card };
        });
        var card;
        var name;
        if (match) {
          name = match.name;
          card = { id: id, title: match.card.title, state: match.card.state, updatedAt: Math.max(Date.now(), match.card.updatedAt + 1) };
          drivers.forEach(function (driver) { addPhoneDriver(card.state, entry, driver, match.card.updatedAt > entry.updatedAt); });
        } else {
          card = { id: id, title: entry.title, state: structuredClone(entry.state), updatedAt: Math.max(Date.now(), entry.updatedAt) };
          drivers = structuredClone(entry.state.competitors);
          var base = (entry.title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-").slice(0, 100).trim() || "Scorecard").replace(/^\./, "_");
          var used = files.map(function (file) { return file.name.toLowerCase(); });
          name = base + ".json";
          for (var suffix = 2; used.indexOf(name.toLowerCase()) >= 0; suffix += 1) name = base + " (" + suffix + ").json";
          files.push({ name: name, kind: "file", text: "" });
        }
        var saved = await request("/" + encodeURIComponent(name), { method: "PUT", headers: { "X-Scorecard": "1", "X-If-Version": match ? match.version : "none" }, body: scorecardFileText(card) });
        if (saved.status === 409) { retry = true; continue; }
        if (!saved.ok) throw new Error("The computer answered " + saved.status);
        if (!phoneSync.sent[id]) phoneSync.sent[id] = {};
        drivers.forEach(function (driver) { phoneSync.sent[id][driver.id] = stableText(driver); });
        phoneSync.at = Date.now();
        localStorage.setItem(SYNC_KEY, JSON.stringify(phoneSync));
      }
      if (!retry) return;
    }
    throw new Error("The scorecards kept changing on the computer");
  }

  // Says why the computer could not be reached, as far as the browser tells us.
  async function syncProblem() {
    if (openedFromComputer) return "The computer is not answering. Check that Start Scorecard is still running.";
    if (!/Chrome\/|SamsungBrowser\//.test(navigator.userAgent)) return "This browser does not allow sending to the computer. Use Chrome on an Android phone, or use Save copy.";
    var states = [];
    var names = ["local-network", "local-network-access"];
    for (var index = 0; index < names.length && navigator.permissions; index += 1) {
      try { states.push((await navigator.permissions.query({ name: names[index] })).state); } catch (error) { /* This browser does not know that name. */ }
    }
    if (states.indexOf("denied") >= 0) return "This phone is blocking it. In Chrome, open this site's settings, tap Permissions, and allow local network access.";
    if (states.length && states.indexOf("granted") < 0) return "This phone has not been allowed to reach the computer yet. Tap Sync with computer, then tap Allow.";
    return "No answer from " + phoneSync.address.replace(/:8321$/, "") + ". Check that Start Scorecard is running and shows that same number, and that this phone is not on a guest Wi-Fi.";
  }

  var phoneSyncProblem = "";
  async function syncPhone(askedByUser) {
    if (!phoneSync.address) return false;
    if (phoneSyncRunning) { phoneSyncAgain = true; return false; }
    if (!askedByUser && !driversToSend().length) { showPhoneSync(); return true; }
    phoneSyncRunning = true;
    var worked = false;
    try {
      // The first time, the phone may be asking for permission, so give the user time to answer.
      await sendToComputer(phoneSync.at && !askedByUser ? 10000 : 60000);
      worked = true;
      showPhoneSync();
    } catch (error) {
      console.warn("Could not reach the computer.", error);
      phoneSyncProblem = await syncProblem();
      showPhoneSync(phoneSyncProblem);
    } finally {
      phoneSyncRunning = false;
      if (phoneSyncAgain) { phoneSyncAgain = false; syncPhoneSoon(); }
    }
    return worked;
  }

  function syncPhoneSoon() {
    if (!phoneSync.address) return;
    clearTimeout(phoneSyncTimer);
    phoneSyncTimer = setTimeout(function () { syncPhone(false); }, 2000);
  }

  function startPhoneSync() {
    var button = document.getElementById("sync-button");
    button.hidden = false;
    button.addEventListener("click", async function () {
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; persist(); }
      if (!activeLibraryId && state.competitors.length && !saveCurrentToLibrary(uniqueLibraryTitle(state.eventName || "Current scorecard"))) return;
      button.disabled = true;
      try {
        var changeNumber = false;
        while (true) {
          if (!phoneSync.address || changeNumber) {
            var typed = window.prompt("You only need to do this once. On the computer, open Start Scorecard and type the number it shows here, for example 192.168.1.20", phoneSync.address);
            if (typed === null) return;
            var parts = typed.trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "").match(/^(\d{1,3}(?:\.\d{1,3}){3})(:\d{1,5})?$/);
            if (!parts) { window.alert("That does not look right. It should be four numbers with dots, like 192.168.1.20"); continue; }
            phoneSync.address = parts[1] + (parts[2] || ":8321");
            localStorage.setItem(SYNC_KEY, JSON.stringify(phoneSync));
          }
          button.textContent = "Sending…";
          if (await syncPhone(true)) {
            window.alert("Done. The scores on this phone are on the computer. From now on they are sent by themselves whenever this app is open on the same Wi-Fi.");
            return;
          }
          // The computer being off is normal: keep the number and send later.
          if (openedFromComputer) {
            window.alert("The computer could not be reached. The scores are safe on this phone and will be sent when the computer is back.");
            return;
          }
          changeNumber = window.confirm("Could not send. " + phoneSyncProblem + "\n\nThe scores are safe on this phone and will be sent by themselves once it works.\n\nTap Cancel to leave it like that. Tap OK only if the number (" + phoneSync.address.replace(/:8321$/, "") + ") has changed.");
          if (!changeNumber) return;
        }
      } finally {
        button.disabled = false;
        button.textContent = "Sync with computer";
      }
    });
    window.addEventListener("online", syncPhoneSoon);
    window.addEventListener("focus", syncPhoneSoon);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) syncPhoneSoon(); });
    setInterval(function () { if (!document.hidden && driversToSend().length) syncPhone(false); }, 30000);
    syncPhoneSoon();
  }

  async function writeScorecardFile(entry) {
    if (scorecardFolder === serverSavesFolder) return writeServerCard(entry);
    var signature = fileSignature(entry);
    var contents = scorecardFileText(entry);
    var name = scorecardFileName(entry);
    var previousName = scorecardFiles[entry.id];
    var handle = await scorecardFolder.getFileHandle(name, { create: true });
    var writable = await handle.createWritable();
    await writable.write(contents);
    await writable.close();
    folderFileNames.add(name.toLowerCase());
    scorecardFiles[entry.id] = name;
    writtenSignatures[entry.id] = signature;
    if (previousName && previousName.toLowerCase() !== name.toLowerCase()) {
      await scorecardFolder.removeEntry(previousName);
      folderFileNames.delete(previousName.toLowerCase());
    }
  }

  // File work runs one job at a time so quick edits cannot write out of order.
  function queueFileJob(job) {
    fileQueue = fileQueue.then(async function () {
      if (!scorecardFolder) return;
      try {
        await job();
        setFileStatus("Saving a file for each saved scorecard in: " + scorecardFolderLabel, false);
      } catch (error) {
        console.error("Could not update the scorecard files.", error);
        scorecardFolder = null;
        updateFolderButton();
        setFileStatus("Scorecard files are not updating. Click the folder button to reconnect. Scores are still saved in this browser.", true);
      }
    });
    return fileQueue;
  }

  function syncScorecardFiles() {
    if (!scorecardFolder) return;
    queueFileJob(async function () {
      var entries = library.entries.slice();
      for (var index = 0; index < entries.length; index += 1) {
        var entry = findLibraryEntry(entries[index].id);
        if (entry && writtenSignatures[entry.id] !== fileSignature(entry)) await writeScorecardFile(entry);
      }
    });
  }

  function removeScorecardFile(id) {
    if (!scorecardFolder) return;
    queueFileJob(async function () {
      var name = scorecardFiles[id];
      if (!name) return;
      await scorecardFolder.removeEntry(name);
      folderFileNames.delete(name.toLowerCase());
      delete scorecardFiles[id];
      delete writtenSignatures[id];
    });
  }

  // The same text for the same content, whatever order it was saved in.
  function stableText(value) {
    return JSON.stringify(value, function (key, item) {
      if (!item || typeof item !== "object" || Array.isArray(item)) return item;
      var sorted = {};
      Object.keys(item).sort().forEach(function (name) { sorted[name] = item[name]; });
      return sorted;
    });
  }

  function hasUniqueIds(list) {
    return Array.isArray(list) && list.every(function (item) { return item && typeof item === "object" && typeof item.id === "string"; }) &&
      new Set(list.map(function (item) { return item.id; })).size === list.length;
  }

  // Combines two versions of the same thing. "base" is what both started from, so only real changes count.
  // If both changed the very same box, "ours" is used.
  function mergeChanges(base, theirs, ours) {
    if (ours === undefined) return stableText(theirs) === stableText(base) ? undefined : theirs;
    if (theirs === undefined) return stableText(ours) === stableText(base) ? undefined : ours;
    var oursText = stableText(ours);
    if (oursText === stableText(base)) return theirs;
    if (oursText === stableText(theirs) || stableText(theirs) === stableText(base)) return ours;
    var isObject = function (value) { return value && typeof value === "object" && !Array.isArray(value); };
    if (hasUniqueIds(theirs) && hasUniqueIds(ours)) {
      var baseList = hasUniqueIds(base) ? base : [];
      var find = function (list, id) { return list.find(function (item) { return item.id === id; }); };
      var ids = function (list) { return list.map(function (item) { return item.id; }); };
      var moved = ids(ours).filter(function (id) { return find(baseList, id); }).join("|") !== ids(baseList).filter(function (id) { return find(ours, id); }).join("|");
      var order = moved ? ids(ours).concat(ids(theirs)) : ids(theirs).concat(ids(ours));
      return Array.from(new Set(order)).map(function (id) {
        return mergeChanges(find(baseList, id), find(theirs, id), find(ours, id));
      }).filter(function (item) { return item !== undefined; });
    }
    if (isObject(theirs) && isObject(ours)) {
      var result = {};
      Object.keys(Object.assign({}, theirs, ours)).forEach(function (key) {
        var value = mergeChanges(isObject(base) ? base[key] : undefined, theirs[key], ours[key]);
        if (value !== undefined) result[key] = value;
      });
      return result;
    }
    return ours;
  }

  function parseScorecardFile(text) {
    var card;
    try { card = JSON.parse(text); } catch (error) { return null; }
    if (!card || card.format !== SCORECARD_FILE_FORMAT || typeof card.id !== "string" || typeof card.title !== "string" || !card.title.trim() || !isScorecardState(card.state)) return null;
    card.updatedAt = Number(card.updatedAt) || 0;
    card.locationFieldAdded = ensureLocationField(card.state);
    if (card.locationFieldAdded) card.updatedAt = Date.now();
    return card;
  }

  // Loading a copy of a card keeps the drivers from both. If a driver is in both, the newer card's scores are used.
  function combineWithSaved(card) {
    var saved = findLibraryEntry(card.id);
    if (!saved) return card;
    var savedIsNewer = saved.updatedAt >= card.updatedAt;
    var newer = savedIsNewer ? saved : card;
    var older = savedIsNewer ? card : saved;
    var known = new Set(newer.state.competitors.map(function (item) { return item.id; }));
    var extra = older.state.competitors.filter(function (item) { return !known.has(item.id); });
    if (!extra.length) return card;
    var combined = structuredClone(newer.state);
    combined.competitors = combined.competitors.concat(structuredClone(extra));
    return { id: card.id, title: newer.title, updatedAt: Math.max(Date.now(), saved.updatedAt + 1), state: combined };
  }

  async function saveCopyOfScorecards() {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (!persist()) return;
    if (!activeLibraryId && state.competitors.length && !saveCurrentToLibrary(uniqueLibraryTitle(state.eventName || "Current scorecard"))) return;
    if (!library.entries.length) {
      window.alert("There are no saved scorecards yet. Click Save scorecard first.");
      return;
    }
    var today = new Date();
    var name = "rodeo-scorecards-" + today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0") + ".json";
    var text = JSON.stringify({
      format: SCORECARD_COPY_FORMAT,
      version: 1,
      cards: library.entries.map(function (entry) {
        return { format: SCORECARD_FILE_FORMAT, version: 1, id: entry.id, title: entry.title, updatedAt: entry.updatedAt, state: entry.state };
      })
    });
    if (isPhoneApp && navigator.canShare) {
      var file = new File([text], name, { type: "application/json" });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: name });
          return;
        } catch (error) {
          if (error && error.name === "AbortError") return;
          console.warn("Sharing did not work, so the file will be downloaded.", error);
        }
      }
    }
    var url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    var link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  function scorecardTexts(text) {
    try {
      var copy = JSON.parse(text);
      if (copy && copy.format === SCORECARD_COPY_FORMAT && Array.isArray(copy.cards)) return copy.cards.map(function (card) { return JSON.stringify(card); });
    } catch (error) { /* Not JSON: reported to the user as a file that is not a scorecard. */ }
    return [text];
  }

  // Puts the blank scorecards that come with the phone app into the list, once each.
  // Cards already on the phone are never replaced, and ones the user deletes stay deleted.
  function addStarterCards() {
    var key = LIBRARY_KEY + "-starters";
    var added;
    try { added = JSON.parse(localStorage.getItem(key)) || []; } catch (error) { added = []; }
    var firstUse = !library.entries.length && !activeLibraryId && !state.competitors.length;
    var previousEntries = library.entries;
    var fresh = (window.SCORECARD_STARTER_CARDS || []).filter(function (card) {
      return added.indexOf(card.id) < 0 && !findLibraryEntry(card.id) && isScorecardState(card.state);
    });
    if (!fresh.length) return;
    library.entries = previousEntries.slice();
    fresh.forEach(function (card) {
      library.entries.push({ id: card.id, title: uniqueLibraryTitle(card.title), state: structuredClone(card.state), history: { undo: [], redo: [] }, updatedAt: card.updatedAt });
    });
    if (firstUse) {
      var newest = library.entries.slice().sort(function (a, b) { return b.title.localeCompare(a.title, undefined, { numeric: true }); })[0];
      activeLibraryId = newest.id;
      library.activeId = newest.id;
      state = Object.assign(structuredClone(DEFAULTS), structuredClone(newest.state));
      undoStack = [];
      redoStack = [];
    }
    if (!writeLibrary()) {
      library.entries = previousEntries;
      if (firstUse) activeLibraryId = library.activeId = null;
      return;
    }
    localStorage.setItem(key, JSON.stringify(added.concat(fresh.map(function (card) { return card.id; }))));
    if (firstUse) persist();
    render();
  }

  async function startPhoneApp() {
    addStarterCards();
    document.getElementById("scorecard-folder-button").hidden = true;
    startPhoneSync();
    var installed = window.matchMedia("(display-mode: standalone)").matches || Boolean(navigator.standalone);
    setFileStatus("Saved on this phone. Getting ready to work without internet…", false, !installed);
    if (!window.isSecureContext) {
      setFileStatus("Scorecards are saved on this phone. This address cannot install the app, so you need the computer and Wi-Fi to open it. If Wi-Fi drops, keep this page open and do not refresh it.", true);
      return;
    }
    var installButton = document.getElementById("install-app-button");
    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      installButton.hidden = false;
      installButton.onclick = function () {
        installButton.hidden = true;
        event.prompt();
      };
    });
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    try {
      if (!navigator.serviceWorker) throw new Error("This browser cannot keep the app for offline use.");
      await navigator.serviceWorker.register("sw.js");
      await navigator.serviceWorker.ready;
      phoneReadyText = "Ready to use without internet. Scorecards are saved on this phone." +
        (installed ? "" : " On iPhone: tap Share, then Add to Home Screen. On Android: tap Install app, or the ⋮ menu, then Add to Home screen.");
      setFileStatus(phoneReadyText, false, !installed);
      showPhoneSync();
    } catch (error) {
      console.error("Could not prepare offline use.", error);
      setFileStatus("Not ready for offline use yet. Open this page again with an internet connection.", true);
    }
  }

  async function loadScorecardFiles(event) {
    var input = event.target;
    var files = Array.from(input.files);
    var found = { cards: {} };
    var skipped = [];
    try {
      for (var index = 0; index < files.length; index += 1) {
        var cards = scorecardTexts(await files[index].text()).map(parseScorecardFile).filter(Boolean);
        if (!cards.length) skipped.push(files[index].name);
        for (var cardIndex = 0; cardIndex < cards.length; cardIndex += 1) {
          // One at a time, so the same card from several phones keeps every phone's drivers.
          persist();
          var oneCard = { cards: {} };
          oneCard.cards[cards[cardIndex].id] = { name: files[index].name, card: combineWithSaved(cards[cardIndex]) };
          mergeScorecardFiles(oneCard);
          found.cards[cards[cardIndex].id] = true;
        }
      }
      var ids = Object.keys(found.cards);
      if (ids.length) {
        render();
        if (ids.length === 1) switchScorecard(ids[0]);
      }
      window.alert((ids.length ? ids.length + (ids.length === 1 ? " scorecard is" : " scorecards are") + " ready in the Saved scorecards list." : "No scorecards were loaded.") +
        (skipped.length ? "\n\nNot scorecard files: " + skipped.join(", ") : ""));
    } catch (error) {
      console.error("Could not load the scorecard files.", error);
      window.alert("Could not load those files: " + (error && error.message ? error.message : "unknown error"));
    } finally {
      input.value = "";
    }
  }

  async function readScorecardFolder(folder) {
    var found = { names: new Set(), cards: {} };
    for await (var item of folder.values()) {
      found.names.add(item.name.toLowerCase());
      if (item.kind !== "file" || !/\.json$/i.test(item.name)) continue;
      var text = await (await item.getFile()).text();
      var card = parseScorecardFile(text);
      if (!card) {
        console.warn("Skipped a file that is not a readable scorecard: " + item.name);
        continue;
      }
      if (!found.cards[card.id] || found.cards[card.id].card.updatedAt < card.updatedAt) found.cards[card.id] = { name: item.name, card: card };
    }
    return found;
  }

  // Adds scorecards found only in the folder, and takes the file's version when it is newer.
  function mergeScorecardFiles(found) {
    var activeEntry = findLibraryEntry(activeLibraryId);
    if (activeEntry && JSON.stringify(activeEntry.state) !== JSON.stringify(state)) persist();
    var previousEntries = library.entries;
    var activeChanged = false;
    library.entries = previousEntries.slice();
    Object.keys(found.cards).forEach(function (id) {
      var card = found.cards[id].card;
      var index = library.entries.findIndex(function (entry) { return entry.id === id; });
      if (index >= 0 && library.entries[index].updatedAt >= card.updatedAt) return;
      if (index >= 0) library.entries.splice(index, 1);
      library.entries.push({
        id: id,
        title: uniqueLibraryTitle(card.title),
        state: card.state,
        history: { undo: [], redo: [] },
        updatedAt: card.updatedAt
      });
      if (id === activeLibraryId) activeChanged = true;
    });
    if (!writeLibrary()) {
      library.entries = previousEntries;
      throw new Error("The browser could not store the scorecards found in the folder.");
    }
    if (activeChanged) {
      state = Object.assign(structuredClone(DEFAULTS), structuredClone(findLibraryEntry(activeLibraryId).state));
      undoStack = [];
      redoStack = [];
      lastCheckpointKey = null;
      persist();
    }
  }

  async function connectScorecardFolder(parent) {
    setFileStatus("Connecting to the scorecard folder…", false);
    var isScorecardFolder = parent.name.toLowerCase() === SCORECARD_FOLDER_NAME;
    var folder = isScorecardFolder ? parent : await parent.getDirectoryHandle(SCORECARD_FOLDER_NAME, { create: true });
    await fileQueue;
    var found = await readScorecardFolder(folder);
    folderFileNames = found.names;
    scorecardFiles = {};
    writtenSignatures = {};
    if (folder === serverSavesFolder) {
      try { seenCards = JSON.parse(localStorage.getItem(LIBRARY_KEY + "-seen")) || {}; } catch (error) { seenCards = {}; }
      takeServerCards(found);
    } else {
      mergeScorecardFiles(found);
      Object.keys(found.cards).forEach(function (id) {
        scorecardFiles[id] = found.cards[id].name;
        if (!found.cards[id].card.locationFieldAdded) writtenSignatures[id] = fileSignature(found.cards[id].card);
      });
    }
    scorecardFolder = folder;
    scorecardFolderLabel = isScorecardFolder ? parent.name : parent.name + " \\ " + SCORECARD_FOLDER_NAME;
    if (!activeLibraryId && (state.competitors.length || !library.entries.length)) saveCurrentToLibrary(uniqueLibraryTitle(state.eventName || "Current scorecard"));
    updateFolderButton();
    render();
    syncScorecardFiles();
  }

  async function chooseScorecardFolder() {
    var button = document.getElementById("scorecard-folder-button");
    button.disabled = true;
    try {
      var parent = null;
      if (usesAppServer) {
        await connectScorecardFolder(serverSavesFolder);
        return;
      }
      if (!scorecardFolder && rememberedFolder) {
        if (await rememberedFolder.requestPermission({ mode: "readwrite" }) !== "granted") return;
        parent = rememberedFolder;
        rememberedFolder = null; // If this folder no longer works, the next click opens the picker.
      } else {
        parent = await window.showDirectoryPicker({ id: "rodeo-scorecards", mode: "readwrite" });
      }
      await connectScorecardFolder(parent);
      rememberedFolder = parent;
      try {
        await folderStore("readwrite", function (store) { return store.put(parent, "folder"); });
      } catch (error) {
        console.warn("The folder will need to be chosen again next time.", error);
      }
    } catch (error) {
      if (error && error.name === "AbortError") return;
      console.error("Could not connect the scorecard folder.", error);
      setFileStatus("Could not use that folder: " + (error && error.message ? error.message : "unknown error"), true);
    } finally {
      button.disabled = false;
      updateFolderButton();
    }
  }

  async function restoreScorecardFolder() {
    var button = document.getElementById("scorecard-folder-button");
    if (usesAppServer) {
      await chooseScorecardFolder();
      return;
    }
    if (!window.showDirectoryPicker) {
      button.disabled = true;
      setFileStatus("This browser cannot connect a saves folder. Scorecards are saved only in this browser.", true);
      return;
    }
    button.disabled = true;
    try {
      rememberedFolder = await folderStore("readonly", function (store) { return store.get("folder"); }) || null;
      if (!rememberedFolder) return;
      if (await rememberedFolder.queryPermission({ mode: "readwrite" }) === "granted") await connectScorecardFolder(rememberedFolder);
      else setFileStatus("NOT saving to your folder yet. Click Reconnect saves folder to keep the scorecard files up to date.", true);
    } catch (error) {
      console.error("Could not reopen the scorecard folder.", error);
      rememberedFolder = null;
      setFileStatus("The scorecard folder could not be reopened. Choose it again.", true);
    } finally {
      button.disabled = false;
      updateFolderButton();
    }
  }

  function formatScore(score) {
    return Number.isInteger(score) ? String(score) : String(Number(score.toFixed(2)));
  }

  function render() {
    updateEditModeControls();
    renderLibraryControls();
    document.getElementById("event-name").value = state.eventName;
    document.getElementById("event-name").readOnly = !editMode;
    document.getElementById("scoring-mode").value = state.scoringMode;
    document.getElementById("scoring-mode").disabled = !editMode;
    document.getElementById("score-entry-mode").value = state.scoreEntryMode || "points";
    document.getElementById("score-entry-mode").disabled = !editMode;
    document.getElementById("competitor-count").textContent = state.competitors.length;
    document.getElementById("category-count").textContent = state.categories.length;
    document.getElementById("print-all-button").disabled = state.competitors.length === 0;
    document.getElementById("footer-count").textContent = "Showing " + state.competitors.length + (state.competitors.length === 1 ? " competitor" : " competitors");
    updateLeader();
    document.getElementById("empty-state").hidden = state.competitors.length > 0;
    document.getElementById("score-table").hidden = state.competitors.length === 0;
    renderRosterFilters();
    renderHead();
    renderRows();
    if (competitorDialog.open) {
      if (state.competitors.some(function (item) { return item.id === currentCompetitorId; })) renderCompetitorSheet();
      else competitorDialog.close();
    }
    updateHistoryButtons();
  }

  function renderHead() {
    var competitorHeading = editMode
      ? '<input class="head-edit" data-edit-kind="competitor-name" value="' + escapeHtml(state.competitorLabel) + '" aria-label="Edit competitor column name">'
      : escapeHtml(state.competitorLabel);
    var cells = '<th class="rank-cell">#</th><th>' + competitorHeading + '</th>';
    state.fields.forEach(function (field) {
      var fieldHeading = editMode
        ? '<input class="head-edit" data-edit-kind="field" data-id="' + escapeHtml(field.id) + '" value="' + escapeHtml(field.name) + '" aria-label="Edit ' + escapeHtml(field.name) + ' field name"><button class="remove-button edit-only" data-remove-kind="field" data-id="' + escapeHtml(field.id) + '" aria-label="Remove ' + escapeHtml(field.name) + ' field">×</button>'
        : escapeHtml(field.name);
      cells += '<th>' + fieldHeading + '</th>';
    });
    state.categories.forEach(function (category) {
      cells += '<th class="list-section-heading">' + escapeHtml(category.name) + '</th>';
    });
    cells += '<th>TOTAL</th><th aria-label="Open or remove competitor"></th>';
    tableHead.innerHTML = "<tr>" + cells + "</tr>";
  }

  function renderRows() {
    renderRosterFilters();
    var competitors = filteredCompetitors();
    tableBody.innerHTML = competitors.length ? competitors.map(function (competitor, index) {
      var cells = '<td class="rank-cell ' + (index === 0 ? "rank-first" : "") + '">' + (index + 1) + '</td>';
      cells += '<td class="name-cell"><button class="name-link" data-open-competitor="' + escapeHtml(competitor.id) + '" type="button">' + escapeHtml(competitor.name || "Unnamed competitor") + '</button></td>';
      state.fields.forEach(function (field) {
        cells += '<td>' + escapeHtml(competitor.fields[field.id] || "—") + '</td>';
      });
      state.categories.forEach(function (category) {
        cells += '<td class="subtotal-cell">' + formatScore(sectionScore(competitor, category)) + '</td>';
      });
      cells += '<td class="total-cell">' + formatScore(scoreOf(competitor)) + '</td>';
      cells += '<td>' + (editMode ? '<button class="remove-button edit-only" data-remove-kind="competitor" data-id="' + escapeHtml(competitor.id) + '" aria-label="Remove ' + escapeHtml(competitor.name || "competitor") + '">×</button>' : "") + '</td>';
      return '<tr class="competitor-row" data-competitor="' + escapeHtml(competitor.id) + '" tabindex="0">' + cells + "</tr>";
    }).join("") : '<tr class="roster-no-results"><td colspan="' + (state.fields.length + state.categories.length + 4) + '">No competitors match these filters.</td></tr>';
    document.getElementById("footer-count").textContent = truckFilterValue || locationFilterValue
      ? "Showing " + competitors.length + " of " + state.competitors.length + " competitors"
      : "Showing " + state.competitors.length + (state.competitors.length === 1 ? " competitor" : " competitors");
    updateLeader();
    updateCompetitorPlacement();
  }

  function competitorPlacement(competitor) {
    var position = filteredCompetitors().findIndex(function (item) { return item.id === competitor.id; });
    return position < 0 ? "Not in current filter" : "Current rank: #" + (position + 1);
  }

  function updateCompetitorPlacement() {
    if (!competitorDialog.open || !currentCompetitorId) return;
    var competitor = state.competitors.find(function (item) { return item.id === currentCompetitorId; });
    if (competitor) document.getElementById("dialog-rank").textContent = competitorPlacement(competitor);
  }

  function renderCompetitorSheet() {
    var competitor = state.competitors.find(function (item) { return item.id === currentCompetitorId; });
    if (!competitor) return;
    document.getElementById("dialog-competitor-name").textContent = competitor.name || "Unnamed competitor";
    document.getElementById("phone-sheet-name").textContent = competitor.name || "Unnamed competitor";
    document.querySelector(".dialog-subtitle").textContent = state.scoreEntryMode === "checkoffs"
      ? state.instructions || "Check passed checklist items. Sections without checklists use the No scoring errors check-off."
      : "Enter scores by part. Section subtotals and the overall score update automatically.";
    var nameValue = editMode
      ? '<input class="detail-input" data-detail-kind="name" value="' + escapeHtml(competitor.name) + '" aria-label="' + escapeHtml(state.competitorLabel) + '">'
      : '<strong class="profile-value">' + escapeHtml(competitor.name || "Unnamed competitor") + '</strong>';
    var profile = '<label class="profile-field"><span>' + escapeHtml(state.competitorLabel) + '</span>' + nameValue + '</label>';
    state.fields.forEach(function (field) {
      var fieldLabel = editMode
        ? '<input class="head-edit detail-label" data-edit-kind="field" data-id="' + escapeHtml(field.id) + '" value="' + escapeHtml(field.name) + '" aria-label="Edit ' + escapeHtml(field.name) + ' field name">'
        : escapeHtml(field.name);
      var fieldValue = editMode
        ? '<input class="detail-input" data-detail-kind="field" data-id="' + escapeHtml(field.id) + '" value="' + escapeHtml(competitor.fields[field.id] || "") + '" aria-label="' + escapeHtml(field.name) + '">'
        : '<strong class="profile-value">' + escapeHtml(competitor.fields[field.id] || "—") + '</strong>';
      profile += '<label class="profile-field"><span>' + fieldLabel + '</span>' + fieldValue + '</label>';
    });
    document.getElementById("competitor-profile").innerHTML = profile;
    var columns = sectionColumns();
    var sectionCards = state.categories.map(function (category) {
      var parts = partsFor(category);
      var hasChecklist = checklistItemsFor(category).length > 0;
      var partRows = state.scoreEntryMode === "checkoffs"
        ? hasChecklist
          ? '<p class="checklist-instructions">' + (category.instructions ? escapeHtml(category.instructions) : category.id === "pre-trip"
            ? "Demo based on the supplied CDL sheet: common items plus Forms A, B, and C; school-bus and passenger-only items are excluded. Each passed item earns the configured points."
            : "Check each item that passed. Each passed item earns the configured points.") + '</p>' + category.checklistGroups.map(function (group) {
            var itemChecks = competitor.checklistChecks && competitor.checklistChecks[category.id];
            var groupName = editMode
              ? '<input class="detail-input checklist-group-name" data-edit-kind="checklist-group" data-section="' + escapeHtml(category.id) + '" data-id="' + escapeHtml(group.id) + '" value="' + escapeHtml(group.name) + '" aria-label="Edit checklist group name">'
              : '<h3>' + escapeHtml(group.name) + (group.pickOne ? ' <small>(check one)</small>' : "") + '</h3>';
            var groupActions = editMode
              ? '<div class="checklist-group-actions"><button class="button button-part" data-add-checklist-item="' + escapeHtml(category.id) + '" data-group="' + escapeHtml(group.id) + '" type="button">＋ Add checkbox</button><button class="remove-button edit-only" data-remove-kind="checklist-group" data-section="' + escapeHtml(category.id) + '" data-id="' + escapeHtml(group.id) + '" aria-label="Remove ' + escapeHtml(group.name) + ' group">×</button></div>'
              : "";
            var itemRows = (group.items || []).map(function (item) {
              var itemName = editMode
                ? '<input class="detail-input checklist-item-name" data-edit-kind="checklist-item" data-section="' + escapeHtml(category.id) + '" data-group="' + escapeHtml(group.id) + '" data-id="' + escapeHtml(item.id) + '" value="' + escapeHtml(item.name) + '" aria-label="Edit checklist item">'
                : '<span>' + escapeHtml(item.name) + (hasOwnPoints(item) ? ' <b class="item-points">' + escapeHtml(pointsLabel(itemPoints(category, item))) + '</b>' : "") + '</span>';
              if (editMode && hasOwnPoints(item)) itemName += '<input class="detail-input item-points-input" data-edit-kind="checklist-points" data-section="' + escapeHtml(category.id) + '" data-group="' + escapeHtml(group.id) + '" data-id="' + escapeHtml(item.id) + '" type="number" step="any" value="' + escapeHtml(item.points) + '" aria-label="Points for ' + escapeHtml(item.name) + '">';
              var removeItem = editMode
                ? '<button class="remove-button edit-only" data-remove-kind="checklist-item" data-section="' + escapeHtml(category.id) + '" data-group="' + escapeHtml(group.id) + '" data-id="' + escapeHtml(item.id) + '" aria-label="Remove checkbox ' + escapeHtml(item.name) + '">×</button>'
                : "";
              var itemTag = editMode ? "div" : "label"; // Outside editing, clicking the words checks the box too.
              return '<' + itemTag + ' class="pretrip-checklist-item"><input type="checkbox" data-value-kind="checklist-item" data-category="' + escapeHtml(category.id) + '" data-id="' + escapeHtml(item.id) + '" data-competitor="' + escapeHtml(competitor.id) + '" aria-label="' + escapeHtml((hasOwnPoints(item) ? group.name + ": " : "Passed: ") + item.name) + '"' + (itemChecks && itemChecks[item.id] ? " checked" : "") + '>' + itemName + removeItem + '</' + itemTag + '>';
            }).join("");
            return '<div class="pretrip-checklist-group"><div class="pretrip-checklist-group-heading">' + groupName + groupActions + '</div><div class="pretrip-checklist-items">' + itemRows + '</div></div>';
          }).join("")
          : '<div class="detail-checkoff-row"><label class="checkoff-option"><input type="checkbox" data-value-kind="checkoff" data-category="' + escapeHtml(category.id) + '" data-competitor="' + escapeHtml(competitor.id) + '" aria-label="No scoring errors in ' + escapeHtml(category.name) + '"' + (competitor.checks && competitor.checks[category.id] ? " checked" : "") + '> <span>No scoring errors</span></label><span class="checkoff-points">Earns ' + escapeHtml(checkoffPoints(category)) + ' points</span></div>'
        : parts.map(function (part) {
        var partName = part.legacy
          ? '<span class="detail-part-name">Score</span>'
          : editMode
            ? '<input class="detail-input part-name-input" data-edit-kind="part" data-section="' + escapeHtml(category.id) + '" data-id="' + escapeHtml(part.id) + '" value="' + escapeHtml(part.name) + '" aria-label="Edit ' + escapeHtml(part.name) + ' score part">'
            : '<span class="detail-part-name">' + escapeHtml(part.name) + '</span>';
        var remove = editMode && !part.legacy ? '<button class="remove-button edit-only" data-remove-kind="part" data-section="' + escapeHtml(category.id) + '" data-id="' + escapeHtml(part.id) + '" aria-label="Remove ' + escapeHtml(part.name) + ' score part">×</button>' : "";
        var maxPoints = editMode
          ? '<input class="detail-input max-input" data-edit-kind="max" data-section="' + escapeHtml(category.id) + '" data-id="' + (part.legacy ? "" : escapeHtml(part.id)) + '" type="number" min="0" step="any" value="' + escapeHtml(part.max) + '">'
          : '<strong class="profile-value">' + escapeHtml(part.max) + '</strong>';
        return '<div class="detail-part"><div class="detail-part-title">' + partName + remove + '</div><label class="detail-max">Max points ' + maxPoints + '</label><label class="detail-score">Score <input class="detail-input score-input" data-value-kind="score" data-section="' + escapeHtml(category.id) + '" data-id="' + escapeHtml(part.id) + '" data-competitor="' + escapeHtml(competitor.id) + '" type="number" step="any" value="' + escapeHtml(competitor.scores[part.id] == null ? "" : competitor.scores[part.id]) + '" aria-label="' + escapeHtml(category.name + " " + part.name + " score") + '"></label></div>';
      }).join("");
      var categoryName = editMode
        ? '<input class="head-edit section-name-input" data-edit-kind="category" data-id="' + escapeHtml(category.id) + '" value="' + escapeHtml(category.name) + '" aria-label="Edit ' + escapeHtml(category.name) + ' section name">'
        : '<span class="section-name-label">' + escapeHtml(category.name) + '</span>';
      var presetLabel = hasChecklist ? "Points per passed item" : "Preset points";
      var sectionActions = editMode
        ? '<div class="section-actions">' + (state.scoreEntryMode === "checkoffs"
          ? (hasChecklist && checklistItemsFor(category).every(hasOwnPoints) ? "" : '<label class="section-preset">' + presetLabel + ' <input class="detail-input" data-edit-kind="section-max" data-id="' + escapeHtml(category.id) + '" type="number" min="0" step="any" value="' + escapeHtml(checkoffPoints(category)) + '" aria-label="' + escapeHtml(category.name + (hasChecklist ? " points per passed item" : " preset points")) + '"></label>') + '<button class="button button-part" data-add-checklist-group="' + escapeHtml(category.id) + '" type="button">' + (hasChecklist ? "＋ Add group" : "＋ Add checklist") + '</button>'
          : '<button class="button button-part" data-add-part="' + escapeHtml(category.id) + '" type="button">＋ Add score part</button>') + '<button class="remove-button edit-only" data-remove-kind="category" data-id="' + escapeHtml(category.id) + '" aria-label="Remove ' + escapeHtml(category.name) + ' section">×</button></div>'
        : "";
      var columnNumber = columns[0].indexOf(category) >= 0 ? 0 : 1;
      var columnPosition = columns[columnNumber].indexOf(category);
      var moveControls = editMode
        ? '<div class="section-move"><span class="section-drag" draggable="true" data-drag-section="' + escapeHtml(category.id) + '" title="Drag to move this section" aria-hidden="true">⠿</span>' +
          '<button class="remove-button" data-move-section="' + escapeHtml(category.id) + '" data-move-by="-1" type="button" title="Move up" aria-label="Move ' + escapeHtml(category.name) + ' up"' + (columnPosition === 0 ? " disabled" : "") + '>↑</button>' +
          '<button class="remove-button" data-move-section="' + escapeHtml(category.id) + '" data-move-by="1" type="button" title="Move down" aria-label="Move ' + escapeHtml(category.name) + ' down"' + (columnPosition === columns[columnNumber].length - 1 ? " disabled" : "") + '>↓</button>' +
          '<button class="remove-button" data-move-section="' + escapeHtml(category.id) + '" data-move-by="0" type="button" title="Move to the ' + (columnNumber ? "left" : "right") + ' column" aria-label="Move ' + escapeHtml(category.name) + ' to the ' + (columnNumber ? "left" : "right") + ' column">' + (columnNumber ? "←" : "→") + '</button></div>'
        : "";
      var sectionClass = "score-section" + (state.scoreEntryMode === "checkoffs" && hasChecklist ? " checklist-section" : "");
      return '<section class="' + sectionClass + '" data-section-card="' + escapeHtml(category.id) + '"><header class="score-section-header">' + moveControls + categoryName + sectionActions + '</header><div class="detail-parts">' + partRows + '</div><footer class="score-section-footer"><span>Section subtotal</span><strong data-dialog-section-total="' + escapeHtml(category.id) + '">' + formatScore(sectionScore(competitor, category)) + '</strong></footer></section>';
    });
    var continuedHeading = '<div class="print-page-heading">' + escapeHtml(competitor.name || "Unnamed competitor") + ' · Score sheet (continued)</div>';
    document.getElementById("competitor-sections").innerHTML = columns.map(function (column, columnIndex) {
      if (!column.length && !editMode) return "";
      var cards = column.map(function (category) { return sectionCards[state.categories.indexOf(category)]; }).join("");
      return '<div class="score-page-group" data-section-column="' + columnIndex + '">' + (columnIndex && column.length ? continuedHeading : "") + cards + '</div>';
    }).join("");
    document.getElementById("dialog-rank").textContent = competitorPlacement(competitor);
    document.getElementById("dialog-total").textContent = formatScore(scoreOf(competitor));
  }

  function updateLeader() {
    var leader = filteredCompetitors()[0];
    document.getElementById("leader-name").textContent = leader ? (leader.name || "Unnamed competitor") : "—";
    document.querySelector(".summary-leader .summary-label").textContent = truckFilterValue || locationFilterValue
      ? "Leader in current filter"
      : "Current leader";
  }

  function updateCompetitorScores(competitor) {
    renderRows();
    state.categories.forEach(function (category) {
      var subtotal = document.querySelector('[data-dialog-section-total="' + category.id + '"]');
      if (subtotal && competitor.id === currentCompetitorId) subtotal.textContent = formatScore(sectionScore(competitor, category));
    });
    if (competitor.id === currentCompetitorId) {
      document.getElementById("dialog-total").textContent = formatScore(scoreOf(competitor));
      document.getElementById("dialog-rank").textContent = competitorPlacement(competitor);
    }
    updateLeader();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 250);
  }

  function openCompetitor(id) {
    currentCompetitorId = id;
    renderCompetitorSheet();
    if (!competitorDialog.open) competitorDialog.showModal();
  }

  // Values that belong to one driver only are never copied to the next one.
  function isPersonalField(field) {
    return /time|number|\bno\b|#|score|name/i.test(field.name);
  }

  function addCompetitor() {
    var label = state.competitorLabel || "Competitor";
    var last = state.competitors[state.competitors.length - 1];
    var copied = false;
    var inputs = '<label class="profile-field"><span>' + escapeHtml(label) + ' name</span><input class="detail-input" id="new-competitor-name" type="text" autocomplete="off" required></label>';
    inputs += state.fields.map(function (field, index) {
      var value = last && !isPersonalField(field) ? last.fields[field.id] || "" : "";
      if (value) copied = true;
      var used = isPersonalField(field) ? [] : Array.from(new Set(state.competitors.map(function (item) { return item.fields[field.id]; }).filter(Boolean)));
      return '<label class="profile-field"><span>' + escapeHtml(field.name) + '</span><input class="detail-input" data-new-field="' + escapeHtml(field.id) + '" type="text" autocomplete="off" value="' + escapeHtml(value) + '" list="new-field-options-' + index + '"></label>' +
        '<datalist id="new-field-options-' + index + '">' + used.map(function (option) { return '<option value="' + escapeHtml(option) + '"></option>'; }).join("") + '</datalist>';
    }).join("");
    document.getElementById("add-competitor-title").textContent = "Add " + label.toLowerCase();
    document.getElementById("add-competitor-note").textContent = copied
      ? "Filled in from " + (last.name || "the last one added") + ". Change anything that is different."
      : "Enter the name. The other boxes are optional.";
    document.getElementById("add-competitor-fields").innerHTML = inputs;
    addCompetitorDialog.showModal();
    document.getElementById("new-competitor-name").focus();
  }

  function submitCompetitor(event) {
    event.preventDefault();
    var nameInput = document.getElementById("new-competitor-name");
    var name = nameInput.value.trim();
    if (!name) {
      nameInput.value = "";
      nameInput.reportValidity();
      return;
    }
    var competitor = { id: makeId(), name: name, fields: {}, scores: {}, checks: {}, checklistChecks: {} };
    state.fields.forEach(function (field) { competitor.fields[field.id] = ""; });
    document.querySelectorAll("#add-competitor-fields [data-new-field]").forEach(function (input) {
      competitor.fields[input.dataset.newField] = input.value.trim();
    });
    state.categories.forEach(function (category) {
      partsFor(category).forEach(function (part) { competitor.scores[part.id] = ""; });
    });
    checkpoint("Added competitor", null);
    state.competitors.push(competitor);
    addCompetitorDialog.close();
    persist();
    render();
  }

  function addField() {
    if (!editMode) return;
    var name = window.prompt("What information should this field record?", "New info");
    if (name === null) return;
    name = name.trim();
    if (!name) return;
    var field = { id: makeId(), name: name };
    checkpoint("Added info field", null);
    state.fields.push(field);
    state.competitors.forEach(function (competitor) { competitor.fields[field.id] = ""; });
    persist();
    render();
  }

  function addCategory() {
    if (!editMode) return;
    var name = window.prompt("What scoring section should be added?", "New section");
    if (name === null) return;
    name = name.trim();
    if (!name) return;
    var category = { id: makeId(), name: name, max: 100, presetPoints: 100, parts: [] };
    checkpoint("Added section", null);
    state.categories.push(category);
    state.competitors.forEach(function (competitor) { competitor.scores[category.id] = ""; });
    persist();
    render();
  }

  function addPart(sectionId) {
    if (!editMode) return;
    var category = state.categories.find(function (item) { return item.id === sectionId; });
    if (!category) return;
    var name = window.prompt('What score part should be added to "' + category.name + '"?', "New part");
    if (name === null) return;
    name = name.trim();
    if (!name) return;
    checkpoint("Added score part", null);
    if (!Array.isArray(category.parts) || category.parts.length === 0) {
      var originalPart = { id: makeId(), name: "Existing total", max: category.max };
      category.parts = [originalPart];
      state.competitors.forEach(function (competitor) {
        competitor.scores[originalPart.id] = competitor.scores[category.id] == null ? "" : competitor.scores[category.id];
        delete competitor.scores[category.id];
      });
    }
    var part = { id: makeId(), name: name, max: 100 };
    category.parts.push(part);
    state.competitors.forEach(function (competitor) { competitor.scores[part.id] = ""; });
    persist();
    render();
  }

  function addChecklistGroup(sectionId) {
    if (!editMode) return;
    var category = state.categories.find(function (item) { return item.id === sectionId; });
    if (!category) return;
    var hasChecklist = checklistItemsFor(category).length > 0;
    checkpoint("Added checklist group", null);
    if (!hasChecklist) {
      category.presetPoints = 1;
      category.checklistGroups = [];
      state.competitors.forEach(function (competitor) {
        if (competitor.checks) delete competitor.checks[category.id];
        if (competitor.checklistChecks) delete competitor.checklistChecks[category.id];
      });
    }
    var item = { id: makeId(), name: "New item" };
    var group = { id: makeId(), name: "New group", items: [item] };
    category.checklistGroups.push(group);
    state.competitors.forEach(function (competitor) {
      if (!competitor.checklistChecks) competitor.checklistChecks = {};
      if (!competitor.checklistChecks[category.id]) competitor.checklistChecks[category.id] = {};
      competitor.checklistChecks[category.id][item.id] = false;
    });
    persist();
    render();
  }

  function addChecklistItem(sectionId, groupId) {
    if (!editMode) return;
    var category = state.categories.find(function (item) { return item.id === sectionId; });
    var group = category && (category.checklistGroups || []).find(function (item) { return item.id === groupId; });
    if (!category || !group) return;
    var item = { id: makeId(), name: "New item" };
    checkpoint("Added checklist item", null);
    if (!Array.isArray(group.items)) group.items = [];
    if (group.items.some(hasOwnPoints)) item.points = 0;
    group.items.push(item);
    state.competitors.forEach(function (competitor) {
      if (!competitor.checklistChecks) competitor.checklistChecks = {};
      if (!competitor.checklistChecks[category.id]) competitor.checklistChecks[category.id] = {};
      competitor.checklistChecks[category.id][item.id] = false;
    });
    persist();
    render();
  }

  function commitEdit(kind, id, value, sectionId, groupId) {
    if (!editMode) return;
    if (kind === "competitor-name") {
      if (!value.trim()) return;
      if (state.competitorLabel === value.trim()) return;
      checkpoint("Renamed competitor column", "rename:competitor");
      state.competitorLabel = value.trim();
    } else if (kind === "checklist-points") {
      var points = Number(value);
      var pointsCategory = state.categories.find(function (entry) { return entry.id === sectionId; });
      var pointsGroup = pointsCategory && (pointsCategory.checklistGroups || []).find(function (entry) { return entry.id === groupId; });
      var pointsItem = pointsGroup && (pointsGroup.items || []).find(function (entry) { return entry.id === id; });
      if (!pointsItem) return;
      if (value.trim() === "" || !Number.isFinite(points)) {
        window.alert("Points must be a number.");
        render();
        return;
      }
      if (pointsItem.points === points) return;
      checkpoint("Changed checkbox points", "points:" + id);
      pointsItem.points = points;
    } else if (kind === "max" || kind === "section-max") {
      var max = Number(value);
      if (!Number.isFinite(max) || max < 0) {
        window.alert("Maximum score must be zero or greater.");
        render();
        return;
      }
      var category = state.categories.find(function (item) { return item.id === (kind === "section-max" ? id : sectionId); });
      if (!category) return;
      if (kind === "section-max") {
        if (checkoffPoints(category) === max) return;
        checkpoint("Changed section preset", "section-max:" + category.id);
        category.presetPoints = max;
      } else if (id) {
        var part = category.parts && category.parts.find(function (item) { return item.id === id; });
        if (!part) return;
        if (part.max === max) return;
        checkpoint("Changed maximum score", "max:" + sectionId + ":" + id);
        part.max = max;
      } else {
        if (category.max === max) return;
        checkpoint("Changed maximum score", "max:" + sectionId);
        category.max = max;
      }
    } else {
      var item;
      if (kind === "field") item = state.fields.find(function (entry) { return entry.id === id; });
      else if (kind === "category") item = state.categories.find(function (entry) { return entry.id === id; });
      else if (kind === "checklist-group" || kind === "checklist-item") {
        var checklistCategory = state.categories.find(function (entry) { return entry.id === sectionId; });
        var checklistGroup = checklistCategory && (checklistCategory.checklistGroups || []).find(function (entry) { return entry.id === (kind === "checklist-group" ? id : groupId); });
        item = kind === "checklist-group"
          ? checklistGroup
          : checklistGroup && (checklistGroup.items || []).find(function (entry) { return entry.id === id; });
      }
      else {
        var section = state.categories.find(function (entry) { return entry.id === sectionId; });
        item = section && section.parts && section.parts.find(function (entry) { return entry.id === id; });
      }
      if (!item || !value.trim()) return;
      if (item.name === value.trim()) return;
      var itemType = kind === "part" ? "score part" : kind === "category" ? "section" : kind === "checklist-group" ? "checklist group" : kind === "checklist-item" ? "checklist item" : "info field";
      checkpoint("Renamed " + itemType, "rename:" + kind + ":" + id);
      item.name = value.trim();
    }
    persist();
    render();
  }

  function sectionSize(category) {
    if (state.scoreEntryMode !== "checkoffs") return 3 + partsFor(category).length * 2;
    return 3 + (category.checklistGroups || []).reduce(function (size, group) {
      return size + 1.5 + Math.ceil((group.items || []).length / 2);
    }, 0);
  }

  // Sections the user has placed keep their column; the rest go to whichever column is shorter.
  function sectionColumns() {
    var columns = [[], []];
    var sizes = [0, 0];
    state.categories.forEach(function (category) {
      if (category.column === 0 || category.column === 1) sizes[category.column] += sectionSize(category);
    });
    state.categories.forEach(function (category) {
      var column = category.column;
      if (column !== 0 && column !== 1) {
        column = sizes[1] < sizes[0] ? 1 : 0;
        sizes[column] += sectionSize(category);
      }
      columns[column].push(category);
    });
    return columns;
  }

  // Puts a section in a column, before another section or at the end when beforeId is null.
  function moveSection(id, columnNumber, beforeId) {
    if (!editMode || id === beforeId) return;
    var category = state.categories.find(function (item) { return item.id === id; });
    if (!category) return;
    var columns = sectionColumns();
    var layoutOf = function (list) { return list.map(function (column) { return column.map(function (item) { return item.id; }); }); };
    var previousLayout = JSON.stringify(layoutOf(columns));
    columns = columns.map(function (column) { return column.filter(function (item) { return item !== category; }); });
    var target = columns[columnNumber];
    var index = beforeId ? target.findIndex(function (item) { return item.id === beforeId; }) : target.length;
    target.splice(index < 0 ? target.length : index, 0, category);
    if (JSON.stringify(layoutOf(columns)) === previousLayout) return;
    checkpoint("Moved section", null);
    columns.forEach(function (column, number) { column.forEach(function (item) { item.column = number; }); });
    state.categories = columns[0].concat(columns[1]);
    persist();
    render();
    var card = findSectionCard(id);
    if (card) card.querySelector(".score-section-header").scrollIntoView({ block: "nearest" });
  }

  function sectionDropPlace(event) {
    var column = event.target.closest("[data-section-column]");
    if (!column) return null;
    var cards = Array.from(column.querySelectorAll("[data-section-card]"));
    var next = cards.find(function (card) {
      var box = card.getBoundingClientRect();
      return event.clientY < box.top + box.height / 2;
    });
    return { element: column, column: Number(column.dataset.sectionColumn), next: next || null, last: cards[cards.length - 1] || null };
  }

  function clearDropMarks() {
    document.querySelectorAll("#competitor-sections .is-drop-before, #competitor-sections .is-drop-after, #competitor-sections .is-drop-column").forEach(function (item) {
      item.classList.remove("is-drop-before", "is-drop-after", "is-drop-column");
    });
  }

  function findSectionCard(id) {
    return Array.from(document.querySelectorAll("#competitor-sections [data-section-card]")).find(function (card) { return card.dataset.sectionCard === id; });
  }

  function clearSectionDrag() {
    draggedSectionId = null;
    clearDropMarks();
    document.querySelectorAll("#competitor-sections .is-dragging").forEach(function (card) { card.classList.remove("is-dragging"); });
  }

  function removeScoringItem(button) {
    if (!editMode) return;
    var id = button.dataset.id;
    if (button.dataset.removeKind === "field") {
      var field = state.fields.find(function (item) { return item.id === id; });
      if (!field || !window.confirm('Remove "' + field.name + '" and its recorded values?')) return;
      checkpoint("Removed info field", null);
      state.fields = state.fields.filter(function (item) { return item.id !== id; });
      state.competitors.forEach(function (competitor) { delete competitor.fields[id]; });
    } else if (button.dataset.removeKind === "category") {
      var category = state.categories.find(function (item) { return item.id === id; });
      if (!category || !window.confirm('Remove the "' + category.name + '" section and all its scores?')) return;
      checkpoint("Removed section", null);
      state.categories = state.categories.filter(function (item) { return item.id !== id; });
      state.competitors.forEach(function (competitor) {
        delete competitor.scores[id];
        if (competitor.checks) delete competitor.checks[id];
        if (competitor.checklistChecks) delete competitor.checklistChecks[id];
        (category.parts || []).forEach(function (part) { delete competitor.scores[part.id]; });
      });
    } else if (button.dataset.removeKind === "checklist-group") {
      var groupCategory = state.categories.find(function (item) { return item.id === button.dataset.section; });
      var group = groupCategory && (groupCategory.checklistGroups || []).find(function (item) { return item.id === id; });
      if (!groupCategory || !group || !window.confirm('Remove the "' + group.name + '" group and its checkboxes?')) return;
      checkpoint("Removed checklist group", null);
      groupCategory.checklistGroups = groupCategory.checklistGroups.filter(function (item) { return item.id !== id; });
      state.competitors.forEach(function (competitor) {
        (group.items || []).forEach(function (item) {
          if (competitor.checklistChecks && competitor.checklistChecks[groupCategory.id]) delete competitor.checklistChecks[groupCategory.id][item.id];
        });
      });
    } else if (button.dataset.removeKind === "checklist-item") {
      var itemCategory = state.categories.find(function (item) { return item.id === button.dataset.section; });
      var itemGroup = itemCategory && (itemCategory.checklistGroups || []).find(function (item) { return item.id === button.dataset.group; });
      var checklistItem = itemGroup && (itemGroup.items || []).find(function (item) { return item.id === id; });
      if (!itemCategory || !itemGroup || !checklistItem || !window.confirm('Remove the "' + checklistItem.name + '" checkbox from all competitors?')) return;
      checkpoint("Removed checklist item", null);
      itemGroup.items = itemGroup.items.filter(function (item) { return item.id !== id; });
      state.competitors.forEach(function (competitor) {
        if (competitor.checklistChecks && competitor.checklistChecks[itemCategory.id]) delete competitor.checklistChecks[itemCategory.id][id];
      });
    } else if (button.dataset.removeKind === "part") {
      var section = state.categories.find(function (item) { return item.id === button.dataset.section; });
      var part = section && section.parts && section.parts.find(function (item) { return item.id === id; });
      if (!section || !part || !window.confirm('Remove the "' + part.name + '" score part?')) return;
      checkpoint("Removed score part", null);
      if (section.parts.length === 1) {
        section.max = part.max;
        state.competitors.forEach(function (competitor) {
          competitor.scores[section.id] = competitor.scores[id] == null ? "" : competitor.scores[id];
          delete competitor.scores[id];
        });
        section.parts = [];
      } else {
        section.parts = section.parts.filter(function (item) { return item.id !== id; });
        state.competitors.forEach(function (competitor) { delete competitor.scores[id]; });
      }
    }
    persist();
    render();
  }

  document.getElementById("add-competitor").addEventListener("click", addCompetitor);
  document.getElementById("empty-add-competitor").addEventListener("click", addCompetitor);
  document.getElementById("add-competitor-form").addEventListener("submit", submitCompetitor);
  document.getElementById("cancel-add-competitor").addEventListener("click", function () { addCompetitorDialog.close(); });
  document.getElementById("add-field").addEventListener("click", addField);
  document.getElementById("add-category").addEventListener("click", addCategory);
  document.getElementById("add-section-score-button").addEventListener("click", addCategory);
  document.getElementById("save-scorecard-button").addEventListener("click", saveScorecard);
  document.getElementById("new-scorecard-button").addEventListener("click", newBlankScorecard);
  document.getElementById("delete-scorecard-button").addEventListener("click", deleteSavedScorecard);
  document.getElementById("truck-filter").addEventListener("change", function (event) {
    truckFilterValue = event.target.value;
    renderRows();
  });
  document.getElementById("location-filter").addEventListener("change", function (event) {
    locationFilterValue = event.target.value;
    renderRows();
  });
  document.getElementById("clear-roster-filters").addEventListener("click", function () {
    truckFilterValue = "";
    locationFilterValue = "";
    renderRows();
  });
  document.getElementById("scorecard-folder-button").addEventListener("click", chooseScorecardFolder);
  document.getElementById("save-copy-button").addEventListener("click", saveCopyOfScorecards);
  document.addEventListener("visibilitychange", function () {
    // Phones can close an app without warning, so finish any waiting save first.
    if (document.visibilityState !== "hidden" || !saveTimer) return;
    clearTimeout(saveTimer);
    saveTimer = null;
    persist();
  });
  document.getElementById("load-files-button").addEventListener("click", function () { document.getElementById("load-files-input").click(); });
  document.getElementById("load-files-input").addEventListener("change", loadScorecardFiles);
  document.getElementById("scorecard-library-select").addEventListener("change", function (event) {
    switchScorecard(event.target.value);
  });
  ["edit-mode-button", "edit-mode-score-button"].forEach(function (id) {
    document.getElementById(id).addEventListener("click", toggleEditMode);
  });
  ["undo-button", "undo-score-button"].forEach(function (id) {
    document.getElementById(id).addEventListener("click", undo);
  });
  ["redo-button", "redo-score-button"].forEach(function (id) {
    document.getElementById(id).addEventListener("click", redo);
  });
  document.addEventListener("keydown", function (event) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    var key = event.key.toLowerCase();
    if (key === "z" && event.shiftKey) {
      event.preventDefault();
      redo();
    } else if (key === "z") {
      event.preventDefault();
      undo();
    } else if (key === "y") {
      event.preventDefault();
      redo();
    }
  });
  document.getElementById("print-button").addEventListener("click", function () {
    clearPrintLayout();
    document.body.classList.add("print-roster");
    window.print();
  });
  document.getElementById("print-all-button").addEventListener("click", function () { askPrintSides(true); });
  // Cards with a long column print in a compact layout so each side still fits on one page.
  function needsCompactPrint() {
    return state.scoreEntryMode === "checkoffs" && sectionColumns().some(function (column) {
      return column.reduce(function (size, category) {
        return size + 3 + (category.checklistGroups || []).reduce(function (sum, group) { return sum + 1.5 + (group.items || []).length; }, 0);
      }, 0) > 60;
    });
  }

  // Prints from a separate copy of the sheets, so the open scorecard is never touched.
  function printSheets(competitors, doubleSided) {
    clearPrintLayout();
    var printRoot = document.getElementById("all-sheets-print");
    var originalCompetitorId = currentCompetitorId;
    var originalEditMode = editMode;
    var dialogWasOpen = competitorDialog.open;
    editMode = false;
    competitors.forEach(function (competitor) {
      currentCompetitorId = competitor.id;
      renderCompetitorSheet();
      var sheet = document.querySelector("#competitor-dialog .competitor-sheet").cloneNode(true);
      sheet.querySelectorAll("[id]").forEach(function (element) { element.removeAttribute("id"); });
      var pages = sheet.querySelectorAll(".score-page-group");
      if (doubleSided && pages.length === 1) {
        // Keep a back page for every driver, so the next driver always starts on a new sheet of paper.
        var backPage = document.createElement("div");
        backPage.className = "score-page-group";
        backPage.innerHTML = '<div class="print-page-heading">' + escapeHtml(competitor.name || "Unnamed competitor") + ' · Back</div>';
        pages[0].after(backPage);
      }
      printRoot.appendChild(sheet);
    });
    currentCompetitorId = originalCompetitorId;
    editMode = originalEditMode;
    if (dialogWasOpen && state.competitors.some(function (item) { return item.id === originalCompetitorId; })) renderCompetitorSheet();
    updateEditModeControls();
    updateHistoryButtons();
    document.body.classList.add("print-all-sheets", "print-competitor");
    document.body.classList.toggle("print-front-back", doubleSided);
    document.body.classList.toggle("print-compact", needsCompactPrint());
    window.print();
  }
  var printDialog = document.getElementById("print-dialog");
  var printingAllSheets = false;
  function askPrintSides(allSheets) {
    printingAllSheets = allSheets;
    document.getElementById("print-dialog-title").textContent = allSheets ? "Print all score sheets" : "Print score sheet";
    document.getElementById("print-dialog-note").textContent = allSheets
      ? "Do you want them single or double sided?"
      : "Do you want it single or double sided?";
    document.getElementById("print-single-note").textContent = allSheets ? "One page for each driver" : "Fits on one page";
    printDialog.showModal();
  }
  document.getElementById("print-competitor").addEventListener("click", function () { askPrintSides(false); });
  document.getElementById("cancel-print").addEventListener("click", function () { printDialog.close(); });
  printDialog.addEventListener("click", function (event) {
    var choice = event.target.closest("[data-print-sides]");
    if (!choice) return;
    printDialog.close();
    var doubleSided = choice.dataset.printSides === "double";
    printSheets(printingAllSheets ? sortedCompetitors() : state.competitors.filter(function (item) {
      return item.id === currentCompetitorId;
    }), doubleSided);
  });
  function clearPrintLayout() {
    document.body.classList.remove("print-roster", "print-competitor", "print-front-back", "print-all-sheets", "print-compact");
    document.getElementById("all-sheets-print").innerHTML = "";
  }
  // Phones do not wait for printing to finish and redraw the preview when the paper or color is changed,
  // so there the print copy has to stay until the page is touched again.
  var printsInBackground = isPhoneApp || window.matchMedia("(pointer: coarse)").matches;
  if (printsInBackground) document.addEventListener("pointerdown", clearPrintLayout, true);
  else window.addEventListener("afterprint", clearPrintLayout);
  ["close-competitor", "phone-close-competitor"].forEach(function (id) {
    document.getElementById(id).addEventListener("click", function () { competitorDialog.close(); });
  });
  competitorDialog.addEventListener("close", function () {
    // The close event arrives late, so the sheet may already be open again.
    if (competitorDialog.open) return;
    currentCompetitorId = null;
  });
  competitorDialog.addEventListener("click", function (event) {
    if (event.target === competitorDialog) competitorDialog.close();
  });
  document.getElementById("event-name").addEventListener("input", function (event) {
    if (!editMode) return;
    if (state.eventName !== event.target.value) checkpoint("Changed event name", "event-name");
    state.eventName = event.target.value;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 250);
  });
  document.getElementById("scoring-mode").addEventListener("change", function (event) {
    if (!editMode) return;
    if (state.scoringMode !== event.target.value) checkpoint("Changed scoring mode", "scoring-mode");
    state.scoringMode = event.target.value;
    persist();
    render();
  });
  document.getElementById("score-entry-mode").addEventListener("change", function (event) {
    if (!editMode) return;
    if (state.scoreEntryMode === event.target.value) return;
    checkpoint("Changed score entry mode", "score-entry-mode");
    state.scoreEntryMode = event.target.value;
    persist();
    render();
  });

  tableHead.addEventListener("change", function (event) {
    var input = event.target;
    if (!input.matches("[data-edit-kind]")) return;
    commitEdit(input.dataset.editKind, input.dataset.id, input.value, input.dataset.section);
  });
  tableHead.addEventListener("click", function (event) {
    var button = event.target.closest("[data-remove-kind]");
    if (button) removeScoringItem(button);
  });

  tableBody.addEventListener("click", function (event) {
    var removeButton = event.target.closest("[data-remove-kind='competitor']");
    if (removeButton) {
      var competitor = state.competitors.find(function (entry) { return entry.id === removeButton.dataset.id; });
      if (!editMode || !competitor || !window.confirm("Remove " + (competitor.name || "this competitor") + " from the score sheet?")) return;
      checkpoint("Removed competitor", null);
      state.competitors = state.competitors.filter(function (entry) { return entry.id !== competitor.id; });
      persist();
      render();
      return;
    }
    var openButton = event.target.closest("[data-open-competitor]");
    var row = event.target.closest("[data-competitor]");
    var id = openButton ? openButton.dataset.openCompetitor : row && row.dataset.competitor;
    if (id) openCompetitor(id);
  });
  tableBody.addEventListener("keydown", function (event) {
    if ((event.key === "Enter" || event.key === " ") && event.target.matches("tr[data-competitor]")) {
      event.preventDefault();
      openCompetitor(event.target.dataset.competitor);
    }
  });

  document.getElementById("competitor-profile").addEventListener("input", function (event) {
    var input = event.target;
    if (!input.matches("[data-detail-kind]")) return;
    if (!editMode) return;
    var competitor = state.competitors.find(function (item) { return item.id === currentCompetitorId; });
    if (!competitor) return;
    if (input.dataset.detailKind === "name") {
      if (competitor.name !== input.value) checkpoint("Changed competitor name", "competitor-name:" + competitor.id);
      competitor.name = input.value;
      document.getElementById("dialog-competitor-name").textContent = input.value || "Unnamed competitor";
      updateLeader();
    } else {
      if (competitor.fields[input.dataset.id] !== input.value) checkpoint("Changed competitor information", "competitor-field:" + competitor.id + ":" + input.dataset.id);
      competitor.fields[input.dataset.id] = input.value;
    }
    renderHead();
    renderRows();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 250);
  });
  document.getElementById("competitor-profile").addEventListener("change", function (event) {
    var input = event.target;
    if (input.matches("[data-edit-kind]")) commitEdit(input.dataset.editKind, input.dataset.id, input.value, input.dataset.section, input.dataset.group);
  });
  document.getElementById("competitor-sections").addEventListener("input", function (event) {
    var input = event.target;
    if (input.matches('[data-value-kind="checklist-item"]')) {
      var checklistCompetitor = state.competitors.find(function (item) { return item.id === input.dataset.competitor; });
      if (!checklistCompetitor) return;
      if (!checklistCompetitor.checklistChecks) checklistCompetitor.checklistChecks = {};
      if (!checklistCompetitor.checklistChecks[input.dataset.category]) checklistCompetitor.checklistChecks[input.dataset.category] = {};
      var checklistValues = checklistCompetitor.checklistChecks[input.dataset.category];
      var checklistKey = "checklist:" + checklistCompetitor.id + ":" + input.dataset.category + ":" + input.dataset.id;
      if (Boolean(checklistValues[input.dataset.id]) !== input.checked) checkpoint("Changed score", checklistKey);
      checklistValues[input.dataset.id] = input.checked;
      var checkedCategory = state.categories.find(function (entry) { return entry.id === input.dataset.category; });
      var checkedGroup = checkedCategory && (checkedCategory.checklistGroups || []).find(function (group) {
        return (group.items || []).some(function (item) { return item.id === input.dataset.id; });
      });
      if (input.checked && checkedGroup && checkedGroup.pickOne) {
        checkedGroup.items.forEach(function (item) { if (item.id !== input.dataset.id) checklistValues[item.id] = false; });
        input.closest(".pretrip-checklist-group").querySelectorAll('[data-value-kind="checklist-item"]').forEach(function (box) {
          if (box !== input) box.checked = false;
        });
      }
      updateCompetitorScores(checklistCompetitor);
      return;
    }
    if (input.matches('[data-value-kind="checkoff"]')) {
      var checkCompetitor = state.competitors.find(function (item) { return item.id === input.dataset.competitor; });
      if (!checkCompetitor) return;
      if (!checkCompetitor.checks) checkCompetitor.checks = {};
      var previous = Boolean(checkCompetitor.checks[input.dataset.category]);
      if (previous !== input.checked) checkpoint("Changed score", "checkoff:" + checkCompetitor.id + ":" + input.dataset.category);
      checkCompetitor.checks[input.dataset.category] = input.checked;
      updateCompetitorScores(checkCompetitor);
      return;
    }
    if (!input.matches('[data-value-kind="score"]')) return;
    var competitor = state.competitors.find(function (item) { return item.id === input.dataset.competitor; });
    if (!competitor) return;
    var score = input.value === "" ? "" : Number(input.value);
    if (competitor.scores[input.dataset.id] !== score) checkpoint("Changed score", "score:" + competitor.id + ":" + input.dataset.id);
    competitor.scores[input.dataset.id] = score;
    updateCompetitorScores(competitor);
  });
  document.getElementById("competitor-sections").addEventListener("change", function (event) {
    var input = event.target;
    if (input.matches('[data-value-kind="checkoff"]')) return;
    if (input.matches("[data-edit-kind]")) {
      commitEdit(input.dataset.editKind, input.dataset.id, input.value, input.dataset.section, input.dataset.group);
    }
  });
  document.getElementById("competitor-sections").addEventListener("dragstart", function (event) {
    var handle = event.target.closest && event.target.closest("[data-drag-section]");
    if (!handle || !editMode) return;
    draggedSectionId = handle.dataset.dragSection;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", "");
    var card = handle.closest("[data-section-card]");
    event.dataTransfer.setDragImage(card.querySelector(".score-section-header"), 12, 12);
    card.classList.add("is-dragging");
  });
  document.getElementById("competitor-sections").addEventListener("dragover", function (event) {
    if (!draggedSectionId) return;
    clearDropMarks();
    var place = sectionDropPlace(event);
    if (!place) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    place.element.classList.add("is-drop-column");
    if (place.next) place.next.classList.add("is-drop-before");
    else if (place.last) place.last.classList.add("is-drop-after");
  });
  document.getElementById("competitor-sections").addEventListener("drop", function (event) {
    var place = draggedSectionId && sectionDropPlace(event);
    if (!place) return;
    event.preventDefault();
    var id = draggedSectionId;
    var nextId = place.next ? place.next.dataset.sectionCard : null;
    clearSectionDrag();
    moveSection(id, place.column, nextId);
  });
  document.getElementById("competitor-sections").addEventListener("dragend", clearSectionDrag);
  document.getElementById("competitor-sections").addEventListener("click", function (event) {
    var moveButton = event.target.closest("[data-move-section]");
    if (moveButton) {
      var moveId = moveButton.dataset.moveSection;
      var moveBy = Number(moveButton.dataset.moveBy);
      var moveColumns = sectionColumns();
      var fromColumn = moveColumns[0].some(function (item) { return item.id === moveId; }) ? 0 : 1;
      var columnIds = moveColumns[fromColumn].map(function (item) { return item.id; });
      var fromIndex = columnIds.indexOf(moveId);
      if (moveBy === 0) moveSection(moveId, 1 - fromColumn, null);
      else moveSection(moveId, fromColumn, columnIds[moveBy < 0 ? fromIndex - 1 : fromIndex + 2] || null);
      var movedCard = findSectionCard(moveId);
      var nextButton = movedCard && (movedCard.querySelector('[data-move-by="' + moveBy + '"]:not(:disabled)') || movedCard.querySelector("[data-move-by]:not(:disabled)"));
      if (nextButton) nextButton.focus();
      return;
    }
    var addPartButton = event.target.closest("[data-add-part]");
    if (addPartButton) {
      addPart(addPartButton.dataset.addPart);
      return;
    }
    var addChecklistGroupButton = event.target.closest("[data-add-checklist-group]");
    if (addChecklistGroupButton) {
      addChecklistGroup(addChecklistGroupButton.dataset.addChecklistGroup);
      return;
    }
    var addChecklistItemButton = event.target.closest("[data-add-checklist-item]");
    if (addChecklistItemButton) {
      addChecklistItem(addChecklistItemButton.dataset.addChecklistItem, addChecklistItemButton.dataset.group);
      return;
    }
    var removeButton = event.target.closest("[data-remove-kind]");
    if (removeButton) removeScoringItem(removeButton);
  });

  function excelXml(value) {
    return String(value == null ? "" : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[character];
    });
  }

  function excelColumn(index) {
    var name = "";
    while (index > 0) {
      var remainder = (index - 1) % 26;
      name = String.fromCharCode(65 + remainder) + name;
      index = Math.floor((index - 1) / 26);
    }
    return name;
  }

  function excelCell(reference, cell, defaultStyle) {
    var entry = cell && typeof cell === "object" && Object.prototype.hasOwnProperty.call(cell, "value")
      ? cell
      : { value: cell };
    var style = entry.style == null ? defaultStyle : entry.style;
    var value = entry.value;
    var attributes = ' r="' + reference + '" s="' + style + '"';
    if (value == null || value === "") return "<c" + attributes + "/>";
    if (typeof value === "number" && Number.isFinite(value)) return "<c" + attributes + '><v>' + value + "</v></c>";
    if (typeof value === "boolean") return "<c" + attributes + ' t="b"><v>' + (value ? "1" : "0") + "</v></c>";
    return "<c" + attributes + ' t="inlineStr"><is><t xml:space="preserve">' + excelXml(value) + "</t></is></c>";
  }

  function excelRow(rowNumber, cells, defaultStyle, height) {
    var attributes = ' r="' + rowNumber + '"';
    if (height) attributes += ' ht="' + height + '" customHeight="1"';
    var cellXml = cells.map(function (cell, index) {
      return excelCell(excelColumn(index + 1) + rowNumber, cell, defaultStyle);
    }).join("");
    return "<row" + attributes + ">" + cellXml + "</row>";
  }

  function excelWorksheet(options) {
    var sheetData = options.rows.map(function (row, index) {
      return excelRow(index + 1, row.cells || [], row.style == null ? 4 : row.style, row.height);
    }).join("");
    var columns = options.columnWidths.map(function (width, index) {
      return '<col min="' + (index + 1) + '" max="' + (index + 1) + '" width="' + width + '" customWidth="1"/>';
    }).join("");
    var freezeRows = options.freezeRows || 0;
    var sheetViews = freezeRows
      ? '<sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="' + freezeRows + '" topLeftCell="A' + (freezeRows + 1) + '" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A' + (freezeRows + 1) + '" sqref="A' + (freezeRows + 1) + '"/></sheetView></sheetViews>'
      : '<sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews>';
    var autoFilter = options.autoFilter ? '<autoFilter ref="' + options.autoFilter + '"/>' : "";
    var merges = options.merges && options.merges.length
      ? '<mergeCells count="' + options.merges.length + '">' + options.merges.map(function (range) { return '<mergeCell ref="' + range + '"/>'; }).join("") + "</mergeCells>"
      : "";
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      sheetViews + '<sheetFormatPr defaultRowHeight="18"/><cols>' + columns + "</cols><sheetData>" + sheetData +
      "</sheetData>" + autoFilter + merges + '<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>' +
      "</worksheet>";
  }

  function excelStylesXml() {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<numFmts count="1"><numFmt numFmtId="164" formatCode="0.##"/></numFmts>' +
      '<fonts count="5">' +
      '<font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/></font>' +
      '<font><b/><sz val="17"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>' +
      '<font><i/><sz val="10"/><color rgb="FF58665E"/><name val="Calibri"/><family val="2"/></font>' +
      '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>' +
      '<font><b/><sz val="11"/><color rgb="FF214D36"/><name val="Calibri"/><family val="2"/></font>' +
      "</fonts>" +
      '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FF17613D"/><bgColor indexed="64"/></patternFill></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFEAF5EE"/><bgColor indexed="64"/></patternFill></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFF4F7F4"/><bgColor indexed="64"/></patternFill></fill></fills>' +
      '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
      '<border><left style="thin"><color rgb="FFDCE5DE"/></left><right style="thin"><color rgb="FFDCE5DE"/></right>' +
      '<top style="thin"><color rgb="FFDCE5DE"/></top><bottom style="thin"><color rgb="FFDCE5DE"/></bottom><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="14">' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"><alignment vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="2" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"><alignment vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf>' +
      '<xf numFmtId="164" fontId="4" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="4" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"><alignment vertical="center"/></xf>' +
      '<xf numFmtId="164" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf>' +
      "</cellXfs><cellStyles count=\"1\"><cellStyle name=\"Normal\" xfId=\"0\" builtinId=\"0\"/></cellStyles></styleSheet>";
  }

  function excelSheetName(value, usedNames) {
    var base = String(value || "Competitor").replace(/[\\/*?:\[\]]/g, " ").replace(/^'+|'+$/g, "").trim();
    if (!base) base = "Competitor";
    base = base.slice(0, 31);
    var candidate = base;
    var suffix = 2;
    while (usedNames.some(function (name) { return name.toLowerCase() === candidate.toLowerCase(); })) {
      var ending = " (" + suffix + ")";
      candidate = base.slice(0, 31 - ending.length) + ending;
      suffix += 1;
    }
    usedNames.push(candidate);
    return candidate;
  }

  function excelWorkbookBlob() {
    var activeEntry = findLibraryEntry(activeLibraryId);
    var workbookTitle = activeEntry ? activeEntry.title : state.eventName || "Trucking Rodeo";
    var competitors = sortedCompetitors();
    var summaryHeaders = ["Rank", state.competitorLabel].concat(
      state.fields.map(function (field) { return field.name; }),
      state.categories.map(function (category) { return category.name; }),
      ["Overall score"]
    );
    var summaryRows = [
      { cells: [{ value: workbookTitle, style: 1 }], height: 30 },
      { cells: [{ value: "Trucking Rodeo Scorecard | " + (state.scoreEntryMode === "checkoffs" ? "Section check-offs" : "Points by part") + " | " + (state.scoringMode === "penalties" ? "Lowest score wins" : "Highest score wins"), style: 2 }], height: 21 },
      { cells: [] },
      { cells: summaryHeaders.map(function (header) { return { value: header, style: 3 }; }), height: 24 }
    ];
    competitors.forEach(function (competitor, index) {
      var stripeStyle = index % 2 ? 5 : 4;
      var cells = [
        { value: index + 1, style: stripeStyle },
        { value: competitor.name || "Unnamed competitor", style: stripeStyle }
      ];
      state.fields.forEach(function (field) {
        cells.push({ value: competitor.fields && competitor.fields[field.id] || "", style: stripeStyle });
      });
      state.categories.forEach(function (category) {
        cells.push({ value: sectionScore(competitor, category), style: index % 2 ? 5 : 4 });
      });
      cells.push({ value: scoreOf(competitor), style: 7 });
      summaryRows.push({ cells: cells, height: 22 });
    });
    var lastSummaryColumn = excelColumn(summaryHeaders.length);
    var lastSummaryRow = summaryRows.length;
    var sheets = [{
      name: "Summary",
      xml: excelWorksheet({
        rows: summaryRows,
        columnWidths: [8, 25].concat(state.fields.map(function () { return 18; }), state.categories.map(function () { return 16; }), [17]),
        merges: ["A1:" + lastSummaryColumn + "1", "A2:" + lastSummaryColumn + "2"],
        autoFilter: "A4:" + lastSummaryColumn + lastSummaryRow,
        freezeRows: 4
      })
    }];
    var usedNames = ["Summary"];
    competitors.forEach(function (competitor, index) {
      var sheetName = excelSheetName(competitor.name || ("Competitor " + (index + 1)), usedNames);
      var rows = [
        { cells: [{ value: workbookTitle + " | " + (competitor.name || "Unnamed competitor"), style: 1 }], height: 30 },
        { cells: [{ value: "Rank #" + (index + 1) + " | Overall score: " + formatScore(scoreOf(competitor)), style: 2 }], height: 21 },
        { cells: [] }
      ];
      var profile = [
        { value: state.competitorLabel, style: 8 },
        { value: competitor.name || "Unnamed competitor", style: 9 },
        { value: "Overall score", style: 8 },
        { value: scoreOf(competitor), style: 7 }
      ];
      rows.push({ cells: profile, height: 22 });
      for (var fieldIndex = 0; fieldIndex < state.fields.length; fieldIndex += 2) {
        var firstField = state.fields[fieldIndex];
        var secondField = state.fields[fieldIndex + 1];
        rows.push({
          cells: [
            { value: firstField.name, style: 8 },
            { value: competitor.fields && competitor.fields[firstField.id] || "", style: 9 },
            { value: secondField ? secondField.name : "", style: 8 },
            { value: secondField && competitor.fields ? competitor.fields[secondField.id] || "" : "", style: 9 }
          ],
          height: 22
        });
      }
      rows.push({ cells: [] });
      var merges = ["A1:D1", "A2:D2"];
      state.categories.forEach(function (category) {
        var sectionTotal = sectionScore(competitor, category);
        var sectionRow = rows.length + 1;
        rows.push({
          cells: [
            { value: category.name, style: 6 },
            { value: "", style: 6 },
            { value: "Section subtotal", style: 8 },
            { value: sectionTotal, style: 7 }
          ],
          height: 24
        });
        merges.push("A" + sectionRow + ":B" + sectionRow);
        var hasChecklist = checklistItemsFor(category).length > 0;
        var headers = state.scoreEntryMode === "checkoffs"
          ? hasChecklist ? ["Checklist item", "Passed", "Points each", "Points earned"] : ["Scoring rule", "Passed", "Preset points", "Points earned"]
          : ["Score part", "Score", "Maximum", ""];
        rows.push({ cells: headers.map(function (header) { return { value: header, style: 3 }; }), height: 23 });
        if (state.scoreEntryMode === "checkoffs" && hasChecklist) {
          var checklistValues = competitor.checklistChecks && competitor.checklistChecks[category.id];
          var exportItems = category.checklistGroups.reduce(function (list, group) {
            return list.concat((group.items || []).map(function (item) { return { item: item, group: group }; }));
          }, []);
          exportItems.forEach(function (exportItem, itemIndex) {
            var item = exportItem.item;
            var ownPoints = hasOwnPoints(item);
            var passed = Boolean(checklistValues && checklistValues[item.id]);
            var stripe = itemIndex % 2 ? 5 : 4;
            rows.push({
              cells: [
                { value: (ownPoints ? exportItem.group.name + " - " : "") + item.name, style: stripe },
                { value: ownPoints ? (passed ? "Checked" : "") : passed ? "Passed" : "Missed", style: ownPoints ? stripe : passed ? 10 : 11 },
                { value: itemPoints(category, item), style: 12 },
                { value: passed ? itemPoints(category, item) : 0, style: itemIndex % 2 ? 13 : 12 }
              ],
              height: 21
            });
          });
        } else if (state.scoreEntryMode === "checkoffs") {
          var passedWithoutErrors = Boolean(competitor.checks && competitor.checks[category.id]);
          rows.push({
            cells: [
              { value: "No scoring errors", style: 4 },
              { value: passedWithoutErrors ? "Passed" : "Missed", style: passedWithoutErrors ? 10 : 11 },
              { value: checkoffPoints(category), style: 12 },
              { value: passedWithoutErrors ? checkoffPoints(category) : 0, style: 12 }
            ],
            height: 21
          });
        } else {
          partsFor(category).forEach(function (part, partIndex) {
            var rawScore = competitor.scores && competitor.scores[part.id];
            rows.push({
              cells: [
                { value: part.name, style: partIndex % 2 ? 5 : 4 },
                { value: rawScore == null || rawScore === "" ? "" : Number(rawScore), style: partIndex % 2 ? 13 : 12 },
                { value: Number(part.max) || 0, style: 12 },
                { value: "", style: partIndex % 2 ? 5 : 4 }
              ],
              height: 21
            });
          });
        }
        rows.push({ cells: [] });
      });
      var overallRow = rows.length + 1;
      rows.push({
        cells: [
          { value: "Overall score" + (state.startingScore ? " (starts at " + state.startingScore + ")" : ""), style: 6 },
          { value: "", style: 6 },
          { value: "", style: 6 },
          { value: scoreOf(competitor), style: 7 }
        ],
        height: 26
      });
      merges.push("A" + overallRow + ":C" + overallRow);
      sheets.push({
        name: sheetName,
        xml: excelWorksheet({
          rows: rows,
          columnWidths: [42, 17, 18, 18],
          merges: merges,
          freezeRows: 4
        })
      });
    });
    var relationships = sheets.map(function (sheet, index) {
      return '<Relationship Id="rId' + (index + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (index + 1) + '.xml"/>';
    }).join("");
    relationships += '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';
    var workbookSheets = sheets.map(function (sheet, index) {
      return '<sheet name="' + excelXml(sheet.name) + '" sheetId="' + (index + 1) + '" r:id="rId' + (index + 1) + '"/>';
    }).join("");
    var contentTypes = sheets.map(function (sheet, index) {
      return '<Override PartName="/xl/worksheets/sheet' + (index + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    }).join("");
    var files = [
      { name: "[Content_Types].xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + contentTypes + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>' },
      { name: "_rels/.rels", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: "docProps/core.xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + excelXml(workbookTitle) + '</dc:title><dc:creator>Rodeo Scorecard</dc:creator></cp:coreProperties>' },
      { name: "xl/workbook.xml", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' + workbookSheets + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>' },
      { name: "xl/_rels/workbook.xml.rels", content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + relationships + "</Relationships>" },
      { name: "xl/styles.xml", content: excelStylesXml() }
    ];
    sheets.forEach(function (sheet, index) {
      files.push({ name: "xl/worksheets/sheet" + (index + 1) + ".xml", content: sheet.xml });
    });
    return excelZipBlob(files);
  }

  function excelZipBlob(files) {
    var encoder = new TextEncoder();
    var crcTable = new Uint32Array(256);
    for (var tableIndex = 0; tableIndex < 256; tableIndex += 1) {
      var tableValue = tableIndex;
      for (var bitIndex = 0; bitIndex < 8; bitIndex += 1) {
        tableValue = tableValue & 1 ? 0xedb88320 ^ (tableValue >>> 1) : tableValue >>> 1;
      }
      crcTable[tableIndex] = tableValue >>> 0;
    }
    function checksum(bytes) {
      var crc = 0xffffffff;
      for (var byteIndex = 0; byteIndex < bytes.length; byteIndex += 1) {
        crc = crcTable[(crc ^ bytes[byteIndex]) & 0xff] ^ (crc >>> 8);
      }
      return (crc ^ 0xffffffff) >>> 0;
    }
    function combine(chunks) {
      var size = chunks.reduce(function (total, chunk) { return total + chunk.length; }, 0);
      var combined = new Uint8Array(size);
      var offset = 0;
      chunks.forEach(function (chunk) {
        combined.set(chunk, offset);
        offset += chunk.length;
      });
      return combined;
    }
    var localChunks = [];
    var centralChunks = [];
    var localOffset = 0;
    files.forEach(function (file) {
      var name = encoder.encode(file.name);
      var data = encoder.encode(file.content);
      var crc = checksum(data);
      var localHeader = new Uint8Array(30 + name.length);
      var localView = new DataView(localHeader.buffer);
      localView.setUint32(0, 0x04034b50, true);
      localView.setUint16(4, 20, true);
      localView.setUint16(6, 0x0800, true);
      localView.setUint16(8, 0, true);
      localView.setUint16(10, 0, true);
      localView.setUint16(12, 0x0021, true);
      localView.setUint32(14, crc, true);
      localView.setUint32(18, data.length, true);
      localView.setUint32(22, data.length, true);
      localView.setUint16(26, name.length, true);
      localView.setUint16(28, 0, true);
      localHeader.set(name, 30);
      localChunks.push(localHeader, data);
      var centralHeader = new Uint8Array(46 + name.length);
      var centralView = new DataView(centralHeader.buffer);
      centralView.setUint32(0, 0x02014b50, true);
      centralView.setUint16(4, 20, true);
      centralView.setUint16(6, 20, true);
      centralView.setUint16(8, 0x0800, true);
      centralView.setUint16(10, 0, true);
      centralView.setUint16(12, 0, true);
      centralView.setUint16(14, 0x0021, true);
      centralView.setUint32(16, crc, true);
      centralView.setUint32(20, data.length, true);
      centralView.setUint32(24, data.length, true);
      centralView.setUint16(28, name.length, true);
      centralView.setUint16(30, 0, true);
      centralView.setUint16(32, 0, true);
      centralView.setUint16(34, 0, true);
      centralView.setUint16(36, 0, true);
      centralView.setUint32(38, 0, true);
      centralView.setUint32(42, localOffset, true);
      centralHeader.set(name, 46);
      centralChunks.push(centralHeader);
      localOffset += localHeader.length + data.length;
    });
    var centralDirectory = combine(centralChunks);
    var endRecord = new Uint8Array(22);
    var endView = new DataView(endRecord.buffer);
    endView.setUint32(0, 0x06054b50, true);
    endView.setUint16(4, 0, true);
    endView.setUint16(6, 0, true);
    endView.setUint16(8, files.length, true);
    endView.setUint16(10, files.length, true);
    endView.setUint32(12, centralDirectory.length, true);
    endView.setUint32(16, localOffset, true);
    endView.setUint16(20, 0, true);
    return new Blob(localChunks.concat([centralDirectory, endRecord]), {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
  }

  function csvCell(value) {
    var text = String(value == null ? "" : value);
    return '"' + text.replace(/"/g, '""') + '"';
  }

  document.getElementById("export-button").addEventListener("click", function () {
    var headers = ["Rank", state.competitorLabel].concat(state.fields.map(function (field) { return field.name; }));
    state.categories.forEach(function (category) {
      if (state.scoreEntryMode === "checkoffs" && checklistItemsFor(category).length) {
        category.checklistGroups.forEach(function (group) {
          (group.items || []).forEach(function (item) { headers.push(checklistColumnName(category, group, item)); });
        });
      } else if (state.scoreEntryMode === "checkoffs") headers.push(category.name + " - No scoring errors");
      else partsFor(category).forEach(function (part) { headers.push(category.name + " - " + part.name); });
      headers.push(category.name + " total");
    });
    headers.push("Overall total");
    var rows = [headers].concat(sortedCompetitors().map(function (competitor, index) {
      var row = [index + 1, competitor.name].concat(state.fields.map(function (field) { return competitor.fields[field.id] || ""; }));
      state.categories.forEach(function (category) {
        if (state.scoreEntryMode === "checkoffs" && checklistItemsFor(category).length) {
          var checklistValues = competitor.checklistChecks && competitor.checklistChecks[category.id];
          checklistItemsFor(category).forEach(function (item) { row.push(checklistValues && checklistValues[item.id] ? "Yes" : "No"); });
        } else if (state.scoreEntryMode === "checkoffs") row.push(competitor.checks && competitor.checks[category.id] ? "Yes" : "No");
        else partsFor(category).forEach(function (part) {
          row.push(competitor.scores[part.id] == null ? "" : competitor.scores[part.id]);
        });
        row.push(formatScore(sectionScore(competitor, category)));
      });
      row.push(formatScore(scoreOf(competitor)));
      return row;
    }));
    var csv = rows.map(function (row) { return row.map(csvCell).join(","); }).join("\r\n");
    var blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = (state.eventName || "trucking-rodeo").trim().replace(/[\\/:*?"<>|]+/g, "-") + "-scores.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  });

  document.getElementById("export-excel-button").addEventListener("click", function () {
    try {
      var blob = excelWorkbookBlob();
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      var activeEntry = findLibraryEntry(activeLibraryId);
      var fileTitle = activeEntry ? activeEntry.title : state.eventName || "trucking-rodeo";
      var fileBase = String(fileTitle).trim().replace(/[\\/:*?"<>|]+/g, "-");
      link.href = url;
      link.download = (fileBase || "trucking-rodeo") + "-scores.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (error) {
      console.error("Could not create Excel export.", error);
      window.alert("Excel export failed: " + (error && error.message ? error.message : "unknown error"));
    }
  });

  render();
  if (libraryNeedsMigration) {
    if (writeLibrary()) libraryNeedsMigration = false;
  }
  if (stateNeedsMigration) persist();
  if (isPhoneApp) startPhoneApp();
  else {
    restoreScorecardFolder();
    if (usesAppServer) watchServerForScores();
  }
})();
