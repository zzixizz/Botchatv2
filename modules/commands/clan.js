"use strict";

const fs = require("fs-extra");
const path = require("path");

const DATA_DIR = path.join(__dirname, "../data");
const CLAN_FILE = path.join(DATA_DIR, "clans.json");
const PET_FILE = path.join(DATA_DIR, "pets.json");

fs.ensureDirSync(DATA_DIR);

let clans = {};

/* =========================================================
   DATABASE
========================================================= */

try {
    if (fs.existsSync(CLAN_FILE)) {
        clans = fs.readJsonSync(CLAN_FILE);
    }
} catch (e) {
    console.error("[CLAN] Lỗi đọc clans.json:", e);
    clans = {};
}

if (!clans || typeof clans !== "object" || Array.isArray(clans)) {
    clans = {};
}

function saveClan() {
    try {
        fs.writeJsonSync(
            CLAN_FILE,
            clans,
            {
                spaces: 2
            }
        );
    } catch (e) {
        console.error("[CLAN] Lỗi lưu clans.json:", e);
    }
}

function petsDB() {
    try {
        if (!fs.existsSync(PET_FILE)) {
            return {};
        }

        const db = fs.readJsonSync(PET_FILE);

        return db && typeof db === "object"
            ? db
            : {};
    } catch (e) {
        console.error("[CLAN] Lỗi đọc pets.json:", e);
        return {};
    }
}

function savePets(db) {
    try {
        fs.writeJsonSync(
            PET_FILE,
            db,
            {
                spaces: 2
            }
        );
    } catch (e) {
        console.error("[CLAN] Lỗi lưu pets.json:", e);
    }
}

function fmt(number) {
    return Number(number || 0).toLocaleString("en-US");
}

function uid(event) {
    return String(event.senderID);
}

/* =========================================================
   SEND MESSAGE
========================================================= */

function send(api, threadID, text, replyTo) {
    return new Promise(resolve => {
        try {
            api.sendMessage(
                String(text),
                threadID,
                (err, info) => {
                    if (err) {
                        console.error("[CLAN SEND]", err);
                        return resolve(null);
                    }

                    resolve(info || null);
                },
                replyTo
            );
        } catch (e) {
            console.error("[CLAN SEND]", e);
            resolve(null);
        }
    });
}

/* =========================================================
   USER NAME
========================================================= */

function userName(api, id, fallback = "Không rõ tên") {
    return new Promise(resolve => {
        try {
            if (
                !api ||
                typeof api.getUserInfo !== "function"
            ) {
                return resolve(fallback);
            }

            api.getUserInfo(
                String(id),
                (err, data) => {
                    if (err || !data) {
                        return resolve(fallback);
                    }

                    const user =
                        data[String(id)] ||
                        data[id];

                    resolve(
                        user && user.name
                            ? String(user.name)
                            : fallback
                    );
                }
            );
        } catch (e) {
            resolve(fallback);
        }
    });
}

/* =========================================================
   MENTION ALL
========================================================= */

async function mentionAll(
    api,
    threadID,
    body,
    memberList
) {
    if (
        !Array.isArray(memberList) ||
        !memberList.length
    ) {
        return send(
            api,
            threadID,
            body
        );
    }

    let text =
        String(body) +
        "\n\n";

    const mentions = [];

    for (const id of memberList) {
        const name =
            await userName(
                api,
                id,
                "Thành viên"
            );

        const fromIndex =
            text.length;

        text += `@${name} `;

        mentions.push({
            tag: `@${name}`,
            id: String(id),
            fromIndex,
            length: name.length + 1
        });
    }

    return new Promise(resolve => {
        try {
            api.sendMessage(
                {
                    body: text.trim(),
                    mentions
                },
                threadID,
                (err, info) => {
                    if (err) {
                        console.error(
                            "[CLAN MENTION]",
                            err
                        );

                        return resolve(null);
                    }

                    resolve(info || null);
                }
            );
        } catch (e) {
            console.error(
                "[CLAN MENTION]",
                e
            );

            resolve(null);
        }
    });
}

/* =========================================================
   NORMALIZE
========================================================= */

function normalize(clan) {
    if (!clan) {
        return null;
    }

    clan.id =
        String(
            clan.id || ""
        );

    clan.name =
        String(
            clan.name || "Clan"
        );

    clan.owner =
        String(
            clan.owner || ""
        );

    clan.members =
        Array.isArray(clan.members)
            ? clan.members.map(String)
            : [];

    clan.deputies =
        Array.isArray(clan.deputies)
            ? clan.deputies.map(String)
            : [];

    clan.maxMembers =
        Number(
            clan.maxMembers
        ) || 50;

    clan.money =
        Number(
            clan.money
        ) || 0;

    clan.wins =
        Number(
            clan.wins
        ) || 0;

    clan.losses =
        Number(
            clan.losses
        ) || 0;

    clan.rally =
        clan.rally || null;

    clan.def =
        clan.def || null;

    /*
     * BỔ SUNG DỮ LIỆU HP
     *
     * Không bắt buộc phải có trong clans.json cũ.
     */
    if (clan.rally) {
        clan.rally.joined =
            Array.isArray(
                clan.rally.joined
            )
                ? clan.rally.joined.map(String)
                : [];

        clan.rally.expiresAt =
            Number(
                clan.rally.expiresAt || 0
            );
    }

    if (clan.def) {
        clan.def.joined =
            Array.isArray(
                clan.def.joined
            )
                ? clan.def.joined.map(String)
                : [];

        clan.def.expiresAt =
            Number(
                clan.def.expiresAt || 0
            );
    }

    return clan;
}

Object.keys(clans).forEach(id => {
    clans[id] =
        normalize(clans[id]);
});

saveClan();

/* =========================================================
   FIND CLAN
========================================================= */

function findMember(id) {
    id = String(id);

    return Object.values(clans).find(
        clan =>
            clan &&
            Array.isArray(clan.members) &&
            clan.members.includes(id)
    ) || null;
}

function findClan(name) {
    if (!name) {
        return null;
    }

    const key =
        String(name)
            .replace(/^@/, "")
            .trim()
            .toLowerCase();

    return Object.values(clans).find(
        clan =>
            String(clan.name)
                .trim()
                .toLowerCase() === key
    ) || null;
}

/* =========================================================
   NEW CLAN
========================================================= */

function newClan(name, owner) {
    const id =
        Date.now() +
        "_" +
        Math.random()
            .toString(36)
            .slice(2);

    return {
        id,
        name,
        owner: String(owner),
        deputies: [],
        members: [
            String(owner)
        ],
        maxMembers: 50,
        money: 0,
        wins: 0,
        losses: 0,
        rally: null,
        def: null,
        createdAt: Date.now()
    };
}

/* =========================================================
   PET POWER
========================================================= */

const PET_POWER = {
    dragon: 5000,
    deer: 4800,
    jellyfish: 4500,
    bull_rally: 6500,
    guardian_def: 6500
};

const PET_NAME = {
    dragon: "Rồng Lửa",
    deer: "Hươu Gaia",
    jellyfish: "Sứa Băng",
    bull_rally: "Bò Húc",
    guardian_def: "Guardian DEF"
};

function petPower(pet) {
    if (!pet) {
        return 0;
    }

    return (
        Number(pet.hp || 0) +
        Number(pet.atk || 0) * 5 +
        Number(pet.def || 0) * 4 +
        Number(pet.magic || 0) * 3 +
        Number(pet.crit || 0) * 100 +
        Number(
            PET_POWER[pet.petType] || 0
        )
    );
}

/* =========================================================
   BEST PET
========================================================= */

function bestPet(id, mode) {
    const db =
        petsDB();

    const user =
        db[String(id)];

    if (
        !user ||
        !Array.isArray(user.pets) ||
        !user.pets.length
    ) {
        return null;
    }

    let pets =
        user.pets.filter(Boolean);

    const special =
        mode === "rally"
            ? "bull_rally"
            : "guardian_def";

    const preferred =
        pets.filter(
            pet =>
                pet.petType === special
        );

    if (preferred.length) {
        pets = preferred;
    }

    pets.sort(
        (a, b) =>
            petPower(b) -
            petPower(a)
    );

    return pets[0] || null;
}

/* =========================================================
   PET HP
========================================================= */

/*
 * HP ĐƯỢC LẤY TỪ THÚ ĐANG ĐƯỢC CHỌN
 *
 * Nếu không có pet:
 * => HP = 0
 */
function petHP(id, mode) {
    const pet =
        bestPet(
            id,
            mode
        );

    if (!pet) {
        return 0;
    }

    return Math.max(
        0,
        Number(
            pet.hp || 0
        )
    );
}

/*
 * TỔNG HP CỦA NHỮNG NGƯỜI ĐANG THAM GIA
 */
function sideMaxHP(
    list,
    mode
) {
    if (!Array.isArray(list)) {
        return 0;
    }

    return list.reduce(
        (sum, id) =>
            sum +
            petHP(
                id,
                mode
            ),
        0
    );
}

/*
 * HP AN TOÀN TỐI THIỂU
 *
 * Trường hợp tất cả thành viên
 * không có pet thì vẫn cho phe
 * 1 HP để trận không bị lỗi chia 0.
 */
function safeHP(hp) {
    return Math.max(
        1,
        Number(hp || 0)
    );
}

/* =========================================================
   COMBAT
========================================================= */

function combat(id, mode) {
    const pet =
        bestPet(
            id,
            mode
        );

    const level =
        Number(
            pet?.level || 1
        );

    let buff =
        10 +
        level * 0.5;

    if (
        mode === "rally" &&
        pet?.petType ===
            "bull_rally"
    ) {
        buff += 25;
    }

    if (
        mode === "def" &&
        pet?.petType ===
            "guardian_def"
    ) {
        buff += 25;
    }

    buff =
        Math.min(
            100,
            buff
        );

    return {
        id: String(id),
        pet,
        power:
            Math.max(
                1,
                petPower(pet)
            ),
        hp:
            petHP(
                id,
                mode
            ),
        buff
    };
}

/* =========================================================
   CLAN POWER
========================================================= */

function clanPower(clan) {
    if (!clan) {
        return 0;
    }

    return clan.members.reduce(
        (sum, id) => {
            const pet =
                bestPet(
                    id,
                    "rally"
                );

            return (
                sum +
                petPower(pet)
            );
        },
        0
    );
}

function clanRank(clan) {
    const list =
        Object.values(clans)
            .sort(
                (a, b) =>
                    clanPower(b) -
                    clanPower(a)
            );

    return (
        list.findIndex(
            c =>
                c.id ===
                clan.id
        ) + 1
    );
}

function moneyRank(clan) {
    const list =
        Object.values(clans)
            .sort(
                (a, b) =>
                    Number(
                        b.money || 0
                    ) -
                    Number(
                        a.money || 0
                    )
            );

    return (
        list.findIndex(
            c =>
                c.id ===
                clan.id
        ) + 1
    );
}

/* =========================================================
   INFO
========================================================= */

async function info(
    api,
    clan
) {
    const owner =
        await userName(
            api,
            clan.owner
        );

    let text =
        "🏰 ═══ THÔNG TIN CLAN ═══\n" +
        "🏰 Tên: " +
        clan.name +
        "\n" +
        "👑 Chủ clan: " +
        owner +
        "\n" +
        "👥 Thành viên: " +
        clan.members.length +
        "/" +
        clan.maxMembers +
        "\n" +
        "💪 Sức mạnh clan: " +
        fmt(
            clanPower(clan)
        ) +
        "\n" +
        "🏆 Xếp hạng sức mạnh: #" +
        clanRank(clan) +
        "\n" +
        "💰 Quỹ clan: " +
        fmt(
            clan.money
        ) +
        "$\n" +
        "💰 Xếp hạng quỹ: #" +
        moneyRank(clan) +
        "\n" +
        "🏆 Thắng: " +
        clan.wins +
        "\n" +
        "💀 Thua: " +
        clan.losses +
        "\n";

    if (clan.deputies.length) {
        const names = [];

        for (
            const id of
            clan.deputies
        ) {
            names.push(
                await userName(
                    api,
                    id
                )
            );
        }

        text +=
            "⭐ Phó clan: " +
            names.join(", ") +
            "\n";
    }

    text +=
        "👥 Thành viên:\n";

    for (
        const id of
        clan.members
    ) {
        let role = "";

        if (
            id ===
            String(
                clan.owner
            )
        ) {
            role = " 👑";
        } else if (
            clan.deputies.includes(id)
        ) {
            role = " ⭐";
        }

        text +=
            "• " +
            await userName(
                api,
                id
            ) +
            role +
            "\n";
    }

    if (clan.rally) {
        text +=
            "⚔️ Rally: ĐANG MỞ\n" +
            "🎯 Mục tiêu: " +
            clan.rally.targetName +
            "\n";
    }

    if (clan.def) {
        text +=
            "🛡️ DEF: ĐANG MỞ\n" +
            "⚔️ Đối thủ: " +
            clan.def.attackerName +
            "\n";
    }

    if (
        !clan.rally &&
        !clan.def
    ) {
        text +=
            "😴 Hiện tại clan không có Rally/DEF.\n";
    }

    return text;
}

/* =========================================================
   TOP
========================================================= */

function topClan() {
    const list =
        Object.values(clans)
            .sort(
                (a, b) =>
                    clanPower(b) -
                    clanPower(a)
            );

    let text =
        "🏆 TOP CLAN MẠNH NHẤT\n";

    list
        .slice(0, 10)
        .forEach(
            (clan, index) => {
                text +=
                    `${index + 1}. ${clan.name} — 💪 ${fmt(clanPower(clan))}\n`;
            }
        );

    if (!list.length) {
        text +=
            "Chưa có clan nào.";
    }

    return text;
}

function topMoney() {
    const list =
        Object.values(clans)
            .sort(
                (a, b) =>
                    Number(
                        b.money || 0
                    ) -
                    Number(
                        a.money || 0
                    )
            );

    let text =
        "💰 TOP CLAN QUỸ NHIỀU NHẤT\n";

    list
        .slice(0, 10)
        .forEach(
            (clan, index) => {
                text +=
                    `${index + 1}. ${clan.name} — 💰 ${fmt(clan.money)}$\n`;
            }
        );

    if (!list.length) {
        text +=
            "Chưa có clan nào.";
    }

    return text;
}

/* =========================================================
   MEMBERS
========================================================= */

async function members(
    api,
    clan
) {
    let text =
        "👥 THÀNH VIÊN CLAN\n";

    for (
        let i = 0;
        i < clan.members.length;
        i++
    ) {
        const id =
            clan.members[i];

        let role = "";

        if (
            id ===
            String(
                clan.owner
            )
        ) {
            role = " 👑";
        } else if (
            clan.deputies.includes(id)
        ) {
            role = " ⭐";
        }

        text +=
            `${i + 1}. ${await userName(api, id)}${role}\n`;
    }

    return text;
}

/* =========================================================
   CREATE
========================================================= */

async function createClan(
    api,
    event,
    name
) {
    const id =
        uid(event);

    if (findMember(id)) {
        return send(
            api,
            event.threadID,
            "❌ Bạn đã ở trong một clan."
        );
    }

    name =
        String(
            name || ""
        ).trim();

    if (
        name.length < 2 ||
        name.length > 30
    ) {
        return send(
            api,
            event.threadID,
            "❌ Tên clan phải từ 2-30 ký tự."
        );
    }

    if (findClan(name)) {
        return send(
            api,
            event.threadID,
            "❌ Tên clan đã tồn tại."
        );
    }

    const clan =
        newClan(
            name,
            id
        );

    clans[clan.id] =
        clan;

    saveClan();

    return send(
        api,
        event.threadID,

        "🏰 TẠO CLAN THÀNH CÔNG\n" +
        "🏰 Tên: " +
        name +
        "\n" +
        "👑 Chủ clan: " +
        await userName(
            api,
            id
        )
    );
}

/* =========================================================
   JOIN
========================================================= */

async function joinClan(
    api,
    event,
    name
) {
    const id =
        uid(event);

    if (findMember(id)) {
        return send(
            api,
            event.threadID,
            "❌ Bạn đã ở trong một clan."
        );
    }

    const clan =
        findClan(name);

    if (!clan) {
        return send(
            api,
            event.threadID,
            "❌ Không tìm thấy clan."
        );
    }

    if (
        clan.members.length >=
        clan.maxMembers
    ) {
        return send(
            api,
            event.threadID,
            "❌ Clan đã đủ thành viên."
        );
    }

    clan.members.push(id);

    saveClan();

    return send(
        api,
        event.threadID,
        "✅ Bạn đã tham gia clan " +
        clan.name +
        "."
    );
}

/* =========================================================
   LEAVE
========================================================= */

async function leaveClan(
    api,
    event
) {
    const id =
        uid(event);

    const clan =
        findMember(id);

    if (!clan) {
        return send(
            api,
            event.threadID,
            "❌ Bạn chưa tham gia clan."
        );
    }

    if (clan.owner === id) {
        return send(
            api,
            event.threadID,

            "❌ Chủ clan không thể rời clan.\n" +
            "Hãy xóa clan hoặc chuyển chủ clan."
        );
    }

    clan.members =
        clan.members.filter(
            x =>
                x !== id
        );

    clan.deputies =
        clan.deputies.filter(
            x =>
                x !== id
        );

    /*
     * NẾU ĐANG RALLY:
     * trừ người khỏi danh sách.
     *
     * Nếu PK đã bắt đầu,
     * HP của người rời cũng được trừ
     * khỏi HP hiện tại + HP tối đa.
     */
    if (clan.rally) {
        clan.rally.joined =
            clan.rally.joined.filter(
                x =>
                    x !== id
            );

        updateBattleMemberLeave(
            clan.id,
            id,
            "rally"
        );
    }

    /*
     * NẾU ĐANG DEF
     */
    if (clan.def) {
        clan.def.joined =
            clan.def.joined.filter(
                x =>
                    x !== id
            );

        updateBattleMemberLeave(
            clan.id,
            id,
            "def"
        );
    }

    saveClan();

    return send(
        api,
        event.threadID,
        "🚪 Bạn đã rời clan " +
        clan.name +
        "."
    );
}

/* =========================================================
   PAY / FUND
========================================================= */

async function payClan(
    api,
    event,
    amount
) {
    const clan =
        findMember(
            uid(event)
        );

    if (!clan) {
        return send(
            api,
            event.threadID,
            "❌ Bạn chưa tham gia clan."
        );
    }

    amount =
        Number(
            String(amount)
                .replace(
                    /[^\d]/g,
                    ""
                )
        );

    if (
        !amount ||
        amount <= 0
    ) {
        return send(
            api,
            event.threadID,
            "❌ Số tiền không hợp lệ."
        );
    }

    const db =
        petsDB();

    const user =
        db[uid(event)];

    if (!user) {
        return send(
            api,
            event.threadID,
            "❌ Không tìm thấy tài khoản pet."
        );
    }

    if (
        Number(
            user.money || 0
        ) < amount
    ) {
        return send(
            api,
            event.threadID,
            "❌ Bạn không đủ tiền."
        );
    }

    user.money -= amount;
    clan.money += amount;

    savePets(db);
    saveClan();

    return send(
        api,
        event.threadID,

        "💰 GÓP QUỸ CLAN\n" +
        "🏰 Clan: " +
        clan.name +
        "\n" +
        "👤 Người góp: " +
        await userName(
            api,
            event.senderID
        ) +
        "\n" +
        "💵 Số tiền: +" +
        fmt(amount) +
        "$\n" +
        "💰 Quỹ hiện tại: " +
        fmt(clan.money) +
        "$"
    );
}

/* =========================================================
   PAY PLAYER
========================================================= */

async function payPlayer(
    api,
    event,
    amount
) {
    if (!event.messageReply) {
        return send(
            api,
            event.threadID,

            "❌ Hãy reply tin nhắn người nhận.\n" +
            "Dùng: .clan pay số tiền"
        );
    }

    const clan =
        findMember(
            uid(event)
        );

    if (!clan) {
        return send(
            api,
            event.threadID,
            "❌ Bạn chưa tham gia clan."
        );
    }

    const from =
        uid(event);

    const to =
        String(
            event.messageReply.senderID
        );

    if (
        !clan.members.includes(to)
    ) {
        return send(
            api,
            event.threadID,
            "❌ Người nhận không cùng clan."
        );
    }

    if (from === to) {
        return send(
            api,
            event.threadID,
            "❌ Không thể chuyển tiền cho chính mình."
        );
    }

    amount =
        Number(
            String(amount)
                .replace(
                    /[^\d]/g,
                    ""
                )
        );

    if (
        !amount ||
        amount <= 0
    ) {
        return send(
            api,
            event.threadID,
            "❌ Số tiền không hợp lệ."
        );
    }

    const db =
        petsDB();

    if (!db[from]) {
        return send(
            api,
            event.threadID,
            "❌ Không tìm thấy tài khoản của bạn."
        );
    }

    if (
        Number(
            db[from].money || 0
        ) < amount
    ) {
        return send(
            api,
            event.threadID,
            "❌ Bạn không đủ tiền."
        );
    }

    if (!db[to]) {
        db[to] = {
            money: 0,
            pets: [],
            inventory: [],
            active: 0
        };
    }

    db[from].money -=
        amount;

    db[to].money =
        Number(
            db[to].money || 0
        ) +
        amount;

    savePets(db);

    return send(
        api,
        event.threadID,

        "💸 CHUYỂN TIỀN\n" +
        "👤 Người gửi: " +
        await userName(
            api,
            from
        ) +
        "\n" +
        "👤 Người nhận: " +
        await userName(
            api,
            to
        ) +
        "\n" +
        "💵 Số tiền: " +
        fmt(amount) +
        "$"
    );
}

/* =========================================================
   ADMIN
========================================================= */

function isAdmin(event) {
    const list =
        global.config?.ADMINBOT ||
        global.config?.ADMIN ||
        [];

    if (!Array.isArray(list)) {
        return false;
    }

    return list
        .map(String)
        .includes(
            String(event.senderID)
        );
}

/* =========================================================
   DELETE CLAN
========================================================= */

async function deleteClan(
    api,
    event,
    name
) {
    const clan =
        findClan(name);

    if (!clan) {
        return send(
            api,
            event.threadID,
            "❌ Không tìm thấy clan."
        );
    }

    const userID =
        uid(event);

    const owner =
        String(clan.owner) ===
        userID;

    const admin =
        isAdmin(event);

    if (!owner && !admin) {
        return send(
            api,
            event.threadID,

            "❌ Bạn không có quyền xóa clan.\n\n" +
            "👑 Chỉ Chủ clan hoặc 🛠️ Admin bot mới được xóa."
        );
    }

    if (
        global.client &&
        Array.isArray(
            global.client.handleReply
        )
    ) {
        global.client.handleReply =
            global.client.handleReply.filter(
                item => {
                    if (!item) {
                        return false;
                    }

                    return !(
                        item.name ===
                            "clan" &&
                        item.type ===
                            "deleteClan" &&
                        String(
                            item.author
                        ) === userID &&
                        String(
                            item.threadID
                        ) ===
                            String(
                                event.threadID
                            )
                    );
                }
            );
    }

    const message =
        await send(
            api,
            event.threadID,

            "⚠️ ═══ XÁC NHẬN XÓA CLAN ═══\n\n" +
            "🏰 Clan: " +
            clan.name +
            "\n" +
            "👥 Thành viên: " +
            clan.members.length +
            "\n" +
            "💰 Quỹ clan: " +
            fmt(clan.money) +
            "$\n\n" +
            "⚠️ Hành động này KHÔNG THỂ hoàn tác.\n\n" +
            "👉 Hãy REPLY trực tiếp tin nhắn này bằng:\n" +
            "OK\n\n" +
            "⏱️ Yêu cầu hết hạn sau 30 giây.\n" +
            "👑 Chủ clan hoặc 🛠️ Admin mới được xóa."
        );

    if (
        !message ||
        !message.messageID
    ) {
        console.error(
            "[CLAN DELETE] Không lấy được messageID."
        );

        return send(
            api,
            event.threadID,
            "❌ Không thể tạo yêu cầu xác nhận."
        );
    }

    if (!global.client) {
        global.client = {};
    }

    if (
        !Array.isArray(
            global.client.handleReply
        )
    ) {
        global.client.handleReply = [];
    }

    global.client.handleReply.push({
        name: "clan",
        messageID:
            String(
                message.messageID
            ),
        author:
            String(userID),
        threadID:
            String(
                event.threadID
            ),
        type: "deleteClan",
        clanID:
            String(clan.id),
        expiresAt:
            Date.now() + 30000
    });

    setTimeout(
        () => {
            if (
                !global.client ||
                !Array.isArray(
                    global.client.handleReply
                )
            ) {
                return;
            }

            global.client.handleReply =
                global.client.handleReply.filter(
                    item => {
                        if (!item) {
                            return false;
                        }

                        return !(
                            item.name ===
                                "clan" &&
                            item.type ===
                                "deleteClan" &&
                            String(
                                item.messageID
                            ) ===
                                String(
                                    message.messageID
                                )
                        );
                    }
                );
        },
        31000
    );
}

/* =========================================================
   HANDLE REPLY
========================================================= */

module.exports.handleReply =
    async function ({
        api,
        event,
        handleReply
    }) {
        try {
            if (!handleReply) {
                return;
            }

            if (
                handleReply.type !==
                "deleteClan"
            ) {
                return;
            }

            const userID =
                String(
                    event.senderID
                );

            const threadID =
                String(
                    event.threadID
                );

            if (
                String(
                    handleReply.author
                ) !== userID
            ) {
                return send(
                    api,
                    threadID,
                    "❌ Chỉ người đã tạo yêu cầu xóa clan mới được xác nhận."
                );
            }

            if (
                String(
                    handleReply.threadID
                ) !== threadID
            ) {
                return;
            }

            if (
                Date.now() >
                Number(
                    handleReply.expiresAt ||
                    0
                )
            ) {
                removeHandleReply(
                    handleReply
                );

                return send(
                    api,
                    threadID,

                    "⏰ Yêu cầu xóa clan đã hết hạn.\n\n" +
                    "Hãy dùng lại:\n" +
                    ".clan delete TênClan"
                );
            }

            const body =
                String(
                    event.body || ""
                )
                    .trim()
                    .toLowerCase();

            const accepted =
                body === "ok" ||
                body === "yes" ||
                body === "xác nhận" ||
                body === "xac nhan";

            if (!accepted) {
                return send(
                    api,
                    threadID,

                    "⚠️ Xác nhận không hợp lệ.\n\n" +
                    "👉 Hãy reply đúng:\n" +
                    "OK"
                );
            }

            const clanID =
                String(
                    handleReply.clanID
                );

            const clan =
                clans[clanID];

            if (!clan) {
                removeHandleReply(
                    handleReply
                );

                return send(
                    api,
                    threadID,
                    "❌ Clan không còn tồn tại."
                );
            }

            const owner =
                String(
                    clan.owner
                ) === userID;

            const admin =
                isAdmin({
                    senderID:
                        userID
                });

            if (!owner && !admin) {
                removeHandleReply(
                    handleReply
                );

                return send(
                    api,
                    threadID,

                    "❌ Bạn không có quyền xóa clan.\n\n" +
                    "👑 Chỉ Chủ clan hoặc 🛠️ Admin bot mới được xóa."
                );
            }

            const clanName =
                String(
                    clan.name ||
                    "Clan"
                );

            const memberCount =
                Array.isArray(
                    clan.members
                )
                    ? clan.members.length
                    : 0;

            const money =
                Number(
                    clan.money || 0
                );

            delete clans[clanID];

            saveClan();

            removeHandleReply(
                handleReply
            );

            console.log(
                "[CLAN DELETE] XÓA THÀNH CÔNG:",
                {
                    clanID,
                    clanName,
                    userID,
                    threadID
                }
            );

            return send(
                api,
                threadID,

                "🗑️ ═══ XÓA CLAN THÀNH CÔNG ═══\n\n" +
                "🏰 Clan: " +
                clanName +
                "\n" +
                "👥 Thành viên: " +
                memberCount +
                "\n" +
                "💰 Quỹ đã xóa: " +
                fmt(money) +
                "$\n\n" +
                "👤 Người xóa: " +
                await userName(
                    api,
                    userID
                ) +
                "\n\n" +
                "✅ Clan đã được xóa hoàn toàn khỏi clans.json.\n" +
                "👥 Thành viên có thể tham gia hoặc tạo clan khác."
            );

        } catch (error) {
            console.error(
                "[CLAN HANDLE REPLY ERROR]",
                error
            );

            return send(
                api,
                event.threadID,
                "❌ Đã xảy ra lỗi khi xác nhận xóa clan."
            );
        }
    };

/* =========================================================
   REMOVE HANDLE REPLY
========================================================= */

function removeHandleReply(target) {
    if (
        !global.client ||
        !Array.isArray(
            global.client.handleReply
        )
    ) {
        return;
    }

    global.client.handleReply =
        global.client.handleReply.filter(
            item =>
                item !== target
        );
}

/* =========================================================
   BATTLE DATABASE
========================================================= */

const BATTLES = {};

/* =========================================================
   TÌM BATTLE CỦA CLAN
========================================================= */

function findBattleByClan(clanID) {
    const id =
        String(clanID);

    for (
        const key of Object.keys(
            BATTLES
        )
    ) {
        const battle =
            BATTLES[key];

        if (
            String(
                battle.attackerID
            ) === id ||
            String(
                battle.defenderID
            ) === id
        ) {
            return battle;
        }
    }

    return null;
}

/* =========================================================
   THÊM HP KHI THÀNH VIÊN THAM GIA
========================================================= */

/*
 * Nếu PK chưa bắt đầu:
 * HP sẽ được tính lại khi startBattle().
 *
 * Nếu PK ĐÃ BẮT ĐẦU:
 * HP thú của thành viên mới được
 * cộng trực tiếp vào HP hiện tại
 * và HP tối đa.
 */
function addBattleMember(
    clanID,
    userID,
    mode
) {
    const battle =
        findBattleByClan(
            clanID
        );

    if (!battle) {
        return 0;
    }

    const hp =
        petHP(
            userID,
            mode
        );

    if (hp <= 0) {
        return 0;
    }

    if (
        mode === "rally" &&
        String(
            battle.attackerID
        ) ===
            String(clanID)
    ) {
        battle.maxHpA =
            safeHP(
                battle.maxHpA
            ) + hp;

        battle.hpA =
            Number(
                battle.hpA || 0
            ) + hp;

        return hp;
    }

    if (
        mode === "def" &&
        String(
            battle.defenderID
        ) ===
            String(clanID)
    ) {
        battle.maxHpD =
            safeHP(
                battle.maxHpD
            ) + hp;

        battle.hpD =
            Number(
                battle.hpD || 0
            ) + hp;

        return hp;
    }

    return 0;
}

/* =========================================================
   TRỪ HP KHI THÀNH VIÊN RỜI
========================================================= */

function updateBattleMemberLeave(
    clanID,
    userID,
    mode
) {
    const battle =
        findBattleByClan(
            clanID
        );

    if (!battle) {
        return;
    }

    const hp =
        petHP(
            userID,
            mode
        );

    if (hp <= 0) {
        return;
    }

    if (
        mode === "rally" &&
        String(
            battle.attackerID
        ) ===
            String(clanID)
    ) {
        battle.maxHpA =
            Math.max(
                1,
                Number(
                    battle.maxHpA || 1
                ) - hp
            );

        battle.hpA =
            Math.min(
                Number(
                    battle.hpA || 0
                ),
                battle.maxHpA
            );

        return;
    }

    if (
        mode === "def" &&
        String(
            battle.defenderID
        ) ===
            String(clanID)
    ) {
        battle.maxHpD =
            Math.max(
                1,
                Number(
                    battle.maxHpD || 1
                ) - hp
            );

        battle.hpD =
            Math.min(
                Number(
                    battle.hpD || 0
                ),
                battle.maxHpD
            );
    }
}

/* =========================================================
   RALLY
========================================================= */

async function createRally(
    api,
    event,
    attacker,
    target
) {
    const id =
        uid(event);

    if (
        attacker.id ===
        target.id
    ) {
        return send(
            api,
            event.threadID,
            "❌ Không thể Rally chính clan mình."
        );
    }

    if (
        attacker.rally ||
        attacker.def
    ) {
        return send(
            api,
            event.threadID,
            "❌ Clan của bạn đang có Rally/DEF."
        );
    }

    if (
        target.rally ||
        target.def
    ) {
        return send(
            api,
            event.threadID,
            "❌ Clan mục tiêu đang có Rally/DEF."
        );
    }

    const now =
        Date.now();

    attacker.rally = {
        key: id,

        targetID:
            target.id,

        targetName:
            target.name,

        joined: [
            id
        ],

        createdAt:
            now,

        expiresAt:
            now +
            180000
    };

    target.def = {
        key: null,

        attackerID:
            attacker.id,

        attackerName:
            attacker.name,

        attackerKey:
            id,

        joined: [],

        createdAt:
            now,

        expiresAt:
            now +
            180000
    };

    saveClan();

    const name =
        await userName(
            api,
            id
        );

    await mentionAll(
        api,
        event.threadID,

        "⚔️ CLAN RALLY\n" +
        "🏰 Clan tấn công: " +
        attacker.name +
        "\n" +
        "🎯 Clan mục tiêu: " +
        target.name +
        "\n" +
        "⚔️ Người khởi xướng: " +
        name +
        "\n\n" +
        "🔥 Rally đã được mở!\n" +
        "⏱️ Thời gian tham gia: 03:00\n\n" +
        "⚔️ Dùng: .clan rally join",

        attacker.members
    );

    await mentionAll(
        api,
        event.threadID,

        "🚨 CLAN BỊ RALLY\n" +
        "🏰 Clan: " +
        target.name +
        "\n" +
        "⚔️ Clan tấn công: " +
        attacker.name +
        "\n" +
        "⚔️ Người khởi xướng: " +
        name +
        "\n\n" +
        "🛡️ Người đầu tiên dùng: .clan def\n" +
        "🛡️ Người tiếp theo dùng: .clan def join",

        target.members
    );

    setTimeout(
        () => {
            startBattle(
                api,
                event.threadID,
                attacker.id,
                target.id
            );
        },
        180000
    );

    return send(
        api,
        event.threadID,

        "✅ Đã mở Rally!\n" +
        "⚔️ " +
        attacker.name +
        " → " +
        target.name +
        "\n" +
        "⏱️ 03:00"
    );
}

/* =========================================================
   JOIN RALLY
========================================================= */

async function joinRally(
    api,
    event,
    clan
) {
    const id =
        uid(event);

    const rally =
        clan.rally;

    if (!rally) {
        return send(
            api,
            event.threadID,
            "❌ Clan hiện không có Rally."
        );
    }

    if (
        !clan.members.includes(id)
    ) {
        return send(
            api,
            event.threadID,
            "❌ Bạn không thuộc clan này."
        );
    }

    if (
        !rally.joined.includes(id)
    ) {
        rally.joined.push(id);

        /*
         * NẾU PK ĐÃ BẮT ĐẦU:
         * CỘNG HP THÚ NGAY.
         */
        const addedHP =
            addBattleMember(
                clan.id,
                id,
                "rally"
            );

        saveClan();

        if (addedHP > 0) {
            return send(
                api,
                event.threadID,

                "⚔️ " +
                await userName(
                    api,
                    id
                ) +
                " đã tham gia Rally.\n" +
                "❤️ HP thú cộng thêm: +" +
                fmt(addedHP) +
                "\n" +
                "👥 " +
                rally.joined.length +
                "/" +
                clan.members.length
            );
        }
    }

    return send(
        api,
        event.threadID,

        "⚔️ " +
        await userName(
            api,
            id
        ) +
        " đã tham gia Rally.\n" +
        "👥 " +
        rally.joined.length +
        "/" +
        clan.members.length
    );
}

/* =========================================================
   DEF
========================================================= */

async function createDef(
    api,
    event,
    clan
) {
    const id =
        uid(event);

    if (!clan.def) {
        return send(
            api,
            event.threadID,
            "❌ Clan hiện không bị Rally."
        );
    }

    if (clan.def.key) {
        return send(
            api,
            event.threadID,

            "❌ KEY DEF đã được tạo.\n" +
            "Dùng: .clan def join"
        );
    }

    clan.def.key =
        id;

    clan.def.joined.push(
        id
    );

    /*
     * Nếu PK đã chạy,
     * người tạo DEF cũng được cộng HP.
     */
    const addedHP =
        addBattleMember(
            clan.id,
            id,
            "def"
        );

    saveClan();

    let extra =
        "";

    if (addedHP > 0) {
        extra =
            "\n❤️ HP thú cộng thêm: +" +
            fmt(addedHP);
    }

    return mentionAll(
        api,
        event.threadID,

        "🛡️ KEY DEF\n" +
        "🏰 Clan: " +
        clan.name +
        "\n" +
        "👑 KEY: " +
        await userName(
            api,
            id
        ) +
        extra +
        "\n\n" +
        "🛡️ Thành viên còn lại dùng:\n" +
        ".clan def join",

        clan.members
    );
}

/* =========================================================
   JOIN DEF
========================================================= */

async function joinDef(
    api,
    event,
    clan
) {
    const id =
        uid(event);

    if (!clan.def) {
        return send(
            api,
            event.threadID,
            "❌ Clan hiện không bị Rally."
        );
    }

    if (!clan.members.includes(id)) {
        return send(
            api,
            event.threadID,
            "❌ Bạn không thuộc clan này."
        );
    }

    if (!clan.def.key) {
        return send(
            api,
            event.threadID,

            "⚠️ Chưa có KEY DEF.\n" +
            "Người đầu tiên dùng: .clan def"
        );
    }

    if (
        !clan.def.joined.includes(id)
    ) {
        clan.def.joined.push(id);

        /*
         * CỘNG HP NGAY NẾU PK ĐANG CHẠY
         */
        const addedHP =
            addBattleMember(
                clan.id,
                id,
                "def"
            );

        saveClan();

        if (addedHP > 0) {
            return send(
                api,
                event.threadID,

                "🛡️ " +
                await userName(
                    api,
                    id
                ) +
                " đã tham gia DEF.\n" +
                "❤️ HP thú cộng thêm: +" +
                fmt(addedHP) +
                "\n" +
                "👥 " +
                clan.def.joined.length +
                "/" +
                clan.members.length
            );
        }
    }

    return send(
        api,
        event.threadID,

        "🛡️ " +
        await userName(
            api,
            id
        ) +
        " đã tham gia DEF.\n" +
        "👥 " +
        clan.def.joined.length +
        "/" +
        clan.members.length
    );
}

/* =========================================================
   BATTLE POWER
========================================================= */

function sidePower(
    list,
    mode
) {
    if (!Array.isArray(list)) {
        return 0;
    }

    return list.reduce(
        (sum, id) => {
            const c =
                combat(
                    id,
                    mode
                );

            return (
                sum +
                c.power *
                (
                    1 +
                    c.buff / 100
                )
            );
        },
        0
    );
}

/* =========================================================
   HP BAR
========================================================= */

function hpPercent(
    current,
    max
) {
    max =
        safeHP(max);

    current =
        Math.max(
            0,
            Number(current || 0)
        );

    return Math.max(
        0,
        Math.min(
            100,
            (current / max) * 100
        )
    );
}

function hpBar(
    current,
    max
) {
    const blocks = 20;

    const percent =
        hpPercent(
            current,
            max
        );

    const filled =
        Math.round(
            percent / 100 * blocks
        );

    return (
        "█".repeat(
            Math.max(
                0,
                Math.min(
                    blocks,
                    filled
                )
            )
        ) +
        "░".repeat(
            Math.max(
                0,
                blocks -
                filled
            )
        ) +
        " " +
        fmt(
            Math.round(
                current
            )
        ) +
        "/" +
        fmt(
            Math.round(
                max
            )
        ) +
        " HP (" +
        percent.toFixed(1) +
        "%)"
    );
}

/* =========================================================
   BATTLE PREVIEW
========================================================= */

async function battlePreview(
    api,
    battle
) {
    const attacker =
        clans[
            battle.attackerID
        ];

    const defender =
        clans[
            battle.defenderID
        ];

    if (
        !attacker ||
        !defender
    ) {
        return "❌ Trận đấu không tồn tại.";
    }

    const attackerKey =
        await userName(
            api,
            attacker.rally.key
        );

    const defenderKey =
        defender.def.key
            ? await userName(
                api,
                defender.def.key
            )
            : "Chưa có";

    const powerA =
        sidePower(
            attacker.rally.joined,
            "rally"
        );

    const powerD =
        sidePower(
            defender.def.joined,
            "def"
        );

    return (
        "⚔️ CLAN PK — LƯỢT " +
        battle.round +
        "\n\n" +

        "🏰 " +
        attacker.name +
        "\n" +

        "🔑 " +
        attackerKey +
        "\n" +

        "💪 Sức mạnh: " +
        fmt(powerA) +
        "\n" +

        "❤️ HP\n" +

        hpBar(
            battle.hpA,
            battle.maxHpA
        ) +

        "\n\n" +

        "🛡️ " +
        defender.name +
        "\n" +

        "🔑 " +
        defenderKey +
        "\n" +

        "💪 Sức mạnh: " +
        fmt(powerD) +
        "\n" +

        "❤️ HP\n" +

        hpBar(
            battle.hpD,
            battle.maxHpD
        ) +

        "\n\n" +

        "💥 Dame lượt này:\n" +

        "⚔️ " +
        attacker.name +
        ": " +
        fmt(
            battle.lastA
        ) +

        "\n" +

        "🛡️ " +
        defender.name +
        ": " +
        fmt(
            battle.lastD
        ) +

        "\n\n" +

        "⏱️ Lượt tiếp theo: 15 giây\n\n" +

        "👥 Có thể tiếp tục tham gia:\n" +
        "⚔️ .clan rally join\n" +
        "🛡️ .clan def join"
    );
}

/* =========================================================
   START BATTLE
========================================================= */

async function startBattle(
    api,
    threadID,
    attackerID,
    defenderID
) {
    const attacker =
        clans[
            attackerID
        ];

    const defender =
        clans[
            defenderID
        ];

    if (
        !attacker ||
        !defender ||
        !attacker.rally ||
        !defender.def
    ) {
        return;
    }

    const key =
        attackerID +
        "_" +
        defenderID;

    if (BATTLES[key]) {
        return;
    }

    /*
     * TÍNH HP TỪ TOÀN BỘ THÀNH VIÊN
     * ĐÃ THAM GIA RALLY / DEF
     */
    const maxHpA =
        sideMaxHP(
            attacker.rally.joined,
            "rally"
        );

    const maxHpD =
        sideMaxHP(
            defender.def.joined,
            "def"
        );

    BATTLES[key] = {
        attackerID,
        defenderID,

        round: 0,

        /*
         * HP HIỆN TẠI
         */
        hpA:
            safeHP(maxHpA),

        hpD:
            safeHP(maxHpD),

        /*
         * HP TỐI ĐA
         */
        maxHpA:
            safeHP(maxHpA),

        maxHpD:
            safeHP(maxHpD),

        lastA: 0,
        lastD: 0
    };

    await send(
        api,
        threadID,

        "⚔️ RALLY KẾT THÚC\n\n" +
        "🏰 CLAN TẤN CÔNG: " +
        attacker.name +
        "\n" +
        "🎯 CLAN PHÒNG THỦ: " +
        defender.name +
        "\n\n" +

        "❤️ HP TẤN CÔNG: " +
        fmt(
            BATTLES[key].maxHpA
        ) +
        "\n" +

        "❤️ HP PHÒNG THỦ: " +
        fmt(
            BATTLES[key].maxHpD
        ) +
        "\n\n" +

        "🔥 CLAN PK BẮT ĐẦU!\n" +
        "⏱️ Mỗi lượt PK: 15 giây"
    );

    battleRound(
        api,
        threadID,
        key
    );
}

/* =========================================================
   BATTLE ROUND
========================================================= */

async function battleRound(
    api,
    threadID,
    key
) {
    const battle =
        BATTLES[key];

    if (!battle) {
        return;
    }

    const attacker =
        clans[
            battle.attackerID
        ];

    const defender =
        clans[
            battle.defenderID
        ];

    if (
        !attacker ||
        !defender ||
        !attacker.rally ||
        !defender.def
    ) {
        delete BATTLES[key];
        return;
    }

    battle.round++;

    const powerA =
        sidePower(
            attacker.rally.joined,
            "rally"
        );

    const powerD =
        sidePower(
            defender.def.joined,
            "def"
        );

    /*
     * TỶ LỆ SÁT THƯƠNG
     *
     * Giữ logic cũ:
     * bên mạnh hơn gây dame lớn hơn.
     *
     * Nhưng dame cuối cùng được tính
     * dựa trên % HP tối đa.
     */
    const damagePercentA =
        Math.min(
            15,
            Math.max(
                1,
                (
                    powerA /
                    Math.max(
                        1,
                        powerD
                    )
                ) * 10
            )
        );

    const damagePercentD =
        Math.min(
            15,
            Math.max(
                1,
                (
                    powerD /
                    Math.max(
                        1,
                        powerA
                    )
                ) * 10
            )
        );

    /*
     * CHUYỂN % SANG HP THỰC
     */
    const damageA =
        Math.max(
            1,
            Math.round(
                battle.maxHpD *
                damagePercentA /
                100
            )
        );

    const damageD =
        Math.max(
            1,
            Math.round(
                battle.maxHpA *
                damagePercentD /
                100
            )
        );

    battle.lastA =
        damageA;

    battle.lastD =
        damageD;

    battle.hpD =
        Math.max(
            0,
            Number(
                battle.hpD
            ) -
            damageA
        );

    battle.hpA =
        Math.max(
            0,
            Number(
                battle.hpA
            ) -
            damageD
        );

    if (
        battle.hpA <= 0 ||
        battle.hpD <= 0
    ) {
        return finishBattle(
            api,
            threadID,
            key
        );
    }

    await send(
        api,
        threadID,

        await battlePreview(
            api,
            battle
        )
    );

    setTimeout(
        () => {
            battleRound(
                api,
                threadID,
                key
            );
        },
        15000
    );
}

/* =========================================================
   FINISH BATTLE
========================================================= */

async function finishBattle(
    api,
    threadID,
    key
) {
    const battle =
        BATTLES[key];

    if (!battle) {
        return;
    }

    const attacker =
        clans[
            battle.attackerID
        ];

    const defender =
        clans[
            battle.defenderID
        ];

    if (
        !attacker ||
        !defender
    ) {
        delete BATTLES[key];
        return;
    }

    const rallyPower =
        sidePower(
            attacker.rally.joined,
            "rally"
        );

    const defPower =
        sidePower(
            defender.def.joined,
            "def"
        );

    let winner;
    let winnerMembers;
    let text;

    if (
        !defender.def.joined.length ||
        rallyPower >
            defPower
    ) {
        winner =
            attacker;

        attacker.wins++;
        defender.losses++;

        const steal =
            Math.floor(
                Number(
                    defender.money ||
                    0
                ) * 0.5
            );

        defender.money -=
            steal;

        attacker.money +=
            steal;

        winnerMembers =
            attacker.rally.joined;

        text =
            "🏆 RALLY CHIẾN THẮNG!\n" +
            "💰 Cướp 50% quỹ đối phương: " +
            fmt(steal) +
            "$";
    } else {
        winner =
            defender;

        defender.wins++;
        attacker.losses++;

        winnerMembers =
            defender.def.joined;

        text =
            "🛡️ DEF THÀNH CÔNG!";
    }

    saveClan();

    await mentionAll(
        api,
        threadID,

        "🏆 KẾT THÚC CLAN PK\n\n" +
        text +
        "\n\n" +

        "⚔️ " +
        attacker.name +
        ": " +
        fmt(
            rallyPower
        ) +

        "\n" +

        "🛡️ " +
        defender.name +
        ": " +
        fmt(
            defPower
        ) +

        "\n\n" +

        "❤️ HP cuối trận:\n" +

        "⚔️ " +
        attacker.name +
        ": " +
        hpBar(
            battle.hpA,
            battle.maxHpA
        ) +

        "\n" +

        "🛡️ " +
        defender.name +
        ": " +
        hpBar(
            battle.hpD,
            battle.maxHpD
        ) +

        "\n\n" +

        "🏆 Bên thắng: " +
        winner.name +

        "\n" +

        "👥 Người tham gia: " +
        winnerMembers.length,

        winnerMembers
    );

    attacker.rally =
        null;

    defender.def =
        null;

    saveClan();

    delete BATTLES[key];
}

/* =========================================================
   RALLY PREVIEW
========================================================= */

async function rallyPreview(
    api,
    clan
) {
    if (!clan.rally) {
        return (
            "⚔️ Clan hiện không có Rally."
        );
    }

    const rally =
        clan.rally;

    const maxHP =
        sideMaxHP(
            rally.joined,
            "rally"
        );

    return (
        "⚔️ CLAN RALLY\n" +

        "🏰 Clan tấn công: " +
        clan.name +

        "\n" +

        "🎯 Clan mục tiêu: " +
        rally.targetName +

        "\n" +

        "👑 Key: " +
        await userName(
            api,
            rally.key
        ) +

        "\n" +

        "👥 Thành viên Rally: " +
        rally.joined.length +

        "\n" +

        "❤️ HP thú tham gia: " +
        fmt(maxHP) +

        "\n" +

        "💪 Sức mạnh: " +
        fmt(
            sidePower(
                rally.joined,
                "rally"
            )
        ) +

        "\n" +

        "⏱️ Còn: " +
        Math.max(
            0,
            Math.ceil(
                (
                    rally.expiresAt -
                    Date.now()
                ) / 1000
            )
        ) +

        " giây\n" +

        "⚔️ Dùng: .clan rally join"
    );
}

/* =========================================================
   DEF PREVIEW
========================================================= */

async function defPreview(
    api,
    clan
) {
    if (!clan.def) {
        return (
            "🛡️ Clan hiện không bị Rally."
        );
    }

    const def =
        clan.def;

    const maxHP =
        sideMaxHP(
            def.joined,
            "def"
        );

    return (
        "🛡️ CLAN DEF\n" +

        "🏰 Clan: " +
        clan.name +

        "\n" +

        "⚔️ Clan tấn công: " +
        def.attackerName +

        "\n" +

        "👑 Key DEF: " +

        (
            def.key
                ? await userName(
                    api,
                    def.key
                )
                : "Chưa có"
        ) +

        "\n" +

        "👥 Thành viên DEF: " +
        def.joined.length +

        "\n" +

        "❤️ HP thú tham gia: " +
        fmt(maxHP) +

        "\n" +

        "💪 Sức mạnh: " +
        fmt(
            sidePower(
                def.joined,
                "def"
            )
        ) +

        "\n" +

        "⏱️ Còn: " +
        Math.max(
            0,
            Math.ceil(
                (
                    def.expiresAt -
                    Date.now()
                ) / 1000
            )
        ) +

        " giây\n" +

        "🛡️ Dùng: .clan def join"
    );
}

/* =========================================================
   MENU
========================================================= */

function menu() {
    return (
        "🏰 MENU CLAN\n" +
        ".clan create TênClan\n" +
        ".clan join TênClan\n" +
        ".clan leave\n" +
        ".clan info\n" +
        ".clan members\n" +
        ".clan top\n" +
        ".clan top money\n" +
        ".clan rally TênClan\n" +
        ".clan rally\n" +
        ".clan rally join\n" +
        ".clan def\n" +
        ".clan def join\n" +
        ".clan fund số tiền\n" +
        ".clan pay số tiền\n" +
        ".clan delete TênClan"
    );
}

/* =========================================================
   CONFIG
========================================================= */

module.exports.config = {
    name: "clan",
    version: "14.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description:
        "Clan Rally / DEF / PK / HP thú / Quỹ / Xóa clan bằng reply OK",
    commandCategory: "GAME",
    usages:
        ".clan",
    cooldowns: 3
};

/* =========================================================
   COMMAND
========================================================= */

module.exports.run =
    async function ({
        api,
        event,
        args
    }) {
        const id =
            uid(event);

        const cmd =
            args
                .join(" ")
                .trim();

        const lower =
            cmd.toLowerCase();

        /* =====================================================
           MENU
        ===================================================== */

        if (
            !cmd ||
            lower === "menu" ||
            lower === "help"
        ) {
            return send(
                api,
                event.threadID,
                menu()
            );
        }

        /* =====================================================
           CREATE
        ===================================================== */

        if (
            lower.startsWith(
                "create "
            )
        ) {
            return createClan(
                api,
                event,
                cmd
                    .slice(7)
                    .trim()
            );
        }

        /* =====================================================
           JOIN
        ===================================================== */

        if (
            lower.startsWith(
                "join "
            )
        ) {
            return joinClan(
                api,
                event,
                cmd
                    .slice(5)
                    .trim()
            );
        }

        /* =====================================================
           LEAVE
        ===================================================== */

        if (
            lower === "leave"
        ) {
            return leaveClan(
                api,
                event
            );
        }

        /* =====================================================
           INFO
        ===================================================== */

        if (
            lower === "info"
        ) {
            const clan =
                findMember(id);

            if (!clan) {
                return send(
                    api,
                    event.threadID,
                    "❌ Bạn chưa có clan."
                );
            }

            return send(
                api,
                event.threadID,
                await info(
                    api,
                    clan
                )
            );
        }

        /* =====================================================
           MEMBERS
        ===================================================== */

        if (
            lower === "members" ||
            lower === "member"
        ) {
            const clan =
                findMember(id);

            if (!clan) {
                return send(
                    api,
                    event.threadID,
                    "❌ Bạn chưa có clan."
                );
            }

            return send(
                api,
                event.threadID,
                await members(
                    api,
                    clan
                )
            );
        }

        /* =====================================================
           TOP MONEY
        ===================================================== */

        if (
            lower === "top money" ||
            lower === "money top"
        ) {
            return send(
                api,
                event.threadID,
                topMoney()
            );
        }

        /* =====================================================
           TOP
        ===================================================== */

        if (
            lower === "top"
        ) {
            return send(
                api,
                event.threadID,
                topClan()
            );
        }

        /* =====================================================
           PAY
        ===================================================== */

        if (
            lower.startsWith(
                "pay "
            )
        ) {
            return payPlayer(
                api,
                event,
                cmd
                    .slice(4)
                    .trim()
            );
        }

        /* =====================================================
           FUND
        ===================================================== */

        if (
            lower === "fund" ||
            lower === "quy" ||
            lower.startsWith(
                "fund "
            )
        ) {
            const amount =
                lower === "fund" ||
                lower === "quy"
                    ? ""
                    : cmd
                        .slice(5)
                        .trim();

            return payClan(
                api,
                event,
                amount
            );
        }

        /* =====================================================
           DELETE
        ===================================================== */

        if (
            lower.startsWith(
                "delete "
            )
        ) {
            return deleteClan(
                api,
                event,
                cmd
                    .slice(7)
                    .trim()
            );
        }

        /* =====================================================
           CẦN CÓ CLAN
        ===================================================== */

        const clan =
            findMember(id);

        if (!clan) {
            return send(
                api,
                event.threadID,
                "❌ Bạn chưa tham gia clan."
            );
        }

        /* =====================================================
           RALLY PREVIEW
        ===================================================== */

        if (
            lower === "rally"
        ) {
            return send(
                api,
                event.threadID,
                await rallyPreview(
                    api,
                    clan
                )
            );
        }

        /* =====================================================
           RALLY JOIN
        ===================================================== */

        if (
            lower ===
                "rally join"
        ) {
            return joinRally(
                api,
                event,
                clan
            );
        }

        /* =====================================================
           RALLY CREATE
        ===================================================== */

        if (
            lower.startsWith(
                "rally "
            )
        ) {
            const target =
                findClan(
                    cmd
                        .slice(6)
                        .trim()
                );

            if (!target) {
                return send(
                    api,
                    event.threadID,
                    "❌ Không tìm thấy clan mục tiêu."
                );
            }

            return createRally(
                api,
                event,
                clan,
                target
            );
        }

        /* =====================================================
           DEF
        ===================================================== */

        if (
            lower === "def"
        ) {
            if (!clan.def) {
                return send(
                    api,
                    event.threadID,
                    "😴 Clan hiện không bị Rally."
                );
            }

            if (!clan.def.key) {
                return createDef(
                    api,
                    event,
                    clan
                );
            }

            return send(
                api,
                event.threadID,
                await defPreview(
                    api,
                    clan
                )
            );
        }

        /* =====================================================
           DEF JOIN
        ===================================================== */

        if (
            lower ===
                "def join"
        ) {
            return joinDef(
                api,
                event,
                clan
            );
        }

        return send(
            api,
            event.threadID,
            menu()
        );
    };