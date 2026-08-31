"use strict";

const fs = require("fs");
const path = require("path");
const moment = require("moment-timezone");
const https = require("https");
const http = require("http");

/*
 * =========================================================
 * CALLAD
 * =========================================================
 */

module.exports.config = {
    name: "callad",
    version: "3.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Gửi thông báo đến Admin",
    commandCategory: "Tiện ích",
    usages: ".callad <nội dung>",
    cooldowns: 5
};


/*
 * =========================================================
 * CONFIG
 * =========================================================
 */

const COMMAND_NAME = "callad";

const CACHE_DIR = path.join(
    __dirname,
    "cache",
    "callad"
);

try {
    if (!fs.existsSync(CACHE_DIR)) {
        fs.mkdirSync(CACHE_DIR, {
            recursive: true
        });
    }
} catch (e) {
    console.log(
        "[CALLAD] Không tạo được cache:",
        e.message
    );
}


/*
 * =========================================================
 * LẤY ADMINBOT
 * =========================================================
 */

function getAdmins() {

    try {

        if (
            !global.config ||
            !Array.isArray(global.config.ADMINBOT)
        ) {
            return [];
        }

        return global.config.ADMINBOT
            .filter(Boolean)
            .map(String);

    } catch (e) {

        return [];
    }
}


/*
 * =========================================================
 * LẤY NOTIFY THREAD
 * =========================================================
 */

function getNotifyThreadID() {

    try {

        if (
            !global.config ||
            !global.config.NOTIFY_THREAD_ID
        ) {
            return "";
        }

        return String(
            global.config.NOTIFY_THREAD_ID
        );

    } catch (e) {

        return "";
    }
}


/*
 * =========================================================
 * KIỂM TRA ADMIN
 * =========================================================
 */

function isAdmin(uid) {

    const admins =
        getAdmins();

    return admins.includes(
        String(uid)
    );
}


/*
 * =========================================================
 * LẤY TÊN USER
 * =========================================================
 */

async function getUserName(
    Users,
    uid
) {

    uid = String(uid || "");

    try {

        if (
            Users &&
            typeof Users.getData === "function"
        ) {

            const data =
                await Users.getData(uid);

            if (
                data &&
                data.name
            ) {

                return data.name;
            }
        }

    } catch (e) {}

    try {

        if (
            global.data &&
            global.data.userName &&
            typeof global.data.userName.get === "function"
        ) {

            const name =
                global.data.userName.get(uid);

            if (name) {
                return name;
            }
        }

    } catch (e) {}

    return uid || "Không xác định";
}


/*
 * =========================================================
 * LẤY TÊN NHÓM
 * =========================================================
 */

async function getThreadName(
    api,
    Threads,
    threadID
) {

    threadID =
        String(threadID || "");

    try {

        if (
            Threads &&
            typeof Threads.getData === "function"
        ) {

            const data =
                await Threads.getData(
                    threadID
                );

            if (
                data &&
                data.threadInfo &&
                data.threadInfo.threadName
            ) {

                return data.threadInfo.threadName;
            }
        }

    } catch (e) {}


    try {

        if (
            api &&
            typeof api.getThreadInfo === "function"
        ) {

            const info =
                await api.getThreadInfo(
                    threadID
                );

            if (
                info &&
                info.threadName
            ) {

                return info.threadName;
            }
        }

    } catch (e) {}


    try {

        if (
            global.data &&
            global.data.threadInfo &&
            typeof global.data.threadInfo.get === "function"
        ) {

            const info =
                global.data.threadInfo.get(
                    threadID
                );

            if (
                info &&
                info.threadName
            ) {

                return info.threadName;
            }
        }

    } catch (e) {}

    return "Không xác định";
}


/*
 * =========================================================
 * FORMAT TIME
 * =========================================================
 */

function getTime() {

    return moment
        .tz("Asia/Ho_Chi_Minh")
        .format(
            "DD/MM/YYYY HH:mm:ss"
        );
}


/*
 * =========================================================
 * DOWNLOAD ATTACHMENT
 * =========================================================
 */

function downloadFile(
    url,
    filePath
) {

    return new Promise(
        (resolve, reject) => {

            try {

                const client =
                    String(url).startsWith("https://")
                        ? https
                        : http;

                const request =
                    client.get(
                        url,
                        response => {

                            /*
                             * Redirect
                             */

                            if (
                                response.statusCode >= 300 &&
                                response.statusCode < 400 &&
                                response.headers.location
                            ) {

                                return downloadFile(
                                    response.headers.location,
                                    filePath
                                )
                                    .then(resolve)
                                    .catch(reject);
                            }


                            if (
                                response.statusCode !== 200
                            ) {

                                reject(
                                    new Error(
                                        "HTTP " +
                                        response.statusCode
                                    )
                                );

                                return;
                            }


                            const stream =
                                fs.createWriteStream(
                                    filePath
                                );

                            response.pipe(
                                stream
                            );

                            stream.on(
                                "finish",
                                () => {

                                    stream.close(
                                        () => resolve(
                                            filePath
                                        )
                                    );

                                }
                            );

                            stream.on(
                                "error",
                                error => {

                                    try {
                                        stream.close();
                                    } catch (e) {}

                                    reject(error);
                                }
                            );
                        }
                    );


                request.on(
                    "error",
                    reject
                );


                request.setTimeout(
                    30000,
                    () => {

                        request.destroy();

                        reject(
                            new Error(
                                "Timeout tải file"
                            )
                        );
                    }
                );

            } catch (error) {

                reject(error);
            }
        }
    );
}


/*
 * =========================================================
 * XÁC ĐỊNH ĐUÔI FILE
 * =========================================================
 */

function getExtension(
    attachment
) {

    const type =
        String(
            attachment &&
            attachment.type
                ? attachment.type
                : ""
        ).toLowerCase();

    switch (type) {

        case "photo":
            return "jpg";

        case "video":
            return "mp4";

        case "audio":
            return "mp3";

        case "animated_image":
            return "gif";

        default:
            return "bin";
    }
}


/*
 * =========================================================
 * TẢI ATTACHMENT
 * =========================================================
 */

async function prepareAttachments(
    attachments
) {

    const files = [];

    if (
        !Array.isArray(attachments) ||
        attachments.length === 0
    ) {

        return files;
    }


    for (
        let i = 0;
        i < attachments.length;
        i++
    ) {

        const attachment =
            attachments[i];

        if (
            !attachment ||
            !attachment.url
        ) {
            continue;
        }


        const extension =
            getExtension(
                attachment
            );

        const filePath =
            path.join(
                CACHE_DIR,
                "callad_" +
                Date.now() +
                "_" +
                i +
                "." +
                extension
            );


        try {

            await downloadFile(
                attachment.url,
                filePath
            );

            if (
                fs.existsSync(filePath)
            ) {

                files.push(
                    filePath
                );
            }

        } catch (error) {

            console.log(
                "[CALLAD] ❌ Không tải được file:",
                error.message
            );
        }
    }

    return files;
}


/*
 * =========================================================
 * XÓA CACHE
 * =========================================================
 */

function removeFiles(
    files
) {

    if (
        !Array.isArray(files)
    ) {
        return;
    }

    for (
        const file of files
    ) {

        try {

            if (
                file &&
                fs.existsSync(file)
            ) {

                fs.unlinkSync(file);
            }

        } catch (e) {}
    }
}


/*
 * =========================================================
 * GỬI MESSAGE PROMISE
 * =========================================================
 */

function sendMessage(
    api,
    message,
    threadID
) {

    return new Promise(
        resolve => {

            try {

                api.sendMessage(
                    message,
                    threadID,
                    (error, info) => {

                        if (error) {

                            console.log(
                                "[CALLAD] ❌ SEND ERROR:",
                                error
                            );

                            resolve(
                                null
                            );

                            return;
                        }

                        resolve(
                            info
                        );
                    }
                );

            } catch (error) {

                console.log(
                    "[CALLAD] ❌ SEND EXCEPTION:",
                    error
                );

                resolve(
                    null
                );
            }
        }
    );
}


/*
 * =========================================================
 * HANDLE REPLY
 * =========================================================
 */

module.exports.handleReply =
async function ({
    api,
    event,
    handleReply,
    Users
}) {

    try {

        if (
            !event ||
            !handleReply
        ) {
            return;
        }


        const senderID =
            String(
                event.senderID || ""
            );

        const body =
            String(
                event.body || ""
            ).trim();


        /*
         * =====================================================
         * ADMIN TRẢ LỜI
         * =====================================================
         */

        if (
            handleReply.type ===
            "admin_reply"
        ) {

            /*
             * Chỉ ADMINBOT được trả lời.
             */

            if (
                !isAdmin(senderID)
            ) {

                return;
            }


            const targetThreadID =
                String(
                    handleReply.targetThreadID ||
                    ""
                );

            const userID =
                String(
                    handleReply.userID ||
                    ""
                );


            if (!targetThreadID) {

                return api.sendMessage(
                    "❌ Không xác định được nhóm người dùng.",
                    event.threadID
                );
            }


            const adminName =
                await getUserName(
                    Users,
                    senderID
                );


            const replyText =
                body ||
                "Admin đã nhận được thông báo.";


            /*
             * Nội dung gửi về nhóm
             */

            const responseText =
                "🌸 PHẢN HỒI TỪ ADMIN 🌸\n\n" +

                "👤 Admin:\n" +
                "🌸 " +
                adminName +

                "\n\n" +

                "💬 Nội dung:\n" +
                "🌸 " +
                replyText;


            const info =
                await sendMessage(
                    api,
                    responseText,
                    targetThreadID
                );


            if (!info) {

                return api.sendMessage(
                    "❌ Không thể gửi phản hồi về nhóm.",
                    event.threadID
                );
            }


            /*
             * Thông báo ngắn cho Admin
             */

            await sendMessage(
                api,
                "🌸 Đã gửi phản hồi về nhóm thành công.",
                event.threadID
            );


            /*
             * Cho người dùng reply tiếp.
             *
             * handleReply.js của bạn yêu cầu:
             *
             * messageID
             * author
             * threadID
             */

            if (
                info.messageID &&
                global.client &&
                Array.isArray(
                    global.client.handleReply
                )
            ) {

                global.client.handleReply.push({

                    name:
                        COMMAND_NAME,

                    messageID:
                        String(
                            info.messageID
                        ),

                    author:
                        userID,

                    threadID:
                        targetThreadID,

                    targetThreadID:
                        targetThreadID,

                    userID:
                        userID,

                    adminID:
                        senderID,

                    type:
                        "user_reply",

                    timestamp:
                        Date.now()
                });


                console.log(
                    "[CALLAD] 🔄 USER HANDLE:",
                    info.messageID
                );
            }


            return;
        }


        /*
         * =====================================================
         * NGƯỜI DÙNG TRẢ LỜI
         * =====================================================
         */

        if (
            handleReply.type ===
            "user_reply"
        ) {

            /*
             * Chỉ đúng người gửi báo cáo
             * mới được reply.
             */

            if (
                handleReply.userID &&
                String(
                    handleReply.userID
                ) !== senderID
            ) {

                return;
            }


            const name =
                await getUserName(
                    Users,
                    senderID
                );


            const notifyThreadID =
                getNotifyThreadID();


            if (!notifyThreadID) {

                return api.sendMessage(
                    "❌ NOTIFY_THREAD_ID chưa được cấu hình.",
                    event.threadID
                );
            }


            const text =
                body ||
                "Không có nội dung.";


            const message =
                "🌸 PHẢN HỒI BỔ SUNG 🌸\n\n" +

                "👤 Người gửi:\n" +
                "🌸 " +
                name +

                "\n🌸 " +
                senderID +

                "\n\n" +

                "💬 Nội dung:\n" +
                "🌸 " +
                text +

                "\n\n" +

                "🌸 ─── MIRAI PRIME ─── 🌸";


            /*
             * Gửi bổ sung vào nhóm Admin.
             */

            const info =
                await sendMessage(
                    api,
                    message,
                    notifyThreadID
                );


            if (!info) {

                return api.sendMessage(
                    "❌ Không thể gửi bổ sung đến Admin.",
                    event.threadID
                );
            }


            /*
             * Tạo handle cho từng Admin.
             *
             * Vì handleReply.js kiểm tra author,
             * mỗi Admin cần một handle riêng.
             */

            const admins =
                getAdmins();


            if (
                info.messageID &&
                global.client &&
                Array.isArray(
                    global.client.handleReply
                )
            ) {

                for (
                    const adminID of admins
                ) {

                    global.client.handleReply.push({

                        name:
                            COMMAND_NAME,

                        messageID:
                            String(
                                info.messageID
                            ),

                        author:
                            String(
                                adminID
                            ),

                        threadID:
                            notifyThreadID,

                        targetThreadID:
                            String(
                                handleReply.targetThreadID ||
                                event.threadID
                            ),

                        userID:
                            senderID,

                        type:
                            "admin_reply",

                        timestamp:
                            Date.now()
                    });
                }
            }


            return api.sendMessage(
                "🌸 Đã gửi bổ sung đến Admin thành công.",
                event.threadID
            );
        }


    } catch (error) {

        console.error(
            "[CALLAD HANDLE ERROR]",
            error
        );
    }
};


/*
 * =========================================================
 * COMMAND .CALLAD
 * =========================================================
 */

module.exports.run =
async function ({
    api,
    event,
    args,
    Threads,
    Users
}) {

    let files = [];

    try {

        const threadID =
            String(
                event.threadID || ""
            );

        const senderID =
            String(
                event.senderID || ""
            );


        /*
         * =====================================================
         * CONFIG
         * =====================================================
         */

        const notifyThreadID =
            getNotifyThreadID();

        if (!notifyThreadID) {

            return api.sendMessage(
                "❌ Chưa có NOTIFY_THREAD_ID trong config.json.",
                threadID,
                event.messageID
            );
        }


        const admins =
            getAdmins();

        if (
            admins.length === 0
        ) {

            return api.sendMessage(
                "❌ ADMINBOT đang trống trong config.json.",
                threadID,
                event.messageID
            );
        }


        /*
         * =====================================================
         * NỘI DUNG
         * =====================================================
         */

        const content =
            Array.isArray(args)
                ? args.join(" ").trim()
                : "";


        /*
         * =====================================================
         * ATTACHMENT
         * =====================================================
         */

        let attachments = [];

        if (
            event.messageReply &&
            Array.isArray(
                event.messageReply.attachments
            )
        ) {

            attachments =
                event.messageReply.attachments;
        }


        if (
            !content &&
            attachments.length === 0
        ) {

            return api.sendMessage(
                "❌ Bạn chưa nhập nội dung cần báo cáo.\n\n" +
                "Ví dụ:\n" +
                ".callad Bot bị lỗi lệnh song",
                threadID,
                event.messageID
            );
        }


        /*
         * =====================================================
         * THÔNG TIN
         * =====================================================
         */

        const name =
            await getUserName(
                Users,
                senderID
            );


        const threadName =
            await getThreadName(
                api,
                Threads,
                threadID
            );


        const time =
            getTime();


        /*
         * =====================================================
         * TẢI FILE
         * =====================================================
         */

        if (
            attachments.length > 0
        ) {

            files =
                await prepareAttachments(
                    attachments
                );
        }


        /*
         * =====================================================
         * NỘI DUNG ADMIN
         * =====================================================
         */

        let adminText =
            "🌸 THÔNG BÁO HOẠT ĐỘNG 🌸\n\n" +

            "🏠 Nhóm:\n" +
            "🌸 " +
            threadName +

            "\n\n" +

            "🆔 Thread ID:\n" +
            "🌸 " +
            threadID +

            "\n\n" +

            "👤 Người thực hiện:\n" +
            "🌸 " +
            name +

            "\n🌸 " +
            senderID +

            "\n\n" +

            "⚡ Nội dung:\n" +
            "🌸 " +
            (
                content ||
                "Chỉ có tệp đính kèm."
            ) +

            "\n\n" +

            "🕐 Thời gian:\n" +
            "🌸 " +
            time +

            "\n\n" +

            "🌸 ─── MIRAI PRIME ─── 🌸" +

            "\n\n" +

            "💬 Admin reply tin nhắn này để trả lời.";


        if (
            files.length > 0
        ) {

            adminText +=
                "\n🌸 Có " +
                files.length +
                " tệp đính kèm.";
        }


        /*
         * =====================================================
         * TẠO MESSAGE DATA
         * =====================================================
         */

        let messageData;


        if (
            files.length > 0
        ) {

            messageData = {

                body:
                    adminText,

                attachment:
                    files.map(
                        file =>
                            fs.createReadStream(
                                file
                            )
                    ),

                mentions: [
                    {
                        id:
                            senderID,

                        tag:
                            name
                    }
                ]
            };

        } else {

            messageData = {

                body:
                    adminText,

                mentions: [
                    {
                        id:
                            senderID,

                        tag:
                            name
                    }
                ]
            };
        }


        /*
         * =====================================================
         * GỬI VÀO NHÓM ADMIN
         * =====================================================
         */

        const info =
            await sendMessage(
                api,
                messageData,
                notifyThreadID
            );


        /*
         * Xóa cache sau khi gửi.
         */

        removeFiles(
            files
        );

        files = [];


        if (
            !info ||
            !info.messageID
        ) {

            return api.sendMessage(
                "❌ Không thể gửi thông báo đến Admin.\n" +
                "Vui lòng thử lại.",
                threadID,
                event.messageID
            );
        }


        /*
         * =====================================================
         * TẠO HANDLE CHO ADMIN
         * =====================================================
         *
         * handleReply.js của bạn kiểm tra:
         *
         * item.messageID
         * item.threadID
         * item.author
         *
         * Vì vậy phải lưu đủ 3 trường.
         */

        if (
            global.client &&
            Array.isArray(
                global.client.handleReply
            )
        ) {

            for (
                const adminID of admins
            ) {

                global.client.handleReply.push({

                    name:
                        COMMAND_NAME,

                    messageID:
                        String(
                            info.messageID
                        ),

                    author:
                        String(
                            adminID
                        ),

                    threadID:
                        String(
                            notifyThreadID
                        ),

                    targetThreadID:
                        String(
                            threadID
                        ),

                    userID:
                        String(
                            senderID
                        ),

                    messID:
                        String(
                            event.messageID || ""
                        ),

                    type:
                        "admin_reply",

                    timestamp:
                        Date.now()
                });
            }


            console.log(
                "[CALLAD] ✅ Đã tạo HANDLE cho",
                admins.length,
                "Admin"
            );

            console.log(
                "[CALLAD] MESSAGE ID:",
                info.messageID
            );
        }


        /*
         * =====================================================
         * THÔNG BÁO CHO USER
         * =====================================================
         */

        return api.sendMessage(

            "🌸 THÔNG BÁO HOẠT ĐỘNG 🌸\n\n" +

            "📨 Đã gửi thông báo đến Admin thành công.\n\n" +

            "👤 Người gửi:\n" +
            "🌸 " +
            name +

            "\n\n" +

            "🕐 Thời gian:\n" +
            "🌸 " +
            time +

            "\n\n" +

            "🌸 Admin sẽ phản hồi khi xử lý.\n\n" +

            "🌸 ─── MIRAI PRIME ─── 🌸",

            threadID,
            event.messageID
        );


    } catch (error) {

        /*
         * Dọn cache nếu xảy ra lỗi.
         */

        removeFiles(
            files
        );


        console.error(
            "[CALLAD ERROR]",
            error
        );


        return api.sendMessage(
            "❌ Không thể gửi thông báo đến Admin.\n\n" +
            "🌸 Vui lòng thử lại sau.",
            event.threadID,
            event.messageID
        );
    }
};