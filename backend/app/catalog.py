SKILL_TAGS = [
    {"id": "letter_sound_bd", "label": "Letter-sound / b–d confusion"},
    {"id": "word_reading", "label": "Simple word reading"},
    {"id": "counting", "label": "Counting and number sense"},
    {"id": "engagement", "label": "Engagement or attendance"},
    {"id": "other", "label": "Other"},
]

SKILL_LABELS = {item["id"]: item["label"] for item in SKILL_TAGS}

PROGRAM_GOAL = (
    "Children in Grades 1 to 3 should leave each week able to take one clear step in foundational reading or number sense. "
    "In this period, children should become able to tell the letters b and d apart and use known sounds in short words. "
    "Where counting is still unsteady, children should count and compare small groups of objects."
)

CENTRES = [
    {
        "name": "Shanti Nagar",
        "location_note": "Lane behind the community hall",
        "photo_url": "https://images.pexels.com/photos/35152622/pexels-photo-35152622.jpeg?auto=compress&cs=tinysrgb&w=1600",
        "photo_credit": "Teghra Dacchin Tola, Pexels",
        "photo_credit_url": "https://www.pexels.com/photo/rural-classroom-with-children-learning-in-india-35152622/",
    },
    {
        "name": "Indira Colony",
        "location_note": "Room above the ration shop",
        "photo_url": "https://images.pexels.com/photos/15119089/pexels-photo-15119089.jpeg?auto=compress&cs=tinysrgb&w=1400",
        "photo_credit": "Pallav Suthar, Pexels",
        "photo_credit_url": "https://www.pexels.com/photo/children-studying-in-rural-school-15119089/",
    },
    {
        "name": "Riverside",
        "location_note": "Shaded courtyard by the temple lane",
        "photo_url": "https://images.pexels.com/photos/31864392/pexels-photo-31864392.jpeg?auto=compress&cs=tinysrgb&w=1400",
        "photo_credit": "Bhupindra International Public School, Pexels",
        "photo_credit_url": "https://www.pexels.com/photo/children-studying-in-primary-school-classroom-31864392/",
    },
]

SUGGESTIONS = {
    "letter_sound_bd": [
        "Try a 5-minute b and d sorting game with picture cards. Ask children to say the sound while tracing the letter in the air. Repeat this daily for one week before returning to word reading.",
        "Keep a small set of b and d cards on the mat. Each child sorts three cards and says the sound aloud before the story starts.",
    ],
    "word_reading": [
        "Choose four short words from today’s story. Read them together, then ask two children to find the same word on the page.",
        "After the story, spend five minutes on words the group can already sound out, before introducing a new word.",
    ],
    "counting": [
        "Put ten stones in a line. Ask the group to count aloud, then hide two and ask how many are left.",
        "Show two small piles and ask which has more, before anyone writes a numeral.",
    ],
    "engagement": [
        "Open with a two-minute story the group already likes, then take attendance by name while they settle.",
        "If a few children arrive late, repeat the first instruction once rather than restarting the whole activity.",
    ],
    "other": [
        "Note the exact error one child makes, and repeat that small step with the group the next day.",
        "Write what you saw in the session, so a single hard day can be told apart from a pattern.",
    ],
}

SAMPLE_SESSIONS = [
    {
        "centre": "Shanti Nagar",
        "days_ago": 20,
        "present": 22,
        "tag": "letter_sound_bd",
        "observation": "Most children still mix up b and d when they try short words on the board.",
    },
    {
        "centre": "Indira Colony",
        "days_ago": 18,
        "present": 19,
        "tag": "letter_sound_bd",
        "observation": "The group enjoyed the story. Several children pointed to d when asked to find b.",
    },
    {
        "centre": "Riverside",
        "days_ago": 16,
        "present": 21,
        "tag": "counting",
        "observation": "Counting objects to 10 was steady. A few children needed help with more and less.",
    },
    {
        "centre": "Shanti Nagar",
        "days_ago": 13,
        "present": 23,
        "tag": "letter_sound_bd",
        "observation": "Attendance was full. Letter practice again showed b and d confusion in about half the group.",
    },
    {
        "centre": "Indira Colony",
        "days_ago": 12,
        "present": 18,
        "tag": "word_reading",
        "observation": "Three children read the short words. Most of the group stopped at the first letter.",
    },
    {
        "centre": "Riverside",
        "days_ago": 9,
        "present": 20,
        "tag": "letter_sound_bd",
        "observation": "The same b and d mix-up came up again. We did not do a word-reading check.",
    },
    {
        "centre": "Shanti Nagar",
        "days_ago": 6,
        "present": 24,
        "tag": "letter_sound_bd",
        "observation": "All children were present. Oral practice was lively, and b and d is still the sticking point.",
    },
    {
        "centre": "Indira Colony",
        "days_ago": 5,
        "present": 20,
        "tag": "engagement",
        "observation": "Two children were absent. The group asked to hear the same story again.",
    },
    {
        "centre": "Riverside",
        "days_ago": 3,
        "present": 22,
        "tag": "counting",
        "observation": "Number games went well today. No reading check was recorded.",
    },
    {
        "centre": "Shanti Nagar",
        "days_ago": 2,
        "present": 23,
        "tag": "letter_sound_bd",
        "observation": "Children still swap b and d, both when they write and when they trace the letter in the air.",
    },
]
