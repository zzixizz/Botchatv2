"use strict";

/**
 * XOCDIA.JS
 * Version: 15.0.0
 *
 * Xóc đĩa:
 * - Phiên 30 giây
 * - 5 giây cuối gửi đếm ngược riêng
 * - Không giới hạn tiền cược
 * - Jackpot theo từng nhóm
 * - 5% tiền thắng -> Jackpot
 * - Jackpot càng lớn -> tỷ lệ nổ càng cao
 * - xocdia help
 *
 * MONEY:
 * - Dùng money của hệ thống PET
 * - Lưu tại ../data/pets.json
 */

const fs = require("fs-extra");
const path = require("path");

const games = new Map();
const jackpots = new Map();

/* =========================
   PET MONEY
========================= */

const DATA_DIR = path.join(__dirname, "../data");
const PET_FILE = path.join(DATA_DIR, "pets.json");

fs.ensureDirSync(DATA_DIR);

let db = {};

try {
    db = fs.existsSync(PET_FILE)
        ? fs.readJsonSync(PET_FILE)
        : {};
} catch (e) {
    console.error(
        "[XOCDIA] PET LOAD ERROR:",
        e
    );

    db = {};
}

function savePetData() {
    try {
        fs.writeJsonSync(
            PET_FILE,
            db,
            {
                spaces: 2
            }
        );
    } catch (e) {
        console.error(
            "[XOCDIA] PET SAVE ERROR:",
            e
        );

        throw e;
    }
}

function getPetUser(userID) {
    userID = String(userID);

    if (!db[userID]) {
        db[userID] = {
            money: 0
        };
    }

    db[userID].money =
        Number(db[userID].money) || 0;

    return db[userID];
}

async function getBalance(userID) {
    const user =
        getPetUser(userID);

    return Number(
        user.money
    ) || 0;
}

async function decreaseMoney(
    userID,
    amount
) {
    amount =
        Number(amount) || 0;

    if (amount <= 0) {
        return;
    }

    const user =
        getPetUser(userID);

    if (
        user.money <
        amount
    ) {
        throw new Error(
            "Không đủ tiền"
        );
    }

    user.money -= amount;

    savePetData();
}

async function increaseMoney(
    userID,
    amount
) {
    amount =
        Number(amount) || 0;

    if (amount <= 0) {
        return;
    }

    const user =
        getPetUser(userID);

    user.money += amount;

    savePetData();
}

/* =========================
   CONFIG
========================= */

module.exports.config = {
    name: "xocdia",
    version: "15.0.0",
    hasPermssion: 0,
    credits: "ChatGPT",
    description: "Xóc đĩa 30 giây + Jackpot",
    commandCategory: "GAME",
    usages: "xocdia | xocdia help",
    cooldowns: 5
};

/* =========================
   CẤU HÌNH
========================= */

const MIN_BET = 50;
const GAME_TIME = 30 * 1000;

// 5% tiền thắng được cộng vào hũ
const JACKPOT_PERCENT = 0.05;

// Hũ càng lớn càng dễ nổ
const JACKPOT_LEVELS = [
    {
        money: 0,
        rate: 1
    },
    {
        money: 100000,
        rate: 2
    },
    {
        money: 500000,
        rate: 4
    },
    {
        money: 1000000,
        rate: 7
    },
    {
        money: 5000000,
        rate: 12
    },
    {
        money: 10000000,
        rate: 18
    },
    {
        money: 50000000,
        rate: 30
    },
    {
        money: 100000000,
        rate: 45
    },
    {
        money: 500000000,
        rate: 60
    }
];

/* =========================
   CỬA CƯỢC
========================= */

const BETS = {
    chan: {
        name: "Chẵn",
        rate: 2
    },

    le: {
        name: "Lẻ",
        rate: 2
    },

    "3do": {
        name: "3 đỏ",
        rate: 4
    },

    "3trang": {
        name: "3 trắng",
        rate: 4
    },

    tu_do: {
        name: "Tứ đỏ",
        rate: 16
    },

    tu_trang: {
        name: "Tứ trắng",
        rate: 16
    }
};

/* =========================
   MONEY
========================= */

function formatMoney(value) {
    return Number(
        value || 0
    ).toLocaleString("en-US");
}

/* =========================
   JACKPOT
========================= */

function getJackpot(threadID) {
    return Number(
        jackpots.get(
            String(threadID)
        ) || 0
    );
}

function setJackpot(
    threadID,
    amount
) {
    jackpots.set(
        String(threadID),
        Math.max(
            0,
            Number(amount) || 0
        )
    );
}

function addJackpot(
    threadID,
    amount
) {
    const current =
        getJackpot(threadID);

    setJackpot(
        threadID,
        current +
        Number(amount || 0)
    );
}

function getJackpotRate(
    jackpot
) {
    let rate = 1;

    for (
        const level
        of JACKPOT_LEVELS
    ) {
        if (
            jackpot >=
            level.money
        ) {
            rate =
                level.rate;
        }
    }

    return rate;
}

function isJackpotHit(
    jackpot
) {
    const rate =
        getJackpotRate(
            jackpot
        );

    return (
        Math.random() * 100 <
        rate
    );
}

/* =========================
   NORMALIZE
========================= */

function normalize(text) {
    return String(
        text || ""
    )
        .normalize("NFD")
        .replace(
            /[\u0300-\u036f]/g,
            ""
        )
        .replace(
            /đ/g,
            "d"
        )
        .toLowerCase()
        .replace(
            /\s+/g,
            " "
        )
        .trim();
}

function getChoice(text) {
    const x =
        normalize(text);

    const aliases = {
        chan: "chan",
        le: "le",

        "3 do": "3do",
        "3do": "3do",

        "3 trang": "3trang",
        "3trang": "3trang",

        "tu do": "tu_do",
        "tu tu do": "tu_do",

        "tu trang": "tu_trang",
        "tu tu trang": "tu_trang"
    };

    return (
        aliases[x] ||
        null
    );
}

/* =========================
   PARSE CƯỢC
========================= */

function parseBets(body) {
    if (!body) {
        return [];
    }

    const text =
        String(body)
            .replace(
                /[,;]+/g,
                " "
            )
            .replace(
                /\r?\n/g,
                " "
            )
            .replace(
                /\s+/g,
                " "
            )
            .trim();

    const pattern =
        /(chẵn|chan|lẻ|le|3\s*đỏ|3\s*do|3do|3\s*trắng|3\s*trang|3trang|tứ\s*tử\s*đỏ|tứ\s*đỏ|tu\s*tu\s*do|tu\s*do|tứ\s*tử\s*trắng|tứ\s*trắng|tu\s*tu\s*trang|tu\s*trang)\s*[:\-]?\s*([0-9][0-9.,]*)/gi;

    const result = [];

    let match;

    while (
        (match =
            pattern.exec(text)) !== null
    ) {
        const type =
            getChoice(
                match[1]
            );

        const amount =
            Number(
                String(
                    match[2]
                ).replace(
                    /[.,]/g,
                    ""
                )
            );

        if (
            !type ||
            !BETS[type]
        ) {
            continue;
        }

        if (
            !Number.isSafeInteger(
                amount
            )
        ) {
            continue;
        }

        result.push({
            type,
            name:
                BETS[type].name,
            rate:
                BETS[type].rate,
            amount
        });
    }

    return result;
}

/* =========================
   ROLL
========================= */

function rollDice() {
    const discs = [];

    for (
        let i = 0;
        i < 4;
        i++
    ) {
        discs.push(
            Math.random() < 0.5
                ? "🔴"
                : "⚪"
        );
    }

    const red =
        discs.filter(
            x =>
                x === "🔴"
        ).length;

    const white =
        4 - red;

    let resultType;
    let resultName;

    if (
        red === 4
    ) {
        resultType =
            "tu_do";

        resultName =
            "Tứ đỏ";
    } else if (
        white === 4
    ) {
        resultType =
            "tu_trang";

        resultName =
            "Tứ trắng";
    } else if (
        red === 3
    ) {
        resultType =
            "3do";

        resultName =
            "3 đỏ";
    } else if (
        white === 3
    ) {
        resultType =
            "3trang";

        resultName =
            "3 trắng";
    } else {
        resultType =
            "chan";

        resultName =
            "Chẵn";
    }

    return {
        discs,
        red,
        white,
        resultType,
        resultName
    };
}

/* =========================
   KIỂM TRA THẮNG
========================= */

function isWin(
    type,
    resultType
) {
    if (
        type === "chan"
    ) {
        return (
            resultType ===
                "chan" ||
            resultType ===
                "tu_do" ||
            resultType ===
                "tu_trang"
        );
    }

    if (
        type === "le"
    ) {
        return (
            resultType ===
                "3do" ||
            resultType ===
                "3trang"
        );
    }

    return (
        type ===
        resultType
    );
}

/* =========================
   USER NAME
========================= */

async function getUserName(
    Users,
    userID
) {
    try {
        if (
            Users &&
            typeof Users.getData ===
                "function"
        ) {
            const data =
                await Users.getData(
                    userID
                );

            if (
                data &&
                data.name
            ) {
                return data.name;
            }
        }
    } catch (e) {}

    return `User ${userID}`;
}

/* =========================
   XÓA REPLY
========================= */

function removeReplyHandler(
    messageID
) {
    try {
        if (
            !global.client ||
            !Array.isArray(
                global.client
                    .handleReply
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
    } catch (e) {
        console.error(
            "[XOCDIA] removeReplyHandler:",
            e
        );
    }
}

/* =========================
   HOÀN TIỀN
========================= */

async function refundAll(
    game
) {
    if (
        !game ||
        game.refunded
    ) {
        return;
    }

    game.refunded = true;

    const refundMap =
        new Map();

    for (
        const bet of game.bets
    ) {
        refundMap.set(
            bet.userID,
            (
                refundMap.get(
                    bet.userID
                ) || 0
            ) +
                bet.amount
        );
    }

    for (
        const [
            userID,
            amount
        ]
        of refundMap
    ) {
        try {
            await increaseMoney(
                userID,
                amount
            );
        } catch (
            error
        ) {
            console.error(
                "[XOCDIA] REFUND ERROR:",
                userID,
                amount,
                error
            );
        }
    }
}

/* =========================
   HELP
========================= */

function helpMessage() {
    return `🎲 HƯỚNG DẪN XÓC ĐĨA

⏱️ Mỗi phiên kéo dài 30 giây.

🎯 Cửa cược:

🔵 Chẵn 1:2
🟡 Lẻ 1:2
🔴 3 đỏ 1:4
⚪ 3 trắng 1:4
🔴 Tứ đỏ 1:16
⚪ Tứ trắng 1:16

💵 Cược tối thiểu: ${formatMoney(
        MIN_BET
    )}$

💰 Không giới hạn mức cược tối đa.

📝 Cách cược:

Reply vào tin nhắn bàn cược:

Chẵn 10000

Hoặc:

Chẵn 10000 Lẻ 5000

🎰 JACKPOT

💰 5% tiền thắng được đưa vào hũ.

🔥 Hũ càng lớn thì tỷ lệ nổ càng cao.

💥 Khi nổ hũ, tiền hũ được chia cho những người thắng trong phiên.

📌 Dùng:
xocdia help`;
}

/* =========================
   ĐẾM NGƯỢC
========================= */

function startCountdown(
    game,
    api,
    threadID
) {
    const countdownTimes = [
        5,
        4,
        3,
        2,
        1
    ];

    game.countdownTimer =
        setInterval(
            () => {
                if (
                    game.finished ||
                    Date.now() >=
                        game.endTime
                ) {
                    clearInterval(
                        game.countdownTimer
                    );

                    game.countdownTimer =
                        null;

                    return;
                }

                const remain =
                    Math.ceil(
                        (
                            game.endTime -
                            Date.now()
                        ) /
                            1000
                    );

                if (
                    countdownTimes.includes(
                        remain
                    ) &&
                    !game.countdownSent.has(
                        remain
                    )
                ) {
                    game.countdownSent.add(
                        remain
                    );

                    api.sendMessage(
                        `⏰ ${remain}`,
                        threadID
                    );
                }
            },
            200
        );
}

/* =========================
   HANDLE REPLY
========================= */

module.exports.handleReply =
async function ({
    api,
    event,
    Users
}) {
    try {
        if (
            !event.messageReply
        ) {
            return;
        }

        const threadID =
            String(
                event.threadID
            );

        const game =
            games.get(
                threadID
            );

        if (!game) {
            return;
        }

        if (
            String(
                event.messageReply
                    .messageID
            ) !==
            String(
                game.messageID
            )
        ) {
            return;
        }

        if (
            game.finished
        ) {
            return;
        }

        if (
            Date.now() >=
            game.endTime
        ) {
            return api.sendMessage(
                "⏰ Phiên xóc đĩa đã kết thúc, không thể đặt cược.",
                event.threadID,
                event.messageID
            );
        }

        const bets =
            parseBets(
                event.body
            );

        if (
            !bets.length
        ) {
            return api.sendMessage(
                helpMessage(),
                event.threadID,
                event.messageID
            );
        }

        for (
            const bet of bets
        ) {
            if (
                bet.amount <
                MIN_BET
            ) {
                return api.sendMessage(
                    `❌ ${bet.name} tối thiểu ${formatMoney(
                        MIN_BET
                    )}$.`,
                    event.threadID,
                    event.messageID
                );
            }
        }

        const grouped =
            new Map();

        for (
            const bet of bets
        ) {
            if (
                !grouped.has(
                    bet.type
                )
            ) {
                grouped.set(
                    bet.type,
                    {
                        ...bet,
                        amount: 0
                    }
                );
            }

            grouped.get(
                bet.type
            ).amount +=
                bet.amount;
        }

        const finalBets =
            Array.from(
                grouped.values()
            );

        const totalBet =
            finalBets.reduce(
                (
                    sum,
                    bet
                ) =>
                    sum +
                    bet.amount,
                0
            );

        const userID =
            String(
                event.senderID
            );

        const balance =
            await getBalance(
                userID
            );

        if (
            balance <
            totalBet
        ) {
            return api.sendMessage(
                `❌ Không đủ tiền.

💰 Số dư: ${formatMoney(
                    balance
                )}$

💸 Tổng cược: ${formatMoney(
                    totalBet
                )}$`,
                event.threadID,
                event.messageID
            );
        }

        await decreaseMoney(
            userID,
            totalBet
        );

        const playerName =
            await getUserName(
                Users,
                userID
            );

        for (
            const bet of finalBets
        ) {
            game.bets.push({
                userID,
                name: playerName,
                type: bet.type,
                betName:
                    bet.name,
                amount:
                    bet.amount,
                rate:
                    bet.rate
            });
        }

        const newBalance =
            await getBalance(
                userID
            );

        const remain =
            Math.max(
                0,
                Math.ceil(
                    (
                        game.endTime -
                        Date.now()
                    ) /
                        1000
                )
            );

        const lines =
            finalBets.map(
                bet =>
                    `→ ${bet.name}: ${formatMoney(
                        bet.amount
                    )}$`
            );

        return api.sendMessage(
            `✅ ĐẶT CƯỢC THÀNH CÔNG!

${lines.join("\n")}

💸 Tổng cược: ${formatMoney(
                totalBet
            )}$

💰 Số dư: ${formatMoney(
                newBalance
            )}$

⏳ Còn ${remain} giây`,
            event.threadID,
            event.messageID
        );

    } catch (
        error
    ) {
        console.error(
            "[XOCDIA] handleReply ERROR:",
            error
        );

        return api.sendMessage(
            "❌ Không thể xử lý tiền cược. Vui lòng thử lại.",
            event.threadID,
            event.messageID
        );
    }
};

/* =========================
   FINISH GAME
========================= */

async function finishGame(
    game,
    api,
    threadID
) {
    if (
        !game ||
        game.finished
    ) {
        return;
    }

    game.finished = true;

    if (
        game.countdownTimer
    ) {
        clearInterval(
            game.countdownTimer
        );
    }

    removeReplyHandler(
        game.messageID
    );

    try {
        const result =
            rollDice();

        const oldJackpot =
            getJackpot(
                threadID
            );

        const jackpotRate =
            getJackpotRate(
                oldJackpot
            );

        let message =
`🎲 KẾT QUẢ XÓC ĐĨA

${result.discs.join(" ")}

🔴 Đỏ: ${result.red}
⚪ Trắng: ${result.white}

🏆 KẾT QUẢ: ${result.resultName}

💰 Hũ trước phiên: ${formatMoney(
            oldJackpot
        )}$`;

        if (
            !game.bets.length
        ) {
            message +=
                "\n\n❌ Không có người đặt cược.";

            games.delete(
                threadID
            );

            return api.sendMessage(
                message,
                threadID
            );
        }

        const players =
            new Map();

        for (
            const bet of game.bets
        ) {
            if (
                !players.has(
                    bet.userID
                )
            ) {
                players.set(
                    bet.userID,
                    {
                        name:
                            bet.name,
                        bets: []
                    }
                );
            }

            players
                .get(
                    bet.userID
                )
                .bets.push(
                    bet
                );
        }

        /*
         * TÍNH THƯỞNG
         */

        let totalWinningMoney = 0;

        const playerResults =
            new Map();

        for (
            const [
                userID,
                player
            ] of players
        ) {
            let totalBet = 0;
            let totalPayout = 0;

            const detail = [];

            for (
                const bet
                of player.bets
            ) {
                totalBet +=
                    bet.amount;

                const win =
                    isWin(
                        bet.type,
                        result.resultType
                    );

                if (win) {
                    const payout =
                        bet.amount *
                        bet.rate;

                    totalPayout +=
                        payout;

                    totalWinningMoney +=
                        payout;

                    detail.push(
                        `✅ ${bet.betName}: +${formatMoney(
                            payout
                        )}$`
                    );
                } else {
                    detail.push(
                        `❌ ${bet.betName}: -${formatMoney(
                            bet.amount
                        )}$`
                    );
                }
            }

            playerResults.set(
                userID,
                {
                    name:
                        player.name,
                    totalBet,
                    totalPayout,
                    detail
                }
            );
        }

        /*
         * 5% TIỀN THẮNG VÀO HŨ
         */

        const jackpotAdd =
            Math.floor(
                totalWinningMoney *
                    JACKPOT_PERCENT
            );

        if (
            jackpotAdd > 0
        ) {
            addJackpot(
                threadID,
                jackpotAdd
            );
        }

        /*
         * KIỂM TRA NỔ HŨ
         */

        const shouldJackpot =
            oldJackpot > 0 &&
            isJackpotHit(
                oldJackpot
            );

        let jackpotReward = 0;

        if (
            shouldJackpot
        ) {
            jackpotReward =
                getJackpot(
                    threadID
                );

            setJackpot(
                threadID,
                0
            );
        }

        /*
         * CHIA HŨ
         */

        if (
            jackpotReward > 0
        ) {
            const winners =
                Array.from(
                    playerResults.entries()
                ).filter(
                    ([, player]) =>
                        player.totalPayout >
                        0
                );

            if (
                winners.length
            ) {
                let totalPayout =
                    winners.reduce(
                        (
                            sum,
                            [, player]
                        ) =>
                            sum +
                            player.totalPayout,
                        0
                    );

                for (
                    const [
                        userID,
                        player
                    ] of winners
                ) {
                    const share =
                        Math.floor(
                            jackpotReward *
                                (
                                    player.totalPayout /
                                    totalPayout
                                )
                        );

                    player.jackpot =
                        share;

                    player.totalPayout +=
                        share;
                }
            } else {
                /*
                 * Không có người thắng:
                 * giữ hũ lại.
                 */

                addJackpot(
                    threadID,
                    jackpotReward
                );

                jackpotReward = 0;
            }
        }

        /*
         * TRẢ TIỀN
         */

        for (
            const [
                userID,
                player
            ] of playerResults
        ) {
            if (
                player.totalPayout >
                0
            ) {
                await increaseMoney(
                    userID,
                    player.totalPayout
                );
            }
        }

        /*
         * HIỂN THỊ KẾT QUẢ
         */

        for (
            const [
                userID,
                player
            ] of playerResults
        ) {
            const balance =
                await getBalance(
                    userID
                );

            message +=
`\n\n👤 ${player.name}

${player.detail.join("\n")}

💸 Tổng cược: ${formatMoney(
                player.totalBet
            )}$

🎁 Tổng nhận: ${formatMoney(
                player.totalPayout
            )}$`;

            if (
                player.jackpot >
                0
            ) {
                message +=
`\n💥 Nhận từ hũ: +${formatMoney(
                    player.jackpot
                )}$`;
            }

            message +=
`\n💰 Số dư: ${formatMoney(
                balance
            )}$`;
        }

        /*
         * THÔNG BÁO NỔ HŨ
         */

        if (
            jackpotReward >
            0
        ) {
            message +=
`\n\n💥 JACKPOT NỔ!

💰 Tổng hũ: ${formatMoney(
                jackpotReward
            )}$

🔥 Tỷ lệ nổ lúc đó: ${jackpotRate}%

🎉 Hũ đã được chia cho những người thắng!`;
        }

        const currentJackpot =
            getJackpot(
                threadID
            );

        message +=
`\n\n💰 Hũ hiện tại: ${formatMoney(
            currentJackpot
        )}$

🔥 Tỷ lệ nổ hiện tại: ${getJackpotRate(
            currentJackpot
        )}%

⏰ Phiên xóc đĩa đã kết thúc.`;

        games.delete(
            threadID
        );

        return api.sendMessage(
            message,
            threadID
        );

    } catch (
        error
    ) {
        console.error(
            "[XOCDIA] finishGame ERROR:",
            error
        );

        try {
            await refundAll(
                game
            );
        } catch (
            refundError
        ) {
            console.error(
                "[XOCDIA] REFUND ERROR:",
                refundError
            );
        }

        games.delete(
            threadID
        );

        return api.sendMessage(
            `⚠️ Phiên xóc đĩa gặp lỗi hệ thống.

💰 Tiền cược đã được hoàn lại.`,
            threadID
        );
    }
}

/* =========================
   RUN
========================= */

module.exports.run =
async function ({
    api,
    event,
    Users
}) {
    const threadID =
        String(
            event.threadID
        );

    const args =
        event.body
            ? event.body
                .trim()
                .split(/\s+/)
            : [];

    /*
     * HELP
     */

    if (
        args[1] &&
        normalize(
            args[1]
        ) === "help"
    ) {
        return api.sendMessage(
            helpMessage(),
            event.threadID,
            event.messageID
        );
    }

    /*
     * ĐÃ CÓ PHIÊN
     */

    if (
        games.has(
            threadID
        )
    ) {
        const game =
            games.get(
                threadID
            );

        const remain =
            Math.max(
                0,
                Math.ceil(
                    (
                        game.endTime -
                        Date.now()
                    ) /
                        1000
                )
            );

        return api.sendMessage(
            `⚠️ Nhóm đang có phiên xóc đĩa.

⏳ Còn ${remain} giây.

👉 Reply bàn cược để đặt tiền.`,
            event.threadID,
            event.messageID
        );
    }

    /*
     * HŨ HIỆN TẠI
     */

    const jackpot =
        getJackpot(
            threadID
        );

    const jackpotRate =
        getJackpotRate(
            jackpot
        );

    /*
     * TẠO GAME
     */

    const game = {
        threadID,

        messageID: null,

        endTime:
            Date.now() +
            GAME_TIME,

        bets: [],

        finished: false,

        refunded: false,

        timer: null,

        countdownTimer:
            null,

        countdownSent:
            new Set()
    };

    games.set(
        threadID,
        game
    );

    /*
     * TIN MỞ PHIÊN
     */

    const message =
`🎲 XÓC ĐĨA | ⏱️ 30 GIÂY

🎯 CỬA CƯỢC

🔵 Chẵn 1:2
🟡 Lẻ 1:2
🔴 3 đỏ 1:4
⚪ 3 trắng 1:4
🔴 Tứ đỏ 1:16
⚪ Tứ trắng 1:16

💰 HŨ: ${formatMoney(
        jackpot
    )}$

💥 TỶ LỆ NỔ HŨ: ${jackpotRate}%

💵 Không giới hạn tiền cược
📌 Tối thiểu: ${formatMoney(
        MIN_BET
    )}$

👉 Reply tin nhắn này để đặt cược
⏳ Hết 30 giây sẽ tự động xóc`;

    api.sendMessage(
        message,
        event.threadID,
        (
            err,
            info
        ) => {
            if (err) {
                games.delete(
                    threadID
                );

                console.error(
                    "[XOCDIA] Send message ERROR:",
                    err
                );

                return;
            }

            if (
                !info ||
                !info.messageID
            ) {
                games.delete(
                    threadID
                );

                return;
            }

            game.messageID =
                info.messageID;

            if (
                !global.client
            ) {
                global.client = {};
            }

            if (
                !Array.isArray(
                    global.client
                        .handleReply
                )
            ) {
                global.client
                    .handleReply =
                    [];
            }

            global.client
                .handleReply
                .push({
                    name:
                        "xocdia",

                    messageID:
                        info.messageID,

                    threadID,

                    type:
                        "xocdia"
                });

            /*
             * BẮT ĐẦU ĐẾM NGƯỢC
             */

            startCountdown(
                game,
                api,
                threadID
            );

            /*
             * HẸN GIỜ KẾT THÚC
             */

            game.timer =
                setTimeout(
                    async () => {
                        if (
                            games.get(
                                threadID
                            ) ===
                            game
                        ) {
                            games.delete(
                                threadID
                            );
                        }

                        try {
                            await finishGame(
                                game,
                                api,
                                threadID
                            );
                        } catch (
                            error
                        ) {
                            console.error(
                                "[XOCDIA] TIMER ERROR:",
                                error
                            );

                            try {
                                await refundAll(
                                    game
                                );
                            } catch (
                                refundError
                            ) {
                                console.error(
                                    "[XOCDIA] FINAL REFUND ERROR:",
                                    refundError
                                );
                            }

                            removeReplyHandler(
                                game.messageID
                            );

                            await api.sendMessage(
                                `⚠️ Phiên xóc đĩa gặp lỗi hệ thống.

💰 Tiền cược đã được hoàn lại.`,
                                threadID
                            );
                        }
                    },
                    GAME_TIME
                );
        }
    );
};