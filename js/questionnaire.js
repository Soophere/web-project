/* =====================================================================
   questionnaire.js  -  Feedback form validation (questionnaire.html)
   ---------------------------------------------------------------------
   We check the form with our OWN rules (regular expressions = patterns).
   Every rule is different:

     Field             Rule
     ---------------   -------------------------------------------------
     Full name         2 to 4 words, letters only (English or Arabic)
     Email             name@domain.ext  (ext = 2 or more letters)
     Phone             Omani mobile: 8 digits starting with 7 or 9,
                       "+968" or "00968" in front is allowed
     Membership no.    optional, but if written: NSH- and 4 digits
     Visit date        a real date, not in the future, not before 2024
     Rating            one of the 5 radio buttons must be chosen
     Liked             at least ONE checkbox must be ticked
     Comment           15 to 500 characters and NO web links

   How it works:
   - Each field has its own "check" function. It returns an error
     message (text) when the value is wrong, or "" when it is correct.
   - showResult() colours the field red (is-invalid) or green (is-valid)
     using Bootstrap classes and writes the message under the field.
   - The fields are checked while the user types (event "input"), and
     all of them again when the user presses "Send Feedback".
   - If everything is correct, the form is sent to feedback.php, which
     saves the answers in MySQL and shows a thank-you page (Part IV).
   ===================================================================== */


/* ---------- 1. The patterns (regular expressions) ----------
   ^ = start of the text, $ = end of the text
   [ ] = one of these characters, { } = how many times, ? = optional,
   + = one or more times, \d = a digit (0-9)                           */

// one word = letters only. A-Z, a-z and the Arabic letters (\u0621 to \u064A)
// the name = one word, then 1 to 3 more words with ONE space before each
var namePattern = /^[A-Za-z\u0621-\u064A]{2,}( [A-Za-z\u0621-\u064A]{2,}){1,3}$/;

// letters/digits/dots before the @, a domain, a dot, then 2+ letters
var emailPattern = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

// optional +968 or 00968, then 7 or 9, then exactly 7 more digits
var phonePattern = /^(\+968|00968)?[79]\d{7}$/;

// the letters NSH, a dash, then exactly 4 digits (e.g. NSH-1024)
var memberPattern = /^NSH-\d{4}$/;

// a web link: http:// or https:// or www. (we do NOT allow links in comments)
var linkPattern = /(https?:\/\/|www\.)/i;


/* ---------- 2. One check function for each field ---------- */

function checkName() {
    var value = document.getElementById("fbName").value.trim();
    if (value == "") {
        return "Please write your name.";
    }
    if (namePattern.test(value) == false) {
        return "Write 2 to 4 words using letters only, e.g. Salim Al Habsi.";
    }
    return "";                                   // "" = no error
}

function checkEmail() {
    var value = document.getElementById("fbEmail").value.trim();
    if (value == "") {
        return "Please write your email.";
    }
    if (emailPattern.test(value) == false) {
        return "This email is not correct. Example: salim@gmail.com";
    }
    return "";
}

function checkPhone() {
    // remove spaces first, so "9123 4567" is also accepted
    var value = document.getElementById("fbPhone").value.replace(/\s/g, "");
    if (value == "") {
        return "Please write your phone number.";
    }
    if (phonePattern.test(value) == false) {
        return "Use an Omani mobile number: 8 digits starting with 7 or 9 (you can add +968).";
    }
    return "";
}

function checkMember() {
    var value = document.getElementById("fbMember").value.trim().toUpperCase();
    // this field is OPTIONAL: an empty value is correct
    if (value == "") {
        return "";
    }
    if (memberPattern.test(value) == false) {
        return "The membership number looks like NSH-1024 (NSH, a dash and 4 digits).";
    }
    return "";
}

function checkDate() {
    var value = document.getElementById("fbDate").value;      // "2026-11-20" or ""
    if (value == "") {
        return "Please choose the date of your last visit.";
    }
    // "T00:00:00" = midnight in OUR time zone (without it the browser uses London time,
    // and early in the morning in Oman today's date would count as "the future")
    var visit = new Date(value + "T00:00:00");
    var today = new Date();
    today.setHours(0, 0, 0, 0);                              // today at midnight
    var first = new Date("2024-01-01T00:00:00");             // the gym opened in 2024
    if (visit > today) {
        return "The date cannot be in the future.";
    }
    if (visit < first) {
        return "The date cannot be before 2024.";
    }
    return "";
}

function checkRating() {
    // querySelector finds the radio button that is checked (or null if none)
    var chosen = document.querySelector('input[name="rating"]:checked');
    if (chosen == null) {
        return "Please choose a rating from 1 to 5.";
    }
    return "";
}

function checkLiked() {
    // count how many checkboxes with name="liked[]" are ticked ([] lets PHP read them as an array)
    var ticked = document.querySelectorAll('input[name="liked[]"]:checked');
    if (ticked.length == 0) {
        return "Please tick at least one thing you liked.";
    }
    return "";
}

function checkComment() {
    var value = document.getElementById("fbComment").value.trim();
    if (value.length < 15) {
        return "Please write at least 15 characters (you wrote " + value.length + ").";
    }
    if (value.length > 500) {
        return "Please write 500 characters or less.";
    }
    if (linkPattern.test(value)) {
        return "Please do not add web links in the comment.";
    }
    return "";
}


/* ---------- 3. showResult(): colour a field and write the message ----------
   fieldId   = id of the input (or of the group of radio buttons / checkboxes)
   messageId = id of the <div class="invalid-feedback"> under the field
   message   = the text from a check function ("" = correct)              */
function showResult(fieldId, messageId, message) {
    var field = document.getElementById(fieldId);
    var box = document.getElementById(messageId);

    if (message == "") {
        field.classList.remove("is-invalid");
        field.classList.add("is-valid");         // green border
        box.textContent = "";
        return true;
    } else {
        field.classList.remove("is-valid");
        field.classList.add("is-invalid");       // red border + shows the message
        box.textContent = message;
        return false;
    }
}


/* ---------- 4. A list of all the fields, so we can loop over them ----------
   each item: [ id of the field, id of the message box, its check function ] */
var allChecks = [
    ["fbName", "nameError", checkName],
    ["fbEmail", "emailError", checkEmail],
    ["fbPhone", "phoneError", checkPhone],
    ["fbMember", "memberError", checkMember],
    ["fbDate", "dateError", checkDate],
    ["ratingGroup", "ratingError", checkRating],
    ["likedGroup", "likedError", checkLiked],
    ["fbComment", "commentError", checkComment]
];

// checks ONE item of the list above
function checkOne(item) {
    var message = item[2]();                     // call the check function
    return showResult(item[0], item[1], message);
}


/* ---------- 5. Check while the user types ----------
   For every field we listen for "input" (typing) and "change" (clicking).
   We use a function that returns a function, so each listener remembers
   its own item from the list.                                            */
function makeListener(item) {
    return function () {
        checkOne(item);
    };
}

for (var i = 0; i < allChecks.length; i++) {
    var element = document.getElementById(allChecks[i][0]);
    element.addEventListener("input", makeListener(allChecks[i]));
    element.addEventListener("change", makeListener(allChecks[i]));
}


/* ---------- 6. Live counters (dynamic text) ---------- */

// the slider value is written next to the slider
document.getElementById("fbRecommend").addEventListener("input", function () {
    document.getElementById("recommendValue").textContent = this.value;
});

// how many characters are in the comment box
document.getElementById("fbComment").addEventListener("input", function () {
    document.getElementById("charCount").textContent = this.value.length + " / 500";
});


/* ---------- 7. validateFeedback(): check ALL fields before sending ----------
   Part IV: this is the second of our two validation functions (the first is
   validateRegistration() in js/plans.js). It runs when the user presses
   "Send Feedback":
     - every field is checked with its own rule (required, patterns,
       length, range, logical rules like "not in the future")
     - wrong answers: red message under the field, a red box at the top,
       and the form is NOT sent
     - all correct: the form is sent to feedback.php (PHP + MySQL)          */
function validateFeedback(event) {
    var allOk = true;
    var firstWrong = null;

    for (var i = 0; i < allChecks.length; i++) {
        var ok = checkOne(allChecks[i]);
        if (ok == false) {
            allOk = false;
            if (firstWrong == null) {
                firstWrong = allChecks[i][0];    // remember the first wrong field
            }
        }
    }

    if (allOk == false) {
        event.preventDefault();                  // stop: do not send wrong answers to the server
        // scroll to the first wrong field so the user can fix it
        document.getElementById(firstWrong).scrollIntoView({ behavior: "smooth", block: "center" });
        document.getElementById("formError").classList.remove("d-none");   // show the red alert
        return false;
    }

    document.getElementById("formError").classList.add("d-none");          // hide the red alert
    // the phone may have spaces ("9123 4567"): send it without spaces
    var phone = document.getElementById("fbPhone");
    phone.value = phone.value.replace(/\s/g, "");
    return true;                                 // the browser now sends the form to feedback.php
}

// remove the green and red colours from all fields
function clearColours() {
    for (var i = 0; i < allChecks.length; i++) {
        var field = document.getElementById(allChecks[i][0]);
        field.classList.remove("is-valid");
        field.classList.remove("is-invalid");
    }
    document.getElementById("formError").classList.add("d-none");
}


/* ---------- 8. Connect the form ---------- */
document.getElementById("feedbackForm").addEventListener("submit", validateFeedback);
document.getElementById("feedbackForm").addEventListener("reset", clearColours);

// the date field cannot go past today: we set its "max" to today's date
// (the date field needs the format YYYY-MM-DD, e.g. 2026-11-21)
var now = new Date();
var month = String(now.getMonth() + 1).padStart(2, "0");   // months start at 0, so +1
var day = String(now.getDate()).padStart(2, "0");          // "5" becomes "05"
document.getElementById("fbDate").max = now.getFullYear() + "-" + month + "-" + day;
