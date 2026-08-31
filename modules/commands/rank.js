"use strict";

const fs = require("fs");
const path = require("path");

// =========================================================
// CONFIG
// =========================================================

module.exports.config = {
    name: "rank",
    version: "6.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Tu tiên theo tương tác nhóm và toàn server",
    commandCategory: "Tiện ích",
    usages: ".rank | reply .rank | .rank top | .rank svtop",
    cooldowns: 3
};

// =========================================================
// CHECKTT PATH
// =========================================================

const CHECKTT_PATH =
    path.join(__dirname, "tuongtac", "checktt");

// =========================================================
// TU VI
// =========================================================

const TUVI_PER_MESSAGE = 10;

// =========================================================
// CẢNH GIỚI
// =========================================================

const CANH_GIOI = [
    {
        min: 0,
        max: 99,
        name: "Phàm Nhân",
        icon: "🧑"
    },
    {
        min: 100,
        max: 499,
        name: "Luyện Khí",
        icon: "🌱"
    },
    {
        min: 500,
        max: 1499,
        name: "Trúc Cơ",
        icon: "🔥"
    },
    {
        min: 1500,
        max: 3999,
        name: "Kim Đan",
        icon: "💛"
    },
    {
        min: 4000,
        max: 9999,
        name: "Nguyên Anh",
        icon: "🔮"
    },
    {
        min: 10000,
        max: 19999,
        name: "Hóa Thần",
        icon: "⚡"
    },
    {
        min: 20000,
        max: 39999,
        name: "Luyện Hư",
        icon: "🌌"
    },
    {
        min: 40000,
        max: 69999,
        name: "Hợp Thể",
        icon: "☯️"
    },
    {
        min: 70000,
        max: 99999,
        name: "Đại Thừa",
        icon: "👑"
    },
    {
        min: 100000,
        max: 199999,
        name: "Độ Kiếp",
        icon: "🌩️"
    },
    {
        min: 200000,
        max: 499999,
        name: "Chân Tiên",
        icon: "✨"
    },
    {
        min: 500000,
        max: 999999,
        name: "Tiên Vương",
        icon: "🌟"
    },
    {
        min: 1000000,
        max: Infinity,
        name: "Tiên Đế",
        icon: "🏯"
    }
];

// =========================================================
// CẤP ĐỘ
// =========================================================

const TUVI_STAGE = [
    "Sơ Kỳ",
    "Trung Kỳ",
    "Hậu Kỳ",
    "Viên Mãn"
];

// =========================================================
// FORMAT SỐ
// =========================================================

function formatNumber(number) {
    return Number(number || 0).toLocaleString("vi-VN");
}

// =========================================================
// TÌM FILE CHECKTT
// =========================================================

function findCheckTTFile(threadID) {

    if (!fs.existsSync(CHECKTT_PATH)) {
        return null;
    }

    let files;

    try {
        files = fs.readdirSync(CHECKTT_PATH);
    } catch (error) {
        console.error(
            "[RANK] Không đọc được thư mục:",
            error.message
        );
        return null;
    }

    // -----------------------------------------------------
    // Ưu tiên threadID.json
    // -----------------------------------------------------

    const exactFile = path.join(
        CHECKTT_PATH,
        `${threadID}.json`
    );

    try {

        if (
            fs.existsSync(exactFile) &&
            fs.statSync(exactFile).isFile()
        ) {
            return exactFile;
        }

    } catch (e) {}

    // -----------------------------------------------------
    // Tìm file có chứa threadID
    // -----------------------------------------------------

    for (const file of files) {

        if (!file.includes(String(threadID))) {
            continue;
        }

        const fullPath =
            path.join(
                CHECKTT_PATH,
                file
            );

        try {

            if (
                fs.statSync(fullPath).isFile()
            ) {
                return fullPath;
            }

        } catch (e) {}
    }

    return null;
}

// =========================================================
// ĐỌC JSON
// =========================================================

function readJSON(file) {

    try {

        if (
            !file ||
            !fs.existsSync(file)
        ) {
            return null;
        }

        const raw =
            fs.readFileSync(
                file,
                "utf8"
            );

        if (
            !raw ||
            !raw.trim()
        ) {
            return null;
        }

        return JSON.parse(raw);

    } catch (error) {

        console.error(
            "[RANK] JSON ERROR:",
            file,
            error.message
        );

        return null;
    }
}

// =========================================================
// ĐỌC CHECKTT NHÓM
// =========================================================

function readCheckTT(threadID) {

    const file =
        findCheckTTFile(threadID);

    if (!file) {
        return null;
    }

    return readJSON(file);
}

// =========================================================
// LẤY TOTAL
// =========================================================

function getTotal(data) {

    if (
        !data ||
        !Array.isArray(data.total)
    ) {
        return [];
    }

    return data.total
        .map(item => {

            if (!item) {
                return null;
            }

            return {
                id: String(item.id),
                count: Number(item.count) || 0
            };

        })
        .filter(
            item =>
                item &&
                item.id
        );
}

// =========================================================
// XẾP HẠNG
// =========================================================

function sortRanking(list) {

    return [...list].sort(
        (a, b) => {

            if (
                b.count !==
                a.count
            ) {

                return (
                    b.count -
                    a.count
                );
            }

            return String(a.id)
                .localeCompare(
                    String(b.id)
                );
        }
    );
}

// =========================================================
// CẢNH GIỚI
// =========================================================

function getCanhGioi(count) {

    count =
        Number(count) || 0;

    for (
        const realm of CANH_GIOI
    ) {

        if (
            count >= realm.min &&
            count <= realm.max
        ) {

            return realm;
        }
    }

    return CANH_GIOI[
        CANH_GIOI.length - 1
    ];
}

// =========================================================
// CẤP ĐỘ CẢNH GIỚI
// =========================================================

function getStage(
    count,
    realm
) {

    if (
        realm.name ===
        "Phàm Nhân"
    ) {

        return "";
    }

    if (
        realm.max === Infinity
    ) {

        return "Viên Mãn";
    }

    const range =
        realm.max -
        realm.min +
        1;

    const position =
        Math.max(
            0,
            count -
            realm.min
        );

    const percent =
        position /
        range;

    if (
        percent < 0.25
    ) {

        return TUVI_STAGE[0];
    }

    if (
        percent < 0.50
    ) {

        return TUVI_STAGE[1];
    }

    if (
        percent < 0.75
    ) {

        return TUVI_STAGE[2];
    }

    return TUVI_STAGE[3];
}

// =========================================================
// TIẾN ĐỘ
// =========================================================

function getProgress(count) {

    const realm =
        getCanhGioi(count);

    if (
        realm.max === Infinity
    ) {

        return {
            percent: 100,
            bar: "██████████ 100%"
        };
    }

    const range =
        realm.max -
        realm.min +
        1;

    const current =
        Math.max(
            0,
            count -
            realm.min
        );

    let percent =
        Math.floor(
            (
                current /
                range
            ) * 100
        );

    percent =
        Math.max(
            0,
            Math.min(
                99,
                percent
            )
        );

    const blocks =
        Math.round(
            percent / 10
        );

    return {
        percent,

        bar:
            "█".repeat(blocks) +
            "░".repeat(
                10 - blocks
            ) +
            ` ${percent}%`
    };
}

// =========================================================
// LẤY TÊN TỪ GLOBAL DATA
// =========================================================

function getNameFromGlobal(uid) {

    const id =
        String(uid);

    try {

        if (
            global.data &&
            global.data.userName &&
            typeof global.data.userName === "object"
        ) {

            const name =
                global.data.userName[id];

            if (
                name &&
                typeof name === "string" &&
                name.trim()
            ) {

                return name.trim();
            }
        }

    } catch (e) {}

    return null;
}

// =========================================================
// LẤY TÊN TỪ CACHE USERS
// =========================================================

async function getNameFromUsers(
    api,
    uid
) {

    const id =
        String(uid);

    try {

        // -------------------------------------------------
        // Nếu global Users có cache
        // -------------------------------------------------

        if (
            global.Users &&
            typeof global.Users.getNameUser ===
            "function"
        ) {

            const name =
                await global.Users.getNameUser(
                    id
                );

            if (
                name &&
                typeof name === "string" &&
                name.trim()
            ) {

                return name.trim();
            }
        }

    } catch (e) {}

    return null;
}

// =========================================================
// LẤY TÊN QUA FCA
// =========================================================

async function getNameFromAPI(
    api,
    uid
) {

    const id =
        String(uid);

    try {

        if (
            !api ||
            typeof api.getUserInfo !==
            "function"
        ) {

            return null;
        }

        const info =
            await api.getUserInfo(id);

        if (
            !info
        ) {
            return null;
        }

        // -------------------------------------------------
        // Dạng:
        // { "100000": { name: "Nguyễn Văn A" } }
        // -------------------------------------------------

        if (
            typeof info === "object" &&
            info[id] &&
            info[id].name
        ) {

            return String(
                info[id].name
            ).trim();
        }

        // -------------------------------------------------
        // Một số FCA trả trực tiếp:
        // { name: "Nguyễn Văn A" }
        // -------------------------------------------------

        if (
            typeof info === "object" &&
            info.name
        ) {

            return String(
                info.name
            ).trim();
        }

    } catch (error) {

        console.error(
            `[RANK] API NAME ${id}:`,
            error.message
        );
    }

    return null;
}

// =========================================================
// LẤY TÊN USER
// =========================================================

async function getUserName(
    api,
    uid
) {

    const id =
        String(uid);

    // -----------------------------------------------------
    // 1. Global cache
    // -----------------------------------------------------

    let name =
        getNameFromGlobal(id);

    if (name) {
        return name;
    }

    // -----------------------------------------------------
    // 2. Users cache
    // -----------------------------------------------------

    name =
        await getNameFromUsers(
            api,
            id
        );

    if (name) {
        return name;
    }

    // -----------------------------------------------------
    // 3. FCA API
    // -----------------------------------------------------

    name =
        await getNameFromAPI(
            api,
            id
        );

    if (name) {

        // Lưu lại để lần sau không cần gọi API
        try {

            if (
                global.data &&
                global.data.userName
            ) {

                global.data.userName[id] =
                    name;
            }

        } catch (e) {}

        return name;
    }

    return "Không rõ tên";
}

// =========================================================
// LẤY TÊN NHIỀU USER
// =========================================================

async function getUserNames(
    api,
    ids
) {

    const result = {};

    if (
        !Array.isArray(ids) ||
        !ids.length
    ) {

        return result;
    }

    const uniqueIDs = [
        ...new Set(
            ids.map(
                id => String(id)
            )
        )
    ];

    // -----------------------------------------------------
    // 1. Lấy từ global.data.userName
    // -----------------------------------------------------

    for (
        const id of uniqueIDs
    ) {

        const name =
            getNameFromGlobal(id);

        if (name) {

            result[id] =
                name;
        }
    }

    // -----------------------------------------------------
    // 2. Lấy những UID còn thiếu
    // -----------------------------------------------------

    for (
        const id of uniqueIDs
    ) {

        if (
            result[id]
        ) {
            continue;
        }

        const name =
            await getNameFromUsers(
                api,
                id
            );

        if (name) {

            result[id] =
                name;

            continue;
        }

        // -------------------------------------------------
        // 3. API từng UID
        // -------------------------------------------------

        const apiName =
            await getNameFromAPI(
                api,
                id
            );

        if (apiName) {

            result[id] =
                apiName;

            // Cache
            try {

                if (
                    global.data &&
                    global.data.userName
                ) {

                    global.data.userName[id] =
                        apiName;
                }

            } catch (e) {}
        }
    }

    // -----------------------------------------------------
    // Không hiển thị UID
    // -----------------------------------------------------

    for (
        const id of uniqueIDs
    ) {

        if (
            !result[id]
        ) {

            result[id] =
                "Không rõ tên";
        }
    }

    return result;
}

// =========================================================
// LẤY UID REPLY
// =========================================================

function getReplyUID(event) {

    if (
        !event ||
        !event.messageReply
    ) {

        return null;
    }

    if (
        event.messageReply.senderID
    ) {

        return String(
            event.messageReply.senderID
        );
    }

    return null;
}

// =========================================================
// KIỂM TRA .RANK TOP
// =========================================================

function isTopCommand(event) {

    const args =
        Array.isArray(event.args)
            ? event.args
            : [];

    const argText =
        args
            .join(" ")
            .trim()
            .toLowerCase();

    const body =
        typeof event.body ===
        "string"
            ? event.body
                .trim()
                .toLowerCase()
            : "";

    return (
        argText === "top" ||
        argText === "all" ||
        body === ".rank top" ||
        body === ".rank all" ||
        body === "rank top" ||
        body === "rank all"
    );
}

// =========================================================
// KIỂM TRA .RANK SVTOP
// =========================================================

function isServerTopCommand(event) {

    const args =
        Array.isArray(event.args)
            ? event.args
            : [];

    const argText =
        args
            .join(" ")
            .trim()
            .toLowerCase();

    const body =
        typeof event.body ===
        "string"
            ? event.body
                .trim()
                .toLowerCase()
            : "";

    return (
        argText === "svtop" ||
        body === ".rank svtop" ||
        body === "rank svtop"
    );
}

// =========================================================
// TOP NHÓM
// =========================================================

async function sendGroupTop(
    api,
    event,
    ranking
) {

    const top =
        ranking.slice(
            0,
            10
        );

    if (
        !top.length
    ) {

        return api.sendMessage(
            "❌ Nhóm chưa có dữ liệu tương tác.",
            event.threadID,
            event.messageID
        );
    }

    const names =
        await getUserNames(
            api,
            top.map(
                item => item.id
            )
        );

    let message =
        "╭─『 ⚔️ TU TIÊN BẢNG 』─╮\n" +
        "│\n";

    const medals = [
        "🥇",
        "🥈",
        "🥉"
    ];

    for (
        let i = 0;
        i < top.length;
        i++
    ) {

        const user =
            top[i];

        const realm =
            getCanhGioi(
                user.count
            );

        const stage =
            getStage(
                user.count,
                realm
            );

        const realmName =
            stage
                ? `${realm.name} ${stage}`
                : realm.name;

        const name =
            names[user.id] ||
            "Không rõ tên";

        const tuvi =
            user.count *
            TUVI_PER_MESSAGE;

        const medal =
            medals[i] ||
            `${i + 1}️⃣`;

        message +=
            `│ ${medal} ${name}\n` +
            `│    ${realm.icon} ${realmName}\n` +
            `│    💬 ${formatNumber(
                user.count
            )} tin nhắn\n` +
            `│    ⚡ Tu vi: ${formatNumber(
                tuvi
            )}\n` +
            "│\n";
    }

    message +=
        "╰────────────╯";

    return api.sendMessage(
        message,
        event.threadID,
        event.messageID
    );
}

// =========================================================
// ĐỌC TẤT CẢ CHECKTT
// =========================================================

function getAllServerData() {

    const result = {};

    if (
        !fs.existsSync(
            CHECKTT_PATH
        )
    ) {

        return result;
    }

    let files;

    try {

        files =
            fs.readdirSync(
                CHECKTT_PATH
            );

    } catch (error) {

        console.error(
            "[SVTOP] Không đọc được thư mục:",
            error.message
        );

        return result;
    }

    for (
        const file of files
    ) {

        const fullPath =
            path.join(
                CHECKTT_PATH,
                file
            );

        let stat;

        try {

            stat =
                fs.statSync(
                    fullPath
                );

        } catch (e) {

            continue;
        }

        if (
            !stat.isFile()
        ) {

            continue;
        }

        if (
            !file
                .toLowerCase()
                .endsWith(".json")
        ) {

            continue;
        }

        const data =
            readJSON(
                fullPath
            );

        if (
            !data ||
            !Array.isArray(
                data.total
            )
        ) {

            continue;
        }

        for (
            const item of data.total
        ) {

            if (
                !item ||
                !item.id
            ) {

                continue;
            }

            const uid =
                String(
                    item.id
                );

            const count =
                Number(
                    item.count
                ) || 0;

            if (
                !result[uid]
            ) {

                result[uid] = {
                    id: uid,
                    count: 0
                };
            }

            result[uid].count +=
                count;
        }
    }

    return result;
}

// =========================================================
// SERVER TOP
// =========================================================

async function sendServerTop(
    api,
    event
) {

    const serverData =
        getAllServerData();

    const ranking =
        sortRanking(
            Object.values(
                serverData
            )
        );

    if (
        !ranking.length
    ) {

        return api.sendMessage(
            "❌ Chưa có dữ liệu tu vi toàn server.",
            event.threadID,
            event.messageID
        );
    }

    const top =
        ranking.slice(
            0,
            10
        );

    const names =
        await getUserNames(
            api,
            top.map(
                item => item.id
            )
        );

    let message =
        "╭─『 🌎 TU TIÊN SERVER 』─╮\n" +
        "│\n" +
        "│ 🏆 TOP TU VI TOÀN SERVER\n" +
        "│\n";

    const medals = [
        "🥇",
        "🥈",
        "🥉"
    ];

    for (
        let i = 0;
        i < top.length;
        i++
    ) {

        const user =
            top[i];

        const realm =
            getCanhGioi(
                user.count
            );

        const stage =
            getStage(
                user.count,
                realm
            );

        const realmName =
            stage
                ? `${realm.name} ${stage}`
                : realm.name;

        const name =
            names[user.id] ||
            "Không rõ tên";

        const tuvi =
            user.count *
            TUVI_PER_MESSAGE;

        const medal =
            medals[i] ||
            `${i + 1}️⃣`;

        message +=
            `│ ${medal} ${name}\n` +
            `│    ${realm.icon} ${realmName}\n` +
            `│    💬 ${formatNumber(
                user.count
            )} tin nhắn\n` +
            `│    ⚡ Tu vi: ${formatNumber(
                tuvi
            )}\n` +
            "│\n";
    }

    message +=
        `│ 📊 Đạo hữu: ${formatNumber(
            ranking.length
        )}\n` +
        "│ 🌎 Phạm vi: Toàn server\n" +
        "╰────────────╯";

    return api.sendMessage(
        message,
        event.threadID,
        event.messageID
    );
}

// =========================================================
// RUN
// =========================================================

module.exports.run =
async function ({
    api,
    event
}) {

    try {

        // =====================================================
        // SERVER TOP
        // =====================================================

        if (
            isServerTopCommand(
                event
            )
        ) {

            return await sendServerTop(
                api,
                event
            );
        }

        // =====================================================
        // ĐỌC CHECKTT NHÓM
        // =====================================================

        const data =
            readCheckTT(
                event.threadID
            );

        if (!data) {

            return api.sendMessage(
                "❌ Không tìm thấy dữ liệu CheckTT của nhóm.",
                event.threadID,
                event.messageID
            );
        }

        // =====================================================
        // TOTAL
        // =====================================================

        const total =
            getTotal(
                data
            );

        if (
            !total.length
        ) {

            return api.sendMessage(
                "❌ Nhóm chưa có dữ liệu tương tác.",
                event.threadID,
                event.messageID
            );
        }

        // =====================================================
        // XẾP RANK
        // =====================================================

        const ranking =
            sortRanking(
                total
            );

        // =====================================================
        // GROUP TOP
        // =====================================================

        if (
            isTopCommand(
                event
            )
        ) {

            return await sendGroupTop(
                api,
                event,
                ranking
            );
        }

        // =====================================================
        // CHECK REPLY
        // =====================================================

        let targetID =
            getReplyUID(
                event
            );

        // =====================================================
        // KHÔNG REPLY -> BẢN THÂN
        // =====================================================

        if (!targetID) {

            targetID =
                String(
                    event.senderID
                );
        }

        // =====================================================
        // TÌM USER
        // =====================================================

        const user =
            ranking.find(
                item =>
                    String(item.id) ===
                    String(targetID)
            );

        if (!user) {

            return api.sendMessage(
                "❌ Đạo hữu này chưa có dữ liệu tương tác trong nhóm.",
                event.threadID,
                event.messageID
            );
        }

        // =====================================================
        // RANK
        // =====================================================

        const rankIndex =
            ranking.findIndex(
                item =>
                    String(item.id) ===
                    String(targetID)
            );

        const rank =
            rankIndex + 1;

        // =====================================================
        // NGƯỜI ĐỨNG TRÊN
        // =====================================================

        const above =
            rankIndex;

        // =====================================================
        // TƯƠNG TÁC
        // =====================================================

        const interaction =
            Number(
                user.count
            ) || 0;

        // =====================================================
        // TU VI
        // =====================================================

        const tuvi =
            interaction *
            TUVI_PER_MESSAGE;

        // =====================================================
        // CẢNH GIỚI
        // =====================================================

        const realm =
            getCanhGioi(
                interaction
            );

        const stage =
            getStage(
                interaction,
                realm
            );

        const realmName =
            stage
                ? `${realm.name} ${stage}`
                : realm.name;

        // =====================================================
        // TIẾN ĐỘ
        // =====================================================

        const progress =
            getProgress(
                interaction
            );

        // =====================================================
        // TÊN USER
        // =====================================================

        const name =
            await getUserName(
                api,
                targetID
            );

        // =====================================================
        // OUTPUT
        // =====================================================

        const message =
            "╭─『 ⚔️ TU TIÊN BẢNG 』─╮\n" +
            "│\n" +
            `│ 👤 Đạo hữu: ${name}\n` +
            "│\n" +
            `│ 🏆 Rank nhóm: #${rank}\n` +
            `│ 💬 Tương tác: ${formatNumber(
                interaction
            )} tin nhắn\n` +
            `│ ⚡ Tu vi: ${formatNumber(
                tuvi
            )}\n` +
            "│\n" +
            "│ ☯️ Cảnh giới:\n" +
            `│    ${realm.icon} ${realmName}\n` +
            "│\n" +
            "│ 📈 Tiến độ:\n" +
            `│    ${progress.bar}\n` +
            "│\n" +
            `│ 👑 Trên ngươi: ${above} đạo hữu\n` +
            "│\n" +
            "╰────────────╯";

        return api.sendMessage(
            message,
            event.threadID,
            event.messageID
        );

    } catch (error) {

        console.error(
            "[RANK ERROR]",
            error
        );

        return api.sendMessage(
            "❌ Không thể kiểm tra tu vi.\n\n" +
            `📌 ${error.message}`,
            event.threadID,
            event.messageID
        );
    }
};