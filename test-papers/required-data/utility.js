const fs = require("fs");
const path = require("path");
const mjAPI = require("mathjax-node");
const logger = require ("../utils/logger");

mjAPI.config({
  MathJax: {
    asciimath2jax: {
      delimiters: [["`", "`"]],
    },
  },
});
mjAPI.start();

module.exports = {
  /**
   * Generates a random 4-character code using a mix of alphanumeric and special characters.
   *
   * @returns {string} A unique 4-character random string.
   *
   * @description
   * - Creates a 4-character code from a set of characters including:
   *   - Lowercase and uppercase letters (`a-z`, `A-Z`),
   *   - Digits (`0-9`),
   *   - Special characters (`!@$%^*`). Do not use chars that conflict with utf-code for e.g., &
   * - The generated code can be used to uniquely identify:
   *   - Blanks in `FILL_IN_THE_BLANKS` type questions,
   *   - Options in `MULTIPLE_CHOICE` questions,
   *   - Dropzones and draggable elements in `DRAG_AND_DROP` interactions.
   * - This ensures each blank, option, or element has a distinct identifier across the application.
   * - The code must be unique for a blank or option to avoid conflicts.
   *
   */

  generateRandom4: function () {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMOPQRSTUVWXYZ0123456789!@$%^*";
    let optionId = "";
    do {
      for (let i = 0; i < 4; i++) {
        optionId += chars.charAt(Math.floor(Math.random() * chars.length));
      }
    } while (optionId.includes("NaN"));
    return optionId;
  },

  /**
   * Saves an array of questions to a JSON file in a specified directory.
   *
   * @param {Array<Object>} questions - An array of question objects to be saved.
   * @param {string} fileNameWithoutExt - The base name (without extension) for the JSON file to be created.
   *
   * @description
   * - Function to save an array of questions to a JSON file
   * - If file does not exist, this function will create a file
   * - If file exists, this function will overwrite it's contents
   *
   */
  

  saveQuestionsToJSONFile: async function (questions, folderName, fileNameWithoutExt) {
    // const removeNewlineChar = this.removeNewlineChar;
    questions = questions.filter((q) => {
      return q != null;
    });

    let questionNo = 0;
    questions.forEach((q) => {
      q.questionNo = questionNo;
      questionNo++;
      q.exerciseCustomCSS = (q.exerciseCustomCSS);
      q.answerExplanation = (q.answerExplanation);
      q.parts.forEach((p) => {
        p.content = (p.content);
        if (q.answerKeys) {
          q.answerKeys.forEach((a) => {
            a.content = (a.content);
            if (a.answerExplanation) {
              a.answerExplanation = (a.answerExplanation);
            }
          });
        }
      });
    });
    const directoryPath = path.join(folderName, "json-data");

    // Ensure the directory exists
    if (!fs.existsSync(directoryPath)) {
      fs.mkdirSync(directoryPath, { recursive: true }); // `recursive: true` creates nested directories if needed
      console.log(`Directory created at ${directoryPath}`);
    }

    const targetFilePath = path.join(directoryPath, `${fileNameWithoutExt}.json`);

    // Write the JSON file
    fs.writeFileSync(targetFilePath, JSON.stringify(questions, null, 2));
    console.log(`${questions.length} questions written to ${targetFilePath}`);
  },

  numberToHTML: function (number) {
    return number <= 9999 ? `${number}` : `<large-number>${number}</large-number>`;
  },

  /**
   * Generates a specified number of unique random numbers within a given range, ensuring no duplicates.
   *
   * @param {Array<number>} existingNumbers - An array of numbers that must be included in the result.
   * @param {number} totalNumbersRequired - The total number of unique numbers required, including existing numbers.
   * @param {number} minNum - The minimum value (inclusive) for the random number range.
   * @param {number} maxNum - The maximum value (inclusive) for the random number range.
   * @returns {Array<number>} An array containing the specified number of unique numbers.
   *
   * @description
   * - Ensures that all numbers in `existingNumbers` are part of the result.
   * - Randomly generates additional unique numbers within the range [minNum, maxNum] until the total count is met.
   * - Uses a Set to guarantee uniqueness of numbers.
   * - Returns an array of the required size, even if `existingNumbers` already contains duplicates.
   */

  generateUniqueNumbers: function (existingNumbers, totalNumbersRequired, minNum, maxNum) {
    const uniqueNumbers = new Set(existingNumbers);
    const maxRetries = 10000; // Set a retry limit to prevent infinite loops
    let retries = 0;

    while (uniqueNumbers.size < totalNumbersRequired) {
      if (retries > maxRetries) {
        throw new Error(
          `Unable to generate ${totalNumbersRequired} unique numbers within the range ${minNum}-${maxNum}. Check constraints or range.`
        );
      }
      const sizeBefore = uniqueNumbers.size;
      const randomNum = Math.floor(Math.random() * (maxNum - minNum + 1)) + minNum;
      uniqueNumbers.add(randomNum);
      if (uniqueNumbers.size === sizeBefore) {
        retries++; // Only count actual collisions
      }
    }

    return Array.from(uniqueNumbers).slice(0, totalNumbersRequired);
  },

  /**
   * Generates a list of "confusing numbers" based on the provided existing numbers,
   * ensuring the total returned array contains the specified number of elements.
   *
   * @param {Array<number>} existingNumbers - The initial list of numbers to include.
   * @param {number} totalNumbersRequired - The total number of numbers to return.
   * @param {number} maxNum - The maximum allowed number in the range (inclusive).
   *
   * @returns {Array<number>} A shuffled array containing the existing numbers and
   * confusing numbers, up to the required total count.
   *
   * @description
   * - For each number in `existingNumbers`, generates variants by:
   *   - Adding 1 and subtracting 1.
   *   - Switching two random digits (if the number has at least two digits).
   *   - Changing one random digit to another.
   *   - Dropping one zero (if present).
   *   - Dropping one digit from the number.
   *   - Shuffles the final array to mix existing numbers with confusing numbers.
   *
   */

  generateConfusingNumbers: function (existingNumbers, totalNumbersRequired, minNum, maxNum) {
    const confusingNumbersSet = new Set(existingNumbers); // Ensure existing numbers are included

    existingNumbers.forEach((num) => {
      const numStr = String(num);

      // Swap any two digits randomly
      if (numStr.length >= 2) {
        for (let attempt = 0; attempt < 2; attempt++) {
          const digits = numStr.split("");
          let [i, j] = [Math.floor(Math.random() * digits.length), Math.floor(Math.random() * digits.length)];
          while (i === j) j = Math.floor(Math.random() * digits.length); // Ensure different indices
          [digits[i], digits[j]] = [digits[j], digits[i]];
          const swappedNum = parseInt(digits.join(""), 10);
          if (swappedNum <= maxNum && swappedNum >= minNum) confusingNumbersSet.add(swappedNum);
        }
      }

      // Change any one digit randomly
      if (numStr.length >= 2) {
        const digits = numStr.split("");
        const randomIndex = Math.floor(Math.random() * digits.length);
        const originalDigit = digits[randomIndex];
        let newDigit;
        do {
          newDigit = String(Math.floor(Math.random() * 10));
        } while (newDigit === originalDigit); // Ensure a different digit
        digits[randomIndex] = newDigit;
        const changedNum = parseInt(digits.join(""), 10);
        if (changedNum <= maxNum && changedNum >= minNum) confusingNumbersSet.add(changedNum);
      }

      // Drop a digit (last or any random digit)
      if (numStr.length >= 2) {
        // Drop the last digit
        const numWithoutLastDigit = parseInt(numStr.slice(0, -1), 10);
        if (numWithoutLastDigit <= maxNum && numWithoutLastDigit >= minNum)
          confusingNumbersSet.add(numWithoutLastDigit);

        // Drop a random digit
        const randomIndex = Math.floor(Math.random() * numStr.length);
        const numWithoutRandomDigit = parseInt(numStr.slice(0, randomIndex) + numStr.slice(randomIndex + 1), 10);
        if (numWithoutRandomDigit <= maxNum && numWithoutRandomDigit >= minNum) {
          confusingNumbersSet.add(numWithoutRandomDigit);
        }
      }

      // Add or subtract 1
      if (num + 1 <= maxNum) confusingNumbersSet.add(num + 1);
      if (num - 1 >= minNum) confusingNumbersSet.add(num - 1);
    });

    // Ensure the set has enough unique numbers
    while (confusingNumbersSet.size < totalNumbersRequired) {
      const randomNum = this.getRandomNumber(minNum, maxNum);
      if (!confusingNumbersSet.has(randomNum)) confusingNumbersSet.add(randomNum);
    }

    // Convert to array, filter out existing numbers, and shuffle
    let confusingNumbersArray = Array.from(confusingNumbersSet);
    confusingNumbersArray = confusingNumbersArray.filter((number) => !existingNumbers.includes(number));
    confusingNumbersArray = this.shuffleArray(confusingNumbersArray);

    // Select the required numbers
    const requiredNumbers = totalNumbersRequired - existingNumbers.length;
    confusingNumbersArray = confusingNumbersArray.slice(0, requiredNumbers);

    // Combine with existing numbers and shuffle again
    const finalArray = [...existingNumbers, ...confusingNumbersArray];
    return this.shuffleArray(finalArray);
  },

  /**
   * Saves an array of questions to a JSON file in a specified directory.
   *
   * @param {Array<Object>} questions - An array of question objects to be saved.
   * @param {string} fileNameWithoutExt - The base name (without extension) for the JSON file to be created.
   *
   * @description
   * - Function to save an array of questions to a JSON file
   * - If file does not exist, this function will create a file
   * - If file exists, this function will append questions to it's contents
   *
   */

  appendQuestionToJSONFile: function (question, fileNameWithoutExt) {
    const directoryPath = path.join("C:", "mathlete", "controllers", "src", "json_data");
    const targetFilePath = path.join(directoryPath, `${fileNameWithoutExt}.json`);

    // Write to the file in the specified directory (overwriting if it exists)
    fs.appendFileSync(targetFilePath, JSON.stringify(question, null, 2) + "\n", "utf-8");
  },

  /**
   * Randomly shuffles the elements of an array using the Fisher-Yates algorithm.
   *
   * @param {Array} array - The array to be shuffled.
   * @returns {Array} The same array, shuffled in place.
   *
   * @description
   * - The Fisher-Yates algorithm ensures a uniform random distribution of elements in the array.
   * - Iterates through the array from the last element to the first:
   *   - For each element at index `i`, swaps it with a randomly chosen element at an index `j` where `0 <= j <= i`.
   *   - Uses `Math.random()` to generate the random index `j`.
   * - The original array is shuffled in place (modifies the input array directly).
   * - Returns the shuffled array for chaining or convenience.
   *
   * @example
   * const myArray = [1, 2, 3, 4, 5];
   * shuffleArray(myArray);
   * console.log(myArray); // e.g., [4, 1, 5, 2, 3] (random order)
   */

  shuffleArray: function (array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  },

  generateObjectsContainerWhole: function (icon, number, showCount, startCount, forceRows = 1) {
    const cols = Math.min(number, 5); // Max 5 columns
    let rows = Math.ceil(number / cols); // Calculate total rows
    if (forceRows) {
      rows = Math.max (rows, forceRows);
    }
    let imagesHtml = `<div class='countable-manipulatives countable-manipulatives-whole' 
        style='grid-template-columns:repeat(${cols}, auto);'>`;

    let currentCount = startCount;
    let remainingCount = number;

    for (let row = 0; row < rows; ++row) {
      let itemsInRow = Math.min(remainingCount, cols); // Items for this row

      // Add pictures for the current row
      for (let picCol = 0; picCol < itemsInRow; ++picCol) {
        imagesHtml += `<div class='object-image-container'>
        <img src='/assets/count-objects/${icon.iconName}' class='object-image' />
        </div>`;
      }

      let emptySlots = cols - itemsInRow;

      for (let emptyCol = 0; emptyCol < emptySlots; ++emptyCol) {
        imagesHtml += `<div class='empty object-image'></div>`;
      }

      // Add numbers for the current row if showCount is true
      if (showCount) {
        for (let numCol = 0; numCol < itemsInRow; ++numCol) {
          imagesHtml += `<div class='object-count-container'>${currentCount++}</div>`;
        }

        emptySlots = cols - itemsInRow;

        for (let emptyCol = 0; emptyCol < emptySlots; ++emptyCol) {
          imagesHtml += `<div class='empty object-image'></div>`;
        }
      }

      remainingCount -= itemsInRow; // Reduce remaining count
    }

    imagesHtml += `</div>`;
    return imagesHtml;
  },

  generateObjectsContainerPartial: function (iconName, count, eqnPart, showCount, startCount) {
    let imagesHtml = `<div class='countable-manipulatives countable-manipulatives-${eqnPart}' style='grid-template-columns:repeat(${count}, auto);'>`;

    for (let i = 1; i <= count; i++) {
      // Add the object
      imagesHtml += `<div class='object-image-container'><img src='/assets/count-objects/${iconName}' class='object-image'/></div>`;
    }
    if (showCount) {
      for (let i = startCount; i < startCount + count; i++) {
        imagesHtml += `<div class='object-count-container'>${i}</div>`;
      }
    }
    imagesHtml += `</div>`;
    return imagesHtml;
  },

  generateObjectsContainerPartitioned: function (icons, numbers, showCount, isCountContinued) {
    /*
`  .equation-container {display: grid; grid-template-columns: repeat(4, auto); width: fit-content; align-items: center }
   .equation-container > div {text-align:center}

    */

    let imagesHtml = `<div class='equation-container equation-container--joint'>`;
    let startCount = 1;
    for (let i = 0; i < numbers.length; ++i) {
      imagesHtml += this.generateObjectsContainerPartial(
        icons[i].iconName,
        numbers[i],
        i == 0 ? "left" : i + 1 == numbers.length ? "right" : "middle",
        showCount,
        startCount
      );
      startCount = isCountContinued ? numbers[i] + 1 : 1;
    }
    imagesHtml += "</div>";
    return imagesHtml;
  },

  getRandomNumber: function (min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  getDiffRandomNumber: function (min, max, excludeArr) {
    let tries = 0;
    let r = null;
    do {
      r = this.getRandomNumber(min, max);
      tries++;
    } while (tries < 100 && excludeArr.includes(r));
    return r;
  },

  convertToDigitArray: function (number) {
    let numString = String(number).padStart(12, "0");
    let digitArray = numString
      .split("")
      .reverse()
      .map((digit) => parseInt(digit, 10));
    return digitArray;
  },

  placeValueChart: function (numbers, system, highlightCol, showHeader, showSubheader = true) {
    if (system === "Indian" && Math.max(...numbers) > 999999999) return "";
    if (system === "International" && Math.max(...numbers) > 999999999999) return "";

    const indianHeaders = [
      "Ten Crores",
      "Crores",
      "Ten Lakhs",
      "Lakhs",
      "Ten Thousands",
      "Thousands",
      "Hundreds",
      "Tens",
      "Ones",
    ];

    const indianGroupHeaders = ["Crores", "Lakhs", "Thousands", "Hundreds", "Tens", "Ones"];

    const internationalHeaders = [
      "Hundred Billions",
      "Ten Billions",
      "Billions",
      "Hundred Millions",
      "Ten Millions",
      "Millions",
      "Hundred Thousands",
      "Ten Thousands",
      "Thousands",
      "Hundreds",
      "Tens",
      "Ones",
    ];

    const internationalGroupHeaders = ["Billions", "Millions", "Thousands", "Hundreds", "Tens", "Ones"];

    const headers = system === "International" ? internationalHeaders : indianHeaders;
    const groupHeaders = system === "International" ? internationalGroupHeaders : indianGroupHeaders;

    const maxDigits = Math.max(...numbers).toString().length;
    const relevantHeaders = headers.slice(-maxDigits);

    // Determine group header spans
    let groupCols = [];
    if (system === "International") {
      if (maxDigits >= 1) groupCols.push(["Ones", 1]);
      if (maxDigits >= 2) groupCols.push(["Tens", 1]);
      if (maxDigits >= 3) groupCols.push(["Hundreds", 1]);
      if (maxDigits == 4) groupCols.push(["Thousands", 1]);
      if (maxDigits == 5) groupCols.push(["Thousands", 2]);
      if (maxDigits >= 6) groupCols.push(["Thousands", 3]);
      if (maxDigits == 7) groupCols.push(["Millions", 1]);
      if (maxDigits == 8) groupCols.push(["Millions", 2]);
      if (maxDigits >= 9) groupCols.push(["Millions", 3]);
      if (maxDigits == 10) groupCols.push(["Billions", 1]);
      if (maxDigits == 11) groupCols.push(["Billions", 2]);
      if (maxDigits == 12) groupCols.push(["Billions", 3]);
    }
    if (system === "Indian") {
      if (maxDigits >= 1) groupCols.push(["Ones", 1]);
      if (maxDigits >= 2) groupCols.push(["Tens", 1]);
      if (maxDigits >= 3) groupCols.push(["Hundreds", 1]);
      if (maxDigits == 4) groupCols.push(["Thousands", 1]);
      if (maxDigits >= 5) groupCols.push(["Thousands", 2]);
      if (maxDigits == 6) groupCols.push(["Lakhs", 1]);
      if (maxDigits >= 7) groupCols.push(["Lakhs", 2]);
      if (maxDigits == 8) groupCols.push(["Crores", 1]);
      if (maxDigits >= 9) groupCols.push(["Crores", 2]);
    }

    groupCols = groupCols.reverse();

    let chart = `<table class='tbl tbl-bordered mt-2'>`;

    // Add group header row
    if (showHeader) {
      chart += `<tr>`;
      for (let i = 0; i < groupCols.length; i++) {
        chart += `<th class='place-chart-group-header-cell' colspan='${groupCols[i][1]}'>${groupCols[i][0]}</th>`;
      }
      chart += `</tr>`;

      if (maxDigits > 4 && showSubheader) {
        // Add detailed header row
        chart += `<tr>`;
        relevantHeaders.forEach((header) => {
          chart += `<td class='place-chart-header-cell'>${header}</td>`;
        });
        chart += `</tr>`;
      }
    }

    // Add digit rows
    numbers.forEach((number) => {
      const digitArray = this.convertToDigitArray(number).slice(0, maxDigits).reverse();
      chart += `<tr>`;
      digitArray.forEach((digit, index) => {
        const highlight = highlightCol.includes(index) ? "highlight-cell" : "";
        chart += `<td class='place-chart-digit-cell ${highlight}'>${digit}</td>`;
      });
      chart += `</tr>`;
    });

    chart += `</table>`;
    return chart;
  },

  placeValueForDigits: function (number, system, highlightCol, showSubheader = true) {
    const showHeader = false;
    let placeValues = [];
    if (system === "Indian" && number > 999999999) return "";
    if (system === "International" && number > 999999999999) return "";

    const indianHeaders = [
      "Ten Crores",
      "Crores",
      "Ten Lakhs",
      "Lakhs",
      "Ten Thousands",
      "Thousands",
      "Hundreds",
      "Tens",
      "Ones",
    ];

    const internationalHeaders = [
      "Hundred Billions",
      "Ten Billions",
      "Billions",
      "Hundred Millions",
      "Ten Millions",
      "Millions",
      "Hundred Thousands",
      "Ten Thousands",
      "Thousands",
      "Hundreds",
      "Tens",
      "Ones",
    ];

    const headers = system === "International" ? internationalHeaders : indianHeaders;
    const maxDigits = number.toString().length;
    const relevantHeaders = headers.slice(-maxDigits);

    let chart = `<table class='tbl place-value-tbl mt-2'>`;

    if (showSubheader) {
      // Add detailed header row
      chart += `<tr>`;
      relevantHeaders.forEach((header) => {
        chart += `<td class='place-value-header-cell'>${header}</td>`;
      });
      chart += `<td></td><td></td><td></td>`;
      chart += `</tr>`;
    }

    // Add digit row
    const digitArray = number.toString().split("");
    chart += `<tr>`;
    digitArray.forEach((digit, index) => {
      const highlight = highlightCol.includes(index) ? "highlight-cell" : "";
      chart += `<td class='fixed-size-cell place-value-digit-cell ${highlight}'>${digit}</td>`;
    });
    chart += `<td></td><td></td><td></td>`;
    chart += `</tr>`;

    for (let i = 0; i < maxDigits; ++i) {
      chart += `<tr>`;
      for (let j = 0; j < maxDigits; ++j) {
        chart += `
        <td class='fixed-size-cell
         ${
           j < maxDigits - 1 - i
             ? "down"
             : j == maxDigits - 1 - i
             ? j == maxDigits - 1
               ? "bend-right-arrow"
               : "bend"
             : j == maxDigits - 1
             ? "right-arrow"
             : "right"
         }'>
        </td>`;
      }
      chart += `<td class='place-value-calc-cell'>${digitArray[maxDigits - i - 1]} x ${1 * 10 ** i}</td>`;
      chart += `<td class='place-value-calc-equals-cell'> = </td>`;
      placeValues.push(digitArray[maxDigits - i - 1] * 1 * 10 ** i);
      chart += `<td class='place-value-cell'>${digitArray[maxDigits - i - 1] * 1 * 10 ** i}</td>`;
      chart += `</tr>`;
    }
    chart += `</table>`;
    placeValues = placeValues.reverse();
    return { placeValues, chart };
  },

  faceValueForDigits: function (number, system, highlightCol, showSubheader = true) {
    let faceValues = [];
    if (system === "Indian" && number > 999999999) return "";
    if (system === "International" && number > 999999999999) return "";

    const indianHeaders = [
      "Ten Crores",
      "Crores",
      "Ten Lakhs",
      "Lakhs",
      "Ten Thousands",
      "Thousands",
      "Hundreds",
      "Tens",
      "Ones",
    ];

    const internationalHeaders = [
      "Hundred Billions",
      "Ten Billions",
      "Billions",
      "Hundred Millions",
      "Ten Millions",
      "Millions",
      "Hundred Thousands",
      "Ten Thousands",
      "Thousands",
      "Hundreds",
      "Tens",
      "Ones",
    ];

    const headers = system === "International" ? internationalHeaders : indianHeaders;
    const maxDigits = number.toString().length;
    const relevantHeaders = headers.slice(-maxDigits);

    let chart = `<table class='tbl place-value-tbl mt-2'>`;

    if (showSubheader) {
      // Add detailed header row
      chart += `<tr>`;
      relevantHeaders.forEach((header) => {
        chart += `<td class='place-value-header-cell'>${header}</td>`;
      });
      chart += `<td></td><td></td><td></td>`;
      chart += `</tr>`;
    }

    // Add digit row
    const digitArray = number.toString().split("");
    chart += `<tr>`;
    digitArray.forEach((digit, index) => {
      const highlight = highlightCol.includes(index) ? "highlight-cell" : "";
      chart += `<td class='fixed-size-cell place-value-digit-cell ${highlight}'>${digit}</td>`;
    });
    chart += `<td></td><td></td><td></td>`;
    chart += `</tr>`;

    for (let i = 0; i < maxDigits; ++i) {
      chart += `<tr>`;
      for (let j = 0; j < maxDigits; ++j) {
        chart += `
        <td class='fixed-size-cell
         ${
           j < maxDigits - 1 - i
             ? "down"
             : j == maxDigits - 1 - i
             ? j == maxDigits - 1
               ? "bend-right-arrow"
               : "bend"
             : j == maxDigits - 1
             ? "right-arrow"
             : "right"
         }'>
        </td>`;
      }
      chart += `<td class='place-value-calc-cell'>${digitArray[maxDigits - i - 1]}</td>`;
      faceValues.push(digitArray[maxDigits - i - 1]);
      chart += `</tr>`;
    }
    chart += `</table>`;
    faceValues = faceValues.reverse();
    return { faceValues, chart };
  },

  addCommasToNumber: function (number, system = "Indian") {
    if (number <= 9999) {
      return number.toString(); // No formatting needed for numbers <= 9999
    }

    let numStr = number.toString();
    let formattedNumber = "";

    if (system === "Indian") {
      // Split the last three digits
      const lastThreeDigits = numStr.slice(-3);
      const otherDigits = numStr.slice(0, -3);

      // Add commas to the remaining digits in pairs
      formattedNumber = otherDigits.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThreeDigits;
    } else {
      // For International system, add commas after every three digits
      formattedNumber = numStr.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    return formattedNumber;
  },

  /**
   * Generates an HTML table to display a grid of numbers with customizable rows, clickable cells, and highlighted numbers.
   *
   * @param {number} minNum - The starting number of the grid.
   * @param {number} maxNum - The ending number of the grid.
   * @param {number} numbersInARow - The number of cells (columns) in each row of the grid.
   * @param {number[]} highlight - An array of numbers to highlight in the grid.
   * @param {boolean} clickable - If true, cells will be rendered as clickable with an `answer-code` attribute.
   * @param {string[]} answerCodes - An array of `answer-code` values corresponding to each number in the grid.
   *
   * @returns {string} - The generated HTML content for the number grid.
   *
   * @example
   * // Generate a 5x3 grid of numbers from 1 to 12, highlight 2 and 8, and make cells clickable
   * const grid = numberChart(1, 12, 5, [2, 8], true, ["code1", "code2", ..., "code12"]);
   * document.body.innerHTML = grid;
   *
   * // Output:
   * <table class='tbl number-grid'>
   *   <tr>
   *     <td class='answer-option clickable' answer-code='code1'>1</td>
   *     <td class='answer-option clickable' answer-code='code2'><span class="em-answer">2</span></td>
   *     <td class='answer-option clickable' answer-code='code3'>3</td>
   *     <td class='answer-option clickable' answer-code='code4'>4</td>
   *     <td class='answer-option clickable' answer-code='code5'>5</td>
   *   </tr>
   *   <tr>
   *     <td class='answer-option clickable' answer-code='code6'>6</td>
   *     <td class='answer-option clickable' answer-code='code7'>7</td>
   *     <td class='answer-option clickable' answer-code='code8'><span class="em-answer">8</span></td>
   *     <td class='answer-option clickable' answer-code='code9'>9</td>
   *     <td class='answer-option clickable' answer-code='code10'>10</td>
   *   </tr>
   *   <tr>
   *     <td class='answer-option clickable' answer-code='code11'>11</td>
   *     <td class='answer-option clickable' answer-code='code12'>12</td>
   *     <td></td>
   *     <td></td>
   *     <td></td>
   *   </tr>
   * </table>
   */

  numberChart: function (minNum, maxNum, numbersInARow, highlight, clickable, answerCodes) {
    let content = `<table class='tbl number-tbl'>`;
    let currentCount = 0;
    let number = minNum;

    for (let row = 0; row < Math.ceil((maxNum - minNum + 1) / numbersInARow); row++) {
      content += "<tr>";
      for (let col = 0; col < numbersInARow; col++) {
        if (number <= maxNum) {
          if (clickable) {
            content += `<td class='answer-option clickable' answer-code='${answerCodes[currentCount]}'>`;
          } else {
            content += `<td>`;
          }
          if (highlight.includes(number)) {
            content += `<span class="em-answer text-emphasized">${number}</span>`;
          } else {
            content += number;
          }
          content += `</td>`;
          currentCount++;
          number++;
        } else {
          // Add empty cell if we've exhausted numbers
          content += `<td></td>`;
        }
      }
      content += "</tr>";
    }

    content += `</table>`;
    return content;
  },

  /**
   * Generates an HTML representation of a stack of cubes in grid format to visualize place-value models.
   *
   * @param {number} count - The number of cubes to represent (10 or 100).
   * @returns {string} - The generated HTML content for the stack of cubes.
   *
   * @example
   * // Generate a stack of 100 cubes (10x10 grid)
   * const stack = stackOfCubes(100);
   * document.body.innerHTML = stack;
   *
   * // Generate a stack of 10 cubes (1x10 grid)
   * const stack = stackOfCubes(10);
   * document.body.innerHTML = stack;
   */

  stackOfCubes: function (count) {
    /*
      .cube-grid {border-collapse: collapse;}
      .cube-grid td {width: 8px; height: 8px; border: 1px solid #b7e7fb; background-color: transparent;}
    */

    if (count !== 10 && count !== 100) {
      throw new Error("Invalid count. Only 10 or 100 cubes are allowed.");
    }

    let rows, cols;
    if (count === 100) {
      rows = 10;
      cols = 10;
    } else if (count === 10) {
      rows = 10;
      cols = 1;
    }

    let grid = `<table class="cube-grid">`;

    for (let row = 0; row < rows; row++) {
      grid += "<tr>";
      for (let col = 0; col < cols; col++) {
        grid += `
        <td></td>`;
      }
      grid += "</tr>";
    }

    grid += "</table>";

    return grid;
  },

  generateNumberName: function (number, system = "Indian") {
    // A dictionary to convert numbers to their respective number names
    const numberNames = [
      "zero",
      "one",
      "two",
      "three",
      "four",
      "five",
      "six",
      "seven",
      "eight",
      "nine",
      "ten",
      "eleven",
      "twelve",
      "thirteen",
      "fourteen",
      "fifteen",
      "sixteen",
      "seventeen",
      "eighteen",
      "nineteen",
      "twenty",
      "twenty-one",
      "twenty-two",
      "twenty-three",
      "twenty-four",
      "twenty-five",
      "twenty-six",
      "twenty-seven",
      "twenty-eight",
      "twenty-nine",
      "thirty",
      "thirty-one",
      "thirty-two",
      "thirty-three",
      "thirty-four",
      "thirty-five",
      "thirty-six",
      "thirty-seven",
      "thirty-eight",
      "thirty-nine",
      "forty",
      "forty-one",
      "forty-two",
      "forty-three",
      "forty-four",
      "forty-five",
      "forty-six",
      "forty-seven",
      "forty-eight",
      "forty-nine",
      "fifty",
      "fifty-one",
      "fifty-two",
      "fifty-three",
      "fifty-four",
      "fifty-five",
      "fifty-six",
      "fifty-seven",
      "fifty-eight",
      "fifty-nine",
      "sixty",
      "sixty-one",
      "sixty-two",
      "sixty-three",
      "sixty-four",
      "sixty-five",
      "sixty-six",
      "sixty-seven",
      "sixty-eight",
      "sixty-nine",
      "seventy",
      "seventy-one",
      "seventy-two",
      "seventy-three",
      "seventy-four",
      "seventy-five",
      "seventy-six",
      "seventy-seven",
      "seventy-eight",
      "seventy-nine",
      "eighty",
      "eighty-one",
      "eighty-two",
      "eighty-three",
      "eighty-four",
      "eighty-five",
      "eighty-six",
      "eighty-seven",
      "eighty-eight",
      "eighty-nine",
      "ninety",
      "ninety-one",
      "ninety-two",
      "ninety-three",
      "ninety-four",
      "ninety-five",
      "ninety-six",
      "ninety-seven",
      "ninety-eight",
      "ninety-nine",
    ];

    if (number <= 99) {
      return numberNames[number];
    }

    // Define scales for Indian and International systems
    const scales = system === "Indian" ? ["", "crore", "lakh", "thousand"] : ["", "billion", "million", "thousand"];

    const divisors =
      system === "Indian"
        ? [10000000, 100000, 1000] // Divisors for Indian system
        : [1000000000, 1000000, 1000]; // Divisors for International system

    let name = "";

    // Loop through scales
    for (let i = 0; i < divisors.length; i++) {
      const divisor = divisors[i];
      if (number >= divisor) {
        const chunk = Math.floor(number / divisor);
        if (chunk > 0) {
          name += `${this.generateNumberName(chunk)} ${scales[i + 1]} `; // Use `i + 1` to match scale index
        }
        number %= divisor; // Reduce the number for the next scale
      }
    }

    // Process hundreds
    if (number >= 100) {
      const hundreds = Math.floor(number / 100);
      name += `${numberNames[hundreds]} hundred `;
      number %= 100;
    }

    // Process the remainder (below 100)
    if (number > 0) {
      name += numberNames[number];
    }

    return name.trim();
  },

  removeNewlineChar: function (inStr) {
    if (!inStr) return;
    // Remove newline characters (\n) and collapse multiple spaces into a single space
    return inStr.replace(/\n/g, " ").replace(/\s+/g, " ").trim();
  },

  /**
   * Generates an SVG number line with proportionally spaced marks and optional highlights
   * @param {number} start - Starting number of the number line
   * @param {number} end - Ending number of the number line
   * @param {number[]} mark - Array of numbers to be marked on the number line
   * @param {number[]} highlight - Array of numbers to be highlighted in orange
   * @returns {string} SVG HTML string representing the number line
   */
  /*numberLine: function (start, end, mark, highlight = []) {
    // SVG dimensions and margins
    const width = 600;
    const height = 100;
    const margin = 40;
    const lineY = 40;
    const tickHeight = 10;
    const range = end - start;

    // Helper function to convert a number to its x-coordinate position
    const numberToPosition = (num) => {
      return margin + ((num - start) * (width - 2 * margin)) / range;
    };

    let html = `<svg class="number-line" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;

    // Draw main line
    html += `<line x1="${margin}" y1="${lineY}" x2="${width - margin}" y2="${lineY}" 
           stroke="#888888" stroke-width="2"/>`;

    // Draw arrows on both ends
    // Left arrow
    html += `<path d="M ${margin + 10} ${lineY - 5} L ${margin} ${lineY} L ${margin + 10} ${lineY + 5}"
           stroke="#888888" stroke-width="2" fill="none"/>`;
    // Right arrow
    html += `<path d="M ${width - margin - 10} ${lineY - 5} L ${width - margin} ${lineY} L ${width - margin - 10} ${
      lineY + 5
    }"
           stroke="#888888" stroke-width="2" fill="none"/>`;

    // Draw ticks and numbers
    mark.forEach((num) => {
      if (num >= start && num <= end) {
        const x = numberToPosition(num);

        // Draw tick
        html += `<line x1="${x}" y1="${lineY}" x2="${x}" y2="${lineY + tickHeight}"
                   stroke="#888888" stroke-width="2"/>`;

        // Add number with conditional highlighting
        const isHighlighted = highlight.includes(num);
        const color = isHighlighted ? "#ff6b00" : "#000000";
        const fontSize = isHighlighted ? "1.1em" : "1em";
        const fontWeight = isHighlighted ? "bold" : "normal";

        html += `<text x="${x}" y="${lineY + 30}" 
                   text-anchor="middle" 
                   fill="${color}"
                   font-size="${fontSize}"
                   font-weight="${fontWeight}"
                   class="number-label">${num}</text>`;
      }
    });

    html += `</svg>`;
    return html;
  },*/

  /**
   * Converts a string to title case (first letter of each word capitalized)
   * @param {string} str - The input string to convert
   * @returns {string} The converted string with first letter of each word capitalized
   *
   * @example
   * toTitleCase("hello world") // returns "Hello World"
   * toTitleCase("THE QUICK BROWN FOX") // returns "The Quick Brown Fox"
   * toTitleCase("what's up") // returns "What's Up"
   */

  toTitleCase: function (str) {
    // Handle empty or non-string input
    if (!str || typeof str !== "string") return str;

    // Split the string into array of words
    // This handles multiple spaces and other whitespace characters
    return str
      .toLowerCase()
      .split(/\s+/)
      .map((word) => {
        // Handle empty words
        if (word.length === 0) return word;

        // Handle words with apostrophes
        if (word.includes("'")) {
          return word
            .split("'")
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join("'");
        }

        // Normal case: capitalize first letter
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(" ");
  },

  /**
   * Generates an SVG number line with proportionally spaced marks and optional highlights
   * Line extends beyond start and end points with arrows outside the marked range
   * @param {number} start - Starting number of the number line
   * @param {number} end - Ending number of the number line
   * @param {number[]} mark - Array of numbers to be marked on the number line
   * @param {number[]} highlight - Array of numbers to be highlighted in orange
   * @returns {string} SVG HTML string representing the number line
   */
  numberLine: function (start, end, mark, markAbove = [], highlight = []) {
    // SVG dimensions and margins
    const width = 700; // Increased width to accommodate extensions
    const height = 100;
    const margin = 80; // Increased margin for extended line
    const lineY = 40;
    const tickHeight = 10;
    const range = end - start;
    const extension = 30; // Length of line extension beyond ticks

    // Helper function to convert a number to its x-coordinate position
    const numberToPosition = (num) => {
      return margin + ((num - start) * (width - 2 * margin)) / range;
    };

    let html = `<svg class="number-line" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;

    // Draw extended main line
    // Line now extends beyond the margin by 'extension' pixels
    html += `<line x1="${margin - extension}" y1="${lineY}" 
           x2="${width - margin + extension}" y2="${lineY}" 
           stroke="#888888" stroke-width="2"/>`;

    // Draw arrows on both ends - now outside the marked range
    // Left arrow
    html += `<path d="M ${margin - extension + 10} ${lineY - 5} 
           L ${margin - extension} ${lineY} 
           L ${margin - extension + 10} ${lineY + 5}"
           stroke="#888888" stroke-width="2" fill="none"/>`;

    // Right arrow
    html += `<path d="M ${width - margin + extension - 10} ${lineY - 5} 
           L ${width - margin + extension} ${lineY} 
           L ${width - margin + extension - 10} ${lineY + 5}"
           stroke="#888888" stroke-width="2" fill="none"/>`;

    // Draw ticks and numbers
    mark.forEach((num) => {
      if (num >= start && num <= end) {
        const x = numberToPosition(num);

        // Draw tick
        html += `<line x1="${x}" y1="${lineY}" x2="${x}" y2="${lineY + tickHeight}"
                   stroke="#888888" stroke-width="2"/>`;

        // Add number with conditional highlighting
        const isHighlighted = highlight.includes(num);
        const color = isHighlighted ? "#ff6b00" : "#000000";
        const fontSize = isHighlighted ? "1.1em" : "1em";
        const fontWeight = isHighlighted ? "bold" : "normal";

        html += `<text x="${x}" y="${lineY + 30}" 
                   text-anchor="middle" 
                   fill="${color}"
                   font-size="${fontSize}"
                   font-weight="${fontWeight}"
                   class="number-label">${num}</text>`;
      }
    });

    // Draw ticks and numbers
    markAbove.forEach((num) => {
      if (num >= start && num <= end) {
        const x = numberToPosition(num);

        // Draw tick
        html += `<line x1="${x}" y1="${lineY}" x2="${x}" y2="${lineY + tickHeight}"
                   stroke="#888888" stroke-width="2"/>`;

        // Add number with conditional highlighting
        const isHighlighted = highlight.includes(num);
        const color = isHighlighted ? "#ff6b00" : "#000000";
        const fontSize = isHighlighted ? "1.1em" : "1em";
        const fontWeight = isHighlighted ? "bold" : "normal";

        html += `<text x="${x}" y="${lineY - 20}" 
                   text-anchor="middle" 
                   fill="${color}"
                   font-size="${fontSize}"
                   font-weight="${fontWeight}"
                   class="number-label">${num}</text>`;
      }
    });

    html += `</svg>`;
    return html;
  },

  //  /**
  //  * Generates an SVG number line with proportionally spaced marks and optional highlights
  //  * Line extends beyond start and end points with arrows outside the marked range
  //  * @param {number} start - Starting number of the number line
  //  * @param {number} end - Ending number of the number line
  //  * @param {Array} mark - Array of fractions {numerator, denominator} or numbers to be marked on the number line
  //  * @param {Array} markAbove - Array of fractions {numerator, denominator} or numbers to be marked above the line
  //  * @param {Array} highlight - Array of fractions {numerator, denominator} or numbers to be highlighted in orange
  //  * @returns {string} SVG HTML string representing the number line
  //  */
  //  numberLineFractionExplanation: function (start, end, mark, markAbove = [], highlight = []) {
  //   // SVG dimensions and margins
  //   const width = 700; // Increased width to accommodate extensions
  //   const height = 120; // Increased height to accommodate fractions
  //   const margin = 80; // Increased margin for extended line
  //   const lineY = 50; // Adjusted for fraction display
  //   const tickHeight = 10;
  //   const range = end - start;
  //   const extension = 30; // Length of line extension beyond ticks

  //   // Helper function to get numeric value from fraction or number
  //   const getNumericValue = (item) => {
  //     if (typeof item === 'object' && item.numerator !== undefined && item.denominator !== undefined) {
  //       return item.numerator / item.denominator;
  //     }
  //     return item;
  //   };

  //   // Helper function to format fraction as SVG text
  //   const formatFractionSVG = (item, x, y, color, fontSize, fontWeight) => {
  //     if (typeof item === 'object' && item.numerator !== undefined && item.denominator !== undefined) {
  //       // Render as fraction with numerator over denominator
  //       const numY = y - 12;
  //       const lineYPos = y - 5;
  //       const denY = y + 10;
        
  //       return `<g>
  //         <text x="${x}" y="${numY}" text-anchor="middle" fill="${color}" font-size="${fontSize}" font-weight="${fontWeight}">${item.numerator}</text>
  //         <line x1="${x - 10}" y1="${lineYPos}" x2="${x + 10}" y2="${lineYPos}" stroke="${color}" stroke-width="1"/>
  //         <text x="${x}" y="${denY}" text-anchor="middle" fill="${color}" font-size="${fontSize}" font-weight="${fontWeight}">${item.denominator}</text>
  //       </g>`;
  //     }
  //     // Render as regular number
  //     return `<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${fontSize}" font-weight="${fontWeight}" class="number-label">${item}</text>`;
  //   };

  //   // Helper function to check if item is in highlight array
  //   const isItemHighlighted = (item) => {
  //     return highlight.some((h) => {
  //       if (typeof item === 'object' && typeof h === 'object') {
  //         return item.numerator === h.numerator && item.denominator === h.denominator;
  //       }
  //       return item === h;
  //     });
  //   };

  //   // Helper function to convert a number to its x-coordinate position
  //   const numberToPosition = (num) => {
  //     const value = getNumericValue(num);
  //     return margin + ((value - start) * (width - 2 * margin)) / range;
  //   };

  //   let html = `<svg class="number-line" width="100%" height="${height}" viewBox="0 0 ${width} ${height}">`;

  //   // Draw extended main line
  //   // Line now extends beyond the margin by 'extension' pixels
  //   html += `<line x1="${margin - extension}" y1="${lineY}" 
  //          x2="${width - margin + extension}" y2="${lineY}" 
  //          stroke="#888888" stroke-width="2"/>`;

  //   // Draw arrows on both ends - now outside the marked range
  //   // Left arrow
  //   html += `<path d="M ${margin - extension + 10} ${lineY - 5} 
  //          L ${margin - extension} ${lineY} 
  //          L ${margin - extension + 10} ${lineY + 5}"
  //          stroke="#888888" stroke-width="2" fill="none"/>`;

  //   // Right arrow
  //   html += `<path d="M ${width - margin + extension - 10} ${lineY - 5} 
  //          L ${width - margin + extension} ${lineY} 
  //          L ${width - margin + extension - 10} ${lineY + 5}"
  //          stroke="#888888" stroke-width="2" fill="none"/>`;

  //   // Draw ticks and numbers
  //   mark.forEach((item) => {
  //     const numValue = getNumericValue(item);
  //     if (numValue >= start && numValue <= end) {
  //       const x = numberToPosition(item);

  //       // Draw tick
  //       html += `<line x1="${x}" y1="${lineY}" x2="${x}" y2="${lineY + tickHeight}"
  //                  stroke="#888888" stroke-width="2"/>`;

  //       // Add number/fraction with conditional highlighting
  //       const isHighlighted = isItemHighlighted(item);
  //       const color = isHighlighted ? "#ff6b00" : "#000000";
  //       const fontSize = isHighlighted ? "0.9em" : "0.8em";
  //       const fontWeight = isHighlighted ? "bold" : "normal";

  //       html += formatFractionSVG(item, x, lineY + 35, color, fontSize, fontWeight);
  //     }
  //   });

  //   // Draw ticks and numbers above
  //   markAbove.forEach((item) => {
  //     const numValue = getNumericValue(item);
  //     if (numValue >= start && numValue <= end) {
  //       const x = numberToPosition(item);

  //       // Draw tick
  //       html += `<line x1="${x}" y1="${lineY}" x2="${x}" y2="${lineY + tickHeight}"
  //                  stroke="#888888" stroke-width="2"/>`;

  //       // Add number/fraction with conditional highlighting
  //       const isHighlighted = isItemHighlighted(item);
  //       const color = isHighlighted ? "#ff6b00" : "#000000";
  //       const fontSize = isHighlighted ? "0.9em" : "0.8em";
  //       const fontWeight = isHighlighted ? "bold" : "normal";

  //       html += formatFractionSVG(item, x, lineY - 25, color, fontSize, fontWeight);
  //     }
  //   });

  //   html += `</svg>`;
  //   return html;
  // },

  /**
   * Generates an SVG number line with proportionally spaced marks and optional highlights
   * Line extends beyond start and end points with arrows outside the marked range
   * @param {number} start - Starting number of the number line
   * @param {number} end - Ending number of the number line
   * @param {Array} mark - Array of fractions {numerator, denominator}, mixed fractions {wholeNumber, numerator, denominator}, or numbers to be marked on the number line
   * @param {Array} markAbove - Array of fractions/mixed fractions/numbers to be marked above the line
   * @param {Array} highlight - Array of fractions/mixed fractions/numbers to be highlighted in orange
   * @returns {string} SVG HTML string representing the number line
   */
  numberLineFractionExplanation: function (start, end, mark, markAbove = [], highlight = []) {
    // SVG dimensions and margins
    const width = 700; // Increased width to accommodate extensions
    const height = 120; // Increased height to accommodate fractions
    const margin = 80; // Increased margin for extended line
    const lineY = 50; // Adjusted for fraction display
    const tickHeight = 10;
    const range = end - start;
    const extension = 30; // Length of line extension beyond ticks

    // Helper function to get numeric value from fraction, mixed fraction, or number
    const getNumericValue = (item) => {
      if (typeof item === 'object' && item.numerator !== undefined && item.denominator !== undefined) {
        const fractionValue = item.numerator / item.denominator;
        if (item.wholeNumber !== undefined) {
          return item.wholeNumber + fractionValue;
        }
        return fractionValue;
      }
      return item;
    };

    // Helper function to format fraction/mixed fraction as SVG text
    const formatFractionSVG = (item, x, y, color, fontSize, fontWeight) => {
      if (typeof item === 'object' && item.numerator !== undefined && item.denominator !== undefined) {
        if (item.wholeNumber !== undefined) {
          // Render as mixed fraction with whole number + numerator/denominator
          const wholeX = x - 15;
          const fracX = x + 10;
          const numY = y - 12;
          const lineYPos = y - 5;
          const denY = y + 10;
          
          return `<g>
            <text x="${wholeX}" y="${y}" text-anchor="middle" fill="${color}" font-size="${fontSize}" font-weight="${fontWeight}">${item.wholeNumber}</text>
            <text x="${fracX}" y="${numY}" text-anchor="middle" fill="${color}" font-size="${fontSize}" font-weight="${fontWeight}">${item.numerator}</text>
            <line x1="${fracX - 8}" y1="${lineYPos}" x2="${fracX + 8}" y2="${lineYPos}" stroke="${color}" stroke-width="1"/>
            <text x="${fracX}" y="${denY}" text-anchor="middle" fill="${color}" font-size="${fontSize}" font-weight="${fontWeight}">${item.denominator}</text>
          </g>`;
        } else {
          // Render as fraction with numerator over denominator
          const numY = y - 12;
          const lineYPos = y - 5;
          const denY = y + 10;
          
          return `<g>
            <text x="${x}" y="${numY}" text-anchor="middle" fill="${color}" font-size="${fontSize}" font-weight="${fontWeight}">${item.numerator}</text>
            <line x1="${x - 10}" y1="${lineYPos}" x2="${x + 10}" y2="${lineYPos}" stroke="${color}" stroke-width="1"/>
            <text x="${x}" y="${denY}" text-anchor="middle" fill="${color}" font-size="${fontSize}" font-weight="${fontWeight}">${item.denominator}</text>
          </g>`;
        }
      }
      // Render as regular number
      return `<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${fontSize}" font-weight="${fontWeight}" class="number-label">${item}</text>`;
    };

    // Helper function to check if item is in highlight array
    const isItemHighlighted = (item) => {
      return highlight.some((h) => {
        if (typeof item === 'object' && typeof h === 'object') {
          const sameNumerator = item.numerator === h.numerator;
          const sameDenominator = item.denominator === h.denominator;
          const sameWhole = (item.wholeNumber === h.wholeNumber) || (item.wholeNumber === undefined && h.wholeNumber === undefined);
          return sameNumerator && sameDenominator && sameWhole;
        }
        return item === h;
      });
    };

    // Helper function to convert a number to its x-coordinate position
    const numberToPosition = (num) => {
      const value = getNumericValue(num);
      return margin + ((value - start) * (width - 2 * margin)) / range;
    };

    let html = `<svg class="number-line" width="100%" height="${height}" viewBox="0 0 ${width} ${height}">`;

    // Draw extended main line
    // Line now extends beyond the margin by 'extension' pixels
    html += `<line x1="${margin - extension}" y1="${lineY}" 
           x2="${width - margin + extension}" y2="${lineY}" 
           stroke="#888888" stroke-width="2"/>`;

    // Draw arrows on both ends - now outside the marked range
    // Left arrow
    html += `<path d="M ${margin - extension + 10} ${lineY - 5} 
           L ${margin - extension} ${lineY} 
           L ${margin - extension + 10} ${lineY + 5}"
           stroke="#888888" stroke-width="2" fill="none"/>`;

    // Right arrow
    html += `<path d="M ${width - margin + extension - 10} ${lineY - 5} 
           L ${width - margin + extension} ${lineY} 
           L ${width - margin + extension - 10} ${lineY + 5}"
           stroke="#888888" stroke-width="2" fill="none"/>`;

    // Draw ticks and numbers
    mark.forEach((item) => {
      const numValue = getNumericValue(item);
      if (numValue >= start && numValue <= end) {
        const x = numberToPosition(item);

        // Draw tick
        html += `<line x1="${x}" y1="${lineY}" x2="${x}" y2="${lineY + tickHeight}"
                   stroke="#888888" stroke-width="2"/>`;

        // Add number/fraction with conditional highlighting
        const isHighlighted = isItemHighlighted(item);
        const color = isHighlighted ? "#ff6b00" : "#000000";
        const fontSize = isHighlighted ? "0.9em" : "0.8em";
        const fontWeight = isHighlighted ? "bold" : "normal";

        html += formatFractionSVG(item, x, lineY + 35, color, fontSize, fontWeight);
      }
    });

    // Draw ticks and numbers above
    markAbove.forEach((item) => {
      const numValue = getNumericValue(item);
      if (numValue >= start && numValue <= end) {
        const x = numberToPosition(item);

        // Draw tick
        html += `<line x1="${x}" y1="${lineY}" x2="${x}" y2="${lineY + tickHeight}"
                   stroke="#888888" stroke-width="2"/>`;

        // Add number/fraction with conditional highlighting
        const isHighlighted = isItemHighlighted(item);
        const color = isHighlighted ? "#ff6b00" : "#000000";
        const fontSize = isHighlighted ? "0.9em" : "0.8em";
        const fontWeight = isHighlighted ? "bold" : "normal";

        html += formatFractionSVG(item, x, lineY - 25, color, fontSize, fontWeight);
      }
    });

    html += `</svg>`;
    return html;
  },

  convertToMathML: async function (expression, highlightPart = null) {
    return new Promise((resolve, reject) => {
      if (typeof expression === "number") {
        expression = expression.toString();
      }

      // Format expression for AsciiMath
      const formatExpression = (expr) => {
        return expr
          .replace(/\*/g, "×") // Change * to ×
          .replace(/√\s*\(/g, "sqrt(")
          .replace(/√\s*(\d+)/g, "sqrt($1)");
      };

      // Helper function to tokenize expression
      const tokenize = (expr) => {
        // Normalize spaces around operators and split into tokens
        return expr
          .replace(/([+\-×÷^√()])/g, " $1 ")
          .replace(/\s+/g, " ")
          .trim()
          .split(" ");
      };

      // Basic expression formatting
      let formattedExp = formatExpression(expression);

      // If no highlighting needed, process normally
      if (!highlightPart) {
        mjAPI.typeset(
          {
            math: formattedExp,
            format: "AsciiMath",
            mml: true,
            display: false,
          },
          function (data) {
            if (!data.errors) {
              resolve(data.mml.replace(/display="block"/g, ""));
            } else {
              resolve(expression);
              console.error("MathML conversion error:", data.errors);
            }
          }
        );
        return;
      }

      // Format and tokenize both expressions
      const formattedHighlight = formatExpression(highlightPart);
      const expTokens = tokenize(formattedExp);
      const highlightTokens = tokenize(formattedHighlight);

      // Find exact match position
      let startIndex = -1;
      for (let i = 0; i <= expTokens.length - highlightTokens.length; i++) {
        let matches = true;
        for (let j = 0; j < highlightTokens.length; j++) {
          if (expTokens[i + j] !== highlightTokens[j]) {
            matches = false;
            break;
          }
        }
        if (matches) {
          startIndex = i;
          break;
        }
      }

      // If no match found, process normally
      if (startIndex === -1) {
        mjAPI.typeset(
          {
            math: formattedExp,
            format: "AsciiMath",
            mml: true,
            display: false,
          },
          function (data) {
            if (!data.errors) {
              resolve(data.mml.replace(/display="block"/g, ""));
            } else {
              resolve(expression);
            }
          }
        );
        return;
      }

      // Prepare parts for processing
      const parts = expTokens
        .map((token, index) => {
          if (index >= startIndex && index < startIndex + highlightTokens.length) {
            return index === startIndex
              ? {
                  content: highlightTokens.join(" "),
                  isHighlight: true,
                  isOperator: false,
                }
              : null;
          }
          return {
            content: token,
            isHighlight: false,
            isOperator: /^[-+×÷^√]$/.test(token),
          };
        })
        .filter(Boolean);

      // Process each part with MathJax
      Promise.all(
        parts.map((part) => {
          return new Promise((resolveInner) => {
            mjAPI.typeset(
              {
                math: part.content,
                format: "AsciiMath",
                mml: true,
                display: false,
              },
              function (data) {
                if (!data.errors) {
                  const mml = data.mml.replace(/display="block"/g, "");
                  return resolveInner({
                    content: part.isHighlight ? `<span class='highlight-expression'>${mml}</span>` : mml,
                    isOperator: part.isOperator,
                  });
                } else {
                  resolveInner({
                    content: part.content,
                    isOperator: part.isOperator,
                  });
                }
              }
            );
          });
        })
      ).then((processedParts) => {
        // Join parts with proper spacing
        const result = processedParts.reduce((acc, current, idx) => {
          const needsSpaceBefore = current.isOperator || (idx > 0 && processedParts[idx - 1].isOperator);
          const spacer = needsSpaceBefore ? " " : "";
          return acc + spacer + current.content;
        }, "");
        resolve(result);
      });
    });
  },
};
