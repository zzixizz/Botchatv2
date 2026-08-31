"use strict";

const fs = require("fs-extra");
const path = require("path");

const DATA_DIR = path.join(__dirname, "../data");
const PET_FILE = path.join(DATA_DIR, "pets.json");

fs.ensureDirSync(DATA_DIR);

let db = {};

try {
    db = fs.existsSync(PET_FILE)
        ? fs.readJsonSync(PET_FILE)
        : {};
} catch (e) {
    db = {};
}

function save() {
    try {
        fs.writeJsonSync(PET_FILE, db, {
            spaces: 2
        });
        return true;
    } catch (e) {
        console.error("[SETMONEY SAVE]", e);
        return false;
    }
}

function getUser(uid) {
    uid = String(uid);

    if (!db[uid]) {
        db[uid] = {
            money: 1000000,
            pets: [],
            active: 0,
            inventory: []
        };
    }

    if (
        typeof db[uid].money !== "number" ||
        isNaN(db[uid].money)
    ) {
        db[uid].money = 0;
    }

    return db[uid];
}

function fmt(n) {
    return Number(n || 0).toLocaleString("en-US");
}

function getTargetIDs(event) {
    const ids = [];

    if (
        event.messageReply &&
        event.messageReply.senderID
    ) {
        ids.push(
            String(
                event.messageReply.senderID
            )
        );
    }

    const mentions = Object.keys(
        event.mentions || {}
    );

    for (const id of mentions) {
        if (!ids.includes(String(id))) {
            ids.push(String(id));
        }
    }

    return ids;
}

async function getName(Users, uid) {
    try {
        const data =
            await Users.getData(
                String(uid)
            );

        return data && data.name
            ? data.name
            : String(uid);
    } catch (e) {
        return String(uid);
    }
}

module.exports.config = {
    name: "setmoney",
    version: "2.0.0",
    hasPermssion: 3,
    credits: "nnl / ChatGPT",
    description:
        "Điều chỉnh tiền trong hệ thống Pet",
    commandCategory: "ADMIN",
    usages:
        "[add/set/clean/all/uid] [số tiền] [tag/reply/uid]",
    cooldowns: 5
};

module.exports.run = async function ({
    event,
    api,
    args,
    Users
}) {
    const {
        threadID,
        messageID,
        senderID
    } = event;

    if (!args.length) {
        return api.sendMessage(
            `====『𝗦𝗘𝗧 𝗠𝗢𝗡𝗘𝗬 𝗣𝗘𝗧』====
━━━━━━━━━━━━━━━
𝗖𝗵𝗶 𝘁𝗶𝗲̂́𝘁 𝗰𝗮́𝗰𝗵 𝗱𝘂̀𝗻𝗴

→ setmoney add + số tiền
   Cộng tiền cho bản thân

→ setmoney add + số tiền + tag/reply
   Cộng tiền cho người khác

→ setmoney set + số tiền
   Set tiền cho bản thân

→ setmoney set + số tiền + tag/reply
   Set tiền cho người khác

→ setmoney all + số tiền
   Cộng tiền cho toàn bộ thành viên nhóm

→ setmoney uid + UID + số tiền
   Cộng tiền cho UID

→ setmoney clean
   Xóa toàn bộ tiền của bản thân

→ setmoney clean + tag/reply
   Xóa toàn bộ tiền của người khác

━━━━━━━━━━━━━━━
💰 Tiền được lưu trực tiếp trong pets.json
🐾 Đồng bộ với hệ thống pet.js
━━━━━━━━━━━━━━━
⚡ Lệnh dành cho ADMIN`,
            threadID,
            messageID
        );
    }

    const action =
        String(args[0] || "").toLowerCase();

    const amount =
        parseInt(args[1]);

    const targets =
        getTargetIDs(event);

    /*
     * =========================
     * ADD
     * =========================
     */
    if (action === "add") {
        if (
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            return api.sendMessage(
                "❌ Số tiền không hợp lệ.",
                threadID,
                messageID
            );
        }

        /*
         * Reply / Tag
         */
        if (targets.length) {
            let success = 0;
            let failed = 0;
            const names = [];

            for (const id of targets) {
                try {
                    const u =
                        getUser(id);

                    u.money += amount;

                    const name =
                        await getName(
                            Users,
                            id
                        );

                    names.push(name);
                    success++;
                } catch (e) {
                    console.error(
                        "[SETMONEY ADD]",
                        e
                    );
                    failed++;
                }
            }

            save();

            return api.sendMessage(
                `💰 ═══ CỘNG TIỀN ═══

✅ Đã cộng: +${fmt(amount)}$

👤 Thành công: ${success} người` +
                (
                    failed
                        ? `\n❌ Thất bại: ${failed} người`
                        : ""
                ) +
                `

${names.length
    ? "👥 " + names.join(", ")
    : ""}

🐾 Tiền đã được cập nhật trong pet.js`,
                threadID,
                messageID
            );
        }

        /*
         * Bản thân
         */
        const u =
            getUser(senderID);

        u.money += amount;

        save();

        return api.sendMessage(
            `💰 ═══ CỘNG TIỀN ═══

✅ Đã cộng: +${fmt(amount)}$
💵 Số dư: ${fmt(u.money)}$

🐾 Tiền Pet đã được cập nhật.`,
            threadID,
            messageID
        );
    }

    /*
     * =========================
     * SET
     * =========================
     */
    if (action === "set") {
        if (
            !Number.isFinite(amount) ||
            amount < 0
        ) {
            return api.sendMessage(
                "❌ Số tiền không hợp lệ.",
                threadID,
                messageID
            );
        }

        /*
         * Reply / Tag
         */
        if (targets.length) {
            let success = 0;
            let failed = 0;

            for (const id of targets) {
                try {
                    const u =
                        getUser(id);

                    u.money = amount;

                    success++;
                } catch (e) {
                    console.error(
                        "[SETMONEY SET]",
                        e
                    );
                    failed++;
                }
            }

            save();

            return api.sendMessage(
                `💰 ═══ SET TIỀN ═══

✅ Đã set: ${fmt(amount)}$

👤 Thành công: ${success} người` +
                (
                    failed
                        ? `\n❌ Thất bại: ${failed} người`
                        : ""
                ) +
                `

🐾 Tiền Pet đã được cập nhật.`,
                threadID,
                messageID
            );
        }

        /*
         * Bản thân
         */
        const u =
            getUser(senderID);

        u.money = amount;

        save();

        return api.sendMessage(
            `💰 ═══ SET TIỀN ═══

✅ Đã set: ${fmt(amount)}$
💵 Số dư: ${fmt(u.money)}$

🐾 Tiền Pet đã được cập nhật.`,
            threadID,
            messageID
        );
    }

    /*
     * =========================
     * CLEAN
     * =========================
     */
    if (action === "clean") {
        /*
         * Reply / Tag
         */
        if (targets.length) {
            let success = 0;
            let failed = 0;

            for (const id of targets) {
                try {
                    const u =
                        getUser(id);

                    u.money = 0;

                    success++;
                } catch (e) {
                    console.error(
                        "[SETMONEY CLEAN]",
                        e
                    );
                    failed++;
                }
            }

            save();

            return api.sendMessage(
                `🧹 ═══ XÓA TIỀN ═══

✅ Đã xóa tiền của: ${success} người` +
                (
                    failed
                        ? `\n❌ Thất bại: ${failed} người`
                        : ""
                ) +
                `

💰 Số dư hiện tại: 0$
🐾 Tiền Pet đã được cập nhật.`,
                threadID,
                messageID
            );
        }

        /*
         * Bản thân
         */
        const u =
            getUser(senderID);

        u.money = 0;

        save();

        return api.sendMessage(
            `🧹 ═══ XÓA TIỀN ═══

✅ Đã xóa toàn bộ tiền của bạn.
💰 Số dư: 0$

🐾 Tiền Pet đã được cập nhật.`,
            threadID,
            messageID
        );
    }

    /*
     * =========================
     * ALL
     * =========================
     */
    if (action === "all") {
        if (
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            return api.sendMessage(
                "❌ Số tiền không hợp lệ.",
                threadID,
                messageID
            );
        }

        if (amount > 1000000000) {
            return api.sendMessage(
                "❌ Số tiền phải nhỏ hơn hoặc bằng 1.000.000.000$.",
                threadID,
                messageID
            );
        }

        let participantIDs;

        try {
            const info =
                await api.getThreadInfo(
                    threadID
                );

            participantIDs =
                info.participantIDs || [];
        } catch (e) {
            console.error(
                "[SETMONEY ALL]",
                e
            );

            return api.sendMessage(
                "❌ Không thể lấy danh sách thành viên nhóm.",
                threadID,
                messageID
            );
        }

        let success = 0;
        let failed = 0;

        for (
            const id of participantIDs
        ) {
            try {
                const u =
                    getUser(id);

                u.money += amount;

                success++;
            } catch (e) {
                console.error(
                    "[SETMONEY ALL]",
                    e
                );
                failed++;
            }
        }

        save();

        return api.sendMessage(
            `💰 ═══ CỘNG TIỀN TOÀN NHÓM ═══

✅ Đã cộng: +${fmt(amount)}$
👥 Thành công: ${success} người` +
            (
                failed
                    ? `\n❌ Thất bại: ${failed} người`
                    : ""
            ) +
            `

🐾 Tiền đã được cập nhật trực tiếp trong pets.json.`,
            threadID,
            messageID
        );
    }

    /*
     * =========================
     * UID
     * =========================
     */
    if (action === "uid") {
        const id =
            args[1];

        const money =
            parseInt(args[2]);

        if (!id) {
            return api.sendMessage(
                "❌ Thiếu UID.",
                threadID,
                messageID
            );
        }

        if (
            !Number.isFinite(money) ||
            money <= 0
        ) {
            return api.sendMessage(
                "❌ Số tiền không hợp lệ.",
                threadID,
                messageID
            );
        }

        const u =
            getUser(id);

        const oldMoney =
            u.money;

        u.money += money;

        save();

        const name =
            await getName(
                Users,
                id
            );

        return api.sendMessage(
            `💰 ═══ CỘNG TIỀN UID ═══

👤 ${name}
🆔 ${id}

💵 Cũ: ${fmt(oldMoney)}$
➕ Cộng: ${fmt(money)}$
💰 Mới: ${fmt(u.money)}$

🐾 Tiền đã được cập nhật trong pet.js.`,
            threadID,
            messageID
        );
    }

    /*
     * =========================
     * LỆNH KHÔNG HỢP LỆ
     * =========================
     */
    return api.sendMessage(
        `❌ Lệnh không hợp lệ.

Ví dụ:
→ setmoney add 500000
→ setmoney add 500000 + tag/reply
→ setmoney set 1000000
→ setmoney set 1000000 + tag/reply
→ setmoney all 50000
→ setmoney uid UID 500000
→ setmoney clean + tag/reply`,
        threadID,
        messageID
    );
};