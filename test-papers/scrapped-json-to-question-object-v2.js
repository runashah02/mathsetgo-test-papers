/**
 * scrapped-json-to-question-object.js
 *
 * Converts scraped question JSON files (from external sources like AoPS) into
 * the platform's question-object format. Reads all .json files inside the
 * `docs/` sub-folder of the given folder, and writes one output JSON file per
 * input file into the same folder.
 *
 * Usage:
 *   node scrapped-json-to-question-object <folderName>
 *
 * Example:
 *   node scrapped-json-to-question-object amc8-2026
 *
 * The script expects:
 *   <folderName>/docs/*.json   — scraped question files
 *
 * It produces:
 *   <folderName>/<inputFileName>-questions.json   — platform question objects
 *
 * Each scraped question object is expected to have:
 *   questionNo  — 1-based question number from the source
 *   question    — HTML string of the question stem (may be empty)
 *   options     — array of option strings (may be empty)
 *   solutions   — array of HTML solution strings (all concatenated into answerExplanation)
 */

"use strict";

const fs   = require("fs");
const path = require("path");

// ---------------------------------------------------------------------------
// CLI argument
// ---------------------------------------------------------------------------

const folderName = process.argv[2];
if (!folderName) {
  console.error("Usage: node scrapped-json-to-question-object <folderName>");
  process.exit(1);
}

const folderPath = path.resolve(folderName);
const docsPath   = path.join(folderPath, "docs");

if (!fs.existsSync(folderPath)) {
  console.error(`Folder does not exist: ${folderPath}`);
  process.exit(1);
}

if (!fs.existsSync(docsPath)) {
  console.error(`docs/ sub-folder does not exist inside: ${folderPath}`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Generate a random 4-character alphanumeric answer code.
 * Collision probability across a small question set is negligible.
 */
function randomCode() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Strip HTML tags and return plain text (very lightweight — no DOM parser).
 * Used only for generating readable rangeDesc / exerciseDesc summaries.
 */
function stripHtml(html) {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

/**
 * Combine all solution HTML strings into a single answerExplanation string.
 * Wraps each solution in a <div> so they are clearly separated.
 */
function buildAnswerExplanation(solutions) {
  if (!Array.isArray(solutions) || solutions.length === 0) {
    return "<p>See solution.</p>";
  }
  return solutions
    .map((s) => `<div class='solution-block'>${s}</div>`)
    .join("");
}

/**
 * Build the parts array for a MULTIPLE_CHOICE question.
 *
 * Part 0 — question stem (content, autoContent: false)
 * Part 1 — answer options (autoContent: false, answerKeys with content per option)
 */
function buildMultipleChoiceParts(scrapedQ) {
  const questionContent = scrapedQ.question || "";
  const options         = scrapedQ.options || [];

  // Determine which option is correct.
  // Scraped data from AoPS does not reliably encode the correct answer, so we
  // cannot auto-detect it. We leave allowedAnswers as [[[1]]] (second option)
  // as a placeholder — the user must review and correct this.
  // We mark the correct option index as 0 (first) since that is the safest
  // neutral placeholder; the reviewer will fix it.
  const correctIndex = 0;

  const optionAnswerKeys = options.map((optText, idx) => ({
    answerCodes     : [randomCode()],
    content         : `<span class='audio-enabled'>${optText}</span>`,
    allowedAnswers  : [[[idx === correctIndex ? 1 : 0]]],
    caseSensitive   : false,
    ignoreSpaces    : false,
    ignoreHyphens   : false,
    ignoreCommas    : false,
  }));

  const parts = [
    {
      autoContent         : false,
      content             : `<div class='audio-enabled'>${questionContent}</div>`,
      maxPossibleRepeats  : 1,
      requiredRepeats     : 1,
      displayRepeatCount  : 0,
      hideOptionInExplanation: false,
      answerKeys          : [],
    },
    {
      autoContent         : false,
      content             : "",
      maxPossibleRepeats  : 1,
      requiredRepeats     : 1,
      displayRepeatCount  : 0,
      hideOptionInExplanation: false,
      answerKeys          : optionAnswerKeys,
    },
  ];

  return parts;
}

/**
 * Build the parts array for a FILL_IN_THE_BLANKS question
 * (used when there are no discrete options).
 *
 * Part 0 — question stem (content, autoContent: false)
 * Part 1 — answer blank (autoContent: true — platform will render the blank)
 */
function buildFillInBlanksParts(scrapedQ) {
  const questionContent = scrapedQ.question || "";

  const parts = [
    {
      autoContent         : false,
      content             : `<div class='audio-enabled'>${questionContent}</div>`,
      maxPossibleRepeats  : 1,
      requiredRepeats     : 1,
      displayRepeatCount  : 0,
      hideOptionInExplanation: false,
      answerKeys          : [],
    },
    {
      autoContent         : true,
      content             : "",
      maxPossibleRepeats  : 1,
      requiredRepeats     : 1,
      displayRepeatCount  : 0,
      hideOptionInExplanation: false,
      answerKeys          : [
        {
          answerCodes   : [randomCode()],
          allowedAnswers: [[["TODO"]]],
          caseSensitive : false,
          ignoreSpaces  : false,
          ignoreHyphens : false,
          ignoreCommas  : false,
        },
      ],
    },
  ];

  return parts;
}

/**
 * Convert a single scraped question object into a platform question object.
 *
 * @param {Object} scrapedQ   — one element from the scraped JSON array
 * @param {number} index      — 0-based index in the output array (questionNo)
 * @param {string} sourceTag  — e.g. "AMC8-2026" derived from the filename
 * @returns {Object} platform question object
 */
function convertQuestion(scrapedQ, index, sourceTag) {
  const hasOptions =
    Array.isArray(scrapedQ.options) && scrapedQ.options.length > 0;

  const questionType = hasOptions ? "MULTIPLE_CHOICE" : "FILL_IN_THE_BLANKS";

  const parts = hasOptions
    ? buildMultipleChoiceParts(scrapedQ)
    : buildFillInBlanksParts(scrapedQ);

  const answerExplanation = buildAnswerExplanation(scrapedQ.solutions);

  // exerciseDesc: plain-text summary of the question stem (first 120 chars)
  const plainStem  = stripHtml(scrapedQ.question);
  const exerciseDesc = plainStem.length > 0
    ? plainStem.slice(0, 120)
    : `Question ${scrapedQ.questionNo || index + 1}`;

  return {
    questionNo          : index, // 0-based as required by platform
    moduleId            : 4,
    sourceDetail        : `${sourceTag}-Q${String(scrapedQ.questionNo || index + 1).padStart(2, "0")}`,
    exerciseDesc        : exerciseDesc,
    rangeDesc           : sourceTag,
    explanation         : "STATIC",
    answerExplanation   : answerExplanation,
    highestNumberHandled: 0,
    focusFirstInput     : true,
    variation           : 1,
    twistiness          : 0,
    questionType        : questionType,
    skillCategoryCode   : "TODO",
    isQuestionCopyrighted: true,
    questionStatus      : "PENDING_REVIEW",
    parts               : parts,
  };
}

// ---------------------------------------------------------------------------
// Main processing
// ---------------------------------------------------------------------------

const jsonFiles = fs
  .readdirSync(docsPath)
  .filter((f) => path.extname(f).toLowerCase() === ".json");

if (jsonFiles.length === 0) {
  console.error(`No .json files found in: ${docsPath}`);
  process.exit(1);
}

jsonFiles.forEach((jsonFile) => {
  const inputPath = path.join(docsPath, jsonFile);
  const baseName  = path.basename(jsonFile, ".json");

  // Derive a source tag from the filename, e.g. "amc8-2026-q1" → "AMC8-2026"
  const sourceTag = baseName
    .toUpperCase()
    .replace(/_/g, "-");

  let scrapedData;
  try {
    scrapedData = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  } catch (err) {
    console.error(`Failed to parse ${inputPath}: ${err.message}`);
    return;
  }

  if (!Array.isArray(scrapedData)) {
    console.error(`Expected an array in ${inputPath}, skipping.`);
    return;
  }

  const questionObjects = scrapedData.map((q, idx) =>
    convertQuestion(q, idx, sourceTag)
  );

  const outputPath = path.join(folderPath, `${baseName}-questions.json`);
  fs.writeFileSync(outputPath, JSON.stringify(questionObjects, null, 2), "utf8");

  console.log(
    `✓ ${jsonFile} → ${path.basename(outputPath)}  (${questionObjects.length} questions)`
  );
});

console.log("\nDone. Review all TODO fields and correct option answers before importing.");