"use strict";

const fs = require("fs-extra");
const path = require("path");

const DATA_DIR = path.join(__dirname, "../data");
const PET_FILE = path.join(DATA_DIR, "pets.json");
const AUTO_FILE = path.join(DATA_DIR, "pet_auto.json");

fs.ensureDirSync(DATA_DIR);

let db = {};
let AUTO = {};

try {
    db = fs.existsSync(PET_FILE)
        ? fs.readJsonSync(PET_FILE)
        : {};
} catch (e) {
    db = {};
}

try {
    AUTO = fs.existsSync(AUTO_FILE)
        ? fs.readJsonSync(AUTO_FILE)
        : {};
} catch (e) {
    AUTO = {};
}

/* =========================================================
 * SAVE
 * ========================================================= */

function save() {
    try {
        fs.writeJsonSync(PET_FILE, db, {
            spaces: 2
        });
    } catch (e) {
        console.error("[PET SAVE]", e);
    }
}

function saveAuto() {
    try {
        const data = {};

        for (const id of Object.keys(AUTO)) {
            const a = AUTO[id];

            data[id] = {
                enabled: !!a.enabled,
                userID: String(a.userID || id),
                threadID: String(a.threadID || ""),
                interval: Number(a.interval) || 3000,
                startedAt: Number(a.startedAt) || Date.now(),
                runs: Number(a.runs) || 0,
                farmGold: Number(a.farmGold) || 0,
                dropped: Number(a.dropped) || 0,
                sold: Number(a.sold) || 0,
                soldGold: Number(a.soldGold) || 0
            };
        }

        fs.writeJsonSync(AUTO_FILE, data, {
            spaces: 2
        });
    } catch (e) {
        console.error("[AUTO SAVE]", e);
    }
}

/* =========================================================
 * UTILS
 * ========================================================= */

const rand = (a, b) =>
    Math.floor(Math.random() * (b - a + 1)) + a;

const pick = arr =>
    arr[Math.floor(Math.random() * arr.length)];

const fmt = n =>
    Number(n || 0).toLocaleString("en-US");

function sleep(ms) {
    return new Promise(resolve =>
        setTimeout(resolve, ms)
    );
}

function send(api, threadID, body) {
    return new Promise(resolve => {
        try {
            api.sendMessage(
                {
                    body: String(body)
                },
                threadID,
                (err, info) => {
                    if (err)
                        console.error("[PET SEND]", err);

                    resolve(info || null);
                }
            );
        } catch (e) {
            console.error("[PET SEND]", e);
            resolve(null);
        }
    });
}

function unsend(api, messageID) {
    if (
        !messageID ||
        !api ||
        typeof api.unsendMessage !== "function"
    )
        return;

    try {
        api.unsendMessage(
            messageID,
            err => {
                if (err)
                    console.error("[PET UNSEND]", err);
            }
        );
    } catch (e) {
        console.error("[PET UNSEND]", e);
    }
}

function getName(api, uid) {
    return new Promise(resolve => {
        if (
            !api ||
            typeof api.getUserInfo !== "function"
        )
            return resolve("Người chơi");

        api.getUserInfo(
            String(uid),
            (err, data) => {
                if (err || !data)
                    return resolve("Người chơi");

                const u =
                    data[String(uid)] ||
                    data[uid];

                resolve(
                    u && u.name
                        ? String(u.name)
                        : "Người chơi"
                );
            }
        );
    });
}

/* =========================================================
 * PET
 * ========================================================= */

const PET_HP_BASE = 1000000;

const PETS = {
    dragon: {
        name: "Rồng Lửa",
        icon: "🐉",
        element: "Lửa",
        hp: PET_HP_BASE,
        atk: 1650,
        def: 1340,
        magic: 1000,
        crit: 18,
        physical: 800,
        skill: [
            "Thiên Hỏa Kích",
            "🔥",
            1.2,
            10
        ]
    },

    deer: {
        name: "Hươu Gaia",
        icon: "🦌",
        element: "Cỏ",
        hp: PET_HP_BASE,
        atk: 1700,
        def: 1357,
        magic: 950,
        crit: 18,
        physical: 825,
        skill: [
            "Đại Địa Chấn",
            "🌿",
            1.1,
            0
        ]
    },

    jellyfish: {
        name: "Sứa Băng",
        icon: "🪼",
        element: "Nước",
        hp: PET_HP_BASE,
        atk: 1780,
        def: 1320,
        magic: 1150,
        crit: 20,
        physical: 790,
        skill: [
            "Băng Ngục",
            "❄️",
            1.15,
            0
        ]
    },

    bull_rally: {
        name: "Bò Húc Rally",
        icon: "🐂",
        element: "Chiến",
        hp: PET_HP_BASE,
        atk: 2050,
        def: 1600,
        magic: 700,
        crit: 15,
        physical: 1100,
        skill: [
            "Cuồng Húc",
            "🐂",
            1.25,
            5
        ]
    },

    guardian_def: {
        name: "Tete",
        icon: "🛡️",
        element: "Kim",
        hp: PET_HP_BASE,
        atk: 1450,
        def: 2300,
        magic: 1300,
        crit: 10,
        physical: 850,
        skill: [
            "Thành Lũy Hộ Vệ",
            "🛡️",
            1.05,
            0
        ]
    }
};

const PET_ALIAS = {
    dragon: "dragon",
    rong: "dragon",
    "rồng": "dragon",
    "rồng lửa": "dragon",

    deer: "deer",
    huou: "deer",
    "hươu": "deer",
    "hươu gaia": "deer",

    jellyfish: "jellyfish",
    sua: "jellyfish",
    "sứa": "jellyfish",
    "sứa băng": "jellyfish",

    bull: "bull_rally",
    rally: "bull_rally",
    bull_rally: "bull_rally",
    bullrally: "bull_rally",
    bo: "bull_rally",
    "bò": "bull_rally",
    "bò húc": "bull_rally",

    tete: "guardian_def",
    guardian: "guardian_def",
    guardian_def: "guardian_def",
    guardiandef: "guardian_def",
    def: "guardian_def",
    hopve: "guardian_def",
    "hộ vệ": "guardian_def"
};

const PET_COST = 500000;

const ELEMENT_COUNTER = {
    "Lửa": "Cỏ",
    "Cỏ": "Nước",
    "Nước": "Lửa"
};

function getCounterElement(element) {
    return ELEMENT_COUNTER[element] || null;
}

function isCounter(attacker, defender) {
    if (!attacker || !defender)
        return false;

    return (
        getCounterElement(attacker.element) ===
        defender.element
    );
}

/* =========================================================
 * EQUIPMENT
 * ========================================================= */

const SLOTS = {
    helmet: ["Mũ", "🪖"],
    armor: ["Áo", "🛡️"],
    pants: ["Quần", "👖"],
    shoes: ["Giày", "👢"],
    gloves: ["Găng", "🥊"],
    sword: ["Kiếm", "⚔️"],
    bow: ["Cung", "🏹"]
};

const SLOT_LIST = Object.keys(SLOTS);

const NORMAL_RARITY = [
    ["Thường", "⚪", 55],
    ["Hiếm", "🔵", 25],
    ["Sử thi", "🟣", 12],
    ["Huyền thoại", "🟠", 6],
    ["Thần thoại", "🔴", 2]
];

const RARITY_PRICE = {
    "Thường": 5000,
    "Hiếm": 15000,
    "Sử thi": 40000,
    "Huyền thoại": 100000,
    "Thần thoại": 250000,
    "Cổ đại": 1000000
};

const ANCIENT = [
    ["⚔️", "Kiếm Cổ Đại", "sword"],
    ["🏹", "Cung Cổ Đại", "bow"],
    ["🛡️", "Giáp Cổ Đại", "armor"],
    ["🪖", "Mũ Cổ Đại", "helmet"],
    ["👖", "Quần Cổ Đại", "pants"],
    ["👢", "Giày Cổ Đại", "shoes"],
    ["🥊", "Găng Cổ Đại", "gloves"]
];

const STATS = [
    "HP",
    "Sát thương chí mạng",
    "Tỉ lệ chí mạng",
    "Sát thương chuẩn",
    "Xuyên giáp",
    "Sát thương phép",
    "Trời Giáng",
    "Kháng phép",
    "Hấp thụ"
];

const HIDDEN_STATS = [
    {
        key: "thienLoi",
        name: "Thiên Lôi",
        icon: "⚡",
        type: "damage",
        min: 1500,
        max: 3500
    },
    {
        key: "huyetSat",
        name: "Huyết Sát",
        icon: "🩸",
        type: "damage",
        min: 1000,
        max: 3000
    },
    {
        key: "baoKich",
        name: "Bạo Kích",
        icon: "💥",
        type: "crit",
        min: 5,
        max: 15
    },
    {
        key: "xuyenTam",
        name: "Xuyên Tâm",
        icon: "🗡️",
        type: "damage",
        min: 1200,
        max: 3200
    },
    {
        key: "cuongNo",
        name: "Cuồng Nộ",
        icon: "🔥",
        type: "damage",
        min: 1000,
        max: 2800
    },
    {
        key: "hoMenh",
        name: "Hộ Mệnh",
        icon: "🛡️",
        type: "def",
        min: 5,
        max: 12
    },
    {
        key: "doatMenh",
        name: "Đoạt Mệnh",
        icon: "☠️",
        type: "damage",
        min: 1500,
        max: 4000
    }
];

function getHiddenStat(key) {
    return HIDDEN_STATS.find(
        x => x.key === key
    );
}

function randomHiddenStat() {
    const h = pick(HIDDEN_STATS);

    return {
        key: h.key,
        name: h.name,
        icon: h.icon,
        value: rand(h.min, h.max)
    };
}

function hiddenStatText(item) {
    if (
        !item ||
        !item.hiddenStat
    )
        return "🔮 Chỉ số ẩn: ❌";

    const h =
        getHiddenStat(
            item.hiddenStat.key
        );

    if (!h)
        return "🔮 Chỉ số ẩn: ❌";

    return (
        "🔮 Chỉ số ẩn: " +
        h.icon +
        " " +
        h.name +
        " +" +
        fmt(item.hiddenStat.value)
    );
}

/* =========================================================
 * NEW PET
 * ========================================================= */

function newPet(type = "dragon") {
    const p =
        PETS[type] ||
        PETS.dragon;

    return {
        id:
            Date.now() +
            "_" +
            Math.random()
                .toString(36)
                .slice(2),

        petType: type,
        name: p.name,
        icon: p.icon,
        element: p.element,

        level: 1,
        exp: 0,

        /*
         * HP PET = 1.000.000
         */
        hp: PET_HP_BASE,

        atk: p.atk,
        def: p.def,
        magic: p.magic,
        crit: p.crit,
        physical: p.physical,

        equipment: {
            helmet: null,
            armor: null,
            pants: null,
            shoes: null,
            gloves: null,
            sword: null,
            bow: null
        }
    };
}

/* =========================================================
 * ITEM POWER
 * ========================================================= */

function rarityPower(rarity) {
    return {
        "Thường": 1000,
        "Hiếm": 3000,
        "Sử thi": 7000,
        "Huyền thoại": 15000,
        "Thần thoại": 30000,
        "Cổ đại": 60000
    }[rarity] || 1000;
}

function calcItemPower(item) {
    if (!item)
        return 0;

    const level =
        Math.max(
            1,
            Number(item.level) || 1
        );

    const base =
        rarityPower(
            item.rarity
        ) * level;

    const lines =
        (item.lines || [])
            .reduce(
                (sum, x) =>
                    sum +
                    Number(
                        x.value || 0
                    ),
                0
            );

    const hidden =
        item.hiddenStat
            ? Number(
                item.hiddenStat.value || 0
            )
            : 0;

    return Math.floor(
        base +
        lines * 10 +
        hidden * 5
    );
}

function calcBaseItemPower(item) {
    if (!item)
        return 0;

    const rarity =
        rarityPower(
            item.rarity
        );

    const lines =
        (item.lines || [])
            .reduce(
                (sum, x) =>
                    sum +
                    Number(
                        x.value || 0
                    ),
                0
            );

    const hidden =
        item.hiddenStat
            ? Number(
                item.hiddenStat.value || 0
            )
            : 0;

    return Math.floor(
        rarity +
        lines * 10 +
        hidden * 5
    );
}

/* =========================================================
 * ITEM STATS
 * ========================================================= */

function statValue(stat) {
    if (stat === "HP")
        return rand(500, 2000);

    if (stat === "Tỉ lệ chí mạng")
        return rand(1, 5);

    if (stat === "Kháng phép")
        return rand(5, 15);

    if (stat === "Trời Giáng")
        return rand(500, 1500);

    if (stat === "Hấp thụ")
        return rand(5, 10);

    if (stat === "Xuyên giáp")
        return rand(3, 12);

    if (stat === "Sát thương chí mạng")
        return rand(20, 80);

    if (stat === "Sát thương chuẩn")
        return rand(30, 250);

    if (stat === "Sát thương phép")
        return rand(30, 250);

    return rand(30, 250);
}

function normalizeItem(item) {
    if (
        !item ||
        typeof item !== "object"
    )
        return null;

    item.level = Math.min(
        10,
        Math.max(
            1,
            Number(item.level) || 1
        )
    );

    if (!Array.isArray(item.lines))
        item.lines = [];

    if (!item.rarity)
        item.rarity = "Thường";

    if (!item.rarityIcon) {
        item.rarityIcon =
            item.rarity === "Cổ đại"
                ? "💎"
                :
                (
                    NORMAL_RARITY.find(
                        x =>
                            x[0] ===
                            item.rarity
                    ) ||
                    ["", "⚪"]
                )[1];
    }

    const hasHP =
        item.lines.some(
            x =>
                x &&
                x.stat === "HP"
        );

    if (!hasHP) {
        item.lines.push({
            stat: "HP",
            value: rand(300, 1200),
            level: item.level
        });
    }

    if (
        !item.hiddenStat ||
        !item.hiddenStat.key ||
        !getHiddenStat(
            item.hiddenStat.key
        )
    ) {
        item.hiddenStat =
            randomHiddenStat();
    }

    item.power =
        calcItemPower(item);

    return item;
}

/* =========================================================
 * NORMALIZE PET
 * ========================================================= */

function normalizePet(p) {
    if (
        !p ||
        typeof p !== "object"
    )
        return newPet();

    const type =
        PETS[p.petType]
            ? p.petType
            : "dragon";

    const base =
        PETS[type];

    p.petType = type;
    p.name = p.name || base.name;
    p.icon = p.icon || base.icon;
    p.element = p.element || base.element;

    p.level = Math.min(
        100,
        Math.max(
            1,
            Number(p.level) || 1
        )
    );

    p.exp =
        Number(p.exp) || 0;

    /*
     * PET CŨ CŨNG TỰ ĐỘNG LÊN 1.000.000 HP
     */
    p.hp = Math.max(
        PET_HP_BASE,
        Number(p.hp) || 0
    );

    p.atk =
        Number(p.atk) ||
        base.atk;

    p.def =
        Number(p.def) ||
        base.def;

    p.magic =
        Number(p.magic) ||
        base.magic;

    p.crit =
        Number(p.crit) ||
        base.crit;

    p.physical =
        Number(p.physical) ||
        base.physical;

    if (!p.equipment)
        p.equipment = {};

    for (const slot of SLOT_LIST) {
        if (!(slot in p.equipment))
            p.equipment[slot] = null;

        if (p.equipment[slot])
            normalizeItem(
                p.equipment[slot]
            );
    }

    return p;
}

/* =========================================================
 * USER
 * ========================================================= */

function getUser(uid) {
    uid = String(uid);

    if (!db[uid]) {
        db[uid] = {
            money: 1000000,
            pets: [newPet()],
            active: 0,
            inventory: []
        };

        save();
    }

    const u = db[uid];

    u.money =
        Number(u.money) || 0;

    if (
        !Array.isArray(u.pets) ||
        !u.pets.length
    )
        u.pets = [newPet()];

    u.pets =
        u.pets.map(
            normalizePet
        );

    u.active =
        Number(u.active) || 0;

    if (
        u.active < 0 ||
        u.active >= u.pets.length
    )
        u.active = 0;

    if (!Array.isArray(u.inventory))
        u.inventory = [];

    u.inventory =
        u.inventory
            .map(normalizeItem)
            .filter(Boolean);

    return u;
}

function activePet(u) {
    return u.pets[u.active];
}

function petNeed(level) {
    return (
        1000 +
        (level - 1) * 520
    );
}

function addPetExp(p, amount) {
    p.exp += amount;

    while (
        p.level < 100 &&
        p.exp >= petNeed(p.level)
    ) {
        p.exp -=
            petNeed(p.level);

        p.level++;

        p.hp += rand(450, 850);
        p.atk += rand(30, 80);
        p.def += rand(20, 55);
        p.magic += rand(15, 50);
        p.physical += rand(20, 60);
    }
}

/* =========================================================
 * EQUIPMENT CREATE
 * ========================================================= */

function chooseRarity() {
    const n =
        Math.random() * 100;

    let total = 0;

    for (
        const r of NORMAL_RARITY
    ) {
        total += r[2];

        if (n <= total)
            return r;
    }

    return NORMAL_RARITY[0];
}

function newEquipment(
    forceAncient = false
) {
    if (forceAncient) {
        const x = pick(ANCIENT);

        const lines =
            [...STATS]
                .sort(
                    () =>
                        Math.random() -
                        0.5
                )
                .slice(
                    0,
                    rand(6, 8)
                )
                .map(
                    stat => ({
                        stat,
                        value:
                            stat === "Trời Giáng"
                                ? rand(1200, 3000)
                                : statValue(stat),
                        level: 1
                    })
                );

        return normalizeItem({
            id:
                Date.now() +
                "_" +
                Math.random()
                    .toString(36)
                    .slice(2),

            type: x[2],
            name: x[1],
            icon: x[0],

            rarity: "Cổ đại",
            rarityIcon: "💎",

            level: 1,
            lines,

            hiddenStat:
                randomHiddenStat(),

            ancient: true
        });
    }

    const r =
        chooseRarity();

    const type =
        pick(SLOT_LIST);

    const lines =
        [...STATS]
            .sort(
                () =>
                    Math.random() -
                    0.5
            )
            .slice(
                0,
                rand(5, 8)
            )
            .map(
                stat => ({
                    stat,
                    value:
                        stat === "Trời Giáng"
                            ? rand(500, 1500)
                            : statValue(stat),
                    level: 1
                })
            );

    return normalizeItem({
        id:
            Date.now() +
            "_" +
            Math.random()
                .toString(36)
                .slice(2),

        type,

        name:
            r[0] +
            " " +
            SLOTS[type][0],

        icon:
            SLOTS[type][1],

        rarity: r[0],
        rarityIcon: r[1],

        level: 1,
        lines,

        hiddenStat:
            randomHiddenStat(),

        ancient: false
    });
}

function getItemHP(item) {
    if (!item)
        return 0;

    return (
        item.lines || []
    ).reduce(
        (sum, line) =>
            sum +
            (
                line.stat === "HP"
                    ? Number(
                        line.value || 0
                    )
                    : 0
            ),
        0
    );
}

/* =========================================================
 * EQUIPMENT STATS
 *
 * Đọc toàn bộ chỉ số trang bị đúng 1 lần.
 * ========================================================= */

function getEquipmentStats(p) {
    const s = {
        hp: 0,
        critDamage: 0,
        crit: 0,
        trueDamage: 0,
        penetration: 0,
        magic: 0,
        skyDamage: 0,
        magicResist: 0,
        absorb: 0
    };

    for (const slot of SLOT_LIST) {
        const item =
            p.equipment[slot];

        if (!item)
            continue;

        normalizeItem(item);

        for (const line of item.lines || []) {
            const value =
                Number(line.value) || 0;

            switch (line.stat) {
                case "HP":
                    s.hp += value;
                    break;

                case "Sát thương chí mạng":
                    s.critDamage += value;
                    break;

                case "Tỉ lệ chí mạng":
                    s.crit += value;
                    break;

                case "Sát thương chuẩn":
                    s.trueDamage += value;
                    break;

                case "Xuyên giáp":
                    s.penetration += value;
                    break;

                case "Sát thương phép":
                    s.magic += value;
                    break;

                case "Trời Giáng":
                    s.skyDamage += value;
                    break;

                case "Kháng phép":
                    s.magicResist += value;
                    break;

                case "Hấp thụ":
                    s.absorb += value;
                    break;
            }
        }
    }

    return s;
}

function equipmentHP(p) {
    return getEquipmentStats(p).hp;
}

function equipmentPower(p) {
    return SLOT_LIST.reduce(
        (sum, slot) => {
            const item =
                p.equipment[slot];

            return (
                sum +
                (
                    item
                        ? calcItemPower(item)
                        : 0
                )
            );
        },
        0
    );
}

function petTotalHP(p) {
    /*
     * HP pet + HP trang bị
     * Chỉ cộng đúng 1 lần.
     */
    return (
        Number(p.hp || PET_HP_BASE) +
        equipmentHP(p)
    );
}

function petPower(p) {
    const eq =
        getEquipmentStats(p);

    return Math.floor(
        Number(p.hp || 0) +
        eq.hp +
        p.atk * 5 +
        p.def * 4 +
        (
            p.magic +
            eq.magic
        ) * 4 +
        p.physical * 3 +
        eq.trueDamage * 2 +
        eq.penetration * 20 +
        eq.crit * 500 +
        eq.critDamage * 10 +
        equipmentPower(p)
    );
}

/* =========================================================
 * ITEM PREVIEW
 * ========================================================= */

function itemPreview(item) {
    normalizeItem(item);

    return (
        "🎁 ═══ TRANG BỊ ═══\n" +
        item.rarityIcon +
        " " +
        item.icon +
        " " +
        item.name +
        "\n" +
        "⭐ Lv." +
        item.level +
        "/10\n" +
        "⚡ Sức mạnh: " +
        fmt(
            calcItemPower(item)
        ) +
        "\n" +
        "❤️ HP: +" +
        fmt(
            getItemHP(item)
        ) +
        "\n" +
        "🔮 " +
        hiddenStatText(item)
    );
}

/* =========================================================
 * PET INFO
 * ========================================================= */

function petInfo(u) {
    const p =
        activePet(u);

    const need =
        p.level >= 100
            ? 0
            : petNeed(p.level);

    let text =
        "🐾 ═══ PET INFO ═══\n" +
        p.icon +
        " " +
        p.name +
        "\n" +
        "⭐ Lv." +
        p.level +
        "\n" +
        "🌟 Hệ: " +
        p.element +
        "\n";

    if (p.level < 100) {
        text +=
            "📈 EXP: " +
            fmt(p.exp) +
            " / " +
            fmt(need) +
            "\n";
    } else {
        text +=
            "📈 EXP: MAX\n";
    }

    text +=
        "❤️ HP: " +
        fmt(petTotalHP(p)) +
        "\n" +
        "⚔️ ATK: " +
        fmt(p.atk) +
        "\n" +
        "🛡️ DEF: " +
        fmt(p.def) +
        "\n" +
        "✨ PHÉP: " +
        fmt(p.magic) +
        "\n" +
        "🎯 CRIT: " +
        p.crit +
        "%\n" +
        "💥 VẬT LÝ: " +
        fmt(p.physical) +
        "\n" +
        "💪 SỨC MẠNH: " +
        fmt(petPower(p)) +
        "\n\n" +
        "👕 ═══ TRANG BỊ ═══\n";

    SLOT_LIST.forEach(
        (slot, i) => {
            const item =
                p.equipment[slot];

            if (!item) {
                text +=
                    (i + 1) +
                    ". " +
                    SLOTS[slot][1] +
                    " " +
                    SLOTS[slot][0] +
                    ": ❌\n";

                return;
            }

            normalizeItem(item);

            text +=
                (i + 1) +
                ". " +
                item.rarityIcon +
                " " +
                item.icon +
                " " +
                item.name +
                " Lv." +
                item.level +
                "/10\n";
        }
    );

    text +=
        "\n❤️ HP từ trang bị: +" +
        fmt(equipmentHP(p)) +
        "\n" +
        "💪 Tổng sức mạnh: " +
        fmt(petPower(p));

    return text;
}

/* =========================================================
 * EQUIPMENT VIEW
 * ========================================================= */

function equippedList(u) {
    const p =
        activePet(u);

    let text =
        "📊 ═══ TRANG BỊ ĐANG MẶC ═══\n" +
        p.icon +
        " " +
        p.name +
        "\n";

    SLOT_LIST.forEach(
        (slot, i) => {
            const item =
                p.equipment[slot];

            text +=
                "\n" +
                (i + 1) +
                ". " +
                SLOTS[slot][1] +
                " ";

            if (!item) {
                text +=
                    "❌ " +
                    SLOTS[slot][0];

                return;
            }

            normalizeItem(item);

            text +=
                item.rarityIcon +
                " " +
                item.name +
                " Lv." +
                item.level;
        }
    );

    text +=
        "\n\n━━━━━━━━━━\n" +
        "💡 .pet stats 1 → xem món số 1\n" +
        "💡 .pet stats all → xem tất cả";

    return text;
}

function equippedDetail(
    u,
    number
) {
    const p =
        activePet(u);

    number =
        Number(number);

    if (
        !Number.isInteger(number) ||
        number < 1 ||
        number > SLOT_LIST.length
    )
        return (
            "❌ Trang bị phải từ 1 đến 7."
        );

    const slot =
        SLOT_LIST[number - 1];

    const item =
        p.equipment[slot];

    if (!item)
        return (
            "📊 ═══ CHI TIẾT ═══\n" +
            p.icon +
            " " +
            p.name +
            "\n\n" +
            number +
            ". " +
            SLOTS[slot][1] +
            " " +
            SLOTS[slot][0] +
            "\n❌ Chưa mặc trang bị."
        );

    normalizeItem(item);

    let text =
        "📊 ═══ CHI TIẾT TRANG BỊ ═══\n" +
        p.icon +
        " " +
        p.name +
        "\n\n" +
        "━━━━━━━━━━\n" +
        number +
        ". " +
        item.icon +
        " " +
        item.rarityIcon +
        " " +
        item.name +
        "\n" +
        "⭐ Lv." +
        item.level +
        "/10\n" +
        "⚡ Sức mạnh: " +
        fmt(calcItemPower(item)) +
        "\n" +
        "📌 Sức mạnh gốc: " +
        fmt(calcBaseItemPower(item)) +
        "\n";

    for (const line of item.lines) {
        text +=
            "• " +
            line.stat +
            ": +" +
            fmt(line.value) +
            "\n";
    }

    text +=
        "🔮 " +
        hiddenStatText(item);

    return text;
}

function allEquippedDetail(u) {
    const p =
        activePet(u);

    let text =
        "📊 ═══ CHI TIẾT TRANG BỊ ═══\n" +
        p.icon +
        " " +
        p.name +
        "\n";

    SLOT_LIST.forEach(
        (slot, i) => {
            const item =
                p.equipment[slot];

            text +=
                "\n━━━━━━━━━━\n" +
                (i + 1) +
                ". " +
                SLOTS[slot][1] +
                " " +
                SLOTS[slot][0] +
                "\n";

            if (!item) {
                text +=
                    "❌ Chưa mặc";

                return;
            }

            normalizeItem(item);

            text +=
                item.rarityIcon +
                " " +
                item.name +
                "\n" +
                "⭐ Lv." +
                item.level +
                "/10\n" +
                "⚡ Sức mạnh: " +
                fmt(calcItemPower(item)) +
                "\n" +
                "📌 Sức mạnh gốc: " +
                fmt(calcBaseItemPower(item)) +
                "\n";

            for (const line of item.lines) {
                text +=
                    "• " +
                    line.stat +
                    ": +" +
                    fmt(line.value) +
                    "\n";
            }

            text +=
                "🔮 " +
                hiddenStatText(item);
        }
    );

    text +=
        "\n━━━━━━━━━━\n" +
        "❤️ HP trang bị: +" +
        fmt(equipmentHP(p)) +
        "\n" +
        "💪 Tổng sức mạnh: " +
        fmt(petPower(p));

    return text;
}

/* =========================================================
 * BALÔ - GIỮ PREVIEW NGẮN
 * ========================================================= */

function bag(u) {
    if (!u.inventory.length)
        return (
            "🎒 ═══ BALO ═══\n" +
            "❌ Balo trống."
        );

    let text =
        "🎒 ═══ BALO ═══\n";

    u.inventory.forEach(
        (item, i) => {
            normalizeItem(item);

            text +=
                "\n" +
                "--------------------------------\n" +
                (i + 1) +
                ". " +
                item.rarityIcon +
                " " +
                item.icon +
                " " +
                item.name +
                " Lv." +
                item.level +
                "/10 — ⚡" +
                fmt(
                    calcItemPower(item)
                );
        }
    );

    text +=
        "\n━━━━━━━━━━\n" +
        "💡 .pet mặc số → trang bị\n" +
        "💡 .pet mặc all → tự chọn đồ tốt nhất";

    return text;
}

/* =========================================================
 * EQUIP
 * ========================================================= */

function equipItem(
    u,
    index
) {
    index = Number(index);

    if (
        !Number.isInteger(index) ||
        index < 1 ||
        index > u.inventory.length
    )
        return (
            "❌ Không tìm thấy trang bị số " +
            index +
            "."
        );

    const item =
        normalizeItem(
            u.inventory[
                index - 1
            ]
        );

    if (
        !item ||
        !SLOTS[item.type]
    )
        return (
            "❌ Trang bị không hợp lệ."
        );

    const p =
        activePet(u);

    const slot =
        item.type;

    const old =
        p.equipment[slot];

    u.inventory.splice(
        index - 1,
        1
    );

    if (old)
        u.inventory.push(old);

    p.equipment[slot] =
        item;

    save();

    let text =
        "👕 ═══ ĐÃ TRANG BỊ ═══\n\n";

    if (old) {
        normalizeItem(old);

        text +=
            "🔄 Đã thay:\n" +
            old.rarityIcon +
            " " +
            old.icon +
            " " +
            old.name +
            " Lv." +
            old.level +
            "\n\n";
    }

    text +=
        "✅ Trang bị mới:\n" +
        item.rarityIcon +
        " " +
        item.icon +
        " " +
        item.name +
        "\n" +
        "⭐ Lv." +
        item.level +
        "/10\n" +
        "⚡ Sức mạnh: " +
        fmt(calcItemPower(item)) +
        "\n" +
        "❤️ HP +" +
        fmt(getItemHP(item)) +
        "\n" +
        "🔮 " +
        hiddenStatText(item);

    return text;
}

function rarityRank(rarity) {
    return {
        "Thường": 1,
        "Hiếm": 2,
        "Sử thi": 3,
        "Huyền thoại": 4,
        "Thần thoại": 5,
        "Cổ đại": 6
    }[rarity] || 0;
}

function betterForEquip(a, b) {
    if (!a)
        return b;

    if (!b)
        return a;

    normalizeItem(a);
    normalizeItem(b);

    const ra =
        rarityRank(a.rarity);

    const rb =
        rarityRank(b.rarity);

    if (ra !== rb)
        return ra > rb
            ? a
            : b;

    const pa =
        calcBaseItemPower(a);

    const pb =
        calcBaseItemPower(b);

    if (pa !== pb)
        return pa > pb
            ? a
            : b;

    if (
        Number(a.level) !==
        Number(b.level)
    ) {
        return Number(a.level) >
            Number(b.level)
            ? a
            : b;
    }

    return (
        getItemHP(a) >=
        getItemHP(b)
    )
        ? a
        : b;
}

/* =========================================================
 * MẶC ALL
 * ========================================================= */

function equipAll(u) {
    const p =
        activePet(u);

    if (!u.inventory.length)
        return (
            "🎒 Balo trống."
        );

    let equipped = 0;
    const changed = [];

    for (const slot of SLOT_LIST) {
        const candidates =
            u.inventory.filter(
                item =>
                    item &&
                    item.type === slot
            );

        if (!candidates.length)
            continue;

        let best =
            candidates[0];

        for (
            const item of
            candidates.slice(1)
        ) {
            if (
                betterForEquip(
                    best,
                    item
                ) === item
            ) {
                best = item;
            }
        }

        normalizeItem(best);

        const current =
            p.equipment[slot];

        if (current) {
            normalizeItem(current);

            const better =
                betterForEquip(
                    current,
                    best
                );

            if (better === current)
                continue;
        }

        const index =
            u.inventory.indexOf(best);

        if (index === -1)
            continue;

        u.inventory.splice(
            index,
            1
        );

        if (current)
            u.inventory.push(
                current
            );

        p.equipment[slot] =
            best;

        equipped++;

        changed.push(
            SLOTS[slot][1] +
            " " +
            SLOTS[slot][0] +
            ": " +
            best.rarityIcon +
            " " +
            best.name
        );
    }

    save();

    if (!equipped)
        return (
            "👕 ═══ MẶC ALL ═══\n" +
            "🐾 " +
            p.icon +
            " " +
            p.name +
            "\n" +
            "━━━━━━━━━━\n" +
            "❌ Không có trang bị nào tốt hơn."
        );

    return (
        "👕 ═══ MẶC ALL ═══\n" +
        "🐾 " +
        p.icon +
        " " +
        p.name +
        "\n" +
        "━━━━━━━━━━\n" +
        "✅ Đã thay: " +
        equipped +
        " món\n\n" +
        changed.join("\n") +
        "\n\n" +
        "💎 Ưu tiên rarity cao\n" +
        "📌 Cùng rarity → so sức mạnh gốc\n" +
        "💪 Tổng sức mạnh: " +
        fmt(petPower(p))
    );
}

/* =========================================================
 * FARM
 * ========================================================= */

const MONSTERS = [
    ["Slime", 5000],
    ["Goblin", 7500],
    ["Sóc Độc", 9000],
    ["Ma Sói", 11000],
    ["Quỷ Lửa", 13500],
    ["Cự Long Nhỏ", 18000]
];

function farmPet(u, p) {
    const monster =
        pick(MONSTERS);

    const exp =
        rand(120, 260);

    const cash =
        rand(5000, 20000);

    addPetExp(
        p,
        exp
    );

    u.money += cash;

    let item = null;

    if (
        Math.random() <
        0.001
    ) {
        item =
            newEquipment(true);
    } else if (
        Math.random() <
        0.18
    ) {
        item =
            newEquipment(false);
    }

    return {
        p,
        monster,
        exp,
        cash,
        item
    };
}

function farm(u) {
    return farmPet(
        u,
        activePet(u)
    );
}

/* =========================================================
 * AUTO FARM
 * ========================================================= */

function createAuto(
    uid,
    threadID
) {
    return {
        enabled: true,
        userID: String(uid),
        threadID: String(threadID),
        interval: 3000,
        startedAt: Date.now(),
        runs: 0,
        farmGold: 0,
        dropped: 0,
        sold: 0,
        soldGold: 0
    };
}

/*
 * AUTO:
 *
 * Thường       → bán
 * Hiếm         → bán
 * Sử thi       → bán
 * Huyền thoại  → bán
 * Thần thoại   → BÁN
 * Cổ đại       → giữ
 */

function autoDrop(
    u,
    item,
    a
) {
    a.dropped++;

    const sellable = [
        "Thường",
        "Hiếm",
        "Sử thi",
        "Huyền thoại",
        "Thần thoại"
    ];

    if (
        sellable.includes(
            item.rarity
        )
    ) {
        const price =
            RARITY_PRICE[
                item.rarity
            ] || 5000;

        u.money += price;

        a.sold++;
        a.soldGold += price;
    } else {
        u.inventory.push(item);
    }
}

async function runAuto(uid) {
    uid = String(uid);

    const a =
        AUTO[uid];

    if (
        !a ||
        !a.enabled
    )
        return;

    try {
        const u =
            getUser(uid);

        for (
            const p of u.pets
        ) {
            const f =
                farmPet(
                    u,
                    p
                );

            a.runs++;
            a.farmGold += f.cash;

            if (f.item)
                autoDrop(
                    u,
                    f.item,
                    a
                );
        }

        save();
        saveAuto();
    } catch (e) {
        console.error(
            "[PET AUTO]",
            e
        );
    }
}

function startAuto(uid) {
    uid = String(uid);

    const a =
        AUTO[uid];

    if (!a)
        return;

    if (a.timer)
        clearInterval(
            a.timer
        );

    a.timer =
        setInterval(
            () =>
                runAuto(uid),
            Number(a.interval) || 3000
        );
}

function autoOn(
    uid,
    threadID
) {
    uid = String(uid);

    if (
        AUTO[uid] &&
        AUTO[uid].enabled
    ) {
        return {
            text:
                "🌾 ═══ AUTO FARM ═══\n" +
                "❌ Auto Farm đang hoạt động."
        };
    }

    AUTO[uid] =
        createAuto(
            uid,
            threadID
        );

    saveAuto();
    startAuto(uid);

    return {
        text:
            "🌾 ═══ AUTO FARM ═══\n" +
            "✅ Đã bật Auto Farm\n" +
            "🐾 Farm tất cả pet\n" +
            "⏱️ Chu kỳ: 3 giây\n" +
            "🎁 Có thể rơi trang bị\n" +
            "💎 Cổ đại: 0,1%\n" +
            "⚪ Thường → bán\n" +
            "🔵 Hiếm → bán\n" +
            "🟣 Sử thi → bán\n" +
            "🟠 Huyền thoại → bán\n" +
            "🔴 Thần thoại → bán\n" +
            "💎 Cổ đại → giữ\n" +
            "🔕 Không spam thông báo."
    };
}

function autoOff(uid) {
    uid = String(uid);

    const a =
        AUTO[uid];

    if (
        !a ||
        !a.enabled
    )
        return {
            text:
                "🛑 Auto Farm đang tắt."
        };

    if (a.timer)
        clearInterval(
            a.timer
        );

    const text =
        "🛑 ═══ AUTO FARM ═══\n" +
        "⏱️ Lượt farm: " +
        fmt(a.runs) +
        "\n" +
        "🎁 Trang bị rơi: " +
        fmt(a.dropped) +
        "\n" +
        "💰 Vàng farm: +" +
        fmt(a.farmGold) +
        "$\n" +
        "📦 Đã bán: " +
        fmt(a.sold) +
        " món\n" +
        "💵 Tiền bán: +" +
        fmt(a.soldGold) +
        "$\n" +
        "✅ Đã tắt.";

    delete AUTO[uid];

    saveAuto();

    return {
        text
    };
}

let RESTORED = false;

function restoreAuto() {
    if (RESTORED)
        return;

    RESTORED = true;

    setTimeout(() => {
        for (
            const uid of
            Object.keys(AUTO)
        ) {
            if (
                AUTO[uid] &&
                AUTO[uid].enabled
            ) {
                startAuto(uid);
            }
        }
    }, 3000);
}

/* =========================================================
 * TOP / LIST
 * ========================================================= */

async function topPets(api) {
    const arr = [];

    for (
        const uid of
        Object.keys(db)
    ) {
        const u =
            getUser(uid);

        for (
            const p of u.pets
        ) {
            arr.push({
                uid,
                pet: p,
                power:
                    petPower(p)
            });
        }
    }

    arr.sort(
        (a, b) =>
            b.power -
            a.power
    );

    const top =
        arr.slice(0, 10);

    let text =
        "🏆 ═══ TOP PET SERVER ═══\n";

    for (
        let i = 0;
        i < top.length;
        i++
    ) {
        const x =
            top[i];

        const name =
            await getName(
                api,
                x.uid
            );

        const rank =
            i === 0
                ? "🥇"
                : i === 1
                    ? "🥈"
                    : i === 2
                        ? "🥉"
                        : `${i + 1}️⃣`;

        text +=
            "\n" +
            rank +
            " " +
            name +
            "\n" +
            x.pet.icon +
            " " +
            x.pet.name +
            " Lv." +
            x.pet.level +
            " — 💪 " +
            fmt(x.power) +
            "\n" +
            "━━━━━━━━━━";
    }

    return text;
}

function petList(u) {
    let text =
        "🐾 ═══ DANH SÁCH PET ═══\n";

    u.pets.forEach(
        (p, i) => {
            text +=
                "\n" +
                (i + 1) +
                ". " +
                p.icon +
                " " +
                p.name +
                " Lv." +
                p.level +
                " — 💪 " +
                fmt(petPower(p));

            if (
                i ===
                u.active
            )
                text += " ✅";
        }
    );

    return text;
}

/* =========================================================
 * SELL
 * ========================================================= */

function sellOne(
    u,
    index
) {
    index = Number(index);

    if (
        !Number.isInteger(index) ||
        index < 1 ||
        index > u.inventory.length
    )
        return (
            "❌ Không tìm thấy trang bị."
        );

    const item =
        normalizeItem(
            u.inventory[
                index - 1
            ]
        );

    /*
     * Tất cả đồ thường → thần thoại đều bán được.
     * Cổ đại cũng bán được bằng lệnh sell.
     */
    const money =
        RARITY_PRICE[
            item.rarity
        ] || 5000;

    u.inventory.splice(
        index - 1,
        1
    );

    u.money += money;

    save();

    return (
        "💰 ═══ BÁN TRANG BỊ ═══\n" +
        "🎁 " +
        item.rarityIcon +
        " " +
        item.name +
        "\n" +
        "💵 +" +
        fmt(money) +
        "$"
    );
}

function sellAll(u) {
    if (
        !u.inventory.length
    )
        return (
            "🎒 Balo đang trống."
        );

    let total = 0;
    let count = 0;

    for (
        const item of
        u.inventory
    ) {
        normalizeItem(item);

        total +=
            RARITY_PRICE[
                item.rarity
            ] || 5000;

        count++;
    }

    u.inventory = [];

    u.money += total;

    save();

    return (
        "💰 ═══ BÁN TẤT CẢ ═══\n" +
        "📦 " +
        count +
        " món\n" +
        "💵 +" +
        fmt(total) +
        "$"
    );
}

/* =========================================================
 * PK
 * ========================================================= */

const PK_COOLDOWN =
    new Map();

const PK_MESSAGES =
    new Map();

function getPKCooldown(
    threadID
) {
    const last =
        PK_COOLDOWN.get(
            String(threadID)
        );

    if (!last)
        return 0;

    const remain =
        20000 -
        (
            Date.now() -
            last
        );

    return Math.max(
        0,
        remain
    );
}

function setPKCooldown(
    threadID
) {
    PK_COOLDOWN.set(
        String(threadID),
        Date.now()
    );
}

function targetID(event) {
    if (
        event.messageReply &&
        event.messageReply.senderID
    )
        return String(
            event.messageReply.senderID
        );

    if (event.mentions) {
        const ids =
            Object.keys(
                event.mentions
            );

        if (ids.length)
            return String(
                ids[0]
            );
    }

    return null;
}

/* =========================================================
 * PK STATS - ĐÃ SỬA
 * ========================================================= */

function getPKStats(p) {
    const eq =
        getEquipmentStats(p);

    const s = {
        /*
         * HP PET + HP TRANG BỊ
         * chỉ tính đúng một lần.
         */
        hp:
            Math.max(
                PET_HP_BASE,
                Number(p.hp) || 0
            ) +
            eq.hp,

        atk:
            Number(p.atk) || 0,

        def:
            Number(p.def) || 0,

        magic:
            (
                Number(p.magic) || 0
            ) +
            eq.magic,

        physical:
            Number(p.physical) || 0,

        crit:
            (
                Number(p.crit) || 0
            ) +
            eq.crit,

        /*
         * 100 = crit x2
         */
        critDamage:
            100 +
            eq.critDamage,

        trueDamage:
            eq.trueDamage,

        penetration:
            Math.min(
                90,
                eq.penetration
            ),

        magicResist:
            Math.min(
                80,
                eq.magicResist
            ),

        absorb:
            Math.min(
                50,
                eq.absorb
            ),

        skyDamage:
            eq.skyDamage
    };

    /*
     * Vật lý ảnh hưởng trực tiếp damage.
     */
    s.attackPower =
        s.atk +
        Math.floor(
            s.physical * 0.5
        );

    return s;
}

/* =========================================================
 * HP BAR
 * ========================================================= */

function hpBar(
    current,
    max
) {
    max =
        Math.max(
            1,
            Number(max)
        );

    current =
        Math.max(
            0,
            Number(current)
        );

    const percent =
        Math.max(
            0,
            Math.min(
                100,
                Math.floor(
                    current /
                    max *
                    100
                )
            )
        );

    const total = 10;

    const filled =
        Math.round(
            percent /
            100 *
            total
        );

    return (
        "█".repeat(
            filled
        ) +
        "░".repeat(
            total -
            filled
        )
    );
}

/* =========================================================
 * HIDDEN
 * ========================================================= */

function activateHidden(p) {
    const equipped =
        SLOT_LIST
            .map(
                slot =>
                    p.equipment[slot]
            )
            .filter(Boolean);

    if (!equipped.length)
        return null;

    const item =
        pick(equipped);

    normalizeItem(item);

    if (!item.hiddenStat)
        item.hiddenStat =
            randomHiddenStat();

    const h =
        item.hiddenStat;

    const data =
        getHiddenStat(h.key);

    if (!data)
        return null;

    return {
        item,
        key: h.key,
        name: h.name,
        icon: h.icon,
        value:
            Number(h.value) || 0,
        type: data.type
    };
}

function hiddenEffect(
    hit,
    hidden
) {
    if (!hidden)
        return hit;

    const bonus =
        Number(
            hidden.value
        ) || 0;

    if (
        hidden.type ===
        "damage"
    ) {
        hit.damage +=
            bonus;
    }

    if (
        hidden.type ===
        "crit"
    ) {
        if (
            Math.random() <
            bonus / 100
        ) {
            hit.damage *= 2;
            hit.hiddenCrit =
                true;
        }
    }

    if (
        hidden.type ===
        "def"
    ) {
        hit.reduce =
            Math.min(
                50,
                bonus
            );
    }

    return hit;
}

/* =========================================================
 * PK ATTACK - LOGIC TRANG BỊ MỚI
 * ========================================================= */

function pkAttack(
    attacker,
    defender
) {
    const sA =
        getPKStats(attacker);

    const sD =
        getPKStats(defender);

    const base =
        PETS[
            attacker.petType
        ] ||
        PETS.dragon;

    /*
     * DAMAGE VẬT LÝ
     */
    const physicalDamage =
        rand(
            Math.floor(
                sA.attackPower * 0.9
            ),
            Math.floor(
                sA.attackPower * 1.1
            )
        );

    /*
     * DAMAGE PHÉP
     */
    const magicDamage =
        Math.floor(
            sA.magic * 0.35
        );

    let damage =
        physicalDamage +
        magicDamage;

    /*
     * SKILL
     */
    damage =
        Math.floor(
            damage *
            Number(
                base.skill[2] || 1
            )
        );

    /*
     * XUYÊN GIÁP
     *
     * 10% xuyên giáp không làm
     * DEF âm; tối đa 90%.
     */
    const effectiveDef =
        Math.max(
            0,
            sD.def *
            (
                1 -
                Math.min(
                    90,
                    sA.penetration
                ) / 100
            )
        );

    /*
     * DEF càng cao → giảm damage.
     */
    damage =
        damage *
        (
            100 /
            (
                100 +
                effectiveDef / 10
            )
        );

    /*
     * KHẮC HỆ
     */
    const counter =
        isCounter(
            attacker,
            defender
        );

    if (counter) {
        damage =
            Math.floor(
                damage * 1.05
            );
    }

    /*
     * CRIT
     */
    const critChance =
        Math.min(
            100,
            sA.crit +
            Number(
                base.skill[3] || 0
            )
        );

    const crit =
        Math.random() * 100 <
        critChance;

    if (crit) {
        const critMultiplier =
            2 +
            (
                sA.critDamage -
                100
            ) / 100;

        damage *=
            Math.max(
                1,
                critMultiplier
            );
    }

    /*
     * TRỜI GIÁNG
     */
    let special = null;

    if (
        Math.random() <
        0.05
    ) {
        const bonus =
            sA.skyDamage > 0
                ? rand(
                    Math.floor(
                        sA.skyDamage * 0.8
                    ),
                    Math.floor(
                        sA.skyDamage * 1.2
                    )
                )
                : rand(
                    1200,
                    3500
                );

        const reducedBonus =
            Math.floor(
                bonus *
                (
                    1 -
                    Math.min(
                        80,
                        sD.magicResist
                    ) / 100
                )
            );

        damage +=
            Math.max(
                1,
                reducedBonus
            );

        special = {
            type: "Trời Giáng",
            icon: "⚡",
            damage:
                Math.max(
                    1,
                    reducedBonus
                )
        };
    }

    /*
     * SÁT THƯƠNG CHUẨN
     *
     * Không bị DEF giảm.
     */
    const trueDamage =
        Math.max(
            0,
            Math.floor(
                sA.trueDamage
            )
        );

    damage =
        Math.floor(
            damage
        ) +
        trueDamage;

    damage =
        Math.max(
            1,
            damage
        );

    /*
     * CHỈ SỐ ẨN
     */
    const hidden =
        activateHidden(
            attacker
        );

    let hit = {
        damage,
        crit,
        hiddenCrit: false,
        skill: base.skill,
        special,
        counter,
        hidden,
        trueDamage,
        penetration:
            sA.penetration,
        absorb:
            sA.absorb,
        heal: 0
    };

    hit =
        hiddenEffect(
            hit,
            hidden
        );

    /*
     * HỘ MỆNH
     */
    const defenderHidden =
        activateHidden(
            defender
        );

    if (
        defenderHidden &&
        defenderHidden.type ===
        "def"
    ) {
        const reduce =
            Math.min(
                50,
                Number(
                    defenderHidden.value
                ) || 0
            );

        hit.damage =
            Math.floor(
                hit.damage *
                (
                    1 -
                    reduce /
                    100
                )
            );

        hit.defHidden =
            defenderHidden;
    }

    hit.damage =
        Math.max(
            1,
            Math.floor(
                hit.damage
            )
        );

    /*
     * HẤP THỤ
     */
    if (sA.absorb > 0) {
        hit.heal =
            Math.floor(
                hit.damage *
                (
                    sA.absorb /
                    100
                )
            );
    }

    return hit;
}

/* =========================================================
 * PK TEXT
 * ========================================================= */

function attackText(
    attackerName,
    attackerPet,
    defenderName,
    defenderPet,
    hit
) {
    let text =
        "⚔️ " +
        attackerName +
        " đánh → " +
        defenderPet.icon +
        " " +
        defenderName +
        "\n" +
        hit.skill[1] +
        " " +
        hit.skill[0] +
        "\n" +
        "💥 -" +
        fmt(hit.damage) +
        " HP";

    if (hit.crit)
        text +=
            "\n💥 CRIT!";

    if (hit.hidden) {
        text +=
            "\n🔮 " +
            hit.hidden.icon +
            " " +
            hit.hidden.name +
            " +" +
            fmt(
                hit.hidden.value
            );
    }

    if (hit.special) {
        text +=
            "\n⚡ Thiên Lôi +" +
            fmt(
                hit.special.damage
            ) +
            " dame";
    }

    if (
        hit.trueDamage &&
        hit.trueDamage > 0
    ) {
        text +=
            "\n🗡️ Sát thương chuẩn +" +
            fmt(
                hit.trueDamage
            );
    }

    if (
        hit.penetration &&
        hit.penetration > 0
    ) {
        text +=
            "\n🛡️ Xuyên giáp +" +
            fmt(
                hit.penetration
            ) +
            "%";
    }

    if (
        hit.heal &&
        hit.heal > 0
    ) {
        text +=
            "\n❤️ Hấp thụ +" +
            fmt(
                hit.heal
            ) +
            " HP";
    }

    if (hit.counter) {
        text +=
            "\n🔥 Khắc hệ +5%";
    }

    if (hit.defHidden) {
        text +=
            "\n🛡️ " +
            hit.defHidden.icon +
            " " +
            hit.defHidden.name +
            " kích hoạt";
    }

    return text;
}

function pkRoundText(
    round,
    nameA,
    petA,
    hpA,
    maxA,
    nameB,
    petB,
    hpB,
    maxB,
    hitA,
    hitB
) {
    let text =
        "⚔️ ═══ PK LƯỢT " +
        round +
        " ═══\n\n";

    text +=
        petA.icon +
        " " +
        nameA +
        "\n" +
        "❤️ " +
        fmt(hpA) +
        "/" +
        fmt(maxA) +
        "\n" +
        hpBar(
            hpA,
            maxA
        ) +
        "\n";

    text +=
        attackText(
            nameA,
            petA,
            nameB,
            petB,
            hitA
        );

    text +=
        "\n\n━━━━━━━━━━\n\n" +
        petB.icon +
        " " +
        nameB +
        "\n" +
        "❤️ " +
        fmt(hpB) +
        "/" +
        fmt(maxB) +
        "\n" +
        hpBar(
            hpB,
            maxB
        ) +
        "\n";

    if (hitB) {
        text +=
            attackText(
                nameB,
                petB,
                nameA,
                petA,
                hitB
            );
    }

    return text;
}

function deletePKMessage(
    api,
    threadID
) {
    const old =
        PK_MESSAGES.get(
            String(threadID)
        );

    if (!old)
        return;

    unsend(
        api,
        old
    );

    PK_MESSAGES.delete(
        String(threadID)
    );
}

/* =========================================================
 * PK
 * ========================================================= */

async function pk(
    api,
    event,
    u,
    enemyID
) {
    const threadID =
        String(
            event.threadID
        );

    const remain =
        getPKCooldown(
            threadID
        );

    if (remain > 0) {
        return send(
            api,
            event.threadID,
            "⏱️ PK đang hồi.\n" +
            "Vui lòng chờ " +
            Math.ceil(
                remain / 1000
            ) +
            " giây."
        );
    }

    if (
        String(enemyID) ===
        String(event.senderID)
    ) {
        return send(
            api,
            event.threadID,
            "❌ Không thể PK chính mình."
        );
    }

    deletePKMessage(
        api,
        threadID
    );

    setPKCooldown(
        threadID
    );

    const enemy =
        getUser(
            enemyID
        );

    const a =
        activePet(u);

    const b =
        activePet(enemy);

    const nameA =
        await getName(
            api,
            event.senderID
        );

    const nameB =
        await getName(
            api,
            enemyID
        );

    const statsA =
        getPKStats(a);

    const statsB =
        getPKStats(b);

    let hpA =
        statsA.hp;

    let hpB =
        statsB.hp;

    const maxA =
        statsA.hp;

    const maxB =
        statsB.hp;

    let totalA = 0;
    let totalB = 0;

    let round = 1;

    while (
        hpA > 0 &&
        hpB > 0 &&
        round <= 50
    ) {
        const hitA =
            pkAttack(
                a,
                b
            );

        hpB =
            Math.max(
                0,
                hpB -
                hitA.damage
            );

        /*
         * HẤP THỤ A
         */
        if (
            hitA.heal &&
            hitA.heal > 0
        ) {
            hpA =
                Math.min(
                    maxA,
                    hpA +
                    hitA.heal
                );
        }

        totalA +=
            hitA.damage;

        let hitB = null;

        if (hpB > 0) {
            hitB =
                pkAttack(
                    b,
                    a
                );

            hpA =
                Math.max(
                    0,
                    hpA -
                    hitB.damage
                );

            /*
             * HẤP THỤ B
             */
            if (
                hitB.heal &&
                hitB.heal > 0
            ) {
                hpB =
                    Math.min(
                        maxB,
                        hpB +
                        hitB.heal
                    );
            }

            totalB +=
                hitB.damage;
        }

        const text =
            pkRoundText(
                round,
                nameA,
                a,
                hpA,
                maxA,
                nameB,
                b,
                hpB,
                maxB,
                hitA,
                hitB
            );

        deletePKMessage(
            api,
            threadID
        );

        const info =
            await send(
                api,
                event.threadID,
                text
            );

        if (
            info &&
            info.messageID
        ) {
            PK_MESSAGES.set(
                threadID,
                info.messageID
            );
        }

        if (
            hpA <= 0 ||
            hpB <= 0
        )
            break;

        round++;

        await sleep(20000);
    }

    deletePKMessage(
        api,
        threadID
    );

    let result;

    if (
        hpA <= 0 &&
        hpB <= 0
    ) {
        result =
            "🤝 HÒA!";
    } else if (
        hpB <= 0
    ) {
        result =
            "🏆 " +
            nameA +
            " thắng!";
    } else if (
        hpA <= 0
    ) {
        result =
            "🏆 " +
            nameB +
            " thắng!";
    } else {
        result =
            "⏱️ PK kết thúc.";
    }

    const finalText =
        "🏆 ═══ KẾT QUẢ PK ═══\n\n" +
        result +
        "\n\n" +

        a.icon +
        " " +
        nameA +
        "\n" +
        "❤️ " +
        fmt(hpA) +
        "/" +
        fmt(maxA) +
        "\n" +
        hpBar(
            hpA,
            maxA
        ) +
        "\n\n" +

        b.icon +
        " " +
        nameB +
        "\n" +
        "❤️ " +
        fmt(hpB) +
        "/" +
        fmt(maxB) +
        "\n" +
        hpBar(
            hpB,
            maxB
        ) +
        "\n\n" +

        "━━━━━━━━━━\n" +
        "💥 " +
        nameA +
        ": " +
        fmt(totalA) +
        " dame\n" +
        "💥 " +
        nameB +
        ": " +
        fmt(totalB) +
        " dame";

    const resultInfo =
        await send(
            api,
            event.threadID,
            finalText
        );

    if (
        resultInfo &&
        resultInfo.messageID
    ) {
        PK_MESSAGES.set(
            threadID,
            resultInfo.messageID
        );

        setTimeout(
            () => {
                const current =
                    PK_MESSAGES.get(
                        threadID
                    );

                if (
                    current ===
                    resultInfo.messageID
                ) {
                    unsend(
                        api,
                        resultInfo.messageID
                    );

                    PK_MESSAGES.delete(
                        threadID
                    );
                }
            },
            20000
        );
    }

    save();
}

/* =========================================================
 * MENU - GIỮ NGUYÊN PREVIEW
 * ========================================================= */

function menu() {
    return (
        "🐾 ═══ MENU PET ═══\n\n" +

        "🐾 pet\n" +
        "📋 pet danh sách\n" +
        "🌾 pet farm\n\n" +

        "🐉 pet tạo rồng\n" +
        "🦌 pet tạo hươu\n" +
        "🪼 pet tạo sứa\n" +
        "🐂 pet tạo bò\n" +
        "🛡️ pet tạo tete\n\n" +

        "🔄 pet chọn 1\n\n" +

        "🎒 pet balo\n" +
        "👕 pet mặc 1\n" +
        "👕 pet mặc all\n\n" +

        "📊 pet stats\n" +
        "📊 pet stats 1\n" +
        "📊 pet stats all\n\n" +

        "⬆️ pet up 1\n" +
        "⬆️ pet upall\n\n" +

        "💰 pet sell 1\n" +
        "💰 pet sell all\n\n" +

        "⚔️ pet pk @Tên\n" +
        "⚔️ Reply → pet pk\n" +
        "⏱️ PK hồi: 20 giây\n\n" +

        "🏆 pet top\n\n" +

        "🌾 pet tự động bật\n" +
        "🛑 pet tự động tắt\n\n" +

        "━━━━━━━━━━\n" +
        "🔮 ═══ 7 CHỈ SỐ ẨN ═══\n" +
        "━━━━━━━━━━\n" +
        "⚡ Thiên Lôi\n" +
        "🩸 Huyết Sát\n" +
        "💥 Bạo Kích\n" +
        "🗡️ Xuyên Tâm\n" +
        "🔥 Cuồng Nộ\n" +
        "🛡️ Hộ Mệnh\n" +
        "☠️ Đoạt Mệnh\n\n" +

        "━━━━━━━━━━\n" +
        "🔥 ═══ KHẮC CHẾ HỆ ═══\n" +
        "━━━━━━━━━━\n" +
        "🔥 Lửa → 🍃 Cỏ\n" +
        "🍃 Cỏ → 💧 Nước\n" +
        "💧 Nước → 🔥 Lửa\n" +
        "⚔️ Khắc hệ: +5% sát thương"
    );
}

/* =========================================================
 * CONFIG
 * ========================================================= */

module.exports.config = {
    name: "pet",
    version: "53.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description:
        "Pet Game - PK - Equipment - Hidden Stats - Auto Farm",
    commandCategory: "GAME",
    usages: "pet",
    cooldowns: 3
};

/* =========================================================
 * COMMAND
 * ========================================================= */

module.exports.run = async function ({
    api,
    event,
    args
}) {
    restoreAuto();

    const uid =
        String(
            event.senderID
        );

    const u =
        getUser(uid);

    const raw =
        args
            .join(" ")
            .trim();

    const cmd =
        raw.toLowerCase();

    if (!cmd)
        return send(
            api,
            event.threadID,
            menu()
        );

    if (
        cmd === "menu" ||
        cmd === "help"
    )
        return send(
            api,
            event.threadID,
            menu()
        );

    if (
        cmd === "info" ||
        cmd === "thông tin"
    )
        return send(
            api,
            event.threadID,
            petInfo(u)
        );

    if (
        cmd === "danh sách" ||
        cmd === "danh sach" ||
        cmd === "list"
    )
        return send(
            api,
            event.threadID,
            petList(u)
        );

    if (cmd === "top")
        return send(
            api,
            event.threadID,
            await topPets(api)
        );

    /* =====================================================
     * FARM
     * ===================================================== */

    if (cmd === "farm") {
        const f =
            farm(u);

        let text =
            "🌾 ═══ PET FARM ═══\n" +
            "🐾 " +
            f.p.icon +
            " " +
            f.p.name +
            "\n" +
            "👾 " +
            f.monster[0] +
            "\n" +
            "⭐ EXP: +" +
            fmt(f.exp) +
            "\n" +
            "💰 Tiền: +" +
            fmt(f.cash) +
            "$";

        if (f.item) {
            u.inventory.push(
                f.item
            );

            text +=
                "\n\n" +
                itemPreview(
                    f.item
                );
        } else {
            text +=
                "\n🎁 Không rơi trang bị.";
        }

        save();

        return send(
            api,
            event.threadID,
            text
        );
    }

    /* =====================================================
     * AUTO
     * ===================================================== */

    if (
        cmd === "tự động bật" ||
        cmd === "tu dong bat" ||
        cmd === "farm on"
    )
        return send(
            api,
            event.threadID,
            autoOn(
                uid,
                event.threadID
            ).text
        );

    if (
        cmd === "tự động tắt" ||
        cmd === "tu dong tat" ||
        cmd === "farm off"
    )
        return send(
            api,
            event.threadID,
            autoOff(uid).text
        );

    /* =====================================================
     * CREATE PET
     * ===================================================== */

    if (
        cmd.startsWith("tạo ") ||
        cmd.startsWith("tao ")
    ) {
        const name =
            cmd
                .replace(
                    /^tạo\s+/,
                    ""
                )
                .replace(
                    /^tao\s+/,
                    ""
                )
                .trim();

        const type =
            PET_ALIAS[name];

        if (!type)
            return send(
                api,
                event.threadID,
                "❌ Pet không hợp lệ."
            );

        if (
            u.pets.some(
                p =>
                    p.petType ===
                    type
            )
        )
            return send(
                api,
                event.threadID,
                "❌ Bạn đã có pet này."
            );

        if (
            u.money <
            PET_COST
        )
            return send(
                api,
                event.threadID,
                "❌ Không đủ tiền.\n" +
                "💰 Cần: " +
                fmt(PET_COST) +
                "$"
            );

        u.money -=
            PET_COST;

        const p =
            newPet(type);

        u.pets.push(p);

        save();

        return send(
            api,
            event.threadID,
            "🐾 ═══ TẠO PET ═══\n" +
            p.icon +
            " " +
            p.name +
            "\n" +
            "🌟 Hệ: " +
            p.element +
            "\n" +
            "⭐ Lv.1\n" +
            "❤️ HP: " +
            fmt(
                petTotalHP(p)
            ) +
            "\n" +
            "💰 -" +
            fmt(
                PET_COST
            ) +
            "$"
        );
    }

    /* =====================================================
     * CHỌN PET
     * ===================================================== */

    if (
        cmd.startsWith("chọn ") ||
        cmd.startsWith("chon ")
    ) {
        const n =
            parseInt(
                cmd
                    .replace(
                        /^chọn\s+/,
                        ""
                    )
                    .replace(
                        /^chon\s+/,
                        ""
                    )
            );

        if (
            !Number.isInteger(n) ||
            n < 1 ||
            n > u.pets.length
        )
            return send(
                api,
                event.threadID,
                "❌ Pet không tồn tại."
            );

        u.active =
            n - 1;

        save();

        const p =
            activePet(u);

        return send(
            api,
            event.threadID,
            "🔄 Đã chọn " +
            p.icon +
            " " +
            p.name +
            " Lv." +
            p.level
        );
    }

    /* =====================================================
     * ITEM
     * ===================================================== */

    if (cmd === "item") {
        if (
            Math.random() >=
            0.02
        )
            return send(
                api,
                event.threadID,
                "🎁 Không nhận được trang bị."
            );

        const ancient =
            Math.random() <
            0.001;

        const item =
            newEquipment(
                ancient
            );

        u.inventory.push(
            item
        );

        save();

        return send(
            api,
            event.threadID,
            itemPreview(item)
        );
    }

    if (
        cmd === "item info" ||
        cmd === "iteminfo"
    )
        return send(
            api,
            event.threadID,
            bag(u)
        );

    if (
        cmd === "balo" ||
        cmd === "inventory"
    )
        return send(
            api,
            event.threadID,
            bag(u)
        );

    /* =====================================================
     * EQUIPMENT VIEW
     * ===================================================== */

    if (
        cmd === "equip" ||
        cmd === "trang bị" ||
        cmd === "trang bi"
    )
        return send(
            api,
            event.threadID,
            equippedList(u)
        );

    /*
     * stats all phải đặt trước stats
     */
    if (cmd === "stats all")
        return send(
            api,
            event.threadID,
            allEquippedDetail(u)
        );

    if (cmd === "stats")
        return send(
            api,
            event.threadID,
            equippedList(u)
        );

    if (
        cmd.startsWith("stats ")
    ) {
        const n =
            parseInt(
                cmd.replace(
                    /^stats\s+/,
                    ""
                )
            );

        return send(
            api,
            event.threadID,
            equippedDetail(
                u,
                n
            )
        );
    }

    /* =====================================================
     * MẶC ALL
     * ===================================================== */

    if (
        cmd === "mặc all" ||
        cmd === "mac all"
    )
        return send(
            api,
            event.threadID,
            equipAll(u)
        );

    if (
        cmd.startsWith("mặc ") ||
        cmd.startsWith("mac ")
    ) {
        const n =
            parseInt(
                cmd
                    .replace(
                        /^mặc\s+/,
                        ""
                    )
                    .replace(
                        /^mac\s+/,
                        ""
                    )
            );

        return send(
            api,
            event.threadID,
            equipItem(
                u,
                n
            )
        );
    }

    /* =====================================================
     * UP
     * ===================================================== */

    if (cmd === "up")
        return send(
            api,
            event.threadID,
            "⬆️ Hãy chọn slot.\n" +
            "Ví dụ: .pet up 1"
        );

    if (
        cmd.startsWith("up ")
    ) {
        const n =
            parseInt(
                cmd.replace(
                    /^up\s+/,
                    ""
                )
            );

        const slot =
            getEquippedSlotByNumber(
                n
            );

        if (!slot)
            return send(
                api,
                event.threadID,
                "❌ Slot phải từ 1 đến 7."
            );

        const p =
            activePet(u);

        const item =
            p.equipment[slot];

        if (!item)
            return send(
                api,
                event.threadID,
                "❌ Slot này chưa có trang bị."
            );

        normalizeItem(item);

        if (
            item.level >= 10
        )
            return send(
                api,
                event.threadID,
                "🏆 Trang bị đã Lv.10/10."
            );

        const costBase = {
            "Thường": 5000,
            "Hiếm": 10000,
            "Sử thi": 20000,
            "Huyền thoại": 50000,
            "Thần thoại": 100000,
            "Cổ đại": 250000
        };

        const cost =
            (
                costBase[
                    item.rarity
                ] || 5000
            ) *
            item.level;

        if (
            u.money <
            cost
        )
            return send(
                api,
                event.threadID,
                "❌ Không đủ tiền.\n" +
                "💰 Cần: " +
                fmt(cost) +
                "$\n" +
                "💵 Có: " +
                fmt(u.money) +
                "$"
            );

        const oldPower =
            calcItemPower(item);

        u.money -=
            cost;

        item.level++;

        for (
            const line of
            item.lines
        ) {
            const increase =
                Math.max(
                    1,
                    Math.floor(
                        Number(
                            line.value ||
                            0
                        ) *
                        0.10
                    )
                );

            line.value +=
                increase;

            line.level =
                item.level;
        }

        normalizeItem(item);

        const newPower =
            calcItemPower(item);

        save();

        return send(
            api,
            event.threadID,
            "⬆️ ═══ NÂNG CẤP ═══\n" +
            item.icon +
            " " +
            item.name +
            "\n" +
            "⭐ Lv." +
            (
                item.level -
                1
            ) +
            " → Lv." +
            item.level +
            "\n" +
            "⚡ " +
            fmt(oldPower) +
            " → " +
            fmt(newPower) +
            "\n" +
            "💰 -" +
            fmt(cost) +
            "$\n" +
            "✅ Thành công!"
        );
    }

    /* =====================================================
     * UP ALL
     * ===================================================== */

    if (
        cmd === "upall" ||
        cmd === "up all"
    ) {
        const p =
            activePet(u);

        let upgraded = 0;
        let maxed = 0;
        let noMoney = 0;
        let totalCost = 0;

        const costBase = {
            "Thường": 5000,
            "Hiếm": 10000,
            "Sử thi": 20000,
            "Huyền thoại": 50000,
            "Thần thoại": 100000,
            "Cổ đại": 250000
        };

        for (
            const slot of SLOT_LIST
        ) {
            const item =
                p.equipment[slot];

            if (!item)
                continue;

            normalizeItem(item);

            if (
                item.level >= 10
            ) {
                maxed++;
                continue;
            }

            const cost =
                (
                    costBase[
                        item.rarity
                    ] || 5000
                ) *
                item.level;

            if (
                u.money <
                cost
            ) {
                noMoney++;
                continue;
            }

            u.money -=
                cost;

            totalCost +=
                cost;

            item.level++;

            for (
                const line of
                item.lines
            ) {
                const increase =
                    Math.max(
                        1,
                        Math.floor(
                            Number(
                                line.value ||
                                0
                            ) *
                            0.10
                        )
                    );

                line.value +=
                    increase;

                line.level =
                    item.level;
            }

            normalizeItem(item);

            upgraded++;
        }

        save();

        return send(
            api,
            event.threadID,
            "⬆️ ═══ NÂNG CẤP ALL ═══\n" +
            "✅ Đã nâng: " +
            upgraded +
            " món\n" +
            "🏆 Tối đa: " +
            maxed +
            " món\n" +
            "❌ Thiếu tiền: " +
            noMoney +
            " món\n" +
            "💰 Đã tiêu: " +
            fmt(totalCost) +
            "$\n" +
            "💪 Tổng sức mạnh: " +
            fmt(
                petPower(p)
            )
        );
    }

    /* =====================================================
     * SELL
     * ===================================================== */

    if (
        cmd.startsWith("sell ") &&
        cmd !== "sell all"
    ) {
        const n =
            parseInt(
                cmd.replace(
                    /^sell\s+/,
                    ""
                )
            );

        return send(
            api,
            event.threadID,
            sellOne(
                u,
                n
            )
        );
    }

    if (
        cmd === "sell all" ||
        cmd === "sellall"
    )
        return send(
            api,
            event.threadID,
            sellAll(u)
        );

    /* =====================================================
     * PK
     * ===================================================== */

    if (
        cmd === "pk" ||
        cmd.startsWith("pk ")
    ) {
        const enemyID =
            targetID(event);

        if (!enemyID)
            return send(
                api,
                event.threadID,
                "⚔️ Reply người muốn PK rồi nhập .pet pk."
            );

        return pk(
            api,
            event,
            u,
            enemyID
        );
    }

    return send(
        api,
        event.threadID,
        "❌ Lệnh không hợp lệ.\n\n" +
        menu()
    );
};

/* =========================================================
 * EQUIPPED SLOT
 * ========================================================= */

function getEquippedSlotByNumber(
    number
) {
    number =
        Number(number);

    if (
        !Number.isInteger(number) ||
        number < 1 ||
        number > SLOT_LIST.length
    )
        return null;

    return SLOT_LIST[
        number - 1
    ];
}