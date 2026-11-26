import re
import requests
import json
import os
import time


def num_to_hebrew(n):

    if n == 15: return "טו"
    if n == 16: return "טז"
    units = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"]
    tens = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"]
    return tens[n // 10] + units[n % 10]


def fetch_masechet_by_chapters(eng_name, heb_name, num_chapters):
    masechet_data = []

    for p_idx in range(1, num_chapters + 1):
        print(f"מושך: {heb_name} פרק {num_to_hebrew(p_idx)}...")
        url = f"https://www.sefaria.org/api/texts/Mishnah_{eng_name}.{p_idx}?context=0"

        try:
            response = requests.get(url, timeout=10)
            data = response.json()
            hebrew_texts = data.get('he', [])

            for m_idx, text in enumerate(hebrew_texts):
                if text and isinstance(text, str):
                    clean_text = text.replace("<b>", "").replace("</b>", "").replace("<br>", " ")
                    # זו השורה החדשה שאתה צריך להוסיף כדי שהסוגריים ימחקו:
                    clean_text = re.sub(r'\(.*?\)|\[.*?\]', '', clean_text)

                    # וזו שורה שמוודאת שלא נשארו רווחים כפולים:
                    clean_text = " ".join(clean_text.split())
                    masechet_data.append({
                        "title": f"מסכת {heb_name} פרק {num_to_hebrew(p_idx)} משנה {num_to_hebrew(m_idx + 1)}",
                        "content": clean_text
                    })
            time.sleep(0.3)  # מנוחה קצרה בין פרקים
        except Exception as e:
            print(f"שגיאה בפרק {p_idx}: {e}")

    return masechet_data


def run_factory():
    # רשימת כל הש"ס מחולקת לפי סדרים
    shas = {
        "Zeraim": [
            ("Berakhot", "ברכות", 9), ("Peah", "פאה", 8), ("Demai", "דמאי", 7),
            ("Kilayim", "כלאיים", 9), ("Sheviit", "שביעית", 10), ("Terumot", "תרומות", 11),
            ("Maasrot", "מעשרות", 5), ("Maaser_Sheni", "מעשר שני", 5), ("Challah", "חלה", 4),
            ("Orlah", "ערלה", 3), ("Bikkurim", "ביכורים", 4)
        ],
        "Moed": [
            ("Shabbat", "שבת", 24), ("Eruvin", "עירובין", 10), ("Pesachim", "פסחים", 10),
            ("Sheqalim", "שקלים", 8), ("Yoma", "יומא", 8), ("Sukkah", "סוכה", 5),
            ("Beitzah", "ביצה", 5), ("Rosh_Hashanah", "ראש השנה", 4), ("Taanit", "תענית", 4),
            ("Megillah", "מגילה", 4), ("Moed_Katan", "מועד קטן", 3), ("Chagigah", "חגיגה", 3)
        ],
        "Nashim": [
            ("Yevamot", "יבמות", 16), ("Ketubot", "כתובות", 13), ("Nedarim", "נדרים", 11),
            ("Nazir", "נזיר", 9), ("Sotah", "סוטה", 9), ("Gittin", "גיטין", 9), ("Kiddushin", "קידושין", 4)
        ],
        "Nezikin": [
            ("Bava_Kamma", "בבא קמא", 10), ("Bava_Metzia", "בבא מציעא", 10), ("Bava_Batra", "בבא בתרא", 10),
            ("Sanhedrin", "סנהדרין", 11), ("Makkot", "מכות", 3), ("Shevuot", "שבועות", 8),
            ("Eduyot", "עדיות", 8), ("Avodah_Zarah", "עבודה זרה", 5), ("Avot", "אבות", 6), ("Horayot", "הוריות", 3)
        ],
        "Kodashim": [
            ("Zevachim", "זבחים", 13), ("Menachot", "מנחות", 13), ("Chullin", "חולין", 12),
            ("Bekhorot", "בכורות", 9), ("Arakhin", "ערכין", 9), ("Temurah", "תמורה", 7),
            ("Keritot", "כריתות", 6), ("Meilah", "מעילה", 6), ("Tamid", "תמיד", 7),
            ("Middot", "מידות", 5), ("Qinnim", "קינים", 3)
        ],
        "Tohorot": [
            ("Keilim", "כלים", 30), ("Oholot", "אהלות", 18), ("Negaim", "נגעים", 14),
            ("Parah", "פרה", 12), ("Tohorot", "טהרות", 10), ("Mikvaot", "מקואות", 10),
            ("Niddah", "נידה", 10), ("Makhshirin", "מכשירין", 6), ("Zavim", "זבים", 5),
            ("Tevul_Yom", "טבול יום", 4), ("Yadayim", "ידיים", 4), ("Oktzin", "עוקצין", 3)
        ]
    }

    for seder_name, masechtot in shas.items():
        # יצירת תיקייה לכל סדר (למשל data/Zeraim)
        seder_path = os.path.join('data', seder_name)
        if not os.path.exists(seder_path):
            os.makedirs(seder_path)

        for eng, heb, chapters in masechtot:
            print(f"\n--- סדר {seder_name}: מסכת {heb} ---")
            data = fetch_masechet_by_chapters(eng, heb, chapters)

            if data:
                filename = os.path.join(seder_path, f"{eng.lower()}.js")
                with open(filename, "w", encoding="utf-8") as f:
                    f.write(f"const data_{eng.lower()} = ")
                    json.dump(data, f, ensure_ascii=False, indent=4)
                    f.write(";")
                print(f"נשמר: {filename}")


if __name__ == "__main__":
    run_factory()