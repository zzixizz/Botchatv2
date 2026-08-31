"use strict";

const fs = require("fs-extra");
const path = require("path");

const DATA_DIR = path.join(__dirname, "../data");
const RULE_FILE = path.join(DATA_DIR, "rules.json");

fs.ensureDirSync(DATA_DIR);

let rules = {};

try {
    if (fs.existsSync(RULE_FILE)) {
        rules = fs.readJsonSync(RULE_FILE);
    }
} catch (e) {
    rules = {};
}

function saveRules() {
    try {
        fs.writeJsonSync(RULE_FILE, rules, {
            spaces: 2
        });
    } catch (e) {
        console.error("RULE SAVE ERROR:", e);
    }
}

function getGroupData(threadID) {
    if (!rules[threadID]) {
        rules[threadID] = {
            mode: false,
            list: [],
            pendingUsers: []
        };
    }

    if (!Array.isArray(rules[threadID].list)) {
        rules[threadID].list = [];
    }

    if (!Array.isArray(rules[threadID].pendingUsers)) {
        rules[threadID].pendingUsers = [];
    }

    return rules[threadID];
}

function isAdmin(event) {
    try {
        const senderID = String(event.senderID);

        if (
            global.config &&
            Array.isArray(global.config.ADMINBOT) &&
            global.config.ADMINBOT.map(String).includes(senderID)
        ) {
            return true;
        }

        if (
            global.config &&
            Array.isArray(global.config.NDH) &&
            global.config.NDH.map(String).includes(senderID)
        ) {
            return true;
        }

        const threadInfo =
            global.data.threadInfo.get(event.threadID);

        if (
            !threadInfo ||
            !Array.isArray(threadInfo.adminIDs)
        ) {
            return false;
        }

        return threadInfo.adminIDs.some(
            item =>
                String(
                    typeof item === "object"
                        ? item.id
                        : item
                ) === senderID
        );

    } catch (e) {
        return false;
    }
}

function buildRuleText(threadID) {
    const data = getGroupData(threadID);

    if (!data.list.length) {
        return "📜 LUẬT NHÓM\n\nChưa có luật nào.";
    }

    let text = "📜 LUẬT NHÓM\n\n";

    data.list.forEach((rule, index) => {
        text += `${index + 1}. ${rule}\n`;
    });

    return text.trim();
}

function buildHelpText() {
    return `📖 RULE HELP
━━━━━━━━━━━━━━━━━━

➕ THÊM LUẬT
.rule add Nội dung luật

Ví dụ:
.rule add Không spam trong nhóm

🗑️ XÓA LUẬT
.rule del 1

Ví dụ:
.rule del 1

✏️ SỬA LUẬT
.rule edit 1 Nội dung mới

Ví dụ:
.rule edit 1 Không quảng cáo trong nhóm

📋 XEM DANH SÁCH
.rule list

🟢 BẬT TỰ ĐỘNG GỬI RULE
.rule on

🔴 TẮT TỰ ĐỘNG GỬI RULE
.rule off

━━━━━━━━━━━━━━━━━━
⏱️ Khi bật, bot sẽ tự động gửi
RULE sau 1 phút khi có thành viên mới.

👥 Nếu nhiều thành viên cùng vào
trong 1 phút → bot chỉ gửi 1 lần
và tag tất cả thành viên mới.

🔐 Các lệnh quản lý luật chỉ dành
cho quản trị viên nhóm.
━━━━━━━━━━━━━━━━━━`;
}

function getUserName(api, uid) {
    return new Promise(resolve => {
        api.getUserInfo(
            String(uid),
            (err, info) => {

                if (
                    err ||
                    !info ||
                    !info[String(uid)]
                ) {
                    return resolve(
                        global.data.userName.get(
                            String(uid)
                        ) || "Thành viên"
                    );
                }

                resolve(
                    info[String(uid)].name ||
                    "Thành viên"
                );
            }
        );
    });
}

function removeDuplicateUsers(list) {
    const result = [];
    const ids = new Set();

    for (const user of list) {

        if (!user || !user.id) {
            continue;
        }

        const id = String(user.id);

        if (ids.has(id)) {
            continue;
        }

        ids.add(id);

        result.push({
            id: id
        });
    }

    return result;
}

async function sendWelcomeRule(api, threadID) {

    const data = getGroupData(threadID);

    if (!data.mode) {
        data.pendingUsers = [];
        saveRules();
        return;
    }

    const users =
        removeDuplicateUsers(
            data.pendingUsers
        );

    data.pendingUsers = [];

    saveRules();

    if (!users.length) {
        return;
    }

    const names = [];

    for (const user of users) {

        const name =
            await getUserName(
                api,
                user.id
            );

        names.push({
            id: user.id,
            name: name
        });
    }

    let body =
`🎉 THÀNH VIÊN MỚI
━━━━━━━━━━━━━━━━━━

`;

    /*
     * Tạo phần tên trước để tính chính xác
     * vị trí tag trong message.
     */

    const mentionData = [];

    for (const user of names) {

        const line =
            `👋 ${user.name}`;

        const start =
            body.length + 2;

        body += line + "\n";

        const end =
            start + line.length;

        mentionData.push({
            tag: user.name,
            id: user.id,
            fromIndex: start,
            toIndex: end
        });
    }

    body +=
`\n${buildRuleText(threadID)}`;

    try {

        await new Promise(resolve => {

            api.sendMessage(
                {
                    body: body,
                    mentions: mentionData
                },
                threadID,
                err => {

                    if (err) {
                        console.error(
                            "RULE SEND ERROR:",
                            err
                        );
                    }

                    resolve();
                }
            );

        });

    } catch (e) {

        console.error(
            "RULE SEND ERROR:",
            e
        );

    }
}

module.exports.config = {
    name: "rule",
    version: "2.0.0",
    hasPermssion: 0,
    credits: "DC-Nam",
    description:
        "Quản lý luật nhóm và tự động gửi luật khi có thành viên mới",
    commandCategory: "Quản trị nhóm",
    usages:
        "rule [help/add/del/edit/list/on/off]",
    cooldowns: 5
};

module.exports.run = async function ({
    api,
    event,
    args
}) {

    const threadID =
        String(event.threadID);

    const data =
        getGroupData(threadID);

    const subCommand =
        args[0]
            ? String(args[0]).toLowerCase()
            : "";

    /*
     * .rule
     */

    if (!subCommand) {

        let msg =
            buildRuleText(threadID);

        msg +=
`\n\n━━━━━━━━━━━━━━━━━━
⚙️ TỰ ĐỘNG GỬI RULE: ${
    data.mode
        ? "BẬT 🟢"
        : "TẮT 🔴"
}

📖 Dùng .rule help để xem hướng dẫn.`;

        return api.sendMessage(
            msg,
            threadID
        );
    }

    /*
     * .rule help
     */

    if (
        subCommand === "help" ||
        subCommand === "h"
    ) {

        return api.sendMessage(
            buildHelpText(),
            threadID
        );
    }

    /*
     * .rule list
     */

    if (subCommand === "list") {

        return api.sendMessage(
            buildRuleText(threadID),
            threadID
        );
    }

    /*
     * Các lệnh admin
     */

    if (
        subCommand === "add" ||
        subCommand === "del" ||
        subCommand === "edit" ||
        subCommand === "on" ||
        subCommand === "off"
    ) {

        if (!isAdmin(event)) {

            return api.sendMessage(
                "❌ Chỉ quản trị viên nhóm mới có thể sử dụng lệnh này.",
                threadID
            );

        }

    }

    /*
     * .rule on
     */

    if (subCommand === "on") {

        data.mode = true;

        saveRules();

        return api.sendMessage(
`🟢 ĐÃ BẬT TỰ ĐỘNG GỬI RULE

⏱️ Khi có thành viên mới vào nhóm:
• Bot chờ 1 phút.
• Sau 1 phút bot gửi RULE.
• Bot tag tất cả thành viên mới.

👥 Nếu nhiều người cùng vào trong
1 phút → chỉ gửi RULE 1 lần.`,
            threadID
        );
    }

    /*
     * .rule off
     */

    if (subCommand === "off") {

        data.mode = false;

        data.pendingUsers = [];

        saveRules();

        return api.sendMessage(
            "🔴 ĐÃ TẮT TỰ ĐỘNG GỬI RULE.",
            threadID
        );
    }

    /*
     * .rule add
     */

    if (subCommand === "add") {

        const content =
            args
                .slice(1)
                .join(" ")
                .trim();

        if (!content) {

            return api.sendMessage(
`❌ Vui lòng nhập nội dung luật.

Ví dụ:
.rule add Không spam trong nhóm`,
                threadID
            );

        }

        data.list.push(content);

        saveRules();

        return api.sendMessage(
`✅ ĐÃ THÊM LUẬT

📜 Luật ${data.list.length}:
${content}`,
            threadID
        );
    }

    /*
     * .rule del
     */

    if (subCommand === "del") {

        const index =
            parseInt(args[1]);

        if (
            isNaN(index) ||
            index < 1 ||
            index > data.list.length
        ) {

            return api.sendMessage(
`❌ Số luật không hợp lệ.

Ví dụ:
.rule del 1

📌 Hiện có:
${data.list.length} luật.`,
                threadID
            );

        }

        const removed =
            data.list.splice(
                index - 1,
                1
            )[0];

        saveRules();

        return api.sendMessage(
`✅ ĐÃ XÓA LUẬT ${index}

🗑️ Nội dung:
${removed}`,
            threadID
        );
    }

    /*
     * .rule edit
     */

    if (subCommand === "edit") {

        const index =
            parseInt(args[1]);

        const content =
            args
                .slice(2)
                .join(" ")
                .trim();

        if (
            isNaN(index) ||
            index < 1 ||
            index > data.list.length
        ) {

            return api.sendMessage(
`❌ Số luật không hợp lệ.

Ví dụ:
.rule edit 1 Nội dung mới`,
                threadID
            );

        }

        if (!content) {

            return api.sendMessage(
`❌ Vui lòng nhập nội dung luật mới.

Ví dụ:
.rule edit 1 Không quảng cáo trong nhóm`,
                threadID
            );

        }

        const oldRule =
            data.list[index - 1];

        data.list[index - 1] =
            content;

        saveRules();

        return api.sendMessage(
`✅ ĐÃ SỬA LUẬT ${index}

❌ Cũ:
${oldRule}

✅ Mới:
${content}`,
            threadID
        );
    }

    /*
     * Lệnh không hợp lệ
     */

    return api.sendMessage(
`❌ LỆNH RULE KHÔNG HỢP LỆ

📖 Dùng:
.rule help

để xem toàn bộ hướng dẫn.`,
        threadID
    );
};


/*
 * ======================================================
 * TỰ ĐỘNG PHÁT HIỆN THÀNH VIÊN MỚI
 * ======================================================
 */

module.exports.handleEvent = async function ({
    api,
    event
}) {

    /*
     * Chỉ xử lý khi có thành viên được thêm vào.
     */

    if (
        event.logMessageType !==
        "log:subscribe"
    ) {
        return;
    }

    if (!event.logMessageData) {
        return;
    }

    const threadID =
        String(event.threadID);

    const data =
        getGroupData(threadID);

    /*
     * RULE đang OFF
     */

    if (!data.mode) {
        return;
    }

    const addedParticipants =
        event.logMessageData
            .addedParticipants || [];

    if (
        !Array.isArray(
            addedParticipants
        ) ||
        !addedParticipants.length
    ) {
        return;
    }

    /*
     * Lưu tất cả người mới.
     */

    for (
        const user
        of addedParticipants
    ) {

        if (!user) {
            continue;
        }

        const uid =
            user.userFbId ||
            user.userFbID ||
            user.id;

        if (!uid) {
            continue;
        }

        const id =
            String(uid);

        const exists =
            data.pendingUsers.some(
                item =>
                    String(item.id) === id
            );

        if (!exists) {

            data.pendingUsers.push({
                id: id
            });

        }

    }

    saveRules();

    /*
     * Dùng timer riêng trong RAM.
     * Không lưu timer vào rules.json.
     */

    if (
        global.client.ruleTimers &&
        global.client.ruleTimers.has(threadID)
    ) {
        return;
    }

    if (!global.client.ruleTimers) {
        global.client.ruleTimers =
            new Map();
    }

    /*
     * Chờ đúng 1 phút.
     */

    const timer =
        setTimeout(
            async () => {

                try {

                    global.client
                        .ruleTimers
                        .delete(threadID);

                    await sendWelcomeRule(
                        api,
                        threadID
                    );

                } catch (error) {

                    console.error(
                        "RULE TIMER ERROR:",
                        error
                    );

                }

            },
            60 * 1000
        );

    global.client
        .ruleTimers
        .set(
            threadID,
            timer
        );
};