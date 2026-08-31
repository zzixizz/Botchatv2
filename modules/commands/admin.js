"use strict";

const fs = require("fs-extra");
const path = require("path");

/*
 * =====================================================
 * ADMIN COMMAND
 * =====================================================
 */

module.exports.config = {
    name: "admin",
    version: "3.0.0",
    hasPermssion: 0,
    credits: "HungPrcd",
    description: "Quản lý ADMINBOT và SUPPORTBOT",
    commandCategory: "ADMIN",
    usages: "admin",
    cooldowns: 0,

    dependencies: {
        "fs-extra": ""
    }
};

module.exports.languages = {
    vi: {
        addedNewAdmin: "Đã thêm ADMINBOT:\n\n%1",
        removedAdmin: "Đã gỡ ADMINBOT:\n\n%1",
        adminsupport: "Đã thêm SUPPORTBOT:\n\n%1",
        removedAdminSupport: "Đã gỡ SUPPORTBOT:\n\n%1"
    }
};


/*
 * =====================================================
 * MAIN ADMIN
 * =====================================================
 *
 * UID ADMIN CHÍNH
 */

const MAIN_ADMIN = "100023615423115";


/*
 * =====================================================
 * DATA PATH
 * =====================================================
 */

const cacheDir =
    path.join(
        __dirname,
        "cache"
    );

const dataPath =
    path.join(
        cacheDir,
        "data.json"
    );


/*
 * =====================================================
 * ON LOAD
 * =====================================================
 */

module.exports.onLoad = function () {

    try {

        fs.ensureDirSync(
            cacheDir
        );

        if (
            !fs.existsSync(
                dataPath
            )
        ) {

            fs.writeJsonSync(
                dataPath,
                {
                    adminbox: {}
                },
                {
                    spaces: 4
                }
            );

            return;
        }

        let data =
            fs.readJsonSync(
                dataPath
            );

        if (
            !data ||
            typeof data !== "object"
        ) {
            data = {};
        }

        if (
            !data.adminbox ||
            typeof data.adminbox !== "object"
        ) {
            data.adminbox = {};
        }

        fs.writeJsonSync(
            dataPath,
            data,
            {
                spaces: 4
            }
        );

    } catch (error) {

        console.error(
            "[ADMIN] onLoad error:",
            error
        );
    }
};


/*
 * =====================================================
 * HELPER
 * =====================================================
 */

function normalizeID(id) {

    if (
        id === undefined ||
        id === null
    ) {
        return null;
    }

    const value =
        String(id).trim();

    if (
        !/^\d+$/.test(value)
    ) {
        return null;
    }

    return value;
}


/*
 * =====================================================
 * UNIQUE UID
 * =====================================================
 */

function uniqueIDs(list) {

    if (
        !Array.isArray(list)
    ) {
        return [];
    }

    return [
        ...new Set(
            list
                .map(normalizeID)
                .filter(Boolean)
        )
    ];
}


/*
 * =====================================================
 * ADMIN LIST
 * =====================================================
 */

function getAdminList(config) {

    return uniqueIDs(
        config.ADMINBOT
    );
}


/*
 * =====================================================
 * SUPPORT LIST
 * =====================================================
 */

function getSupportList(config) {

    return uniqueIDs(
        config.NDH
    );
}


/*
 * =====================================================
 * MAIN ADMIN CHECK
 * =====================================================
 */

function isMainAdmin(event) {

    const senderID =
        normalizeID(
            event &&
            event.senderID
        );

    return (
        senderID ===
        MAIN_ADMIN
    );
}


/*
 * =====================================================
 * GET USER NAME
 * =====================================================
 */

async function getUserName(
    Users,
    uid
) {

    try {

        if (
            Users &&
            typeof Users.getNameUser ===
            "function"
        ) {

            const name =
                await Users.getNameUser(
                    uid
                );

            if (
                name
            ) {
                return name;
            }
        }

    } catch (error) {}

    try {

        if (
            Users &&
            typeof Users.getData ===
            "function"
        ) {

            const data =
                await Users.getData(
                    uid
                );

            if (
                data &&
                data.name
            ) {

                return data.name;
            }
        }

    } catch (error) {}

    return uid;
}


/*
 * =====================================================
 * SAVE CONFIG
 * =====================================================
 */

function saveConfig(
    configPath,
    config
) {

    config.ADMINBOT =
        uniqueIDs(
            config.ADMINBOT
        );

    config.NDH =
        uniqueIDs(
            config.NDH
        );

    fs.writeJsonSync(
        configPath,
        config,
        {
            spaces: 4
        }
    );

    /*
     * Cập nhật global ngay lập tức
     * không cần restart bot.
     */

    global.config.ADMINBOT =
        [
            ...config.ADMINBOT
        ];

    global.config.NDH =
        [
            ...config.NDH
        ];
}


/*
 * =====================================================
 * GET REPLY UID
 * =====================================================
 */

function getReplyUID(event) {

    if (
        !event
    ) {
        return null;
    }

    /*
     * FCA thường dùng messageReply
     */

    const reply =
        event.messageReply;

    if (
        !reply ||
        typeof reply !== "object"
    ) {
        return null;
    }

    console.log(
        "[ADMIN] Reply object:",
        JSON.stringify(
            reply,
            null,
            2
        )
    );

    /*
     * Các trường UID phổ biến
     */

    const uid =
        reply.senderID ||
        reply.senderId ||
        reply.author ||
        reply.userID ||
        reply.userId;

    const result =
        normalizeID(
            uid
        );

    if (
        result
    ) {

        console.log(
            "[ADMIN] ✅ Reply UID:",
            result
        );
    }

    return result;
}


/*
 * =====================================================
 * GET TARGET IDS
 * =====================================================
 *
 * ƯU TIÊN:
 *
 * 1. REPLY
 * 2. MENTION
 * 3. UID NHẬP TRỰC TIẾP
 *
 * Ví dụ:
 *
 * .admin add
 * + reply
 *
 * .admin add @user
 *
 * .admin add 100000000000000
 *
 * =====================================================
 */

function getTargetIDs(
    event,
    content
) {

    const ids = [];


    /*
     * =================================================
     * 1. REPLY
     * =================================================
     */

    const replyUID =
        getReplyUID(
            event
        );

    if (
        replyUID
    ) {

        ids.push(
            replyUID
        );
    }


    /*
     * =================================================
     * 2. MENTION
     * =================================================
     */

    if (
        event &&
        event.mentions &&
        typeof event.mentions === "object"
    ) {

        const mentionIDs =
            Object.keys(
                event.mentions
            );

        for (
            const id of mentionIDs
        ) {

            const uid =
                normalizeID(
                    id
                );

            if (
                uid
            ) {

                ids.push(
                    uid
                );
            }
        }

        if (
            mentionIDs.length
        ) {

            console.log(
                "[ADMIN] Mention UID:",
                mentionIDs
            );
        }
    }


    /*
     * =================================================
     * 3. UID NHẬP TRỰC TIẾP
     * =================================================
     */

    if (
        Array.isArray(
            content
        )
    ) {

        for (
            const item of content
        ) {

            const uid =
                normalizeID(
                    item
                );

            if (
                uid
            ) {

                ids.push(
                    uid
                );
            }
        }
    }


    /*
     * =================================================
     * REMOVE DUPLICATE
     * =================================================
     */

    const result =
        uniqueIDs(
            ids
        );

    console.log(
        "[ADMIN] 🎯 Target:",
        result
    );

    return result;
}


/*
 * =====================================================
 * BUILD LIST
 * =====================================================
 */

async function buildAdminPreview(
    Users,
    config
) {

    const admins =
        getAdminList(
            config
        );

    const supports =
        getSupportList(
            config
        );


    let adminText = [];

    for (
        const uid of admins
    ) {

        const name =
            await getUserName(
                Users,
                uid
            );

        adminText.push(
            `🌸 ${name}\n🆔 UID: ${uid}`
        );
    }


    let supportText = [];

    for (
        const uid of supports
    ) {

        const name =
            await getUserName(
                Users,
                uid
            );

        supportText.push(
            `🌸 ${name}\n🆔 UID: ${uid}`
        );
    }


    return (
`🌸 DANH SÁCH ADMINBOT

${
    adminText.length
        ? adminText.join("\n\n")
        : "🌸 Chưa có ADMINBOT"
}

━━━━━━━━━━━━━━━━━━

🌸 DANH SÁCH SUPPORTBOT

${
    supportText.length
        ? supportText.join("\n\n")
        : "🌸 Chưa có SUPPORTBOT"
}

━━━━━━━━━━━━━━━━━━

🌸 Tổng ADMIN: ${admins.length}
🌸 Tổng SUPPORT: ${supports.length}`
    );
}


/*
 * =====================================================
 * RUN
 * =====================================================
 */

module.exports.run = async function ({
    api,
    event,
    args,
    Users,
    permssion
}) {

    const threadID =
        String(
            event.threadID
        );

    const messageID =
        event.messageID;


    /*
     * =================================================
     * CONFIG PATH
     * =================================================
     */

    const configPath =
        global.client.configPath;

    if (
        !configPath
    ) {

        return api.sendMessage(
            "❌ Không tìm thấy configPath.",
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * LOAD CONFIG
     * =================================================
     */

    let config;

    try {

        delete require.cache[
            require.resolve(
                configPath
            )
        ];

        config =
            require(
                configPath
            );

    } catch (error) {

        console.error(
            "[ADMIN] Config error:",
            error
        );

        return api.sendMessage(
            "❌ Không thể đọc config.json.",
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * CHUẨN HÓA
     * =================================================
     */

    config.ADMINBOT =
        getAdminList(
            config
        );

    config.NDH =
        getSupportList(
            config
        );

    global.config.ADMINBOT =
        [
            ...config.ADMINBOT
        ];

    global.config.NDH =
        [
            ...config.NDH
        ];


    /*
     * =================================================
     * ARGUMENT
     * =================================================
     */

    const command =
        String(
            args &&
            args[0] ||
            ""
        )
            .toLowerCase()
            .trim();

    const content =
        Array.isArray(args)
            ? args.slice(1)
            : [];


    /*
     * =================================================
     * HELP
     * =================================================
     */

    if (
        !command
    ) {

        return api.sendMessage(
`🌸 ADMIN

${global.config.PREFIX}admin list
→ Xem ADMINBOT / SUPPORTBOT

${global.config.PREFIX}admin add
→ Reply / tag / UID để thêm ADMINBOT

${global.config.PREFIX}admin sp
→ Reply / tag / UID để thêm SUPPORTBOT

${global.config.PREFIX}admin remove
→ Reply / tag / UID để gỡ ADMINBOT

${global.config.PREFIX}admin delete
→ Reply / tag / UID để gỡ SUPPORTBOT

${global.config.PREFIX}admin boxonly
→ Bật / tắt QTV nhóm dùng bot

${global.config.PREFIX}admin only
→ Bật / tắt ADMINBOT ONLY

${global.config.PREFIX}admin support
→ Bật / tắt SUPPORTBOT ONLY

${global.config.PREFIX}admin ibrieng
→ Bật / tắt ADMINBOT chat riêng

${global.config.PREFIX}admin tag
→ Bật / tắt Admin Tag`,
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * LIST
     * =================================================
     */

    if (
        command === "list"
    ) {

        const preview =
            await buildAdminPreview(
                Users,
                config
            );

        return api.sendMessage(
            preview,
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * ADD ADMIN
     * =================================================
     */

    if (
        command === "add"
    ) {

        if (
            !isMainAdmin(
                event
            )
        ) {

            return api.sendMessage(
                "❌ Bạn không phải ADMINBOT chính!",
                threadID,
                messageID
            );
        }


        const ids =
            getTargetIDs(
                event,
                content
            );


        if (
            !ids.length
        ) {

            return api.sendMessage(
`❌ Không tìm thấy UID.

Bạn có thể:

1️⃣ Reply tin nhắn:
${global.config.PREFIX}admin add

2️⃣ Tag:
${global.config.PREFIX}admin add @user

3️⃣ Nhập UID:
${global.config.PREFIX}admin add 100000000000000`,
                threadID,
                messageID
            );
        }


        const added = [];


        for (
            const uid of ids
        ) {

            if (
                config.ADMINBOT.includes(
                    uid
                )
            ) {
                continue;
            }


            config.ADMINBOT.push(
                uid
            );


            const name =
                await getUserName(
                    Users,
                    uid
                );


            added.push(
                `🌸 ${name}\n🆔 UID: ${uid}`
            );
        }


        if (
            !added.length
        ) {

            return api.sendMessage(
                "🌸 UID này đã có trong ADMINBOT.",
                threadID,
                messageID
            );
        }


        try {

            saveConfig(
                configPath,
                config
            );

        } catch (error) {

            console.error(
                "[ADMIN ADD] Save error:",
                error
            );

            return api.sendMessage(
                "❌ Không thể lưu ADMINBOT vào config.json.",
                threadID,
                messageID
            );
        }


        return api.sendMessage(
`🌸 THÊM ADMINBOT THÀNH CÔNG

${added.join("\n\n")}

🌸 Đã thêm: ${added.length} người.`,
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * ADD SUPPORT
     * =================================================
     */

    if (
        command === "sp"
    ) {

        if (
            !isMainAdmin(
                event
            )
        ) {

            return api.sendMessage(
                "❌ Bạn không phải ADMINBOT chính!",
                threadID,
                messageID
            );
        }


        const ids =
            getTargetIDs(
                event,
                content
            );


        if (
            !ids.length
        ) {

            return api.sendMessage(
`❌ Không tìm thấy UID.

Reply:
${global.config.PREFIX}admin sp

Hoặc:
${global.config.PREFIX}admin sp @user

Hoặc:
${global.config.PREFIX}admin sp 100000000000000`,
                threadID,
                messageID
            );
        }


        const added = [];


        for (
            const uid of ids
        ) {

            if (
                config.NDH.includes(
                    uid
                )
            ) {
                continue;
            }


            config.NDH.push(
                uid
            );


            const name =
                await getUserName(
                    Users,
                    uid
                );


            added.push(
                `🌸 ${name}\n🆔 UID: ${uid}`
            );
        }


        if (
            !added.length
        ) {

            return api.sendMessage(
                "🌸 UID này đã có trong SUPPORTBOT.",
                threadID,
                messageID
            );
        }


        try {

            saveConfig(
                configPath,
                config
            );

        } catch (error) {

            console.error(
                "[ADMIN SP] Save error:",
                error
            );

            return api.sendMessage(
                "❌ Không thể lưu SUPPORTBOT vào config.json.",
                threadID,
                messageID
            );
        }


        return api.sendMessage(
`🌸 THÊM SUPPORTBOT THÀNH CÔNG

${added.join("\n\n")}

🌸 Đã thêm: ${added.length} người.`,
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * REMOVE ADMIN
     * =================================================
 */

    if (
        command === "remove"
    ) {

        if (
            !isMainAdmin(
                event
            )
        ) {

            return api.sendMessage(
                "❌ Bạn không phải ADMINBOT chính!",
                threadID,
                messageID
            );
        }


        const ids =
            getTargetIDs(
                event,
                content
            );


        if (
            !ids.length
        ) {

            return api.sendMessage(
                "🌸 Hãy reply, tag hoặc nhập UID ADMINBOT cần gỡ.",
                threadID,
                messageID
            );
        }


        const removed = [];


        for (
            const uid of ids
        ) {

            /*
             * Không cho gỡ MAIN ADMIN
             */

            if (
                uid === MAIN_ADMIN
            ) {
                continue;
            }


            const index =
                config.ADMINBOT.indexOf(
                    uid
                );


            if (
                index === -1
            ) {
                continue;
            }


            config.ADMINBOT.splice(
                index,
                1
            );


            const name =
                await getUserName(
                    Users,
                    uid
                );


            removed.push(
                `🌸 ${name}\n🆔 UID: ${uid}`
            );
        }


        try {

            saveConfig(
                configPath,
                config
            );

        } catch (error) {

            console.error(
                "[ADMIN REMOVE] Save error:",
                error
            );
        }


        return api.sendMessage(
`🌸 GỠ ADMINBOT

${
    removed.length
        ? removed.join("\n\n")
        : "🌸 Không tìm thấy ADMINBOT cần gỡ."
}`,
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * DELETE SUPPORT
     * =================================================
     */

    if (
        command === "delete"
    ) {

        if (
            !isMainAdmin(
                event
            )
        ) {

            return api.sendMessage(
                "❌ Bạn không phải ADMINBOT chính!",
                threadID,
                messageID
            );
        }


        const ids =
            getTargetIDs(
                event,
                content
            );


        if (
            !ids.length
        ) {

            return api.sendMessage(
                "🌸 Hãy reply, tag hoặc nhập UID SUPPORTBOT cần gỡ.",
                threadID,
                messageID
            );
        }


        const removed = [];


        for (
            const uid of ids
        ) {

            const index =
                config.NDH.indexOf(
                    uid
                );


            if (
                index === -1
            ) {
                continue;
            }


            config.NDH.splice(
                index,
                1
            );


            const name =
                await getUserName(
                    Users,
                    uid
                );


            removed.push(
                `🌸 ${name}\n🆔 UID: ${uid}`
            );
        }


        try {

            saveConfig(
                configPath,
                config
            );

        } catch (error) {

            console.error(
                "[ADMIN DELETE] Save error:",
                error
            );
        }


        return api.sendMessage(
`🌸 GỠ SUPPORTBOT

${
    removed.length
        ? removed.join("\n\n")
        : "🌸 Không tìm thấy SUPPORTBOT cần gỡ."
}`,
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * BOX ONLY
     * =================================================
     */

    if (
        command === "boxonly"
    ) {

        if (
            Number(
                permssion
            ) < 1
        ) {

            return api.sendMessage(
                "❌ Chỉ QTV nhóm mới sử dụng được!",
                threadID,
                messageID
            );
        }


        let database = {
            adminbox: {}
        };


        try {

            if (
                fs.existsSync(
                    dataPath
                )
            ) {

                database =
                    fs.readJsonSync(
                        dataPath
                    );
            }

        } catch (error) {}


        if (
            !database.adminbox ||
            typeof database.adminbox !== "object"
        ) {

            database.adminbox = {};
        }


        database.adminbox[threadID] =
            database.adminbox[threadID] !== true;


        fs.writeJsonSync(
            dataPath,
            database,
            {
                spaces: 4
            }
        );


        return api.sendMessage(
            database.adminbox[threadID]
                ? "🌸 Đã BẬT: chỉ QTV nhóm được dùng bot."
                : "🌸 Đã TẮT: mọi người đều có thể dùng bot.",
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * ADMIN ONLY
     * =================================================
     */

    if (
        command === "only" ||
        command === "-o"
    ) {

        if (
            !isMainAdmin(
                event
            )
        ) {

            return api.sendMessage(
                "❌ Bạn không phải ADMINBOT chính!",
                threadID,
                messageID
            );
        }


        config.adminOnly =
            config.adminOnly !== true;


        try {

            saveConfig(
                configPath,
                config
            );

        } catch (error) {

            return api.sendMessage(
                "❌ Không thể lưu config.",
                threadID,
                messageID
            );
        }


        global.config.adminOnly =
            config.adminOnly;


        return api.sendMessage(
            config.adminOnly
                ? "🌸 Đã BẬT: chỉ ADMINBOT được dùng bot."
                : "🌸 Đã TẮT: mọi người đều có thể dùng bot.",
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * SUPPORT ONLY
     * =================================================
     */

    if (
        command === "support" ||
        command === "-sp"
    ) {

        if (
            Number(
                permssion
            ) < 2
        ) {

            return api.sendMessage(
                "❌ Chỉ SUPPORTBOT mới sử dụng được!",
                threadID,
                messageID
            );
        }


        config.ndhOnly =
            config.ndhOnly !== true;


        try {

            saveConfig(
                configPath,
                config
            );

        } catch (error) {

            return api.sendMessage(
                "❌ Không thể lưu config.",
                threadID,
                messageID
            );
        }


        global.config.ndhOnly =
            config.ndhOnly;


        return api.sendMessage(
            config.ndhOnly
                ? "🌸 Đã BẬT: chỉ SUPPORTBOT được dùng bot."
                : "🌸 Đã TẮT: mọi người có thể dùng bot.",
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * IB RIÊNG
     * =================================================
     */

    if (
        command === "ibrieng"
    ) {

        if (
            !isMainAdmin(
                event
            )
        ) {

            return api.sendMessage(
                "❌ Chỉ ADMINBOT chính mới sử dụng được!",
                threadID,
                messageID
            );
        }


        config.adminPaseOnly =
            config.adminPaseOnly !== true;


        try {

            saveConfig(
                configPath,
                config
            );

        } catch (error) {

            return api.sendMessage(
                "❌ Không thể lưu config.",
                threadID,
                messageID
            );
        }


        global.config.adminPaseOnly =
            config.adminPaseOnly;


        return api.sendMessage(
            config.adminPaseOnly
                ? "🌸 Đã BẬT: chỉ ADMINBOT được chat riêng với bot."
                : "🌸 Đã TẮT: mọi người có thể chat riêng với bot.",
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * ADMIN TAG
     * =================================================
     */

    if (
        command === "tag" ||
        command === "admintag"
    ) {

        if (
            !isMainAdmin(
                event
            )
        ) {

            return api.sendMessage(
                "❌ Chỉ ADMINBOT chính mới sử dụng được!",
                threadID,
                messageID
            );
        }


        config.adminTag =
            config.adminTag !== true;


        try {

            saveConfig(
                configPath,
                config
            );

        } catch (error) {

            return api.sendMessage(
                "❌ Không thể lưu config.",
                threadID,
                messageID
            );
        }


        global.config.adminTag =
            config.adminTag;


        return api.sendMessage(
            config.adminTag
                ? "🌸 Đã BẬT Admin Tag."
                : "🌸 Đã TẮT Admin Tag.",
            threadID,
            messageID
        );
    }


    /*
     * =================================================
     * DEFAULT
     * =================================================
     */

    return api.sendMessage(
`🌸 Lệnh không hợp lệ.

Dùng:
${global.config.PREFIX}admin

để xem hướng dẫn.`,
        threadID,
        messageID
    );
};