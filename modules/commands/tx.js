"use strict";

const fs = require("fs-extra");
const path = require("path");

/* =========================================================
 * CONFIG
 * ========================================================= */

module.exports.config = {
    name: "tx",
    version: "11.1.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Tài Xỉu 45 giây + cầu trái sang phải + nổ hũ",
    commandCategory: "GAME",
    usages: ".tx",
    cooldowns: 3
};

/* =========================================================
 * CẤU HÌNH
 * ========================================================= */

const ROUND_TIME = 45 * 1000;

const DEFAULT_JACKPOT = 10000;

// 10% tiền cược thắng đưa vào hũ
const JACKPOT_PERCENT = 0.10;

const MAX_HISTORY = 10;

/* =========================================================
 * PATH
 * ========================================================= */

const CACHE_DIR =
    path.join(__dirname, "cache");

const JACKPOT_FILE =
    path.join(
        CACHE_DIR,
        "tx-jackpot.json"
    );

const HISTORY_FILE =
    path.join(
        CACHE_DIR,
        "tx-history.json"
    );

/* =========================================================
 * PET DATA
 * ========================================================= */

const DATA_DIR =
    path.join(
        __dirname,
        "../data"
    );

const PET_FILE =
    path.join(
        DATA_DIR,
        "pets.json"
    );

fs.ensureDirSync(CACHE_DIR);
fs.ensureDirSync(DATA_DIR);

/* =========================================================
 * STATE
 * ========================================================= */

let jackpot =
    DEFAULT_JACKPOT;

let txHistory =
    [];

let roundID =
    0;

let currentRound =
    null;

let roundTimer =
    null;

let finishingRound =
    false;

let petDB =
    {};

/* =========================================================
 * MONEY
 * ========================================================= */

function money(number) {

    return Number(
        number || 0
    ).toLocaleString("en-US");
}

/* =========================================================
 * PET DATABASE
 * ========================================================= */

function loadPetDB() {

    try {

        if (
            !fs.existsSync(
                PET_FILE
            )
        ) {

            petDB = {};

            return;
        }

        petDB =
            fs.readJsonSync(
                PET_FILE
            );

        if (
            !petDB ||
            typeof petDB !== "object" ||
            Array.isArray(petDB)
        ) {

            petDB = {};
        }

    } catch (error) {

        console.error(
            "[TX] LOAD PET DB ERROR:",
            error
        );

        petDB = {};
    }
}

function savePetDB() {

    try {

        fs.ensureDirSync(
            DATA_DIR
        );

        const tempFile =
            PET_FILE + ".tx.tmp";

        fs.writeJsonSync(
            tempFile,
            petDB,
            {
                spaces: 2
            }
        );

        fs.renameSync(
            tempFile,
            PET_FILE
        );

    } catch (error) {

        console.error(
            "[TX] SAVE PET DB ERROR:",
            error
        );
    }
}

/* =========================================================
 * PET USER
 * ========================================================= */

function getPetUser(userID) {

    userID =
        String(userID);

    if (
        !petDB[userID]
    ) {

        petDB[userID] = {
            money: 1000000,
            pets: [],
            active: 0,
            inventory: []
        };
    }

    const user =
        petDB[userID];

    user.money =
        Number(user.money) || 0;

    if (
        !Array.isArray(
            user.pets
        )
    ) {

        user.pets = [];
    }

    if (
        !Array.isArray(
            user.inventory
        )
    ) {

        user.inventory = [];
    }

    user.active =
        Number(user.active) || 0;

    return user;
}

function getPetMoney(userID) {

    return Number(
        getPetUser(userID).money
    ) || 0;
}

/* =========================================================
 * TRỪ TIỀN
 * ========================================================= */

async function decreasePetMoney(
    userID,
    amount
) {

    userID =
        String(userID);

    amount =
        Number(amount);

    if (
        !Number.isSafeInteger(
            amount
        ) ||
        amount <= 0
    ) {

        throw new Error(
            "Số tiền không hợp lệ"
        );
    }

    const user =
        getPetUser(userID);

    const balance =
        Number(user.money) || 0;

    if (
        balance < amount
    ) {

        throw new Error(
            "Không đủ tiền Pet"
        );
    }

    user.money =
        balance - amount;

    savePetDB();

    return user.money;
}

/* =========================================================
 * CỘNG TIỀN
 * ========================================================= */

async function increasePetMoney(
    userID,
    amount
) {

    userID =
        String(userID);

    amount =
        Number(amount);

    if (
        !Number.isSafeInteger(
            amount
        ) ||
        amount <= 0
    ) {

        return getPetMoney(
            userID
        );
    }

    const user =
        getPetUser(userID);

    user.money =
        (
            Number(user.money) || 0
        ) + amount;

    savePetDB();

    return user.money;
}

/* =========================================================
 * JACKPOT
 * ========================================================= */

function loadJackpot() {

    try {

        if (
            !fs.existsSync(
                JACKPOT_FILE
            )
        ) {

            jackpot =
                DEFAULT_JACKPOT;

            saveJackpot();

            return;
        }

        const data =
            JSON.parse(
                fs.readFileSync(
                    JACKPOT_FILE,
                    "utf8"
                )
            );

        if (
            data &&
            Number.isFinite(
                Number(data.jackpot)
            )
        ) {

            jackpot =
                Math.max(
                    DEFAULT_JACKPOT,
                    Number(data.jackpot)
                );

        } else {

            jackpot =
                DEFAULT_JACKPOT;
        }

    } catch (error) {

        console.error(
            "[TX] LOAD JACKPOT ERROR:",
            error
        );

        jackpot =
            DEFAULT_JACKPOT;

        saveJackpot();
    }
}

function saveJackpot() {

    try {

        const tempFile =
            JACKPOT_FILE + ".tmp";

        fs.writeFileSync(
            tempFile,
            JSON.stringify(
                {
                    jackpot:
                        Math.floor(
                            jackpot
                        ),

                    updatedAt:
                        Date.now()
                },
                null,
                4
            ),
            "utf8"
        );

        fs.renameSync(
            tempFile,
            JACKPOT_FILE
        );

    } catch (error) {

        console.error(
            "[TX] SAVE JACKPOT ERROR:",
            error
        );
    }
}

/* =========================================================
 * HISTORY
 * ========================================================= */

function loadHistory() {

    try {

        if (
            !fs.existsSync(
                HISTORY_FILE
            )
        ) {

            txHistory =
                [];

            saveHistory();

            return;
        }

        const data =
            JSON.parse(
                fs.readFileSync(
                    HISTORY_FILE,
                    "utf8"
                )
            );

        if (
            Array.isArray(data)
        ) {

            txHistory =
                data
                    .filter(
                        item =>
                            item &&
                            item.result
                    )
                    .slice(
                        0,
                        MAX_HISTORY
                    );

        } else {

            txHistory =
                [];
        }

    } catch (error) {

        console.error(
            "[TX] LOAD HISTORY ERROR:",
            error
        );

        txHistory =
            [];

        saveHistory();
    }
}

function saveHistory() {

    try {

        const tempFile =
            HISTORY_FILE + ".tmp";

        fs.writeFileSync(
            tempFile,
            JSON.stringify(
                txHistory.slice(
                    0,
                    MAX_HISTORY
                ),
                null,
                4
            ),
            "utf8"
        );

        fs.renameSync(
            tempFile,
            HISTORY_FILE
        );

    } catch (error) {

        console.error(
            "[TX] SAVE HISTORY ERROR:",
            error
        );
    }
}

/* =========================================================
 * HISTORY ICON
 * ========================================================= */

function getHistoryIcon(
    result
) {

    if (
        result === "tài"
    ) {

        return "🔴";
    }

    if (
        result === "xỉu"
    ) {

        return "🔵";
    }

    if (
        result === "bộ ba"
    ) {

        return "💥";
    }

    return "⚪";
}

/* =========================================================
 * ADD HISTORY
 * ========================================================= */

function addHistory(
    round,
    dice,
    result
) {

    txHistory.unshift({

        roundID:
            round.id,

        dice:
            dice,

        total:
            result.total,

        result:
            result.triple
                ? "bộ ba"
                : result.taiXiu,

        createdAt:
            Date.now()
    });

    if (
        txHistory.length >
        MAX_HISTORY
    ) {

        txHistory =
            txHistory.slice(
                0,
                MAX_HISTORY
            );
    }

    saveHistory();
}

/* =========================================================
 * HISTORY TEXT
 * ========================================================= */

function getHistoryText() {

    const history =
        Array.isArray(
            txHistory
        )
            ? txHistory
                .slice(
                    0,
                    MAX_HISTORY
                )
                .reverse()
            : [];

    if (
        history.length === 0
    ) {

        return (
            "📜 Cầu: Chưa có kết quả"
        );
    }

    const icons =
        history.map(
            item =>
                getHistoryIcon(
                    item.result
                )
        );

    return (
        "📜 Cầu: " +
        icons.join(" ")
    );
}

/* =========================================================
 * DICE
 * ========================================================= */

const DICE_ICONS = {

    1: "「⚀」",

    2: "「⚁」",

    3: "「⚂」",

    4: "「⚃」",

    5: "「⚄」",

    6: "「⚅」"
};

function rollDice() {

    return [

        Math.floor(
            Math.random() * 6
        ) + 1,

        Math.floor(
            Math.random() * 6
        ) + 1,

        Math.floor(
            Math.random() * 6
        ) + 1

    ];
}

function diceText(
    dice
) {

    return dice
        .map(
            number =>
                DICE_ICONS[number]
        )
        .join(" ");
}

/* =========================================================
 * RESULT
 * ========================================================= */

function getResult(
    dice
) {

    const total =
        dice[0] +
        dice[1] +
        dice[2];

    const triple =
        dice[0] === dice[1] &&
        dice[1] === dice[2];

    if (
        triple
    ) {

        return {

            total:
                total,

            type:
                "bộ ba",

            taiXiu:
                null,

            triple:
                true
        };
    }

    const taiXiu =
        total >= 11
            ? "tài"
            : "xỉu";

    return {

        total:
            total,

        type:
            taiXiu,

        taiXiu:
            taiXiu,

        triple:
            false
    };
}

/* =========================================================
 * REPLY SYSTEM
 * ========================================================= */

function removeReply(
    messageID
) {

    if (
        !global.client ||
        !Array.isArray(
            global.client.handleReply
        )
    ) {

        return;
    }

    global.client.handleReply =
        global.client.handleReply.filter(
            item =>
                String(
                    item.messageID
                ) !==
                String(
                    messageID
                )
        );
}

function registerReply(
    messageID,
    threadID
) {

    if (
        !Array.isArray(
            global.client.handleReply
        )
    ) {

        global.client.handleReply =
            [];
    }

    removeReply(
        messageID
    );

    global.client.handleReply.push({

        name:
            "tx",

        type:
            "tx",

        messageID:
            String(
                messageID
            ),

        author:
            null,

        threadID:
            String(
                threadID
            )
    });
}

/* =========================================================
 * CREATE ROUND
 * ========================================================= */

async function createRound(
    api,
    threadID
) {

    threadID =
        String(threadID);

    /* =====================================================
     * ĐANG CÓ PHIÊN
     * ===================================================== */

    if (
        currentRound
    ) {

        const remain =
            Math.max(
                0,
                Math.ceil(
                    (
                        currentRound.endTime -
                        Date.now()
                    ) / 1000
                )
            );

        return api.sendMessage(
`🎲 PHIÊN #${currentRound.id}
⏱️ Còn ${remain} giây
💎 Hũ: ${money(jackpot)}$
${getHistoryText()}

🎯 Reply tin nhắn phiên:
🔴 Tài 1000
🔵 Xỉu 1000
💰 Tài all / Xỉu all
💥 Bộ ba = nổ hũ

⚠️ Chỉ mang tính giải trí.`,
            threadID
        );
    }

    /* =====================================================
     * TẠO PHIÊN
     * ===================================================== */

    roundID++;

    const now =
        Date.now();

    currentRound = {

        id:
            roundID,

        threadID:
            threadID,

        startTime:
            now,

        endTime:
            now +
            ROUND_TIME,

        bets:
            [],

        users:
            new Set(),

        messageID:
            null,

        finished:
            false
    };

    const preview =
`🎲 PHIÊN #${currentRound.id}
⏱️ Thời gian: 45 giây
💎 Hũ: ${money(jackpot)}$

${getHistoryText()}

🎯 Reply tin nhắn này:
🔴 Tài 1000
🔵 Xỉu 1000
💰 Tài all / Xỉu all
💥 Bộ ba = nổ hũ

⚠️ Chỉ mang tính giải trí.`;

    try {

        /* =================================================
         * GỬI PHIÊN - CHỈ TEXT
         * ================================================= */

        const info =
            await api.sendMessage(
                preview,
                threadID
            );

        if (
            !info ||
            !info.messageID
        ) {

            currentRound =
                null;

            return;
        }

        currentRound.messageID =
            String(
                info.messageID
            );

        registerReply(
            info.messageID,
            threadID
        );

        if (
            roundTimer
        ) {

            clearTimeout(
                roundTimer
            );
        }

        roundTimer =
            setTimeout(
                async () => {

                    roundTimer =
                        null;

                    try {

                        await finishRound(
                            api
                        );

                    } catch (
                        error
                    ) {

                        console.error(
                            "[TX TIMER ERROR]",
                            error
                        );

                        currentRound =
                            null;

                        finishingRound =
                            false;
                    }

                },
                ROUND_TIME
            );

        return info;

    } catch (error) {

        console.error(
            "[TX CREATE ERROR]",
            error
        );

        if (
            roundTimer
        ) {

            clearTimeout(
                roundTimer
            );

            roundTimer =
                null;
        }

        currentRound =
            null;

        return api.sendMessage(
            "❌ Không thể tạo phiên tài xỉu.",
            threadID
        );
    }
}

/* =========================================================
 * FINISH ROUND
 * ========================================================= */

async function finishRound(
    api
) {

    if (
        !currentRound ||
        currentRound.finished ||
        finishingRound
    ) {

        return;
    }

    finishingRound =
        true;

    const round =
        currentRound;

    round.finished =
        true;

    if (
        roundTimer
    ) {

        clearTimeout(
            roundTimer
        );

        roundTimer =
            null;
    }

    removeReply(
        round.messageID
    );

    currentRound =
        null;

    try {

        loadPetDB();

        const dice =
            rollDice();

        const result =
            getResult(
                dice
            );

        addHistory(
            round,
            dice,
            result
        );

        /* =================================================
         * KHÔNG CÓ NGƯỜI CƯỢC
         * ================================================= */

        if (
            round.bets.length === 0
        ) {

            await api.sendMessage(
`🎲 KẾT QUẢ #${round.id}

${diceText(dice)}

📊 Tổng: ${result.total} — ${
                result.triple
                    ? "💥 BỘ BA"
                    : result.taiXiu === "tài"
                        ? "🔴 TÀI"
                        : "🔵 XỈU"
            }

${getHistoryText()}

💎 Hũ: ${money(jackpot)}$

❌ Không có người cược.`,
                round.threadID
            );

            return;
        }

        /* =================================================
         * BỘ BA - NỔ HŨ
         * ================================================= */

        if (
            result.triple
        ) {

            const jackpotBefore =
                Math.floor(
                    jackpot
                );

            const totalBet =
                round.bets.reduce(
                    (
                        sum,
                        bet
                    ) =>
                        sum +
                        bet.bet,
                    0
                );

            const payouts =
                [];

            for (
                const bet
                of round.bets
            ) {

                let share =
                    0;

                if (
                    totalBet > 0
                ) {

                    share =
                        Math.floor(
                            jackpotBefore *
                            (
                                bet.bet /
                                totalBet
                            )
                        );
                }

                if (
                    share > 0
                ) {

                    await increasePetMoney(
                        bet.userID,
                        share
                    );
                }

                payouts.push({

                    name:
                        bet.name,

                    bet:
                        bet.bet,

                    share:
                        share
                });
            }

            /*
             * Nổ hũ xong reset về mức tối thiểu
             */

            jackpot =
                DEFAULT_JACKPOT;

            saveJackpot();

            let text =
`💥 BỘ BA NỔ HŨ!

🎲 #${round.id}
${diceText(dice)}

📊 Tổng: ${result.total}

🏆 CHIA HŨ`;

            for (
                const player
                of payouts
            ) {

                text +=
`\n👤 ${player.name}: +${money(player.share)}$`;
            }

            text +=
`\n\n${getHistoryText()}`;

            text +=
`\n💎 Hũ mới: ${money(jackpot)}$`;

            await api.sendMessage(
                text,
                round.threadID
            );

            return;
        }

        /* =================================================
         * THẮNG / THUA
         * ================================================= */

        const winners =
            [];

        const losers =
            [];

        for (
            const bet
            of round.bets
        ) {

            const win =
                bet.choice ===
                result.taiXiu;

            if (
                !win
            ) {

                losers.push(
                    bet
                );

                continue;
            }

            /*
             * Cược 1.000
             * Gross = 2.000
             * 10% tiền cược = 100 vào hũ
             * Người chơi nhận 1.900
             */

            const gross =
                bet.bet * 2;

            const jackpotAdd =
                Math.floor(
                    bet.bet *
                    JACKPOT_PERCENT
                );

            const payout =
                gross -
                jackpotAdd;

            if (
                payout > 0
            ) {

                await increasePetMoney(
                    bet.userID,
                    payout
                );
            }

            jackpot +=
                jackpotAdd;

            winners.push({

                name:
                    bet.name,

                bet:
                    bet.bet,

                payout:
                    payout
            });
        }

        saveJackpot();

        /* =================================================
         * KẾT QUẢ
         * ================================================= */

        let message =
`🎲 KẾT QUẢ #${round.id}

${diceText(dice)}

📊 Tổng: ${result.total} — ${
            result.taiXiu === "tài"
                ? "🔴 TÀI"
                : "🔵 XỈU"
        }

${getHistoryText()}

💎 Hũ: ${money(jackpot)}$`;

        /* =================================================
         * WINNERS
         * ================================================= */

        if (
            winners.length > 0
        ) {

            message +=
`\n\n🏆 THẮNG`;

            for (
                const winner
                of winners
            ) {

                message +=
`\n👤 ${winner.name}: +${money(winner.payout)}$`;
            }
        }

        /* =================================================
         * LOSERS
         * ================================================= */

        if (
            losers.length > 0
        ) {

            message +=
`\n\n❌ THUA`;

            for (
                const loser
                of losers
            ) {

                message +=
`\n👤 ${loser.name}: -${money(loser.bet)}$`;
            }
        }

        await api.sendMessage(
            message,
            round.threadID
        );

    } catch (error) {

        console.error(
            "[TX FINISH ERROR]",
            error
        );

        try {

            await api.sendMessage(
                "❌ Có lỗi khi hoàn tất phiên.",
                round.threadID
            );

        } catch (e) {}
    }

    finally {

        finishingRound =
            false;

        if (
            roundTimer
        ) {

            clearTimeout(
                roundTimer
            );

            roundTimer =
                null;
        }

        if (
            currentRound &&
            currentRound.id ===
                round.id
        ) {

            currentRound =
                null;
        }
    }
}

/* =========================================================
 * LOAD DATA
 * ========================================================= */

loadPetDB();

loadJackpot();

loadHistory();

/* =========================================================
 * COMMAND .TX
 * ========================================================= */

module.exports.run =
async function ({
    api,
    event
}) {

    try {

        if (
            !event ||
            !event.threadID
        ) {

            return;
        }

        loadPetDB();

        return await createRound(
            api,
            String(
                event.threadID
            )
        );

    } catch (error) {

        console.error(
            "[TX RUN ERROR]",
            error
        );

        return api.sendMessage(
            "❌ Không thể tạo phiên tài xỉu.",
            event.threadID,
            event.messageID
        );
    }
};

/* =========================================================
 * HANDLE REPLY
 * ========================================================= */

module.exports.handleReply =
async function ({
    api,
    event,
    Users
}) {

    try {

        if (
            !currentRound
        ) {

            return;
        }

        if (
            !event.messageReply
        ) {

            return;
        }

        /* =================================================
         * CHECK MESSAGE REPLY
         * ================================================= */

        if (
            String(
                event.messageReply.messageID
            ) !==
            String(
                currentRound.messageID
            )
        ) {

            return;
        }

        /* =================================================
         * CHECK THREAD
         * ================================================= */

        if (
            String(
                event.threadID
            ) !==
            String(
                currentRound.threadID
            )
        ) {

            return;
        }

        /* =================================================
         * CHECK TIME
         * ================================================= */

        if (
            Date.now() >=
            currentRound.endTime
        ) {

            return api.sendMessage(
                "⏰ Phiên đã hết 45 giây.",
                event.threadID,
                event.messageID
            );
        }

        /* =================================================
         * TEXT
         * ================================================= */

        const text =
            String(
                event.body || ""
            )
                .trim()
                .toLowerCase();

        /* =================================================
         * FORMAT
         * ================================================= */

        const match =
            text.match(
                /^(tài|tai|xỉu|xiu)\s+([0-9]+|all)$/i
            );

        if (
            !match
        ) {

            return api.sendMessage(
`❌ Cú pháp:

🔴 Tài 1000
🔵 Xỉu 1000

💰 Tài all
💰 Xỉu all`,
                event.threadID,
                event.messageID
            );
        }

        /* =================================================
         * CHOICE
         * ================================================= */

        let choice =
            match[1];

        if (
            choice === "tai"
        ) {

            choice =
                "tài";
        }

        if (
            choice === "xiu"
        ) {

            choice =
                "xỉu";
        }

        /* =================================================
         * USER ID
         * ================================================= */

        const senderID =
            String(
                event.senderID
            );

        /* =================================================
         * MỖI NGƯỜI CHỈ CƯỢC 1 LẦN
         * ================================================= */

        if (
            currentRound.users.has(
                senderID
            )
        ) {

            return api.sendMessage(
                "❌ Bạn đã cược trong phiên này.",
                event.threadID,
                event.messageID
            );
        }

        loadPetDB();

        /* =================================================
         * BALANCE
         * ================================================= */

        const balance =
            getPetMoney(
                senderID
            );

        let bet;

        if (
            match[2] === "all"
        ) {

            bet =
                balance;

        } else {

            bet =
                Number(
                    match[2]
                );
        }

        /* =================================================
         * VALIDATE BET
         * ================================================= */

        if (
            !Number.isSafeInteger(
                bet
            ) ||
            bet <= 0
        ) {

            return api.sendMessage(
                "❌ Số tiền cược không hợp lệ.",
                event.threadID,
                event.messageID
            );
        }

        if (
            bet > balance
        ) {

            return api.sendMessage(
`❌ Không đủ tiền Pet.

💰 Có: ${money(balance)}$
💵 Cược: ${money(bet)}$`,
                event.threadID,
                event.messageID
            );
        }

        /* =================================================
         * TRỪ TIỀN
         * ================================================= */

        await decreasePetMoney(
            senderID,
            bet
        );

        /* =================================================
         * GET NAME
         * ================================================= */

        let name =
            "Người chơi";

        try {

            if (
                Users &&
                typeof Users.getNameUser ===
                    "function"
            ) {

                name =
                    await Users.getNameUser(
                        senderID
                    ) ||
                    name;
            }

        } catch (e) {}

        /* =================================================
         * LƯU CƯỢC
         * ================================================= */

        currentRound.users.add(
            senderID
        );

        currentRound.bets.push({

            userID:
                senderID,

            name:
                name,

            choice:
                choice,

            bet:
                bet
        });

        const newBalance =
            getPetMoney(
                senderID
            );

        /* =================================================
         * THÔNG BÁO CƯỢC - CHỈ TEXT
         * ================================================= */

        const betMessage =
`🎰 ĐÃ ĐẶT CƯỢC!

👤 ${name}

🎯 ${
            choice === "tài"
                ? "🔴 Tài"
                : "🔵 Xỉu"
        }

💵 ${money(bet)}$

💰 Còn lại:
${money(newBalance)}$

⏱️ Chờ kết quả...`;

        return api.sendMessage(
            betMessage,
            event.threadID,
            event.messageID
        );

    } catch (error) {

        console.error(
            "[TX HANDLE REPLY ERROR]",
            error
        );

        return api.sendMessage(
            "❌ Không thể xử lý tiền Pet.",
            event.threadID,
            event.messageID
        );
    }
};
