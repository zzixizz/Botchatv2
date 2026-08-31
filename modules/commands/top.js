"use strict";

const fs = require("fs-extra");
const path = require("path");

module.exports.config = {
    name: "top",
    version: "1.2.0",
    credits: "DC-Nam + ChatGPT",
    hasPermssion: 0,
    description: "Xem top money và top chat trong box/server",
    usages: "[boxmoney|svmoney|svchat] + độ dài list (mặc định là 10)",
    commandCategory: "GAME",
    cooldowns: 5
};

/* =========================================================
 * FILE PET MONEY
 * ========================================================= */

const PET_FILE = path.join(
    __dirname,
    "../data/pets.json"
);

/* =========================================================
 * FILE CHECK TƯƠNG TÁC
 *
 * top svchat sẽ đọc:
 *
 * modules/commands/tuongtac/checktt/*.json
 *
 * Dữ liệu lấy từ:
 *
 * total: [
 *   {
 *      id: "USER_ID",
 *      count: 123
 *   }
 * ]
 * ========================================================= */

const CHECKTT_PATH = path.join(
    __dirname,
    "tuongtac",
    "checktt"
);

/* =========================================================
 * LOAD PET DATA
 * ========================================================= */

function loadPetData() {

    try {

        if (
            !fs.existsSync(
                PET_FILE
            )
        ) {
            return {};
        }

        const data =
            fs.readJsonSync(
                PET_FILE
            );

        if (
            !data ||
            typeof data !== "object"
        ) {
            return {};
        }

        return data;

    } catch (e) {

        console.log(
            "[TOP] LOAD PET ERROR:",
            e
        );

        return {};
    }
}

/* =========================================================
 * LOAD SERVER CHAT
 * ========================================================= */

function loadServerChatData() {

    const users = {};

    try {

        if (
            !fs.existsSync(
                CHECKTT_PATH
            )
        ) {

            console.log(
                "[TOP SVCHAT] Không tìm thấy thư mục:",
                CHECKTT_PATH
            );

            return users;
        }

        const files =
            fs.readdirSync(
                CHECKTT_PATH
            );

        for (
            const file of files
        ) {

            if (
                !file.endsWith(".json")
            ) {
                continue;
            }

            const filePath =
                path.join(
                    CHECKTT_PATH,
                    file
                );

            let data;

            try {

                data =
                    fs.readJsonSync(
                        filePath
                    );

            } catch (e) {

                console.log(
                    "[TOP SVCHAT] File JSON lỗi:",
                    file
                );

                continue;
            }

            if (
                !data ||
                !Array.isArray(
                    data.total
                )
            ) {
                continue;
            }

            /*
             * Cộng tổng tin nhắn
             * từ tất cả các nhóm
             */

            for (
                const item of
                data.total
            ) {

                if (
                    !item ||
                    !item.id
                ) {
                    continue;
                }

                const id =
                    String(
                        item.id
                    );

                const count =
                    Number(
                        item.count || 0
                    );

                if (
                    !Number.isFinite(
                        count
                    )
                ) {
                    continue;
                }

                if (
                    !users[id]
                ) {

                    users[id] = {
                        id,
                        count: 0
                    };
                }

                users[id].count +=
                    count;
            }
        }

    } catch (e) {

        console.log(
            "[TOP SVCHAT] LOAD ERROR:",
            e
        );
    }

    return users;
}

/* =========================================================
 * FORMAT MONEY
 * ========================================================= */

function CC(n) {

    return Number(
        n || 0
    ).toLocaleString(
        "en-US",
        {
            minimumFractionDigits: 2
        }
    );
}

/* =========================================================
 * ICON TOP MONEY
 * ========================================================= */

function ICON(i) {

    return i === 0
        ? "🏆"
        : i === 1
            ? "🥇"
            : i === 2
                ? "🥈"
                : i === 3
                    ? "🥉"
                    : "";
}

/* =========================================================
 * LẤY TÊN USER
 * ========================================================= */

async function getUserName(
    Users,
    userID
) {

    try {

        if (
            Users &&
            typeof Users.getNameUser ===
            "function"
        ) {

            const name =
                await Users.getNameUser(
                    String(userID)
                );

            if (name) {
                return name;
            }
        }

    } catch (e) {}

    try {

        if (
            Users &&
            typeof Users.getData ===
            "function"
        ) {

            const data =
                await Users.getData(
                    String(userID)
                );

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
            typeof global.data.userName.get ===
            "function"
        ) {

            const name =
                global.data.userName.get(
                    String(userID)
                );

            if (name) {
                return name;
            }
        }

    } catch (e) {}

    return "Facebook User";
}

/* =========================================================
 * ICON RANK CHAT
 * ========================================================= */

function chatRankIcon(index) {

    if (index === 0) {
        return "🥇";
    }

    if (index === 1) {
        return "🥈";
    }

    if (index === 2) {
        return "🥉";
    }

    const icons = [
        "④",
        "⑤",
        "⑥",
        "⑦",
        "⑧",
        "⑨",
        "⑩",
        "⑪",
        "⑫",
        "⑬",
        "⑭",
        "⑮",
        "⑯",
        "⑰",
        "⑱",
        "⑲",
        "⑳"
    ];

    return (
        icons[index - 3] ||
        `${index + 1}.`
    );
}

/* =========================================================
 * RUN
 * ========================================================= */

module.exports.run = async function ({
    api,
    event,
    args,
    Users
}) {

    const {
        threadID,
        messageID,
        senderID
    } = event;

    const type =
        args[0]
            ? String(
                args[0]
            ).toLowerCase()
            : "";

    let leng =
        parseInt(
            args[1]
        );

    if (
        !Number.isInteger(
            leng
        ) ||
        leng <= 0
    ) {

        leng = 10;
    }

    /*
     * Không cho quá 100 người
     */

    if (
        leng > 100
    ) {

        leng = 100;
    }

    const allType = [
        "boxmoney",
        "svmoney",
        "svchat"
    ];

    /* =====================================================
     * HELP
     * ===================================================== */

    if (
        !allType.includes(
            type
        )
    ) {

        const prefix =
            global.config &&
            global.config.PREFIX
                ? global.config.PREFIX
                : ".";

        return api.sendMessage(
`🏆 CHECK TOP
━━━━━━━━━━━━━━
→ ${prefix}top boxmoney
   Xem TOP MONEY trong nhóm

→ ${prefix}top svmoney
   Xem TOP MONEY toàn server

→ ${prefix}top svchat
   Xem TOP CHAT toàn server

Ví dụ:
→ ${prefix}top svchat 20`,
            threadID,
            messageID
        );
    }

    /* =====================================================
     * LOAD PET
     * ===================================================== */

    const petData =
        loadPetData();

    /* =====================================================
     * TOP BOX MONEY
     * ===================================================== */

    if (
        type === "boxmoney"
    ) {

        let arr = [];

        const participantIDs =
            Array.isArray(
                event.participantIDs
            )
                ? event.participantIDs
                : [];

        for (
            const id of
            participantIDs
        ) {

            const user =
                petData[
                    String(id)
                ];

            const money =
                user &&
                Number.isFinite(
                    Number(
                        user.money
                    )
                )
                    ? Number(
                        user.money
                    )
                    : 0;

            arr.push({
                id:
                    String(id),

                money
            });
        }

        arr.sort(
            (a, b) =>
                b.money -
                a.money
        );

        const top =
            arr.slice(
                0,
                leng
            );

        let msg =
`=== [ 𝐓𝐎𝐏 ${leng} 𝐍𝐆𝐔̛𝐎̛̀𝐈 𝐆𝐈𝐀̀𝐔 ] ===
━━━━━━━━━━━━━━━━━━`;

        for (
            let i = 0;
            i < top.length;
            i++
        ) {

            const name =
                await getUserName(
                    Users,
                    top[i].id
                );

            msg +=
`\n${i < 4
    ? ICON(i)
    : `${i + 1}.`
} ${name}
→ 𝐌𝐎𝐍𝐄𝐘: ${CC(
    top[i].money
)}$`;
        }

        const rank =
            arr.findIndex(
                item =>
                    String(
                        item.id
                    ) ===
                    String(senderID)
            );

        if (
            rank !== -1
        ) {

            msg +=
`\n━━━━━━━━━━━━━━━━━━
👤 Bạn đang đứng hạng: #${rank + 1}
💰 Money: ${CC(
                arr[rank].money
            )}$`;
        }

        return api.sendMessage(
            msg,
            threadID,
            messageID
        );
    }

    /* =====================================================
     * TOP SERVER MONEY
     * ===================================================== */

    if (
        type === "svmoney"
    ) {

        let arr = [];

        for (
            const id of
            Object.keys(
                petData
            )
        ) {

            const user =
                petData[id];

            const money =
                user &&
                Number.isFinite(
                    Number(
                        user.money
                    )
                )
                    ? Number(
                        user.money
                    )
                    : 0;

            arr.push({
                id:
                    String(id),

                money
            });
        }

        arr.sort(
            (a, b) =>
                b.money -
                a.money
        );

        const top =
            arr.slice(
                0,
                leng
            );

        let msg =
`=== [ 𝐓𝐎𝐏 ${leng} 𝐍𝐆𝐔̛Ờ𝐈 𝐆𝐈À𝐔 𝐒𝐄𝐑𝐕𝐄𝐑 ] ===
━━━━━━━━━━━━━━━━━━`;

        for (
            let i = 0;
            i < top.length;
            i++
        ) {

            const name =
                await getUserName(
                    Users,
                    top[i].id
                );

            msg +=
`\n${i < 4
    ? ICON(i)
    : `${i + 1}.`
} ${name}
→ 𝐌𝐎𝐍𝐄𝐘: ${CC(
    top[i].money
)}$`;
        }

        const rank =
            arr.findIndex(
                item =>
                    String(
                        item.id
                    ) ===
                    String(senderID)
            );

        if (
            rank !== -1
        ) {

            msg +=
`\n━━━━━━━━━━━━━━━━━━
👤 Bạn đang đứng hạng: #${rank + 1}
💰 Money: ${CC(
                arr[rank].money
            )}$`;
        }

        return api.sendMessage(
            msg,
            threadID,
            messageID
        );
    }

    /* =====================================================
     * TOP CHAT SERVER
     * ===================================================== */

    if (
        type === "svchat"
    ) {

        /*
         * Load toàn bộ checktt
         */

        const serverChat =
            loadServerChatData();

        let arr =
            Object.values(
                serverChat
            );

        /*
         * Lấy BOT ID
         */

        let botID = "";

        try {

            botID =
                String(
                    api.getCurrentUserID()
                );

        } catch (e) {}

        /*
         * Không tính bot
         */

        if (
            botID
        ) {

            arr =
                arr.filter(
                    item =>
                        String(
                            item.id
                        ) !== botID
                );
        }

        /*
         * Chỉ giữ count hợp lệ
         */

        arr =
            arr.filter(
                item =>
                    item &&
                    item.id &&
                    Number.isFinite(
                        Number(
                            item.count
                        )
                    )
            );

        /*
         * Sort giảm dần
         */

        arr.sort(
            (a, b) => {

                const countA =
                    Number(
                        a.count || 0
                    );

                const countB =
                    Number(
                        b.count || 0
                    );

                return (
                    countB -
                    countA
                );
            }
        );

        /*
         * Gán STT
         */

        arr =
            arr.map(
                (item, index) => ({
                    id:
                        String(
                            item.id
                        ),

                    count:
                        Number(
                            item.count || 0
                        ),

                    stt:
                        index + 1
                })
            );

        /*
         * TOP
         */

        const top =
            arr.slice(
                0,
                leng
            );

        /* =================================================
         * PREVIEW
         * ================================================= */

        let msg =
`🏆 TOP CHAT SERVER
━━━━━━━━━━━━━━`;

        /*
         * Danh sách TOP
         */

        for (
            let i = 0;
            i < top.length;
            i++
        ) {

            const name =
                await getUserName(
                    Users,
                    top[i].id
                );

            const rank =
                chatRankIcon(i);

            const count =
                Number(
                    top[i].count || 0
                ).toLocaleString(
                    "en-US"
                );

            msg +=
`\n${rank} ${name}
   💬 ${count} tin nhắn
━━━━━━━━━━━━━━`;
        }

        /*
         * Tổng server
         */

        const totalChat =
            arr.reduce(
                (sum, item) =>
                    sum +
                    Number(
                        item.count || 0
                    ),
                0
            );

        /*
         * Tìm rank bản thân
         */

        const me =
            arr.find(
                item =>
                    String(
                        item.id
                    ) ===
                    String(senderID)
            );

        msg +=
`\n💬 Tổng server: ${totalChat.toLocaleString("en-US")} tin
📊 Số người: ${arr.length}
`;

        if (
            me
        ) {

            msg +=
`\n👤 Bạn đang đứng hạng: #${me.stt}
💬 Tin nhắn của bạn: ${Number(
                me.count || 0
            ).toLocaleString("en-US")}`;

        } else {

            msg +=
`\n👤 Bạn đang đứng hạng: N/A
💬 Tin nhắn của bạn: 0`;
        }

        msg +=
`\n━━━━━━━━━━━━━━`;

        return api.sendMessage(
            msg,
            threadID,
            messageID
        );
    }
};