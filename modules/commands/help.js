"use strict";

module.exports.config = {
    name: "help",
    version: "2.0.0",
    hasPermssion: 0,
    credits: "DC-Nam | Mod by ChatGPT",
    description: "Xem danh sách lệnh và thông tin bot",
    commandCategory: "Nhóm",
    usages: "[tên lệnh/all]",
    cooldowns: 5
};

module.exports.languages = {
    vi: {},
    en: {}
};


/* =====================================================
 * UTILS
 * ===================================================== */

function getPrefix(threadID) {
    try {
        const data =
            global.data &&
            global.data.threadData &&
            global.data.threadData.get(threadID);

        return (
            (data && data.PREFIX) ||
            (global.config && global.config.PREFIX) ||
            "."
        );
    } catch {
        return ".";
    }
}


function formatPermission(permission) {
    switch (Number(permission)) {

        case 0:
            return "Thành viên";

        case 1:
            return "Quản trị viên nhóm";

        case 2:
            return "ADMINBOT";

        case 3:
            return "Toàn quyền";

        default:
            return "Không xác định";
    }
}


function getUptime() {
    const time = process.uptime();

    const hours =
        Math.floor(time / 3600);

    const minutes =
        Math.floor((time % 3600) / 60);

    const seconds =
        Math.floor(time % 60);

    return `${hours} giờ ${minutes} phút ${seconds} giây`;
}


function getTime() {
    try {

        const moment =
            require("moment-timezone");

        return moment
            .tz("Asia/Ho_Chi_Minh")
            .format("HH:mm:ss DD/MM/YYYY");

    } catch {

        return new Date().toLocaleString(
            "vi-VN",
            {
                timeZone: "Asia/Ho_Chi_Minh"
            }
        );
    }
}


function getCommands() {

    if (
        global.client &&
        global.client.commands
    ) {
        return global.client.commands;
    }

    return new Map();
}


/* =====================================================
 * SEND MESSAGE
 * ===================================================== */

function sendMessage(
    api,
    event,
    body
) {

    return new Promise(resolve => {

        api.sendMessage(
            {
                body: String(body)
            },
            event.threadID,
            (err, info) => {

                if (err) {

                    console.error(
                        "[HELP SEND]",
                        err
                    );

                    return resolve(null);
                }

                resolve(info || null);
            },
            event.messageID
        );

    });
}


/* =====================================================
 * TÌM LỆNH GẦN GIỐNG
 * ===================================================== */

function similarity(a, b) {

    a = String(a).toLowerCase();
    b = String(b).toLowerCase();

    if (a === b)
        return 1;

    if (
        a.includes(b) ||
        b.includes(a)
    )
        return 0.8;

    let same = 0;

    const length =
        Math.min(
            a.length,
            b.length
        );

    for (
        let i = 0;
        i < length;
        i++
    ) {

        if (a[i] === b[i])
            same++;
    }

    return same /
        Math.max(
            a.length,
            b.length
        );
}


function findSimilar(
    commandName,
    commands
) {

    let best = null;
    let bestScore = 0;

    for (const [name] of commands) {

        const score =
            similarity(
                commandName,
                name
            );

        if (score > bestScore) {

            bestScore = score;
            best = name;
        }
    }

    if (
        best &&
        bestScore >= 0.45
    ) {
        return best;
    }

    return null;
}


/* =====================================================
 * HELP THEO LỆNH
 * ===================================================== */

async function commandInfo(
    api,
    event,
    commandName
) {

    const commands =
        getCommands();

    const key =
        String(commandName)
            .toLowerCase();

    let command =
        commands.get(key);


    if (!command) {

        for (
            const [
                name,
                value
            ] of commands
        ) {

            if (
                String(name)
                    .toLowerCase() === key
            ) {

                command = value;
                break;
            }
        }
    }


    /* Không tìm thấy */

    if (
        !command ||
        !command.config
    ) {

        const similar =
            findSimilar(
                key,
                commands
            );

        let text =
            `🌸 Không tìm thấy lệnh: ${key}`;

        if (similar) {

            text +=
                `\n\n🩷 Có phải bạn muốn dùng: ` +
                `${getPrefix(event.threadID)}${similar}?`;
        }

        return sendMessage(
            api,
            event,
            text
        );
    }


    /* Thông tin command */

    const config =
        command.config;

    const prefix =
        getPrefix(
            event.threadID
        );

    const text =
        `🌸 ${config.name || key}\n\n` +
        `Phiên bản: ${config.version || "1.0.0"}\n` +
        `Quyền hạn: ${formatPermission(config.hasPermssion)}\n` +
        `Tác giả: ${config.credits || "Không rõ"}\n` +
        `Mô tả: ${config.description || "Không có mô tả"}\n` +
        `Nhóm: ${config.commandCategory || "Khác"}\n` +
        `Cách dùng: ${prefix}${config.name || key} ${config.usages || ""}\n` +
        `Cooldown: ${Number(config.cooldowns) || 0}s`;

    return sendMessage(
        api,
        event,
        text
    );
}


/* =====================================================
 * HELP ALL
 * ===================================================== */

async function helpAll(
    api,
    event
) {

    const commands =
        getCommands();

    if (!commands.size) {

        return sendMessage(
            api,
            event,
            "🌸 Không tìm thấy danh sách lệnh."
        );
    }


    let msg =
        `🌸 TẤT CẢ LỆNH BOT 🌸\n\n`;

    let i = 0;


    for (
        const [
            name,
            command
        ] of commands
    ) {

        if (
            !command ||
            !command.config
        )
            continue;

        const config =
            command.config;

        i++;

        msg +=
            `${i}. ${config.name || name}\n` +
            `   ${config.description || "Không có mô tả"}\n`;
    }


    msg +=
        `\n🩷 Tổng: ${i} lệnh\n` +
        `🌷 ${getTime()}`;


    return sendMessage(
        api,
        event,
        msg
    );
}


/* =====================================================
 * PHÂN LOẠI COMMAND
 * ===================================================== */

function buildCategories() {

    const commands =
        getCommands();

    const categories = {};


    for (
        const [
            name,
            command
        ] of commands
    ) {

        if (
            !command ||
            !command.config
        )
            continue;

        const config =
            command.config;

        const category =
            config.commandCategory ||
            "Khác";


        if (!categories[category]) {
            categories[category] = [];
        }


        categories[category].push(
            config.name || name
        );
    }


    return categories;
}


/* =====================================================
 * HELP MẶC ĐỊNH
 * ===================================================== */

async function defaultHelp(
    api,
    event
) {

    const commands =
        getCommands();

    const categories =
        buildCategories();

    const prefix =
        getPrefix(
            event.threadID
        );


    let msg =
        `🌸 HELP BOT 🌸\n\n`;


    const categoryNames =
        Object.keys(categories)
            .sort(
                (a, b) =>
                    categories[b].length -
                    categories[a].length
            );


    for (
        const category
        of categoryNames
    ) {

        const list =
            categories[category];

        msg +=
            `🩷 ${category}\n` +
            `   ${list.length} lệnh\n` +
            `   ${list.join(", ")}\n\n`;
    }


    msg +=
        `🌸 Tổng: ${commands.size} lệnh\n` +
        `🌷 Prefix: ${prefix}\n\n` +
        `💗 ${prefix}help <tên lệnh> để xem chi tiết\n` +
        `💗 ${prefix}help all để xem tất cả lệnh\n\n` +
        `🌸 Chúc bạn một ngày vui vẻ!\n` +
        `🌷 ${getTime()}`;


    const info =
        await sendMessage(
            api,
            event,
            msg
        );


    /*
     * Lưu reaction
     */

    if (
        info &&
        info.messageID &&
        global.client &&
        Array.isArray(
            global.client.handleReaction
        )
    ) {

        global.client.handleReaction.push({
            name: module.exports.config.name,
            messageID: info.messageID,
            author: String(event.senderID)
        });
    }


    return info;
}


/* =====================================================
 * RUN
 * ===================================================== */

module.exports.run = async function ({
    api,
    event,
    args
}) {

    try {

        const type =
            args &&
            args.length
                ? args
                    .join(" ")
                    .trim()
                    .toLowerCase()
                : "";


        /* Không có đối số */

        if (!type) {

            return defaultHelp(
                api,
                event
            );
        }


        /* help all */

        if (
            type === "all" ||
            type === "tatca" ||
            type === "tất cả"
        ) {

            return helpAll(
                api,
                event
            );
        }


        /* help tên lệnh */

        return commandInfo(
            api,
            event,
            type
        );

    } catch (error) {

        console.error(
            "[HELP ERROR]",
            error
        );

        return sendMessage(
            api,
            event,
            "🌸 Đã xảy ra lỗi khi tải Help.\n" +
            "🩷 Vui lòng thử lại sau."
        );
    }
};


/* =====================================================
 * REACTION
 * ===================================================== */

module.exports.handleReaction =
    async function ({
        event,
        api,
        handleReaction
    }) {

        try {

            if (!handleReaction)
                return;


            if (
                String(event.userID) !==
                String(handleReaction.author)
            )
                return;


            if (
                event.reaction !== "❤" &&
                event.reaction !== "❤️"
            )
                return;


            /* Xóa help cũ */

            try {

                api.unsendMessage(
                    handleReaction.messageID
                );

            } catch {}


            const prefix =
                getPrefix(
                    event.threadID
                );

            const commands =
                getCommands();

            const events =
                global.client &&
                global.client.events
                    ? global.client.events
                    : [];


            const totalUsers =
                global.data &&
                Array.isArray(
                    global.data.allUserID
                )
                    ? global.data.allUserID.length
                    : 0;


            const totalThreads =
                global.data &&
                Array.isArray(
                    global.data.allThreadID
                )
                    ? global.data.allThreadID.length
                    : 0;


            const botVersion =
                global.config &&
                global.config.version
                    ? global.config.version
                    : "Không rõ";


            const text =
                `🌸 THÔNG TIN BOT 🌸\n\n` +

                `Bot đã hoạt động:\n` +
                `${getUptime()}\n\n` +

                `Phiên bản:\n` +
                `${botVersion}\n\n` +

                `Tổng lệnh:\n` +
                `${commands.size}\n\n` +

                `Sự kiện:\n` +
                `${Array.isArray(events)
                    ? events.length
                    : 0}\n\n` +

                `Người dùng:\n` +
                `${totalUsers}\n\n` +

                `Nhóm:\n` +
                `${totalThreads}\n\n` +

                `Prefix:\n` +
                `${prefix}\n\n` +

                `Thời gian:\n` +
                `${getTime()}\n\n` +

                `🩷 Cảm ơn bạn đã sử dụng bot! 🌸`;


            return api.sendMessage(
                {
                    body: text
                },
                event.threadID
            );

        } catch (error) {

            console.error(
                "[HELP REACTION ERROR]",
                error
            );
        }
    };