"use strict";

const request = require("request");
const fs = require("fs-extra");
const path = require("path");

const {
    existsSync,
    createWriteStream,
    createReadStream
} = require("fs-extra");

module.exports.config = {
    name: "baucua",
    version: "2.0.0",
    hasPermssion: 0,
    credits: "Horizon Lucius Synthesis I",
    description: "Game bầu cua có đặt cược",
    commandCategory: "Trò Chơi",
    usages: "#baucua [bầu/cua/cá/nai/gà/tôm] [số tiền]",
    cooldowns: 2
};

/*
 * =========================================================
 * DATA MONEY
 * =========================================================
 */

const DATA_DIR = path.join(__dirname, "../data");
const MONEY_FILE = path.join(DATA_DIR, "pets.json");

fs.ensureDirSync(DATA_DIR);

/*
 * =========================================================
 * LOAD / SAVE MONEY
 * =========================================================
 */

function loadData() {
    try {
        if (!fs.existsSync(MONEY_FILE)) {
            return {};
        }

        const data = fs.readJsonSync(MONEY_FILE);

        if (!data || typeof data !== "object") {
            return {};
        }

        return data;
    } catch (error) {
        console.log("[BAUCUA] Lỗi đọc pets.json:", error);
        return {};
    }
}

function saveData(data) {
    try {
        fs.writeJsonSync(
            MONEY_FILE,
            data,
            {
                spaces: 4
            }
        );

        return true;
    } catch (error) {
        console.log("[BAUCUA] Lỗi ghi pets.json:", error);
        return false;
    }
}

/*
 * =========================================================
 * DOWNLOAD IMAGE
 * =========================================================
 */

module.exports.onLoad = async function () {

    const cacheDir = path.join(
        __dirname,
        "cache",
        "ảnh"
    );

    fs.ensureDirSync(cacheDir);

    const images = {
        "ga.jpg":
            "https://i.imgur.com/Vz17qhg.jpg",

        "tom.jpg":
            "https://i.imgur.com/Ep0MukF.jpg",

        "bau.jpg":
            "https://i.imgur.com/Qp3StfB.jpg",

        "cua.jpg":
            "https://i.imgur.com/J5MPPMW.jpg",

        "ca.jpg":
            "https://i.imgur.com/JNQr0qI.jpg",

        "nai.jpg":
            "https://i.imgur.com/UYhUZf8.jpg",

        "baucua.gif":
            "https://i.imgur.com/dlrQjRL.gif"
    };

    for (const [file, url] of Object.entries(images)) {

        const filePath = path.join(
            cacheDir,
            file
        );

        if (!existsSync(filePath)) {

            try {

                request(url)
                    .pipe(
                        createWriteStream(filePath)
                    );

            } catch (error) {

                console.log(
                    `[BAUCUA] Không tải được ${file}:`,
                    error
                );

            }
        }
    }
};

/*
 * =========================================================
 * CONVERT NAME -> ICON
 * =========================================================
 */

function getIcon(item) {

    const icons = {
        ga: "🐓",
        tom: "🦞",
        bau: "🍐",
        cua: "🦀",
        ca: "🐬",
        nai: "🦌"
    };

    return icons[item] || "❓";
}

/*
 * =========================================================
 * NORMALIZE INPUT
 * =========================================================
 */

function getItem(input) {

    if (!input) {
        return null;
    }

    const text = String(input)
        .trim()
        .toLowerCase();

    const items = {
        "bầu": "bau",
        "bau": "bau",
        "🍐": "bau",

        "cua": "cua",
        "🦀": "cua",

        "cá": "ca",
        "ca": "ca",
        "🐬": "ca",

        "nai": "nai",
        "🦌": "nai",

        "gà": "ga",
        "ga": "ga",
        "🐓": "ga",

        "tôm": "tom",
        "tom": "tom",
        "🦞": "tom"
    };

    return items[text] || null;
}

/*
 * =========================================================
 * RUN
 * =========================================================
 */

module.exports.run = async function ({
    api,
    event,
    args
}) {

    const send = (msg) =>
        api.sendMessage(
            msg,
            event.threadID,
            event.messageID
        );

    try {

        /*
         * =================================================
         * CHECK CÚ PHÁP
         * =================================================
         */

        if (!args[0] || !args[1]) {

            return send(
`🎲 Cách chơi:

#baucua [con] [số tiền]

Ví dụ:
#baucua gà 100
#baucua tôm 500
#baucua 🦀 1000

💰 Cược tối thiểu: 100$`
            );

        }

        /*
         * =================================================
         * LẤY CON ĐẶT CƯỢC
         * =================================================
         */

        const itemm = getItem(args[0]);

        if (!itemm) {

            return send(
`❌ Con bầu cua không hợp lệ!

Chọn một trong:
🐓 gà
🦞 tôm
🍐 bầu
🦀 cua
🐬 cá
🦌 nai`
            );

        }

        /*
         * =================================================
         * LẤY TIỀN CƯỢC
         * =================================================
         */

        const moneyBet = Number(args[1]);

        if (
            !Number.isInteger(moneyBet) ||
            moneyBet <= 0
        ) {

            return send(
                "❌ Số tiền cược phải là số nguyên dương!"
            );

        }

        if (moneyBet < 100) {

            return send(
                "❌ Số tiền đặt cược không được dưới 100$!"
            );

        }

        /*
         * =================================================
         * LOAD DATA
         * =================================================
         */

        const db = loadData();

        const userID =
            String(event.senderID);

        if (!db[userID]) {
            db[userID] = {};
        }

        /*
         * =================================================
         * LẤY MONEY
         * =================================================
         */

        const moneyUser =
            Number(db[userID].money) || 0;

        /*
         * =================================================
         * CHECK MONEY
         * =================================================
         */

        if (moneyBet > moneyUser) {

            return send(
`❌ Bạn không đủ tiền để cược!

💰 Số dư: ${moneyUser}$
💸 Tiền cược: ${moneyBet}$`
            );

        }

        /*
         * =================================================
         * TRỪ TIỀN NGAY KHI ĐẶT CƯỢC
         * =================================================
         */

        db[userID].money =
            moneyUser - moneyBet;

        if (!saveData(db)) {

            return send(
                "❌ Không thể cập nhật số dư. Ván cược đã bị hủy!"
            );

        }

        /*
         * =================================================
         * RANDOM 3 MẶT
         * =================================================
         */

        const slotItems = [
            "ga",
            "tom",
            "bau",
            "cua",
            "ca",
            "nai"
        ];

        const number = [];

        for (let i = 0; i < 3; i++) {

            number[i] =
                slotItems[
                    Math.floor(
                        Math.random() *
                        slotItems.length
                    )
                ];

        }

        /*
         * =================================================
         * ICON KẾT QUẢ
         * =================================================
         */

        const result =
            number
                .map(item => getIcon(item))
                .join(" | ");

        /*
         * =================================================
         * GỬI GIF LẮC
         * =================================================
         */

        const gifPath = path.join(
            __dirname,
            "cache",
            "ảnh",
            "baucua.gif"
        );

        return api.sendMessage(
            {
                body:
                    "🎲 Đang lắc bầu cua...\n" +
                    `🎯 Bạn cược: ${getIcon(itemm)} ${moneyBet}$\n` +
                    "🍀 Chúc bạn may mắn!",
                attachment:
                    createReadStream(gifPath)
            },
            event.threadID,
            async (error, info) => {

                if (error) {

                    console.log(
                        "[BAUCUA] Lỗi gửi GIF:",
                        error
                    );

                    return;
                }

                /*
                 * Chờ 5 giây
                 */

                await new Promise(
                    resolve =>
                        setTimeout(resolve, 5000)
                );

                /*
                 * Xóa GIF
                 */

                try {

                    api.unsendMessage(
                        info.messageID
                    );

                } catch (e) {}

                await new Promise(
                    resolve =>
                        setTimeout(resolve, 100)
                );

                /*
                 * =================================================
                 * ĐẾM SỐ LẦN XUẤT HIỆN
                 * =================================================
                 */

                const count =
                    number.filter(
                        x => x === itemm
                    ).length;

                /*
                 * =================================================
                 * TÍNH TIỀN THẮNG
                 *
                 * 1 con = hoàn 1x tiền cược
                 * 2 con = hoàn 2x tiền cược
                 * 3 con = hoàn 5x tiền cược
                 * =================================================
                 */

                let reward = 0;

                if (count === 1) {

                    reward =
                        moneyBet * 1;

                } else if (count === 2) {

                    reward =
                        moneyBet * 2;

                } else if (count === 3) {

                    reward =
                        moneyBet * 5;

                }

                /*
                 * =================================================
                 * NẾU THẮNG -> CỘNG TIỀN
                 * =================================================
                 */

                if (reward > 0) {

                    const currentDB =
                        loadData();

                    if (!currentDB[userID]) {
                        currentDB[userID] = {};
                    }

                    const currentMoney =
                        Number(
                            currentDB[userID].money
                        ) || 0;

                    currentDB[userID].money =
                        currentMoney + reward;

                    saveData(currentDB);

                    let text = "";

                    if (count === 1) {

                        text =
`🎲 KẾT QUẢ: ${result}

🎉 Bạn THẮNG!
${getIcon(itemm)} xuất hiện 1 lần.

💰 Tiền cược: ${moneyBet}$
💵 Tiền nhận: +${reward}$
💳 Số dư mới: ${currentMoney + reward}$`;

                    } else if (count === 2) {

                        text =
`🎲 KẾT QUẢ: ${result}

🎉 Bạn THẮNG LỚN!
${getIcon(itemm)} xuất hiện 2 lần.

💰 Tiền cược: ${moneyBet}$
💵 Tiền nhận: +${reward}$
💳 Số dư mới: ${currentMoney + reward}$`;

                    } else {

                        text =
`🎲 KẾT QUẢ: ${result}

🔥🔥 JACKPOT!
${getIcon(itemm)} xuất hiện cả 3 lần!

💰 Tiền cược: ${moneyBet}$
💵 Tiền nhận: +${reward}$
💳 Số dư mới: ${currentMoney + reward}$`;

                    }

                    return api.sendMessage(
                        text,
                        event.threadID,
                        event.messageID
                    );

                }

                /*
                 * =================================================
                 * THUA
                 * =================================================
                 */

                const latestDB =
                    loadData();

                const latestMoney =
                    Number(
                        latestDB[userID] &&
                        latestDB[userID].money
                    ) || 0;

                return api.sendMessage(
`🎲 KẾT QUẢ: ${result}

💸 Bạn đã THUA!
Không có ${getIcon(itemm)} trong 3 mặt.

💰 Tiền cược: -${moneyBet}$
💳 Số dư hiện tại: ${latestMoney}$`,
                    event.threadID,
                    event.messageID
                );

            }
        );

    } catch (error) {

        console.log(
            "================================"
        );

        console.log(
            "[BAUCUA ERROR]",
            error
        );

        console.log(
            "================================"
        );

        return send(
            "❌ Đã xảy ra lỗi khi chơi bầu cua:\n" +
            (error.message || error)
        );

    }
};