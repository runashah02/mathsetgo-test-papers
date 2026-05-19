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
 *   answerKey   — letter of correct option: "A", "B", "C", "D", or "E"
 *   solutions   — array of HTML solution strings (up to 3 used for answerExplanation)
 */

"use strict";

const fs = require("fs");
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
const docsPath = path.join(folderPath, "docs");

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

function replacePiSymbol(text) {
  if (!text) return "";
  return text.replace(/\\pi/g, "π");
}

function convertFractionsToMathML(text) {
  if (!text) return "";
  return text.replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, (match, num, den) => {
    const alttext = `${num.trim()}/${den.trim()}`;
    const numTag = /^\d+$/.test(num.trim()) ? `<mn>${num.trim()}</mn>` : `<mi>${num.trim()}</mi>`;
    const denTag = /^\d+$/.test(den.trim()) ? `<mn>${den.trim()}</mn>` : `<mi>${den.trim()}</mi>`;
    return `<math xmlns="http://www.w3.org/1998/Math/MathML" alttext="${alttext}"><mstyle displaystyle="true"><mfrac>${numTag}${denTag}</mfrac></mstyle></math>`;
  });
}

function stripEmbeddedOptions(html) {
  if (!html) return "";
  return html
    .replace(/<p>\s*(<br\s*\/?>\s*)?<img[^>]+alt="[^"]*\\text(?:bf)?\{\(A\)[^}]*\}[^"]*"[^>]*\/?>\s*(<br\s*\/?>\s*)?<\/p>/gi, "")
    .replace(/<p>\s*<br\s*\/?>\s*<\/p>/gi, "")
    .trim();
}

/**
 * Map an answerKey letter ("A"–"E") to a 0-based option index.
 * Falls back to 0 if the letter is missing or unrecognised.
 */
function answerKeyToIndex(answerKey) {
  const idx = "ABCDE".indexOf((answerKey || "").toUpperCase().trim());
  return idx >= 0 ? idx : 0;
}

/**
 * Strip leading option-label prefixes such as "A)", "(A)", "A.", "A) ", etc.
 * from a raw option string so the displayed text is clean.
 */
function stripOptionPrefix(text) {
  return (text || "").replace(/^\s*[\(\[]?[A-Ea-e][\)\]\.]\ */g, "").trim();
}

/**
 * Clean solution HTML: remove inline JS comment markers (//) that sometimes
 * appear in scraped content, and collapse excess whitespace.
 */
function cleanSolutionHtml(html) {
  if (!html) return "";
  return html
    .replace(/\/\//g, "")
    .replace(/\s{3,}/g, "  ")
    .replace(/<h2([^>]*)>(.*?)<\/h2>/gi, "<p class='solution-number'>$2</p>")
    .trim();
}

/**
 * Rewrite all <img src="..."> paths in an HTML string to
 * /assets/700-AMC/{year}/{image-filename}, keeping the image filename unchanged.
 */
function rewriteImgSrcs(html, year) {
  if (!html) return "";
  return html.replace(
    /(<img[^>]+src=")([^"]+)"/gi,
    (match, prefix, srcVal) => {
      const imgName = path.basename(srcVal);
      return `${prefix}/assets/700-AMC/${year}/${imgName}"`;
    }
  );
}

function wrapParagraphsWithAudioSpan(html) {
  if (!html) return "";
  return html.replace(/<p>([\s\S]*?)<\/p>/gi, (match, inner) => {
    const trimmed = inner.trim();
    if (/^<img[^>]*\/?>$/.test(trimmed)) return match;
    return `<p><span class='audio-enabled'>${inner}</span></p>`;
  });
}

/**
 * Combine up to 3 solution HTML strings into a single answerExplanation.
 * Wraps each solution in a <div> so they are clearly separated.
 * If no solutions are available, returns the fallback string.
 */
function buildAnswerExplanation(solutions, year) {
  if (!Array.isArray(solutions) || solutions.length === 0) {
    return "This is the correct option";
  }
  return solutions
    .slice(0, 3)
    .map((s) => `<div class='solution-block'>${replacePiSymbol(wrapParagraphsWithAudioSpan(rewriteImgSrcs(cleanSolutionHtml(s), year)))}</div>`)
    // .map((s) => `<div class='solution-block'>${wrapParagraphsWithAudioSpan(rewriteImgSrcs(cleanSolutionHtml(s), year))}</div>`)
    // .map((s) => `<div class='solution-block'>${rewriteImgSrcs(cleanSolutionHtml(s), year)}</div>`)
    .join("");
}

/**
 * Build the parts array for a MULTIPLE_CHOICE question.
 *
 * Part 0 — question stem (content, autoContent: false)
 * Part 1 — answer options (autoContent: false, answerKeys with content per option)
 *
 * correctIndex is derived from the scraped answerKey field (A=0, B=1, …, E=4).
 */
function buildMultipleChoiceParts(scrapedQ, year) {
  // const questionContent = rewriteImgSrcs(scrapedQ.question || "", year);
  // const questionContent = rewriteImgSrcs(stripEmbeddedOptions(scrapedQ.question || ""), year);
  const questionContent = replacePiSymbol(wrapParagraphsWithAudioSpan(rewriteImgSrcs(stripEmbeddedOptions(scrapedQ.question || ""), year)));
  const options = scrapedQ.options || [];
  const correctIndex = answerKeyToIndex(scrapedQ.answerKey);

  const optionAnswerKeys = options.map((optText, idx) => ({
    answerCodes: [randomCode()],
    // content: `<span class='audio-enabled'>${rewriteImgSrcs(stripOptionPrefix(optText), year)}</span>`,
    // content: `<span class='audio-enabled'>${convertFractionsToMathML(rewriteImgSrcs(stripOptionPrefix(optText), year))}</span>`,
    content: `<span class='audio-enabled'>${replacePiSymbol(convertFractionsToMathML(rewriteImgSrcs(stripOptionPrefix(optText), year)))}</span>`,
    allowedAnswers: [[[idx === correctIndex ? 1 : 0]]],
    caseSensitive: false,
    ignoreSpaces: false,
    ignoreHyphens: false,
    ignoreCommas: false,
  }));

  const parts = [
    {
      autoContent: false,
      content: `${questionContent}`,
      maxPossibleRepeats: 1,
      requiredRepeats: 1,
      displayRepeatCount: 0,
      hideOptionInExplanation: false,
      answerKeys: [],
    },
    {
      autoContent: true,
      content: "",
      maxPossibleRepeats: 1,
      requiredRepeats: 1,
      displayRepeatCount: 0,
      hideOptionInExplanation: false,
      answerKeys: optionAnswerKeys,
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
function buildFillInBlanksParts(scrapedQ, year) {
  // const questionContent = rewriteImgSrcs(scrapedQ.question || "", year);
  const questionContent = replacePiSymbol(wrapParagraphsWithAudioSpan(rewriteImgSrcs(stripEmbeddedOptions(scrapedQ.question || ""), year)));

  const parts = [
    {
      autoContent: false,
      content: `${questionContent}`,
      maxPossibleRepeats: 1,
      requiredRepeats: 1,
      displayRepeatCount: 0,
      hideOptionInExplanation: false,
      answerKeys: [],
    },
    {
      autoContent: true,
      content: "",
      maxPossibleRepeats: 1,
      requiredRepeats: 1,
      displayRepeatCount: 0,
      hideOptionInExplanation: false,
      answerKeys: [
        {
          answerCodes: [randomCode()],
          allowedAnswers: [[["TODO"]]],
          caseSensitive: false,
          ignoreSpaces: false,
          ignoreHyphens: false,
          ignoreCommas: false,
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
 * @param {number} year       — paper year extracted from the filename
 * @returns {Object} platform question object
 */
function convertQuestion(scrapedQ, index, sourceTag, year) {
  const hasOptions =
    Array.isArray(scrapedQ.options) && scrapedQ.options.length > 0;

  const questionType = hasOptions ? "MULTIPLE_CHOICE" : "FILL_IN_THE_BLANKS";

  const parts = hasOptions
    ? buildMultipleChoiceParts(scrapedQ, year)
    : buildFillInBlanksParts(scrapedQ, year);

  const answerExplanation = buildAnswerExplanation(scrapedQ.solutions, year);

  // exerciseDesc: plain-text summary of the question stem (first 120 chars)
  const plainStem = stripHtml(scrapedQ.question);
  const exerciseDesc = plainStem.length > 0
    ? plainStem.slice(0, 120)
    : `Question ${scrapedQ.questionNo || index + 1}`;

  return {
    questionNo: index,
    moduleId: 4,
    sourceDetail: `${sourceTag}`,
    exerciseDesc: exerciseDesc,
    rangeDesc: sourceTag,
    explanation: "STATIC",
    answerExplanation: answerExplanation,
    highestNumberHandled: 0,
    focusFirstInput: true,
    variation: 1,
    twistiness: 0,
    questionType: questionType,
    skillCategoryCode: "TODO",
    isQuestionCopyrighted: true,
    questionStatus: "PENDING_REVIEW",
    parts: parts,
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

/**
 * Parse metadata from the filename.
 * Expected convention: <paperTitle>-<contestCode>-<paperYear>
 * e.g. "amc-amc-8-2026" → { paperTitle:"AMC", contestCode:"AMC-8", paperYear:2026 }
 * Falls back gracefully when the filename does not match the convention.
 */
function parseFilename(baseName) {
  const yearMatch = baseName.match(/(\d{4})/);
  const paperYear = yearMatch ? parseInt(yearMatch[1], 10) : 0;

  const beforeYear = yearMatch
    ? baseName.slice(0, yearMatch.index).replace(/[-_]+$/, "")
    : baseName;

  const parts = beforeYear.split(/[-_]+/).filter(Boolean);

  const paperTitle = parts.length > 0 ? parts[0].toUpperCase() : baseName.toUpperCase();
  const contestCode = parts.length > 0 ? parts.map((p) => p.toUpperCase()).join("-") : baseName.toUpperCase();

  return { paperTitle, contestCode, paperYear };
}

jsonFiles.forEach((jsonFile) => {
  const inputPath = path.join(docsPath, jsonFile);
  const baseName = path.basename(jsonFile, ".json");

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

  const { paperTitle, contestCode, paperYear } = parseFilename(baseName);

  const questionObjects = scrapedData.map((q, idx) =>
    convertQuestion(q, idx, sourceTag, paperYear)
  );

  const output = {
    paperTitle: paperTitle,
    contestCode: contestCode,
    paperYear: paperYear,
    actualPaper: true,
    paperByConductingBody: true,
    questions: questionObjects,
  };

  const outputPath = path.join(folderPath, 'json-data', `${baseName}.json`);
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), "utf8");

  console.log(
    `✓ ${jsonFile} → ${path.basename(outputPath)}  (${questionObjects.length} questions)`
  );
});

console.log("\nDone. Review all TODO fields before importing.");