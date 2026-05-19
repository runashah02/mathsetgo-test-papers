/**
 * PROCESS-TEST-PAPER.JS
 *
 * Processes a folder of Olympiad PDF files through Claude API.
 * Reads each PDF, sends it with a system prompt, and saves structured JSON output per PDF.
 *
 * Usage:
 *   node process-test-paper.js <test-folder> [extra-prompt-file]
 *
 * Example:
 *   node process-test-paper.js ./900-MOEMS
 *   node process-test-paper.js ./900-MOEMS ./my-extra-prompt.txt
 *
 * Expects inside <test-folder>:
 *   docs/             - Folder containing PDF files to process
 *
 * Requires at script root:
 *   ./general-prompt.txt  - Base system prompt (always used)
 *
 * Output:
 *   <test-folder>/json-data/{pdfname}.json - One JSON file per PDF
 */

const Anthropic = require("@anthropic-ai/sdk");
const fs = require("fs");
const path = require("path");

// ============================================================================
// LOG FILE SETUP
// ============================================================================

const logStartTimestamp = new Date().toISOString().replace(/[:.]/g, "-").substring(0, 19);
const logFolderArg = process.argv[2] ? path.basename(process.argv[2]) : "run";
const logDir = "./log";
fs.mkdirSync(logDir, { recursive: true });
const logFilePath = path.join(logDir, `${logFolderArg}-${logStartTimestamp}.log`);

// ============================================================================
// MAIN
// ============================================================================

async function main() {
    const startTime = Date.now();

    const { testFolder, extraPromptFile } = parseArguments();

    const config = getConfig();
    const anthropic = initializeAnthropicClient(config);

    // Derive paths from test folder
    const docsFolder = path.join(testFolder, "docs");
    const outputFolder = path.join(testFolder, "json-data");

    // Load general prompt from file
    const generalPromptFile = "./general-prompt.txt";
    if (!fs.existsSync(generalPromptFile)) {
        console.error(`❌ General prompt file not found: ${generalPromptFile}`);
        process.exit(1);
    }
    let fullSystemPrompt = fs.readFileSync(generalPromptFile, "utf8").trim();
    log(`✅ General prompt loaded: ${generalPromptFile}`);

    // Load reference files (appended to every prompt)
    const referenceContent = loadReferenceFiles();
    if (referenceContent) {
        fullSystemPrompt += "\n\n---\nREFERENCE FILE CONTENTS (for your use):\n\n" + referenceContent;
    }

    if (extraPromptFile) {
        if (!fs.existsSync(extraPromptFile)) {
            console.error(`❌ Extra prompt file not found: ${extraPromptFile}`);
            process.exit(1);
        }
        const extra = fs.readFileSync(extraPromptFile, "utf8").trim();
        fullSystemPrompt += "\n\n---\nADDITIONAL INSTRUCTIONS:\n\n" + extra;
        log(`✅ Extra prompt loaded: ${extraPromptFile}`);
    }

    // Get list of PDFs to process
    const pdfFiles = getPdfFiles(docsFolder);

    // Prepare output folder
    fs.mkdirSync(outputFolder, { recursive: true });

    // Separate already processed from pending
    const { pending, skipped } = categorizePdfs(pdfFiles, outputFolder);

    displaySummary({ testFolder, docsFolder, outputFolder, total: pdfFiles.length, skipped: skipped.length, toProcess: pending.length, config, extraPromptFile });

    if (pending.length === 0) {
        log("✅ All PDFs already processed. Nothing to do!");
        return;
    }

    const results = await processAllPdfs({ pdfs: pending, outputFolder, fullSystemPrompt, anthropic, config });

    displayFinalSummary(results, startTime, outputFolder);
}

// ============================================================================
// CORE PROCESSING
// ============================================================================

async function processAllPdfs({ pdfs, outputFolder, fullSystemPrompt, anthropic, config }) {
    let processedCount = 0;
    let failedCount = 0;
    let batchCount = 0;
    const total = pdfs.length;

    for (let i = 0; i < pdfs.length; i++) {
        const pdfPath = pdfs[i];
        const pdfName = path.basename(pdfPath);
        const outputName = path.basename(pdfPath, ".pdf") + ".json";
        const outputPath = path.join(outputFolder, outputName);
        const progressStr = `[${i + 1}/${total}]`;

        log("");
        log(`${progressStr} 🔄 PROCESSING: ${pdfName}`);

        try {
            // Read PDF as base64
            const pdfBase64 = fs.readFileSync(pdfPath).toString("base64");
            log(`${progressStr} PDF loaded (${(pdfBase64.length / 1024).toFixed(1)} KB base64)`, 1);

            // Call Claude API
            const rawResponse = await callClaudeAPI({
                anthropic,
                systemPrompt: fullSystemPrompt,
                pdfBase64,
                pdfName,
                config,
                progressStr,
            });

            // const rawPath = path.join(outputFolder, path.basename(pdfPath, ".pdf") + ".raw.txt");
            // fs.writeFileSync(rawPath, rawResponse, "utf8");
            // log(`${progressStr} Raw response saved: ${rawPath}`, 1);


            // Parse JSON response
            const parsedJson = parseClaudeResponse(rawResponse, progressStr);

            // Write output JSON
            fs.writeFileSync(outputPath, JSON.stringify(parsedJson, null, 2), "utf8");
            log(`${progressStr} ✅ Written: ${outputPath}`, 1);
            logJsonSummary(parsedJson, progressStr);

            processedCount++;
        } catch (error) {
            logError(`${progressStr} FAILED: ${pdfName}`, error);
            failedCount++;
        }

        // Rate limiting
        batchCount++;
        const remaining = total - processedCount - failedCount;

        if (remaining > 0) {
            if (batchCount >= config.batchSize) {
                log("");
                log(`⏸️  BATCH PAUSE — processed ${config.batchSize} PDFs`);
                log(`   Waiting ${config.delayBetweenBatches / 1000}s...`);
                await sleep(config.delayBetweenBatches);
                batchCount = 0;
            } else {
                await sleep(config.delayBetweenCalls);
            }
        }
    }

    return { processedCount, failedCount };
}

// ============================================================================
// CLAUDE API
// ============================================================================

async function callClaudeAPI({ anthropic, systemPrompt, pdfBase64, pdfName, config, progressStr }) {
    let lastError;

    for (let attempt = 1; attempt <= config.retryAttempts; attempt++) {
        log(`${progressStr} API attempt ${attempt}/${config.retryAttempts}...`, 2);

        try {
            const startTime = Date.now();

            // FIX 3: Log estimated payload size before each attempt
            const payloadEstimate = (systemPrompt.length + pdfBase64.length) / 1024;
            log(`${progressStr} Estimated payload: ${payloadEstimate.toFixed(0)} KB`, 2);

            const stream = await anthropic.messages.stream({
                model: config.model,
                max_tokens: config.maxTokens,
                system: [
                    {
                        type: "text",
                        text: systemPrompt,
                        cache_control: { type: "ephemeral" },
                    },
                ],
                messages: [
                    {
                        role: "user",
                        content: [
                            {
                                type: "document",
                                source: {
                                    type: "base64",
                                    media_type: "application/pdf",
                                    data: pdfBase64,
                                },
                            },
                            {
                                type: "text",
                                text: `The PDF above is the file: "${pdfName}"\n\nProcess it strictly according to the system prompt instructions. Return ONLY valid JSON — no markdown, no explanation, no extra text.`,
                            },
                        ],
                    },
                ],
            });

            const message = await stream.finalMessage();
            const duration = Date.now() - startTime;
            log(`${progressStr} ✅ API call successful (${duration}ms)`, 2);

            return message.content[0].text;
        } catch (error) {
            lastError = error;

            // FIX 2: Log request_id, status, and error body for debugging
            log(`${progressStr} request_id: ${error?.headers?.["request-id"] || error?.request_id || "N/A"}`, 2);
            log(`${progressStr} status: ${error?.status}`, 2);
            log(`${progressStr} error body: ${JSON.stringify(error?.error || error?.message)}`, 2);

            const waitTime = handleApiError(error, attempt, config, progressStr);
            if (waitTime === null) throw error;
            if (attempt < config.retryAttempts) await sleep(waitTime);
        }
    }

    throw new Error(`API failed after ${config.retryAttempts} attempts: ${lastError?.message}`);
}

function handleApiError(error, attempt, config, progressStr) {
    const isRateLimit = error.status === 429;
    const isOverloaded = error.status === 529 || error.message?.includes("overloaded");
    const isAuthError = error.status === 401 || error.status === 403;
    const isServerError = error.status >= 500;

    log(`${progressStr} ⚠️  Attempt ${attempt} failed: ${error.message}`, 2);

    if (isAuthError) {
        logError(`${progressStr} Auth error — check API key`, error, 2);
        return null;
    }

    const baseDelay = config.initialRetryDelay * Math.pow(2, attempt - 1);
    const waitTime = Math.min(baseDelay, config.maxRetryDelay);

    if (isRateLimit) {
        const retryAfter = error.headers?.["retry-after"];
        const actual = retryAfter ? parseInt(retryAfter, 10) * 1000 : waitTime;
        log(`${progressStr} 🚦 Rate limited! Waiting ${(actual / 1000).toFixed(0)}s...`, 2);
        return actual;
    }
    if (isOverloaded) {
        log(`${progressStr} 🔥 Overloaded! Waiting ${(waitTime / 1000).toFixed(0)}s...`, 2);
        return waitTime;
    }
    if (isServerError) {
        // FIX 1: Use full waitTime instead of waitTime / 2 for server errors
        log(`${progressStr} 🖥️  Server error! Waiting ${(waitTime / 1000).toFixed(0)}s...`, 2);
        return waitTime;
    }

    return waitTime / 2;
}

function parseClaudeResponse(response, progressStr) {
    try {
        let clean = response.trim();
        if (clean.startsWith("```json")) clean = clean.slice(7);
        if (clean.startsWith("```")) clean = clean.slice(3);
        if (clean.endsWith("```")) clean = clean.slice(0, -3);
        return JSON.parse(clean.trim());
    } catch {
        log(`${progressStr} ⚠️  Direct parse failed, trying brace extraction...`, 2);

        const start = response.indexOf("{");
        if (start === -1) throw new Error("No JSON object found in response");

        let depth = 0;
        for (let i = start; i < response.length; i++) {
            if (response[i] === "{") depth++;
            else if (response[i] === "}") {
                depth--;
                if (depth === 0) {
                    return JSON.parse(response.slice(start, i + 1));
                }
            }
        }

        throw new Error("Could not extract valid JSON from response");
    }
}

// ============================================================================
// FILE UTILITIES
// ============================================================================

function loadReferenceFiles() {
    const XLSX = require("xlsx");
    const refDir = "./required-data";
    const sampleDir = "./sample-test-papers";
    let combined = "";

    const textExtensions = [".js", ".json", ".txt", ".md"];
    if (fs.existsSync(refDir)) {
        // const files = fs.readdirSync(refDir).filter((f) => [...textExtensions, ".xlsx"].includes(path.extname(f).toLowerCase()));
        const files = fs.readdirSync(refDir).filter((f) => textExtensions.includes(path.extname(f).toLowerCase()));
        for (const file of files) {
            const filePath = path.join(refDir, file);
            const ext = path.extname(file).toLowerCase();
            try {
                // if (ext === ".xlsx") {
                //     const wb = XLSX.readFile(filePath);
                //     let xlsxText = "";
                //     for (const sheetName of wb.SheetNames) {
                //         const csv = XLSX.utils.sheet_to_csv(wb.Sheets[sheetName]);
                //         xlsxText += `\n--- Sheet: ${sheetName} ---\n${csv}`;
                //     }
                //     combined += `\n\n=== ${filePath} ===\n${xlsxText}`;
                // } else {
                    const content = fs.readFileSync(filePath, "utf8");
                    combined += `\n\n=== ${filePath} ===\n${content}`;
                // }
                log(`  📄 Loaded reference: ${filePath}`);
            } catch {
                log(`  ⚠️  Could not read: ${filePath}`);
            }
        }
    } else {
        log(`⚠️  ./required-data/ not found — skipping reference files`);
    }

    if (fs.existsSync(sampleDir)) {
        const sampleFiles = fs.readdirSync(sampleDir).filter((f) => f.endsWith(".json"));
        for (const file of sampleFiles) {
            const filePath = path.join(sampleDir, file);
            try {
                const content = fs.readFileSync(filePath, "utf8");
                combined += `\n\n=== SAMPLE: ${filePath} ===\n${content}`;
                log(`  📄 Loaded sample: ${filePath}`);
            } catch {
                log(`  ⚠️  Could not read sample: ${filePath}`);
            }
        }
    } else {
        log(`⚠️  ./sample-test-papers/ not found — skipping samples`);
    }

    return combined;
}

function getPdfFiles(docsFolder) {
    if (!fs.existsSync(docsFolder)) {
        console.error(`❌ Docs folder not found: ${docsFolder}`);
        process.exit(1);
    }
    const files = fs.readdirSync(docsFolder)
        .filter((f) => f.toLowerCase().endsWith(".pdf"))
        .map((f) => path.join(docsFolder, f))
        .sort();

    if (files.length === 0) {
        console.error(`❌ No PDF files found in: ${docsFolder}`);
        process.exit(1);
    }

    log(`📂 Found ${files.length} PDF(s) in ${docsFolder}`);
    return files;
}

function categorizePdfs(pdfFiles, outputFolder) {
    const pending = [];
    const skipped = [];

    for (const pdfPath of pdfFiles) {
        const outputName = path.basename(pdfPath, ".pdf") + ".json";
        const outputPath = path.join(outputFolder, outputName);
        if (fs.existsSync(outputPath)) {
            log(`  ⏭️  Already processed (skipping): ${path.basename(pdfPath)}`);
            skipped.push(pdfPath);
        } else {
            pending.push(pdfPath);
        }
    }

    return { pending, skipped };
}

// ============================================================================
// CONFIG & INIT
// ============================================================================

function parseArguments() {
    const args = process.argv.slice(2);
    if (args.length < 1) {
        console.log("\nUsage:");
        console.log("  node process-test-paper.js <test-folder> [extra-prompt-file]");
        console.log("\nExample:");
        console.log("  node process-test-paper.js ./900-MOEMS");
        console.log("  node process-test-paper.js ./900-MOEMS ./my-extra-prompt.txt");
        console.log("\nExpected structure inside <test-folder>:");
        console.log("  docs/  — folder with PDF files");
        console.log("\nRequires at script root:");
        console.log("  ./general-prompt.txt  — base system prompt");
        console.log("\nOutput:");
        console.log("  <test-folder>/json-data/{pdfname}.json");
        process.exit(1);
    }
    return {
        testFolder: args[0],
        extraPromptFile: args[1] || null,
    };
}

function getConfig() {
    return {
        // model: "claude-opus-4-5-20251101",
        // model: "claude-opus-4-6",
        model: "claude-sonnet-4-6",
        maxTokens: 100000,

        // Rate limiting
        delayBetweenCalls: 5000,
        delayBetweenBatches: 60000,
        batchSize: 3,

        // Retry
        retryAttempts: 5,
        initialRetryDelay: 8000,
        maxRetryDelay: 120000,
    };
}

function initializeAnthropicClient(config) {
    try {
        const client = new Anthropic({
            apiKey: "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",
        });
        log(`✅ Anthropic client initialized (model: ${config.model})`);
        return client;
    } catch (error) {
        logError("Failed to initialize Anthropic client", error);
        console.log("\nSet your API key: export ANTHROPIC_API_KEY=sk-ant-...");
        process.exit(1);
    }
}

// ============================================================================
// DISPLAY
// ============================================================================

function displaySummary({ testFolder, docsFolder, outputFolder, total, skipped, toProcess, config, extraPromptFile }) {
    console.log("\n" + "═".repeat(70));
    console.log("TEST PAPER PROCESSOR");
    console.log("═".repeat(70));
    console.log(`Test folder:      ${testFolder}`);
    console.log(`General prompt:   ./general-prompt.txt`);
    console.log(`Extra prompt:     ${extraPromptFile || "(none)"}`);
    console.log(`Docs folder:      ${docsFolder}`);
    console.log(`Output folder:    ${outputFolder}`);
    console.log(`Model:            ${config.model}`);
    console.log("─".repeat(70));
    console.log(`Total PDFs:       ${total}`);
    console.log(`Already done:     ${skipped} (will skip)`);
    console.log(`To process:       ${toProcess}`);
    console.log("─".repeat(70));
    console.log(`Rate limiting:    ${config.delayBetweenCalls / 1000}s between calls`);
    console.log(`Batch size:       ${config.batchSize} (${config.delayBetweenBatches / 1000}s pause)`);
    console.log("═".repeat(70));
    console.log("");
}

function displayFinalSummary({ processedCount, failedCount }, startTime, outputFolder) {
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log("\n" + "═".repeat(70));
    console.log("PROCESSING COMPLETE");
    console.log("═".repeat(70));
    console.log(`✅ Processed:     ${processedCount}`);
    console.log(`❌ Failed:        ${failedCount}`);
    console.log(`📁 Output folder: ${outputFolder}`);
    console.log(`⏱️  Duration:      ${duration}s`);
    console.log("═".repeat(70));
    if (failedCount > 0) {
        console.log("\n⚠️  Some PDFs failed. Re-run to retry them (done ones auto-skipped).");
    }
}

function logJsonSummary(json, progressStr) {
    log(`${progressStr} paperTitle: ${json.paperTitle || "N/A"}`, 1);
    log(`${progressStr} contestCode: ${json.contestCode || "N/A"}`, 1);
    log(`${progressStr} paperYear: ${json.paperYear || "N/A"}`, 1);
    log(`${progressStr} questions: ${json.questions?.length ?? 0}`, 1);
}

// ============================================================================
// UTILS
// ============================================================================

function sleep(ms) {
    const jitter = Math.random() * 500;
    return new Promise((resolve) => setTimeout(resolve, ms + jitter));
}

function timestamp() {
    return new Date().toISOString().substring(11, 19);
}

function log(message, indent = 0) {
    const prefix = "  ".repeat(indent);
    const line = `[${timestamp()}] ${prefix}${message}`;
    console.log(line);
    fs.appendFileSync(logFilePath, line + "\n", "utf8");
}

function logError(message, error, indent = 0) {
    const prefix = "  ".repeat(indent);
    const line1 = `[${timestamp()}] ${prefix}❌ ${message}`;
    const line2 = error ? `[${timestamp()}] ${prefix}   Error: ${error.message}` : null;
    console.error(line1);
    fs.appendFileSync(logFilePath, line1 + "\n", "utf8");
    if (line2) {
        console.error(line2);
        fs.appendFileSync(logFilePath, line2 + "\n", "utf8");
    }
}

// ============================================================================
// RUN
// ============================================================================

log("═".repeat(70));
log("STARTUP");
log("═".repeat(70));

main().catch((error) => {
    console.error("\n" + "═".repeat(70));
    console.error("FATAL ERROR");
    console.error("═".repeat(70));
    logError("Unhandled error in main()", error);
    process.exit(1);
});