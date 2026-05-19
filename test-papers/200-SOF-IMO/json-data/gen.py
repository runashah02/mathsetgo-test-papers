import json, random

PDF_NAME = "SOF-IMO---class-2---2022-2023---G-2---actual---002"
ASSET_BASE = f"/assets/SOF-IMO/class-2/{PDF_NAME}"

def img(qno, idx, width=80):
    return f"<img src='{ASSET_BASE}-Q{qno:02d}-{idx:03d}.svg' style='width:{width}px; height: auto;' class='mb-2' />"

def opt_img(qno, idx, width=80):
    return f"<div style='height:100%; display:flex; align-items:center;'><img src='{ASSET_BASE}-Q{qno:02d}-{idx:03d}.svg' style='width:{width}px; height:auto;' /></div>"

def p(text):
    return f"<p><span class='audio-enabled'>{text}</span></p>"

used = set()
def code():
    chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMOPQRSTUVWXYZ0123456789"
    while True:
        c = ''.join(random.choices(chars, k=4))
        if c not in used:
            used.add(c)
            return c

def mc_q(desc, skill, rdesc, tags, twist, pts, q_content, options, totalPoints=1):
    keys = []
    for opt in options:
        k = {"content": opt["content"], "answerCodes": [code()],
             "allowedAnswers": [[[1 if opt["correct"] else 0]]]}
        if opt.get("explanation"):
            k["answerExplanation"] = opt["explanation"]
        keys.append(k)
    return {
        "scoringPolicy": {"points": pts, "negativePoints": 0, "unansweredPenalty": 0, "allowPartialScoring": 0},
        "questionType": "MULTIPLE_CHOICE", "exerciseDesc": desc, "focusFirstInput": True,
        "totalPoints": totalPoints, "allowPartialScoring": False,
        "twistiness": twist, "variation": 1,
        "questionStatus": "PENDING_REVIEW", "skillCategoryCode": skill, "rangeDesc": rdesc,
        "tags": tags, "explanation": "STATIC",
        "parts": [
            {"autoContent": False, "maxPossibleRepeats": 1, "requiredRepeats": 1, "displayRepeatCount": 0, "answerKeys": [], "content": q_content},
            {"autoContent": True, "maxPossibleRepeats": 1, "requiredRepeats": 1, "displayRepeatCount": 0, "answerKeys": keys, "answerKeysPerRow": 4 if len(options) == 4 else 2}
        ]
    }

qs = []

qs.append(mc_q("Pattern - find missing number", "PAT-COMPLETE-SEQ", "", ["pattern", "number-sequence"], 1, 1,
    p("Find the missing number in the given number pattern.") + img(1, 1, 400),
    [
        {"content": "22", "correct": False},
        {"content": "24", "correct": True, "explanation": p("This is the correct option.") + p("The pattern followed is: 12 +4→ 16 +4→ 20 +4→ 24 +4→ 28 +4→ 32")},
        {"content": "21", "correct": False},
        {"content": "25", "correct": False},
    ]))

qs.append(mc_q("Position - identify hen third to left of fourth hen from right", "QUEUE-SIMPLE-POS", "", ["position", "ranking"], 2, 1,
    p("Hen _____ is third to the left of fourth hen from the right end in the given arrangement.") + img(2, 1, 400),
    [
        {"content": "L", "correct": True, "explanation": p("This is the correct option.") + p("Fourth hen from the right end is hen O and third to the left of hen O is hen L.")},
        {"content": "M", "correct": False},
        {"content": "O", "correct": False},
        {"content": "K", "correct": False},
    ]))

qs.append(mc_q("Embedded figures - identify figure containing given shape", "GEOM-RECOGNIZE-2D", "", ["embedded", "shapes"], 2, 1,
    p("Select a figure from the options in which the given figure is exactly embedded as one of its parts.") + img(3, 1, 100),
    [
        {"content": opt_img(3, 2, 80), "correct": False},
        {"content": opt_img(3, 3, 80), "correct": False},
        {"content": opt_img(3, 4, 80), "correct": False},
        {"content": opt_img(3, 5, 80), "correct": True, "explanation": p("This is the correct option.") + img(3, 6, 100)},
    ]))

qs.append(mc_q("Coding-decoding - identify person who cooks food", "PAT-ODD-ONE", "", ["coding-decoding", "reasoning"], 2, 1,
    p("If 'Doctor' is called 'Teacher', 'Teacher' is called 'Chef' and 'Chef' is called 'Barber', then _____ cooks food for us."),
    [
        {"content": "Doctor", "correct": False},
        {"content": "Chef", "correct": False},
        {"content": "Barber", "correct": True, "explanation": p("This is the correct option.") + p("Chef cooks food for us but Chef is called Barber.")},
        {"content": "Teacher", "correct": False},
    ]))

qs.append(mc_q("Money - identify affordable item", "COMPARE-NUMBERS", "", ["money", "comparison"], 1, 1,
    p("Which of the following items can be bought with the given amount of money?") + img(5, 1, 120),
    [
        {"content": opt_img(5, 2, 100), "correct": False},
        {"content": opt_img(5, 3, 100), "correct": False},
        {"content": opt_img(5, 4, 100), "correct": True, "explanation": p("This is the correct option.") + p("Amount of money given = ₹ 200") + p("As, ₹ 180 &lt; ₹ 200") + p(f"So, {img(5, 4, 70)} can be bought with the given amount of money.")},
        {"content": opt_img(5, 5, 100), "correct": False},
    ]))

qs.append(mc_q("Geometry - identify shape NOT in figure", "GEOM-RECOGNIZE-2D", "", ["shapes"], 1, 1,
    p("Which of the following shapes is NOT present in the given figure?") + img(6, 1, 150),
    [
        {"content": "Circle", "correct": False},
        {"content": "Triangle", "correct": False},
        {"content": "Square", "correct": True, "explanation": p("This is the correct option.") + img(6, 2, 150) + p("So, square is not present in the given figure.")},
        {"content": "Rectangle", "correct": False},
    ]))

qs.append(mc_q("Analogy - identify number related to shape sides", "ANALOGY", "", ["analogy", "shapes"], 2, 1,
    p("If ") + img(7, 1, 50) + p(" is related to 7 in some way, then in the same way ") + img(7, 2, 50) + p(" is related to _____."),
    [
        {"content": "5", "correct": True, "explanation": p("This is the correct option.") + p(f"As, number of sides in {img(7, 1, 40)} = 5") + p("So, 5 + 2 = 7") + p(f"Similarly, number of sides in {img(7, 2, 40)} = 3") + p("So, 3 + 2 = 5")},
        {"content": "3", "correct": False},
        {"content": "7", "correct": False},
        {"content": "6", "correct": False},
    ]))

qs.append(mc_q("Weight - identify the lightest object", "WEI-OBSERVE-COMPARE-WEIGHT", "", ["weight", "comparison"], 0, 1,
    p("Which of the following is the lightest?"),
    [
        {"content": opt_img(8, 1, 80), "correct": False},
        {"content": opt_img(8, 2, 80), "correct": False},
        {"content": opt_img(8, 3, 80), "correct": True, "explanation": p("This is the correct option.") + p(f"{img(8, 3, 60)} is the lightest.")},
        {"content": opt_img(8, 4, 80), "correct": False},
    ]))

qs.append(mc_q("Pattern - identify same figure as given", "PATTERN-GRID-SHAPE", "", ["pattern", "shapes"], 1, 1,
    p("Which of the following figures is exactly same as the given figure?") + img(9, 1, 80),
    [
        {"content": opt_img(9, 2, 70), "correct": False},
        {"content": opt_img(9, 3, 70), "correct": False},
        {"content": opt_img(9, 4, 70), "correct": True, "explanation": p("This is the correct option.") + p("Figure in option C is exactly same as the given figure.")},
        {"content": opt_img(9, 5, 70), "correct": False},
    ]))

qs.append(mc_q("Grouping - find crayons per group", "DIV-EQUAL-GROUPS", "Dividend upto 100", ["grouping", "division"], 0, 1,
    p("3 groups of _____ crayons each can be formed from the given crayons.") + img(10, 1, 400),
    [
        {"content": "3", "correct": True, "explanation": p("This is the correct option.") + img(10, 2, 400) + p("So, 3 groups of 3 crayons each can be formed from the given crayons.")},
        {"content": "4", "correct": False},
        {"content": "5", "correct": False},
        {"content": "6", "correct": False},
    ]))

qs.append(mc_q("Subtraction - find balloons left in shop", "SUB-WP-DIFFERENCE", "2-digit", ["subtraction", "place-value", "word-problem"], 1, 1,
    p("There are 25 balloons in a shop. If 7 balloons were sold, then _____ balloons were left in the shop.") + img(11, 1, 150),
    [
        {"content": "18 tens", "correct": False},
        {"content": "1 ten 8 ones", "correct": True, "explanation": p("This is the correct option.") + p("Total number of balloons in the shop = 25") + p("Number of balloons sold = 7") + p("So, number of balloons left = 25 − 7 = 18 or 1 ten 8 ones.")},
        {"content": "2 tens 2 ones", "correct": False},
        {"content": "1 ten 7 ones", "correct": False},
    ]))

qs.append(mc_q("Time - read time on clock", "ELAPSED-TIME", "", ["time", "clock"], 1, 1,
    p("The given clock shows the time _____ mins after 12 O'clock.") + img(12, 1, 100),
    [
        {"content": "5", "correct": False},
        {"content": "1", "correct": False},
        {"content": "10", "correct": False},
        {"content": "30", "correct": True, "explanation": p("This is the correct option.") + p("Time shown on the clock = 12:30, which is 30 minutes after 12 O'clock.")},
    ]))

qs.append(mc_q("Geometry - count slanting lines in figure", "GEOM-RECOGNIZE-2D", "", ["shapes", "counting", "lines"], 2, 1,
    p("How many slanting lines are there in the given figure?") + img(13, 1, 150),
    [
        {"content": "10", "correct": False},
        {"content": "8", "correct": False},
        {"content": "9", "correct": False},
        {"content": "More than 10", "correct": True, "explanation": p("This is the correct option.") + img(13, 2, 150) + p("Slanting line are: l<sub>1</sub>, l<sub>2</sub>, ..., l<sub>16</sub>") + p("So, number of slanting lines in the given figure = 16")},
    ]))

qs.append(mc_q("Capacity - find total water in bucket", "ADD-TWO-NUMBERS", "capacity", ["addition", "capacity"], 1, 1,
    p("A bucket can be filled by 3 measuring cylinders as shown. How much water can the bucket hold?") + img(14, 1, 350),
    [
        {"content": "14 litres", "correct": True, "explanation": p("This is the correct option.") + p("Quantity of water that bucket can hold = (1 + 3 + 10) litres = 14 litres")},
        {"content": "17 litres", "correct": False},
        {"content": "13 litres", "correct": False},
        {"content": "10 litres", "correct": False},
    ]))

qs.append(mc_q("Algebra - find value of cap", "ADD-TWO-NUMBERS", "", ["algebra", "addition"], 2, 1,
    p("If ") + img(15, 1, 50) + p(" + ") + img(15, 2, 30) + p(" = 20 and ") + img(15, 2, 30) + p(" + ") + img(15, 2, 30) + p(" + ") + img(15, 2, 30) + p(" = 15, then find the value of ") + img(15, 1, 50) + p("."),
    [
        {"content": "15", "correct": True, "explanation": p("This is the correct option.") + p(f"{img(15, 2, 25)} + {img(15, 2, 25)} + {img(15, 2, 25)} = 15") + p("As, 5 + 5 + 5 = 15") + p(f"So, {img(15, 2, 25)} = 5") + p(f"Also, {img(15, 1, 40)} + {img(15, 2, 25)} = 20") + p(f"Or, {img(15, 1, 40)} + 5 = 20") + p("Or, 15 + 5 = 20") + p(f"So, {img(15, 1, 40)} = 15")},
        {"content": "12", "correct": False},
        {"content": "10", "correct": False},
        {"content": "14", "correct": False},
    ]))

qs.append(mc_q("Place value - identify place of digit 8 in 824", "NUMBERS-COUNT-OBJECTS", "", ["place-value"], 0, 1,
    p("In the number 824, the digit 8 is at _____ place."),
    [
        {"content": "Ones", "correct": False},
        {"content": "Tens", "correct": False},
        {"content": "Hundreds", "correct": True, "explanation": p("This is the correct option.") + p("The digit 8 is at hundreds place in the number 824.")},
        {"content": "None of these", "correct": False},
    ]))

qs.append(mc_q("Pictograph - find total apples and oranges eaten", "ADD-TWO-NUMBERS", "", ["pictograph", "addition"], 1, 1,
    p("How many total apples and oranges were eaten by the group of friends?"),
    [
        {"content": "15", "correct": False},
        {"content": "9", "correct": False},
        {"content": "36", "correct": True, "explanation": p("This is the correct option.") +
         "<div class='scroller-h'><table style='border-collapse:collapse; border:1px solid #ccc;'><tr><th style='border:1px solid #ccc; padding:4px;'>Fruits</th><th style='border:1px solid #ccc; padding:4px;'>Number of fruits eaten</th></tr><tr><td style='border:1px solid #ccc; padding:4px;'>Apple</td><td style='border:1px solid #ccc; padding:4px;'>4 + 4 + 4 + 4 + 4 = 20</td></tr><tr><td style='border:1px solid #ccc; padding:4px;'>Mango</td><td style='border:1px solid #ccc; padding:4px;'>4 + 4 = 8</td></tr><tr><td style='border:1px solid #ccc; padding:4px;'>Kiwi</td><td style='border:1px solid #ccc; padding:4px;'>4 + 4 + 4 = 12</td></tr><tr><td style='border:1px solid #ccc; padding:4px;'>Strawberry</td><td style='border:1px solid #ccc; padding:4px;'>4 + 4 + 4 + 4 + 4 = 20</td></tr><tr><td style='border:1px solid #ccc; padding:4px;'>Orange</td><td style='border:1px solid #ccc; padding:4px;'>4 + 4 + 4 + 4 = 16</td></tr></table></div>" + p("Total number of apples and oranges eaten = 20 + 16 = 36")},
        {"content": "18", "correct": False},
    ]))

qs.append(mc_q("Pictograph - find difference between kiwis and mangoes", "SUB-WP-DIFFERENCE", "", ["pictograph", "subtraction"], 1, 1,
    p("How many more kiwis were eaten than mangoes by the group of friends?"),
    [
        {"content": "1", "correct": False},
        {"content": "4", "correct": True, "explanation": p("This is the correct option.") + p("Number of more kiwis were eaten than mangoes = 12 − 8 = 4")},
        {"content": "5", "correct": False},
        {"content": "2", "correct": False},
    ]))

qs.append(mc_q("Money - identify enough money for 2 crayon packets", "ADD-WP-SUM", "money", ["money", "addition"], 2, 1,
    p("The cost of a crayons packet is shown here. Which of the following options shows enough amount to buy two such packets?") + img(19, 1, 100),
    [
        {"content": opt_img(19, 2, 150), "correct": False, "explanation": p("A. Amount shown = ₹ 10 + ₹ 5 = ₹ 15")},
        {"content": opt_img(19, 3, 150), "correct": False, "explanation": p("B. Amount shown = ₹ 10 + ₹ 10 + ₹ 2 = ₹ 22")},
        {"content": opt_img(19, 4, 150), "correct": True, "explanation": p("This is the correct option.") + p("Cost of 1 crayons packet = ₹ 25") + p("So, cost of two such crayons packets = ₹ 25 + ₹ 25 = ₹ 50") + p("A. Amount shown = ₹ 10 + ₹ 5 = ₹ 15") + p("B. Amount shown = ₹ 10 + ₹ 10 + ₹ 2 = ₹ 22") + p("C. Amount shown = ₹ 20 + ₹ 20 + ₹ 10 = ₹ 50") + p("D. Amount shown = ₹ 5 + ₹ 5 + ₹ 10 = ₹ 20")},
        {"content": opt_img(19, 5, 150), "correct": False, "explanation": p("D. Amount shown = ₹ 5 + ₹ 5 + ₹ 10 = ₹ 20")},
    ]))

qs.append(mc_q("Subtraction - find difference in tree heights", "SUB-WP-DIFFERENCE", "", ["subtraction", "length"], 1, 1,
    p("The difference between the heights of two trees is _____.") + img(20, 1, 200),
    [
        {"content": "5 m", "correct": False},
        {"content": "1 m", "correct": True, "explanation": p("This is the correct option.") + p("Difference between the heights of two trees = (6 − 5) m = 1 m")},
        {"content": "3 m", "correct": False},
        {"content": "2 m", "correct": False},
    ]))

qs.append(mc_q("Abacus - read number on abacus", "NUMBERS-READ-ABACUS", "", ["abacus", "place-value"], 1, 1,
    p("Priyanka asks Savita to tell the number on the given abacus. Which of the following could be the CORRECT answer?") + img(21, 1, 120),
    [
        {"content": "420", "correct": False},
        {"content": "402", "correct": False},
        {"content": "204", "correct": False},
        {"content": "240", "correct": True, "explanation": p("This is the correct option.") + p("There are 2 beads at hundreds place, 4 beads at tens place and 0 beads at ones place. So, the number on the abacus is 240.")},
    ]))

qs.append(mc_q("Multiplication - find total students in quiz", "MULTI-REPEATED-ADD", "", ["multiplication", "word-problem"], 1, 1,
    p("In a school, 4 different teams took part in a quiz competition. Each team had 3 students. How many total students took part in the competition?") + img(22, 1, 120),
    [
        {"content": "15", "correct": False},
        {"content": "10", "correct": False},
        {"content": "14", "correct": False},
        {"content": "12", "correct": True, "explanation": p("This is the correct option.") + p("Number of teams participated = 4") + p("Number of students in each team = 3") + p("So, total number of students took part in the competition = 3 + 3 + 3 + 3 = 12")},
    ]))

qs.append(mc_q("Multiplication - find CDs in 3 boxes", "MULTI-REPEATED-ADD", "", ["multiplication", "word-problem"], 1, 1,
    p("A CD box holds 15 CDs. How many CDs can 3 such boxes hold?") + img(23, 1, 100),
    [
        {"content": "40", "correct": False},
        {"content": "45", "correct": True, "explanation": p("This is the correct option.") + p("Number of CDs, a box can hold = 15") + p("So, number of CDs, 3 such boxes can hold = 15 + 15 + 15 = 45")},
        {"content": "30", "correct": False},
        {"content": "42", "correct": False},
    ]))

qs.append(mc_q("Time - find duration of cab journey", "ELAPSED-TIME", "", ["time", "duration"], 1, 1,
    p("Soham left his friend's home at the time shown in the clock in the evening. He waited 10 minutes for the cab and reached his home at 5:30 p.m. How long was his cab journey?") + img(24, 1, 120),
    [
        {"content": "30 minutes", "correct": False},
        {"content": "20 minutes", "correct": True, "explanation": p("This is the correct option.") + p("Time at which Soham left his friend's home = 5:00 p.m.") + p("Time of waiting for cab = 10 minutes") + p("So, time at which Soham got the cab = 5:10 p.m.") + p("Time at which he reached his home = 5:30 p.m.") + p("So, duration of his cab journey = 5:10 p.m. to 5:30 p.m. = 20 minutes")},
        {"content": "50 minutes", "correct": False},
        {"content": "35 minutes", "correct": False},
    ]))

qs.append(mc_q("Subtraction - find milk left after distribution", "SUB-WP-DIFFERENCE", "3-digit", ["subtraction", "capacity", "word-problem"], 1, 1,
    p("Parul bought 120 litres of milk. She distributed 95 litres of milk to poor children. How much milk is left with her?"),
    [
        {"content": "30 litres", "correct": False},
        {"content": "20 litres", "correct": False},
        {"content": "25 litres", "correct": True, "explanation": p("This is the correct option.") + p("Total quantity of milk bought by Parul = 120 litres") + p("Quantity of milk distributed to poor children = 95 litres") + p("So, quantity of milk left with her = (120 − 95) litres = 25 litres")},
        {"content": "28 litres", "correct": False},
    ]))

qs.append(mc_q("Geometry - find straws and clay balls for cube", "GEOM-RECOGNIZE-3D", "", ["shapes", "3d"], 2, 1,
    p("Priyanka is trying to make a cube using straws and balls of clay. She uses straws for making edges and clay balls for making corners. How many straws and balls of clay will she need?"),
    [
        {"content": "6 straws, 8 balls of clay", "correct": False},
        {"content": "12 straws, 6 balls of clay", "correct": False},
        {"content": "8 straws, 6 balls of clay", "correct": False},
        {"content": "12 straws, 8 balls of clay", "correct": True, "explanation": p("This is the correct option.") + p("The figure formed is a cube which has 12 edges and 8 corners. So, 12 straws and 8 balls of clay will be needed.")},
    ]))

qs.append(mc_q("Number names - identify name of number 534", "NUMBERS-WRITE-NAMES", "3-digit", ["number-names"], 1, 1,
    p("Nidhi bought a purse from the market. The number name for the number written on the purse is _____.") + img(27, 1, 100),
    [
        {"content": "Five hundred forty three", "correct": False},
        {"content": "Four hundred thirty five", "correct": False},
        {"content": "Five hundred thirty four", "correct": True, "explanation": p("This is the correct option.") + p("Number name for the number 534 is five hundred thirty four.")},
        {"content": "Five hundred forty four", "correct": False},
    ]))

qs.append(mc_q("Addition - find weight of Mohit", "ADD-WP-SUM", "2-digit", ["addition", "weight", "word-problem"], 1, 1,
    p("The weight of Sarthak is 28 kg and his brother Mohit is 6 kg heavier than Sarthak. Find the weight of Mohit."),
    [
        {"content": "34 kg", "correct": True, "explanation": p("This is the correct option.") + p("Weight of Sarthak = 28 kg") + p("Weight of Mohit = Weight of Sarthak + 6 kg = 28 kg + 6 kg = 34 kg")},
        {"content": "30 kg", "correct": False},
        {"content": "38 kg", "correct": False},
        {"content": "26 kg", "correct": False},
    ]))

qs.append(mc_q("Subtraction - find more money needed for dress", "SUB-WP-DIFFERENCE", "money", ["subtraction", "money"], 1, 1,
    p("Rinki has two ₹ 100 notes. She wants to buy a dress which costs ₹ 325. How much more money does she need to buy the dress?"),
    [
        {"content": opt_img(29, 1, 200), "correct": False},
        {"content": opt_img(29, 2, 200), "correct": True, "explanation": p("This is the correct option.") + p("Amount of money Rinki has = ₹ 100 + ₹ 100 = ₹ 200") + p("Cost of dress = ₹ 325") + p("So, amount of more money Rinki needed to buy the dress = ₹ 325 − ₹ 200 = ₹ 125, which is shown in option B.")},
        {"content": opt_img(29, 3, 200), "correct": False},
        {"content": opt_img(29, 4, 200), "correct": False},
    ]))

qs.append(mc_q("Addition - find total ribbons in basket", "ADD-WP-SUM", "2-digit", ["addition", "word-problem"], 1, 1,
    p("In a basket, there are 85 red ribbons and 96 blue ribbons. How many total ribbons are there in the basket?"),
    [
        {"content": "175", "correct": False},
        {"content": "191", "correct": False},
        {"content": "186", "correct": False},
        {"content": "181", "correct": True, "explanation": p("This is the correct option.") + p("Number of red ribbons = 85") + p("Number of blue ribbons = 96") + p("So, total number of ribbons in the basket = 85 + 96 = 181")},
    ]))

qs.append(mc_q("Achievers - find difference of fish and parrot", "ADD-TWO-NUMBERS", "", ["achievers", "algebra"], 2, 2,
    p("If ") + img(31, 1, 50) + p(" + ") + img(31, 1, 50) + p(" + ") + img(31, 1, 50) + p(" + ") + img(31, 1, 50) + p(" = 120; ") + img(31, 1, 50) + p(" + ") + img(31, 1, 50) + p(" + ") + img(31, 2, 50) + p(" = 85 and ") + img(31, 2, 50) + p(" + ") + img(31, 2, 50) + p(" + ") + img(31, 3, 50) + p(" = 60, then find the value of ") + img(31, 1, 50) + p(" − ") + img(31, 3, 50) + p("."),
    [
        {"content": "40", "correct": False},
        {"content": "20", "correct": True, "explanation": p("This is the correct option.") + p(f"As, 30 + 30 + 30 + 30 = 120, So, {img(31, 1, 40)} = 30") + p(f"Also, {img(31, 1, 40)} + {img(31, 1, 40)} + {img(31, 2, 40)} = 85, or 30 + 30 + {img(31, 2, 40)} = 85, So, {img(31, 2, 40)} = 25") + p(f"Now, {img(31, 2, 40)} + {img(31, 2, 40)} + {img(31, 3, 40)} = 60, or 25 + 25 + {img(31, 3, 40)} = 60, So, {img(31, 3, 40)} = 10") + p(f"So, {img(31, 1, 40)} − {img(31, 3, 40)} = 30 − 10 = 20")},
        {"content": "30", "correct": False},
        {"content": "35", "correct": False},
    ], totalPoints=2))

qs.append(mc_q("Achievers - arrange in descending weight order", "WEI-OBSERVE-COMPARE-WEIGHT", "", ["achievers", "weight", "ordering"], 2, 2,
    p("Arrange the following in descending order according to their weights and select the CORRECT option.") + img(32, 1, 400),
    [
        {"content": opt_img(32, 2, 200), "correct": False},
        {"content": opt_img(32, 3, 200), "correct": False},
        {"content": opt_img(32, 4, 200), "correct": True, "explanation": p("This is the correct option.") + p("The correct descending order according to their weights is:") + img(32, 4, 250)},
        {"content": opt_img(32, 5, 200), "correct": False},
    ], totalPoints=2))

qs.append(mc_q("Achievers - find number greater than 798", "COMPARE-NUMBERS", "3-digit", ["achievers", "place-value", "comparison"], 2, 2,
    p("Which of the following options shows the number greater than the number shown on the Panda's board?") + img(33, 1, 100),
    [
        {"content": "5 hundreds 8 tens 4 ones", "correct": False, "explanation": p("A. 5 hundreds 8 tens 4 ones = 500 + 80 + 4 = 584 &lt; 798")},
        {"content": "7 hundreds 9 tens 5 ones", "correct": False, "explanation": p("B. 7 hundreds 9 tens 5 ones = 700 + 90 + 5 = 795 &lt; 798")},
        {"content": "Largest 3-digit number", "correct": True, "explanation": p("This is the correct option.") + p("Number shown on Panda's board = 798") + p("C. Largest 3-digit number = 999 &gt; 798")},
        {"content": "6 hundreds 5 tens 8 ones", "correct": False, "explanation": p("D. 6 hundreds 5 tens 8 ones = 600 + 50 + 8 = 658 &lt; 798")},
    ], totalPoints=2))

qs.append(mc_q("Achievers - count straight-line letters and vertical lines", "GEOM-RECOGNIZE-2D", "", ["achievers", "shapes", "counting", "letters"], 2, 2,
    p("Read the given word carefully and answer the following questions.") + p("(p) The number of letters which are made up of only straight lines is _____.") + p("(q) Total number of vertical lines in the given word is _____.") + img(34, 1, 300),
    [
        {"content": "<table style='border-collapse:collapse;'><tr><th style='border:1px solid #ccc; padding:4px;'>(p)</th><th style='border:1px solid #ccc; padding:4px;'>(q)</th></tr><tr><td style='border:1px solid #ccc; padding:4px; text-align:center;'>1</td><td style='border:1px solid #ccc; padding:4px; text-align:center;'>14</td></tr></table>", "correct": False},
        {"content": "<table style='border-collapse:collapse;'><tr><th style='border:1px solid #ccc; padding:4px;'>(p)</th><th style='border:1px solid #ccc; padding:4px;'>(q)</th></tr><tr><td style='border:1px solid #ccc; padding:4px; text-align:center;'>0</td><td style='border:1px solid #ccc; padding:4px; text-align:center;'>15</td></tr></table>", "correct": False},
        {"content": "<table style='border-collapse:collapse;'><tr><th style='border:1px solid #ccc; padding:4px;'>(p)</th><th style='border:1px solid #ccc; padding:4px;'>(q)</th></tr><tr><td style='border:1px solid #ccc; padding:4px; text-align:center;'>2</td><td style='border:1px solid #ccc; padding:4px; text-align:center;'>18</td></tr></table>", "correct": False},
        {"content": "<table style='border-collapse:collapse;'><tr><th style='border:1px solid #ccc; padding:4px;'>(p)</th><th style='border:1px solid #ccc; padding:4px;'>(q)</th></tr><tr><td style='border:1px solid #ccc; padding:4px; text-align:center;'>4</td><td style='border:1px solid #ccc; padding:4px; text-align:center;'>13</td></tr></table>", "correct": True, "explanation": p("This is the correct option.") + p("(p) Letters which are made up of only straight lines are: A, M, E, A i.e., 4 in number.") + p("(q) Total number of vertical lines in the given word = 13")},
    ], totalPoints=2))

qs.append(mc_q("Achievers - find change after shopping", "SUB-WP-DIFFERENCE", "money", ["achievers", "subtraction", "money"], 2, 2,
    p("Navya bought 1 cap, 2 gift boxes, 1 hand bag and 2 belts. If she gave a ₹ 500 note to the shopkeeper, then how much amount will she get back?") + img(35, 1, 500),
    [
        {"content": "₹ 280", "correct": False},
        {"content": "₹ 220", "correct": True, "explanation": p("This is the correct option.") + p("Cost of 1 cap = ₹ 50") + p("Cost of 2 gift boxes = ₹ 40 + ₹ 40 = ₹ 80") + p("Cost of 1 hand bag = ₹ 90") + p("Cost of 2 belts = ₹ 30 + ₹ 30 = ₹ 60") + p("So, total cost of all the items bought = ₹ 50 + ₹ 80 + ₹ 90 + ₹ 60 = ₹ 280") + p("Amount of money given to shopkeeper = ₹ 500") + p("So, amount of money she will get back = ₹ 500 − ₹ 280 = ₹ 220")},
        {"content": "₹ 310", "correct": False},
        {"content": "₹ 200", "correct": False},
    ], totalPoints=2))


data = {
    "paperTitle": "SOF International Mathematics Olympiad 2022-23",
    "contestCode": "class-2",
    "paperYear": 2022,
    "actualPaper": True,
    "paperByConductingBody": True,
    "questions": qs
}

with open(f'{PDF_NAME}.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2, ensure_ascii=False)

print(f"Created {PDF_NAME}.json with {len(qs)} questions")
