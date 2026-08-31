"use strict";

const moment = require("moment-timezone");

module.exports.config = {
    name: "log",
    eventType: [
        "log:unsubscribe",
        "log:subscribe",
        "log:thread-name"
    ],
    version: "3.0.0",
    credits: "Mirai Team + ChatGPT",
    description: "Gửi thông báo hoạt động vào nhóm thông báo riêng",
    envConfig: {
        enable: true
    }
};


/* =========================================================
 * SLEEP
 * ========================================================= */

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}


/* =========================================================
 * GỬI THÔNG BÁO VÀO NHÓM RIÊNG
 *
 * Không gửi ADMINBOT nữa.
 * Chỉ gửi tới NOTIFY_THREAD_ID trong config.json.
 * ========================================================= */

async function sendNotifyLog(api, message) {

    const notifyThreadID =
        global.config &&
        global.config.NOTIFY_THREAD_ID
            ? String(global.config.NOTIFY_THREAD_ID)
            : "";

    if (!notifyThreadID) {

        console.log(
            "[LOG] ❌ Chưa cấu hình NOTIFY_THREAD_ID."
        );

        return false;
    }


    for (let attempt = 1; attempt <= 3; attempt++) {

        try {

            await new Promise((resolve, reject) => {

                api.sendMessage(
                    message,
                    notifyThreadID,
                    (error, info) => {

                        if (error) {
                            return reject(error);
                        }

                        resolve(info);
                    }
                );

            });


            console.log(
                `[LOG] ✅ Đã gửi thông báo vào nhóm: ${notifyThreadID}`
            );

            return true;

        } catch (error) {

            const errorText =
                error && error.stack
                    ? error.stack
                    : String(error);


            console.log(
                `[LOG] ⚠️ Gửi thất bại lần ${attempt}/3`
            );

            console.log(
                `[LOG] Nhóm thông báo: ${notifyThreadID}`
            );

            console.log(
                `[LOG] ${errorText.split("\n")[0]}`
            );


            if (attempt < 3) {

                const delay =
                    attempt * 2000;

                console.log(
                    `[LOG] 🔄 Thử lại sau ${delay / 1000}s...`
                );

                await sleep(delay);
            }
        }
    }


    console.log(
        `[LOG] ❌ Không thể gửi thông báo vào nhóm: ${notifyThreadID}`
    );

    return false;
}


/* =========================================================
 * RUN
 * ========================================================= */

module.exports.run = async function ({
    api,
    event,
    Users,
    Threads
}) {

    try {

        /* =================================================
         * CHECK ENABLE
         * ================================================= */

        if (
            !global.configModule ||
            !global.configModule[this.config.name] ||
            !global.configModule[this.config.name].enable
        ) {
            return;
        }


        /* =================================================
         * BOT ID
         * ================================================= */

        const botID =
            api.getCurrentUserID();


        /* =================================================
         * TIME
         * ================================================= */

        const time =
            moment
                .tz("Asia/Ho_Chi_Minh")
                .format("DD/MM/YYYY HH:mm:ss");


        /* =================================================
         * THREAD NAME
         * ================================================= */

        let nameThread =
            "Không xác định";


        try {

            const cachedInfo =
                global.data.threadInfo.get(
                    event.threadID
                );


            if (
                cachedInfo &&
                cachedInfo.threadName
            ) {

                nameThread =
                    cachedInfo.threadName;
            }

        } catch (e) {}


        /* =================================================
         * LẤY THREAD INFO
         * ================================================= */

        try {

            const threadInfo =
                await api.getThreadInfo(
                    event.threadID
                );


            if (
                threadInfo &&
                threadInfo.threadName
            ) {

                nameThread =
                    threadInfo.threadName;
            }

        } catch (e) {}


        /* =================================================
         * USER NAME
         * ================================================= */

        let nameUser =
            "Không xác định";


        try {

            nameUser =
                global.data.userName.get(
                    event.author
                ) ||
                await Users.getNameUser(
                    event.author
                );

        } catch (e) {

            nameUser =
                event.author ||
                "Không xác định";
        }


        /* =================================================
         * XỬ LÝ EVENT
         * ================================================= */

        let task = "";


        switch (
            event.logMessageType
        ) {


            /* =============================================
             * ĐỔI TÊN NHÓM
             * ============================================= */

            case "log:thread-name": {

                const newName =
                    event.logMessageData &&
                    event.logMessageData.name
                        ? event.logMessageData.name
                        : "Không xác định";


                try {

                    await Threads.setData(
                        event.threadID,
                        {
                            name: newName
                        }
                    );

                } catch (e) {}


                task =
                    "🌸 Người dùng đã đổi tên nhóm thành: " +
                    newName;

                break;
            }


            /* =============================================
             * THÊM BOT VÀO NHÓM
             * ============================================= */

            case "log:subscribe": {

                const addedParticipants =
                    event.logMessageData &&
                    Array.isArray(
                        event.logMessageData.addedParticipants
                    )
                        ? event.logMessageData.addedParticipants
                        : [];


                const botAdded =
                    addedParticipants.some(
                        user =>
                            String(user.userFbId) ===
                            String(botID)
                    );


                /*
                 * Chỉ thông báo khi BOT được thêm.
                 */

                if (!botAdded) {
                    return;
                }


                task =
                    "🌸 Người dùng đã thêm bot vào một nhóm mới";

                break;
            }


            /* =============================================
             * BOT BỊ KICK
             * ============================================= */

            case "log:unsubscribe": {

                const leftID =
                    event.logMessageData &&
                    event.logMessageData.leftParticipantFbId;


                /*
                 * Chỉ xử lý khi người bị kick là BOT.
                 */

                if (
                    String(leftID) !==
                    String(botID)
                ) {
                    return;
                }


                /*
                 * Nếu bot tự rời thì không log.
                 */

                if (
                    String(event.senderID) ===
                    String(botID)
                ) {
                    return;
                }


                /* =========================================
                 * ĐÁNH DẤU GROUP BỊ BAN
                 * ========================================= */

                try {

                    const threadData =
                        await Threads.getData(
                            event.threadID
                        );


                    const data =
                        threadData &&
                        threadData.data
                            ? threadData.data
                            : {};


                    data.banned = true;


                    data.reason =
                        "🌸 Kích bot tự do, không xin phép";


                    data.dateAdded =
                        time;


                    await Threads.setData(
                        event.threadID,
                        {
                            data
                        }
                    );


                    if (
                        global.data &&
                        global.data.threadBanned
                    ) {

                        global.data.threadBanned.set(
                            event.threadID,
                            {
                                reason:
                                    data.reason,

                                dateAdded:
                                    data.dateAdded
                            }
                        );
                    }

                } catch (e) {}


                task =
                    "🌸 Người dùng đã kick bot ra khỏi nhóm";

                break;
            }


            default:
                return;
        }


        /* =================================================
         * KHÔNG CÓ NỘI DUNG
         * ================================================= */

        if (!task) {
            return;
        }


        /* =================================================
         * FORMAT THÔNG BÁO
         * ================================================= */

        const formReport =

            "🌸 THÔNG BÁO HOẠT ĐỘNG 🌸" +

            "\n\n" +

            "🏠 Nhóm: " +
            nameThread +

            "\n" +

            "🆔 Thread ID: " +
            event.threadID +

            "\n\n" +

            "⚡ Hành động:" +

            "\n" +

            task +

            "\n\n" +

            "👤 Người thực hiện:" +

            "\n" +

            "🌸 " +
            nameUser +

            "\n" +

            "🌸 " +
            event.author +

            "\n\n" +

            "🕐 Thời gian:" +

            "\n" +

            "🌸 " +
            time +

            "\n\n" +

            "🌸 ─── MIRAI PRIME ─── 🌸";


        /* =================================================
         * GỬI NHÓM THÔNG BÁO
         *
         * KHÔNG CÒN GỬI ADMINBOT
         * ================================================= */

        await sendNotifyLog(
            api,
            formReport
        );


    } catch (error) {

        /*
         * Không để event log làm crash bot.
         */

        console.log(
            "[LOG] ❌ Lỗi xử lý event:"
        );

        console.log(
            error && error.stack
                ? error.stack
                : error
        );
    }
};