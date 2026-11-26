const shasMap = {
    "Zeraim": [["berakhot", "ברכות"], ["peah", "פאה"], ["demai", "דמאי"], ["kilayim", "כלאיים"], ["sheviit", "שביעית"], ["terumot", "תרומות"], ["maasrot", "מעשרות"], ["maaser_sheni", "מעשר שני"], ["challah", "חלה"], ["orlah", "ערלה"], ["bikkurim", "ביכורים"]],
    "Moed": [["shabbat", "שבת"], ["eruvin", "עירובין"], ["pesachim", "פסחים"], ["sheqalim", "שקלים"], ["yoma", "יומא"], ["sukkah", "סוכה"], ["beitzah", "ביצה"], ["rosh_hashanah", "ראש השנה"], ["taanit", "תענית"], ["megillah", "מגילה"], ["moed_katan", "מועד קטן"], ["chagigah", "חגיגה"]],
    "Nashim": [["yevamot", "יבמות"], ["ketubot", "כתובות"], ["nedarim", "נדרים"], ["nazir", "נזיר"], ["sotah", "סוטה"], ["gittin", "גיטין"], ["kiddushin", "קדושין"]],
    "Nezikin": [["bava_kamma", "בבא קמא"], ["bava_metzia", "בבא מציעא"], ["bava_batra", "בבא בתרא"], ["sanhedrin", "סנהדרין"], ["makkot", "מכות"], ["shevuot", "שבועות"], ["eduyot", "עדיות"], ["avodah_zarah", "עבודה זרה"], ["avot", "אבות"], ["horayot", "הוריות"]],
    "Kodashim": [["zevachim", "זבחים"], ["menachot", "מנחות"], ["chullin", "חולין"], ["bekhorot", "בכורות"], ["arakhin", "ערכין"], ["temurah", "תמורה"], ["keritot", "כריתות"], ["meilah", "מעילה"], ["tamid", "תמיד"], ["middot", "מידות"], ["qinnim", "קינים"]],
    "Tohorot": [["keilim", "כלים"], ["oholot", "אהלות"], ["negaim", "נגעים"], ["parah", "פרה"], ["tohorot", "טהרות"], ["mikvaot", "מקואות"], ["niddah", "נידה"], ["makhshirin", "מכשירין"], ["zavim", "זבים"], ["tevul_yom", "טבול יום"], ["yadayim", "ידיים"], ["oktzin", "עוקצין"]]
};
let currentMishnaIndex = -1; // משתנה שיזכור איזו משנה פתוחה עכשיו
let mishnaBank = [];
let originalWords = [];
let displayArray = [];
let solvedIndices = new Set();
let currentHiddenIndex = -1;
let currentSeder = "";
let currentMasechet = "";

function showMasechtot(seder) {
    const targetId = seder + '-container';
    const container = document.getElementById(targetId);
    
    // 1. סגירת כל הסדרים האחרים (אקורדיון)
    document.querySelectorAll('.masechtot-grid').forEach(grid => {
        if (grid.id !== targetId) {
            grid.style.display = 'none';
        }
    });

    // 2. אם הסדר כבר פתוח - סגור אותו. אם סגור - פתח ובנה אותו.
    if (container.style.display === 'grid') {
        container.style.display = 'none';
        return;
    }

    container.innerHTML = ''; // ניקוי תוכן קודם
    container.style.display = 'grid'; // הצגת הגריד
    
    const perekContainer = document.getElementById('perekContainer');
    perekContainer.innerHTML = ''; // ניקוי פרקים ישנים
    
    // 3. בניית כפתורי המסכתות בתוך הגריד של הסדר
    shasMap[seder].forEach(([eng, heb]) => {
        const btn = document.createElement('button');
        btn.className = 'masechet-btn'; 
        btn.textContent = heb;
        btn.onclick = () => loadMasechetData(seder, eng);
        container.appendChild(btn);
    });
}
// הוספנו את הפרמטר shouldAutoSelect
function loadMasechetData(seder, masechet, shouldAutoSelect = false) {
    currentSeder = seder; 
    currentMasechet = masechet;

    document.querySelectorAll('.seder-wrapper').forEach(wrapper => wrapper.style.display = 'none');

    const header = document.getElementById('selection-header');
    const pathSpan = document.getElementById('current-path');
    
    if (header && pathSpan) {
        const sederNames = {
            "Zeraim": "זרעים", "Moed": "מועד", "Nashim": "נשים", 
            "Nezikin": "נזיקין", "Kodashim": "קדשים", "Tohorot": "טהרות"
        };
        const hebSeder = sederNames[seder] || seder;
        const masechetEntry = shasMap[seder].find(m => m[0] === masechet);
        const hebMasechet = masechetEntry ? masechetEntry[1] : masechet;
        
        pathSpan.innerText = `סדר ${hebSeder} > מסכת ${hebMasechet}`;
        header.style.display = 'block';
    }

    const oldScript = document.getElementById('masechet-loader');
    if (oldScript) oldScript.remove();

    const path = `data/${seder}/${masechet}.js`;
    const script = document.createElement('script');
    script.id = 'masechet-loader';
    script.src = path;

    script.onload = () => {
        const varName = "data_" + masechet;
        if (window[varName]) {
            mishnaBank = window[varName];
            initApp(); 
            
            // כאן השינוי הקריטי: זה יקרה רק אם ביקשנו מעבר אוטומטי
            if (shouldAutoSelect && mishnaBank.length > 0) {
                selectMishna(0, mishnaBank[0].title);
            }
        }
    };
    document.head.appendChild(script);
}
// 3. בניית תפריט הפרקים והמשניות
function initApp() {
    if (!mishnaBank || mishnaBank.length === 0) return;
    const perekContainer = document.getElementById('perekContainer');
    perekContainer.innerHTML = '';
    perekContainer.style.display = 'flex';
    
    let structure = {};
    
    // סידור המשניות לפי פרקים
    mishnaBank.forEach((m, idx) => {
        let perekMatch = m.title.match(/פרק ([א-ת0-9]+)/);
        let perek = perekMatch ? perekMatch[1] : "א";
        let perekKey = "פרק " + perek;
        
        if (!structure[perekKey]) structure[perekKey] = [];
        
        let mishnaMatch = m.title.match(/משנה ([א-ת0-9]+)/);
        let mishnaLabel = mishnaMatch ? "משנה " + mishnaMatch[1] : "משנה " + (idx + 1);
        
        structure[perekKey].push({ label: mishnaLabel, fullTitle: m.title, index: idx });
    });

    // יצירת הכפתורים לתצוגה
    for (let perek in structure) {
        let pBtn = document.createElement('button');
        pBtn.className = 'masechet-btn';
        pBtn.textContent = perek;
        
        let mListDiv = document.createElement('div');
        mListDiv.className = 'mishna-list';
        mListDiv.style.display = 'none';
        mListDiv.style.backgroundColor = '#f9f9f9';
        mListDiv.style.padding = '10px';
        mListDiv.style.borderRadius = '5px';

        pBtn.onclick = () => {
            const isVisible = mListDiv.style.display === 'block';
            document.querySelectorAll('.mishna-list').forEach(l => l.style.display = 'none');
            mListDiv.style.display = isVisible ? 'none' : 'block';
        };

        structure[perek].forEach(m => {
            let mItem = document.createElement('div');
            mItem.className = 'mishna-item';
            mItem.style.cursor = 'pointer';
            mItem.style.padding = '5px';
            mItem.textContent = m.label;
            mItem.onclick = () => selectMishna(m.index, m.fullTitle);
            mListDiv.appendChild(mItem);
        });

        perekContainer.appendChild(pBtn);
        perekContainer.appendChild(mListDiv);
    }
    document.getElementById('mishnaDisplay').innerText = "בחר פרק ומשנה";
}

// --- מכאן והלאה לוגיקת המשחק שלך (ללא שינוי) ---

function selectMishna(index, title) {
    currentMishnaIndex = index; // עדכון האינדקס הנוכחי
    const mishna = mishnaBank[index];
    originalWords = mishna.content.trim().split(/\s+/);
    document.getElementById('currentSelectionTitle').textContent = title;
    
    // הסתרת רשימת הפרקים כדי שהמשנה תעלה למעלה
    document.getElementById('perekContainer').style.display = 'none';
    
    resetMishna();
    document.getElementById('gameControls').style.display = "flex";
    document.getElementById('nextMishnaBtn').style.display = "none";
}
function renderMishna() {
    const div = document.getElementById('mishnaDisplay');
    div.innerHTML = "";
    displayArray.forEach((word, i) => {
        const span = document.createElement('span');
        if (i === currentHiddenIndex) {
            span.textContent = "____ ";
            span.style.fontWeight = "bold";
            span.style.color = "#e67e22";
        } else if (solvedIndices.has(i)) {
            span.textContent = originalWords[i] + " ";
            span.style.color = "#27ae60";
        } else {
            span.textContent = word + " ";
        }
        div.appendChild(span);
    });
}

function removeRandomWords() {
    const num = parseInt(document.getElementById('wordsToHide').value) || 1;
    let visibleIndices = [];
    
    displayArray.forEach((word, index) => {
        // התנאי החדש: מוודא שהמילה היא לא קו תחתי, לא נפתרה, וגם לא מכילה סוגריים
        const isHidden = word === "____";
        const isSolved = solvedIndices.has(index);
        const hasParentheses = word.includes('(') || word.includes(')') || word.includes('[') || word.includes(']');
        
        if (!isHidden && !isSolved && !hasParentheses) {
            visibleIndices.push(index);
        }
         const nextBtn = document.getElementById('nextMishnaBtn');
             if (nextBtn) {
                 nextBtn.style.display = 'none';
             }
    });

    if (visibleIndices.length === 0) return;

    for (let i = 0; i < num && visibleIndices.length > 0; i++) {
        let rIdx = Math.floor(Math.random() * visibleIndices.length);
        displayArray[visibleIndices[rIdx]] = "____";
        visibleIndices.splice(rIdx, 1);
    }

    findNextHidden();
    document.getElementById('userInput').disabled = false;
    document.getElementById('feedback').textContent = "";
    renderMishna();
}
function findNextHidden() {
    currentHiddenIndex = displayArray.indexOf("____");
    document.getElementById('inputArea').style.display = (currentHiddenIndex === -1) ? "none" : "block";
    if (currentHiddenIndex !== -1) document.getElementById('userInput').focus();
}

function resetMishna() {
    displayArray = [...originalWords];
    solvedIndices.clear();
    currentHiddenIndex = -1;
    document.getElementById('inputArea').style.display = "none";
    document.getElementById('feedback').textContent = "";
    renderMishna();
    document.getElementById('userInput').disabled = false; // פותח את הנעילה
    document.getElementById('feedback').textContent = "";  // מוחק את ה"אשריך"
    const nextBtn = document.getElementById('nextMishnaBtn');
             if (nextBtn) {
                 nextBtn.style.display = 'none';
             }

}

function superClean(text) {
    return text ? text.replace(/[\u0591-\u05C7]/g, "").replace(/[^\u05D0-\u05EA]/g, "").trim() : "";
}

function checkAnswer() {
    if (currentHiddenIndex === -1) return;
    
    const input = document.getElementById('userInput').value;
    const targetWord = originalWords[currentHiddenIndex];
    const feedback = document.getElementById('feedback');

    // --- תוספת קטנה לאנגלית ---
    const hasEnglish = /[a-zA-Z]/.test(input);
    if (hasEnglish) {
        feedback.textContent = "טעות (מקלדת באנגלית)";
        feedback.style.color = "#e74c3c";
        return; // עוצר הכל כאן
    }
    
    // 1. ניקוי הודעת טעות כשמוחקים/מתקנים (מה שאמרת שעבד טוב)
    if (input.length === 0 || superClean(targetWord).startsWith(superClean(input))) {
        feedback.textContent = "";
    }

    // 2. בדיקה אם המילה הושלמה
    if (superClean(input) === superClean(targetWord)) {
        console.log("1. מילה נכונה זוהתה!");
        displayArray[currentHiddenIndex] = originalWords[currentHiddenIndex];
        solvedIndices.add(currentHiddenIndex);
        document.getElementById('userInput').value = "";
        
        findNextHidden(); 
        console.log("2. האינדקס הבא הוא: " + currentHiddenIndex);
        
        renderMishna();
        console.log("3. רינדור בוצע");

      if (currentHiddenIndex === -1) {
       console.log("4. ניסיון להדפיס אשריך!");
    
      // קודם כל נרנדר פעם אחרונה כדי שהמילה האחרונה תהיה שם
      renderMishna(); 
    
     // עכשיו נכתוב את ההודעה - ונבטל את היכולת של האינפוט להמשיך להריץ דברים
     feedback.innerHTML = '<strong style="color:#27ae60; font-size: 1.2em;">🎊 אשריך! סיימת את המשנה! 🎊</strong>';
     document.getElementById('userInput').disabled = true; // נועל את האינפוט כדי שלא יהיו עוד אירועי oninput
     // --- התוספת החדשה כאן ---
      const nextBtn = document.getElementById('nextMishnaBtn');
      nextBtn.style.display = "block"; 
      nextBtn.onclick = loadNextMishna; 
        // -----------------------

        } else {
            feedback.textContent = "נכון!";
            feedback.style.color = "#2ecc71";
        }
    
    } else if (input.length > 0 && !superClean(targetWord).startsWith(superClean(input))) {
        feedback.textContent = "טעות...";
        feedback.style.color = "#e74c3c";
    }
}
function backToMenu() {
    // 1. הצגת הסדרים חזרה
    document.querySelectorAll('.seder-wrapper').forEach(wrapper => {
        wrapper.style.display = 'block';
    });

    // 2. הסתרת הכותרת של ה"נתיב" (סדר > מסכת)
    const header = document.getElementById('selection-header');
    if (header) header.style.display = 'none';

    // 3. הסתרת אזור המשחק והכותרת של המשנה הספציפית
    document.getElementById('gameControls').style.display = 'none';
    document.getElementById('currentSelectionTitle').textContent = ''; 
    
    // 4. איפוס והסתרת הפרקים
    const perekContainer = document.getElementById('perekContainer');
    if (perekContainer) {
        perekContainer.innerHTML = '';
        perekContainer.style.display = 'none';
    }

    // 5. ניקוי טקסט המשנה
    document.getElementById('mishnaDisplay').innerText = "בחר סדר ומסכת כדי להתחיל";
    // 1. העלמת כל אזור ההקלדה מהמסך
    document.getElementById('inputArea').style.display = 'none';

   // 2. ניקוי הטקסט בתוך התיבה (כדי שלא יישאר מהפעם הקודמת)
   document.getElementById('userInput').value = '';

   // 3. ניקוי הודעת ה"אשריך" או ה"טעות"
   document.getElementById('feedback').textContent = '';
   // ניקוי הכפתור משנה הבאה:
   const nextBtn = document.getElementById('nextMishnaBtn');
   if (nextBtn) nextBtn.style.display = 'none';
         
}
function loadNextMishna() {
    if (currentMishnaIndex < mishnaBank.length - 1) {
        const nextIndex = currentMishnaIndex + 1;
        selectMishna(nextIndex, mishnaBank[nextIndex].title);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
        const next = getNextMasechetInfo();
        if (next) {
            // כאן אנחנו שולחים true - כי זה מעבר אוטומטי
            loadMasechetData(next.seder, next.masechet, true);
        } else {
            alert("חזק חזק ונתחזק! סיימת את כל ששת סדרי משנה!");
            document.getElementById('nextMishnaBtn').style.display = "none";
        }
    }
}
function getNextMasechetInfo() {
    const sedarimOrder = ["Zeraim", "Moed", "Nashim", "Nezikin", "Kodashim", "Tohorot"];
    const masechtotInSeder = shasMap[currentSeder];
    const currentMasechetIndex = masechtotInSeder.findIndex(m => m[0] === currentMasechet);

    if (currentMasechetIndex < masechtotInSeder.length - 1) {
        return { seder: currentSeder, masechet: masechtotInSeder[currentMasechetIndex + 1][0] };
    }

    const currentSederIndex = sedarimOrder.indexOf(currentSeder);
    if (currentSederIndex < sedarimOrder.length - 1) {
        const nextSeder = sedarimOrder[currentSederIndex + 1];
        return { seder: nextSeder, masechet: shasMap[nextSeder][0][0] };
    }
    return null;
}