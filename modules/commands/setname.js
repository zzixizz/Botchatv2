"use strict";

module.exports.config = {
    name: "setname",
    version: "3.0.0",
    hasPermssion: 1,
    credits: "TrúcCute mod by Niio-team (Cthinh) - fixed",
    description: "Đổi biệt danh thành viên trong nhóm",
    commandCategory: "Quản trị nhóm",
    usages:
        "setname <tên>\n" +
        "setname @tag <tên>\n" +
        "setname all <tên>\n" +
        "setname check\n" +
        "setname call\n" +
        "setname del\n" +
        "Reply tin nhắn + setname <tên>",
    cooldowns: 5
};


/* =========================================================
 * LẤY TÊN USER
 *
 * Không dùng Users.getNameUser nữa.
 * Dùng api.getUserInfo() trực tiếp.
 * ========================================================= */

async function getUserName(api, userID) {

    if (!userID) {
        return "Người dùng";
    }

    try {

        if (
            typeof api.getUserInfo === "function"
        ) {

            const info =
                await api.getUserInfo(
                    userID
                );

            if (
                info &&
                info[userID]
            ) {

                return (
                    info[userID].name ||
                    info[userID].firstName ||
                    "Người dùng"
                );
            }
        }

    } catch (error) {

        console.log(
            "[SETNAME] getUserInfo error:",
            error.message
        );
    }

    return "Người dùng";
}


/* =========================================================
 * LẤY THREAD INFO
 * ========================================================= */

async function getThreadInfo(
    api,
    threadID
) {

    try {

        return await api.getThreadInfo(
            threadID
        );

    } catch (error) {

        throw new Error(
            "Không thể lấy thông tin nhóm: " +
            error.message
        );
    }
}


/* =========================================================
 * KIỂM TRA ADMIN
 * ========================================================= */

async function isAdmin(
    api,
    threadID,
    userID
) {

    const threadInfo =
        await getThreadInfo(
            api,
            threadID
        );

    const admins =
        Array.isArray(
            threadInfo.adminIDs
        )
            ? threadInfo.adminIDs
            : [];

    return admins.some(
        admin =>
            String(
                admin.id
            ) === String(userID)
    );
}


/* =========================================================
 * GỬI MESSAGE
 * ========================================================= */

function sendMessage(
    api,
    body,
    threadID,
    messageID = null
) {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            try {

                if (messageID) {

                    api.sendMessage(
                        body,
                        threadID,
                        (error, info) => {

                            if (error) {
                                reject(error);
                            } else {
                                resolve(info);
                            }
                        },
                        messageID
                    );

                } else {

                    api.sendMessage(
                        body,
                        threadID,
                        (error, info) => {

                            if (error) {
                                reject(error);
                            } else {
                                resolve(info);
                            }
                        }
                    );
                }

            } catch (error) {

                reject(error);
            }
        }
    );
}


/* =========================================================
 * CHANGE NICKNAME
 * ========================================================= */

function changeNickname(
    api,
    name,
    threadID,
    userID
) {

    return new Promise(
        (
            resolve,
            reject
        ) => {

            try {

                api.changeNickname(
                    name || "",
                    threadID,
                    userID,
                    error => {

                        if (error) {
                            reject(error);
                        } else {
                            resolve();
                        }
                    }
                );

            } catch (error) {

                reject(error);
            }
        }
    );
}


/* =========================================================
 * RUN
 * ========================================================= */

module.exports.run = async function ({
    api,
    event,
    args
}) {

    const {
        threadID,
        senderID,
        mentions = {},
        messageReply,
        type
    } = event;


    const body =
        String(
            event.body || ""
        ).trim();


    const argumentsList =
        Array.isArray(args)
            ? args
            : [];


    const firstArg =
        String(
            argumentsList[0] || ""
        ).toLowerCase();


    /* =====================================================
     * CHECK
     * ===================================================== */

    if (
        firstArg === "check"
    ) {

        try {

            const threadInfo =
                await getThreadInfo(
                    api,
                    threadID
                );

            const participantIDs =
                Array.isArray(
                    event.participantIDs
                )
                    ? event.participantIDs
                    : (
                        threadInfo.participantIDs ||
                        []
                    );


            const nicknames =
                threadInfo.nicknames ||
                {};

            const nicknameIDs =
                Object.keys(
                    nicknames
                );


            const notFoundIDs =
                participantIDs.filter(
                    id =>
                        !nicknameIDs.includes(
                            String(id)
                        )
                );


            if (
                notFoundIDs.length === 0
            ) {

                return sendMessage(
                    api,
                    "✅ Tất cả thành viên trong nhóm đều đã có biệt danh.",
                    threadID
                );
            }


            let message =
                "📝 DANH SÁCH CHƯA SETNAME\n" +
                "━━━━━━━━━━━━━━\n";


            let count = 1;


            for (
                const userID of notFoundIDs
            ) {

                const name =
                    await getUserName(
                        api,
                        userID
                    );

                message +=
                    `${count++}. ${name}\n`;
            }


            message +=
                "\n━━━━━━━━━━━━━━\n" +
                "📌 Thả cảm xúc vào tin nhắn này để xóa thành viên chưa setname.";


            const info =
                await sendMessage(
                    api,
                    message,
                    threadID
                );


            if (
                info &&
                info.messageID &&
                global.client &&
                Array.isArray(
                    global.client.handleReaction
                )
            ) {

                global.client.handleReaction.push({

                    name:
                        module.exports.config.name,

                    messageID:
                        info.messageID,

                    author:
                        senderID,

                    abc:
                        notFoundIDs
                });
            }


            return;

        } catch (error) {

            return sendMessage(
                api,
                "❌ Không thể kiểm tra danh sách.\n" +
                "📛 " +
                error.message,
                threadID
            );
        }
    }


    /* =====================================================
     * CALL
     * ===================================================== */

    if (
        firstArg === "call"
    ) {

        try {

            const threadInfo =
                await getThreadInfo(
                    api,
                    threadID
                );


            const participantIDs =
                Array.isArray(
                    event.participantIDs
                )
                    ? event.participantIDs
                    : (
                        threadInfo.participantIDs ||
                        []
                    );


            const nicknames =
                threadInfo.nicknames ||
                {};


            const nicknameIDs =
                Object.keys(
                    nicknames
                );


            const notFoundIDs =
                participantIDs.filter(
                    id =>
                        !nicknameIDs.includes(
                            String(id)
                        )
                );


            if (
                notFoundIDs.length === 0
            ) {

                return sendMessage(
                    api,
                    "✅ Tất cả thành viên đều đã setname rồi.",
                    threadID
                );
            }


            const mentionList = [];

            let text =
                "📣 VUI LÒNG SETNAME\n" +
                "━━━━━━━━━━━━━━\n\n";


            let count = 1;


            for (
                const userID of notFoundIDs
            ) {

                const name =
                    await getUserName(
                        api,
                        userID
                    );


                mentionList.push({
                    tag:
                        name,
                    id:
                        userID
                });


                text +=
                    `${count++}. @${name}\n`;
            }


            text +=
                "\n📌 Vui lòng đặt biệt danh để mọi người dễ nhận biết bạn.";


            return sendMessage(
                api,
                {
                    body:
                        text,

                    mentions:
                        mentionList
                },
                threadID
            );

        } catch (error) {

            return sendMessage(
                api,
                "❌ Không thể gọi thành viên chưa setname.\n" +
                "📛 " +
                error.message,
                threadID
            );
        }
    }


    /* =====================================================
     * DEL
     * ===================================================== */

    if (
        firstArg === "del"
    ) {

        try {

            const admin =
                await isAdmin(
                    api,
                    threadID,
                    senderID
                );


            if (!admin) {

                return sendMessage(
                    api,
                    "⚠️ Chỉ quản trị viên nhóm mới có thể sử dụng lệnh này.",
                    threadID
                );
            }


            const threadInfo =
                await getThreadInfo(
                    api,
                    threadID
                );


            const participantIDs =
                Array.isArray(
                    event.participantIDs
                )
                    ? event.participantIDs
                    : (
                        threadInfo.participantIDs ||
                        []
                    );


            const nicknames =
                threadInfo.nicknames ||
                {};


            const nicknameIDs =
                Object.keys(
                    nicknames
                );


            const notFoundIDs =
                participantIDs.filter(
                    id =>
                        !nicknameIDs.includes(
                            String(id)
                        )
                );


            if (
                notFoundIDs.length === 0
            ) {

                return sendMessage(
                    api,
                    "✅ Không có thành viên nào chưa setname.",
                    threadID
                );
            }


            let success = 0;


            for (
                const userID of notFoundIDs
            ) {

                try {

                    await new Promise(
                        resolve => {

                            api.removeUserFromGroup(
                                userID,
                                threadID,
                                () => resolve()
                            );

                        }
                    );

                    success++;

                } catch (error) {

                    console.log(
                        "[SETNAME DEL]",
                        userID,
                        error.message
                    );
                }
            }


            return sendMessage(
                api,
                `✅ Đã xóa ${success}/${notFoundIDs.length} thành viên chưa setname.`,
                threadID
            );

        } catch (error) {

            return sendMessage(
                api,
                "❌ Không thể thực hiện setname del.\n" +
                "📛 " +
                error.message,
                threadID
            );
        }
    }


    /* =====================================================
     * HELP
     * ===================================================== */

    if (
        firstArg === "help"
    ) {

        return sendMessage(
            api,

            "🌸 SETNAME HELP\n" +
            "━━━━━━━━━━━━━━\n" +
            "1. setname <tên>\n" +
            "   → Đổi biệt danh của bạn\n\n" +

            "2. setname @tag <tên>\n" +
            "   → Đổi biệt danh người được tag\n\n" +

            "3. setname all <tên>\n" +
            "   → Đổi biệt danh tất cả thành viên\n\n" +

            "4. setname check\n" +
            "   → Xem người chưa setname\n\n" +

            "5. setname call\n" +
            "   → Nhắc người chưa setname\n\n" +

            "6. setname del\n" +
            "   → Xóa người chưa setname\n" +
            "   → Chỉ dành cho quản trị viên\n\n" +

            "7. Reply + setname <tên>\n" +
            "   → Đổi biệt danh người được reply",

            threadID
        );
    }


    /* =====================================================
     * ALL
     * ===================================================== */

    if (
        firstArg === "all"
    ) {

        try {

            const admin =
                await isAdmin(
                    api,
                    threadID,
                    senderID
                );


            if (!admin) {

                return sendMessage(
                    api,
                    "⚠️ Chỉ quản trị viên nhóm mới có thể dùng setname all.",
                    threadID
                );
            }


            const name =
                argumentsList
                    .slice(1)
                    .join(" ")
                    .trim();


            if (!name) {

                return sendMessage(
                    api,
                    "⚠️ Dùng: setname all <tên>",
                    threadID
                );
            }


            const threadInfo =
                await getThreadInfo(
                    api,
                    threadID
                );


            const participantIDs =
                Array.isArray(
                    event.participantIDs
                )
                    ? event.participantIDs
                    : (
                        threadInfo.participantIDs ||
                        []
                    );


            let success = 0;


            for (
                const userID of participantIDs
            ) {

                try {

                    await changeNickname(
                        api,
                        name,
                        threadID,
                        userID
                    );

                    success++;

                } catch (error) {

                    console.log(
                        "[SETNAME ALL]",
                        userID,
                        error.message
                    );
                }
            }


            return sendMessage(
                api,
                `✅ Đã đổi biệt danh "${name}" cho ${success}/${participantIDs.length} thành viên.`,
                threadID
            );

        } catch (error) {

            return sendMessage(
                api,
                "❌ Không thể thực hiện setname all.\n" +
                "📛 " +
                error.message,
                threadID
            );
        }
    }


    /* =====================================================
     * XÁC ĐỊNH USER CẦN ĐỔI TÊN
     * ===================================================== */

    let targetID =
        senderID;


    let nameArgs =
        argumentsList;


    /* =====================================================
     * REPLY TIN NHẮN
     *
     * setname <tên>
     * ===================================================== */

    if (
        type === "message_reply" &&
        messageReply &&
        messageReply.senderID
    ) {

        targetID =
            messageReply.senderID;

        nameArgs =
            argumentsList;
    }


    /* =====================================================
     * TAG USER
     *
     * setname @tag <tên>
     * ===================================================== */

    else {

        const mentionIDs =
            Object.keys(
                mentions
            );


        if (
            mentionIDs.length > 0
        ) {

            targetID =
                mentionIDs[0];


            const mentionText =
                mentions[
                    targetID
                ];


            nameArgs =
                argumentsList.filter(
                    arg =>
                        !String(arg)
                            .includes(
                                mentionText
                            )
                );


            /*
             * Nếu parser command không giữ đúng
             * mention token thì fallback:
             */

            if (
                nameArgs.length ===
                argumentsList.length
            ) {

                nameArgs =
                    argumentsList
                        .slice(1);
            }
        }
    }


    /* =====================================================
     * TÊN MỚI
     * ===================================================== */

    const newName =
        nameArgs
            .join(" ")
            .trim();


    /* =====================================================
     * KHÔNG CÓ TÊN
     * ===================================================== */

    if (!newName) {

        return sendMessage(
            api,

            "🌸 SETNAME\n" +
            "━━━━━━━━━━━━━━\n" +
            "Cách dùng:\n\n" +
            "• setname Hưng\n" +
            "• setname @tag Hưng\n" +
            "• setname all Hưng\n" +
            "• setname check\n" +
            "• setname call\n" +
            "• setname del\n\n" +
            "💡 Hoặc reply tin nhắn rồi dùng:\n" +
            "setname Hưng",

            threadID,
            event.messageID
        );
    }


    /* =====================================================
     * ĐỔI TÊN
     * ===================================================== */

    try {

        const oldName =
            await getUserName(
                api,
                targetID
            );


        await changeNickname(
            api,
            newName,
            threadID,
            targetID
        );


        const targetIsMe =
            String(targetID) ===
            String(senderID);


        const successText =
            targetIsMe

                ? `✅ Đã đổi biệt danh của bạn thành "${newName}".`

                : `✅ Đã đổi biệt danh của ${oldName} thành "${newName}".`;


        return sendMessage(
            api,
            successText,
            threadID,
            event.messageID
        );


    } catch (error) {

        console.log(
            "[SETNAME ERROR]",
            error
        );


        return sendMessage(
            api,

            "❌ Không thể đổi biệt danh.\n\n" +
            "📛 " +
            (
                error.message ||
                "Lỗi không xác định."
            ) +
            "\n\n" +
            "💡 Hãy kiểm tra bot có quyền quản trị nhóm hay không.",

            threadID,
            event.messageID
        );
    }
};


/* =========================================================
 * HANDLE REACTION
 * ========================================================= */

module.exports.handleReaction =
async function ({
    api,
    event,
    handleReaction
}) {

    try {

        if (
            String(event.userID) !==
            String(handleReaction.author)
        ) {
            return;
        }


        const userIDs =
            Array.isArray(
                handleReaction.abc
            )
                ? handleReaction.abc
                : [];


        if (
            userIDs.length === 0
        ) {

            return sendMessage(
                api,
                "ℹ️ Không có thành viên nào cần xóa.",
                event.threadID
            );
        }


        let success = 0;


        for (
            const userID of userIDs
        ) {

            try {

                await new Promise(
                    resolve => {

                        api.removeUserFromGroup(
                            userID,
                            event.threadID,
                            () => resolve()
                        );

                    }
                );

                success++;

            } catch (error) {

                console.log(
                    "[SETNAME REACTION]",
                    userID,
                    error.message
                );
            }
        }


        return sendMessage(
            api,

            `✅ Đã xóa ${success}/${userIDs.length} thành viên chưa setname.`,

            event.threadID
        );

    } catch (error) {

        console.log(
            "[SETNAME REACTION ERROR]",
            error.message
        );
    }
};


/* =========================================================
 * HANDLE EVENT
 *
 * Không cần.
 * ========================================================= */

module.exports.handleEvent =
function () {};