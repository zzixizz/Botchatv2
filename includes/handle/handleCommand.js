"use strict";

module.exports = function ({
    api,
    models,
    Users,
    Threads,
    Currencies
}) {

    const fs = require("fs-extra");
    const path = require("path");
    const os = require("os");
    const axios = require("axios");
    const moment = require("moment-timezone");

    const logger =
        require("../../utils/log.js");

    /*
     * =========================================================
     * PREFIX
     * =========================================================
     */

    const PREFIX_ONLY = ".";

    /*
     * =========================================================
     * MP3
     * =========================================================
     */

    const INVALID_COMMAND_MP3 = [
        "https://files.catbox.moe/hz9x99.mp3",
        "https://files.catbox.moe/ooi8xq.mp3",
        "https://files.catbox.moe/vtgpax.mp3",
        "https://files.catbox.moe/h6h46u.mp3",
        "https://files.catbox.moe/9uymaw.mp3",
        "https://files.catbox.moe/xvkp0h.mp3",
        "https://files.catbox.moe/7hk2ce.mp3",
        "https://files.catbox.moe/jj0m5k.mp3",
        "https://files.catbox.moe/5ez11f.mp3",
        "https://files.catbox.moe/7343ly.mp3",
        "https://files.catbox.moe/h23o03.mp3",
        "https://files.catbox.moe/q5tey4.mp3",
        "https://files.catbox.moe/pr0zgq.mp3",
        "https://files.catbox.moe/towypd.mp3",
        "https://files.catbox.moe/m6gaib.mp3",
        "https://files.catbox.moe/dkwjuu.mp3",
        "https://files.catbox.moe/0vs89t.mp3",
        "https://files.catbox.moe/uzz64n.mp3",
        "https://files.catbox.moe/mqedw4.mp3",
        "https://files.catbox.moe/f38xkm.mp3",
        "https://files.catbox.moe/uoho6b.mp3",
        "https://files.catbox.moe/aae73p.mp3",
        "https://files.catbox.moe/twqv77.mp3",
        "https://files.catbox.moe/3kjvwz.mp3",
        "https://files.catbox.moe/ly7znr.mp3",
        "https://files.catbox.moe/ikvebh.mp3",
        "https://files.catbox.moe/8jr6hd.mp3",
        "https://files.catbox.moe/8kdkpr.mp3",
        "https://files.catbox.moe/vsusjh.mp3",
        "https://files.catbox.moe/ooacfd.mp3",
        "https://files.catbox.moe/bj963a.mp3",
        "https://files.catbox.moe/mzwbx2.mp3",
        "https://files.catbox.moe/lx9x4z.mp3",
        "https://files.catbox.moe/0ntmmf.mp3",
        "https://files.catbox.moe/9lk3es.mp3",
        "https://files.catbox.moe/81iyug.mp3",
        "https://files.catbox.moe/shyba4.mp3",
        "https://files.catbox.moe/j662d5.mp3",
        "https://files.catbox.moe/9jgl7g.mp3",
        "https://files.catbox.moe/3kkgof.mp3",
        "https://files.catbox.moe/ir7vte.mp3",
        "https://files.catbox.moe/3c9brz.mp3",
        "https://files.catbox.moe/el8yei.mp3",
        "https://files.catbox.moe/os3k2k.mp3",
        "https://files.catbox.moe/8x3wga.mp3",
        "https://files.catbox.moe/ntwhd2.mp3",
        "https://files.catbox.moe/6bivp7.mp3",
        "https://files.catbox.moe/6hnn9r.mp3",
        "https://files.catbox.moe/yx7tkj.mp3",
        "https://files.catbox.moe/pr11fw.mp3",
        "https://files.catbox.moe/d4s95s.mp3",
        "https://files.catbox.moe/p2kvd0.mp3",
        "https://files.catbox.moe/b8f0cv.mp3",
        "https://files.catbox.moe/2en6c1.mp3",
        "https://files.catbox.moe/17ohpf.mp3",
        "https://files.catbox.moe/fwj2ry.mp3",
        "https://files.catbox.moe/3by24q.mp3",
        "https://files.catbox.moe/yjkw9o.mp3",
        "https://files.catbox.moe/msrkrm.mp3",
        "https://files.catbox.moe/rtnf5r.mp3",
        "https://files.catbox.moe/h78e0v.mp3",
        "https://files.catbox.moe/3ydkrz.mp3",
        "https://files.catbox.moe/bkjflg.mp3",
        "https://files.catbox.moe/7q7eo1.mp3",
        "https://files.catbox.moe/sil4kh.mp3",
        "https://files.catbox.moe/rr42hj.mp3",
        "https://files.catbox.moe/5q5ryn.mp3",
        "https://files.catbox.moe/isvs21.mp3",
        "https://files.catbox.moe/9sbk3u.mp3",
        "https://files.catbox.moe/7tsu8x.mp3",
        "https://files.catbox.moe/kryl4s.mp3",
        "https://files.catbox.moe/mnmad6.mp3",
        "https://files.catbox.moe/kpmw2q.mp3",
        "https://files.catbox.moe/z2t586.mp3",
        "https://files.catbox.moe/gui9hp.mp3",
        "https://files.catbox.moe/w72vxg.mp3",
        "https://files.catbox.moe/fyf90v.mp3",
        "https://files.catbox.moe/5guola.mp3",
        "https://files.catbox.moe/ljggb6.mp3",
        "https://files.catbox.moe/7tynie.mp3",
        "https://files.catbox.moe/dkqo9x.mp3",
        "https://files.catbox.moe/365cu5.mp3",
        "https://files.catbox.moe/e4psem.mp3",
        "https://files.catbox.moe/jx232h.mp3",
        "https://files.catbox.moe/fwheru.mp3",
        "https://files.catbox.moe/uzadxk.mp3",
        "https://files.catbox.moe/bgwqej.mp3",
        "https://files.catbox.moe/o9p3fe.mp3",
        "https://files.catbox.moe/7hyjwa.mp3",
        "https://files.catbox.moe/114d5u.mp3",
        "https://files.catbox.moe/mkh3kt.mp3",
        "https://files.catbox.moe/etd4fo.mp3",
        "https://files.catbox.moe/poxobm.mp3",
        "https://files.catbox.moe/tekrpa.mp3"
    ];

    const MP3_FILE =
        path.join(
            __dirname,
            "../../data/mp3.json"
        );

    /*
     * =========================================================
     * THƠ
     * =========================================================
     */

    const RANDOM_POEMS = [
        "Chiều nay gió nhẹ bên thềm, lòng ai chợt nhớ một miền xa xôi.",
        "Mây trôi ngang cửa cuối trời, người đi để lại một đời nhớ thương.",
        "Đêm về trăng sáng bên song, ai ngồi gom nhớ vào trong tiếng cười.",
        "Gió đưa chiếc lá ngang trời, mang theo thương nhớ của người năm xưa.",
        "Hoa rơi chẳng biết vì đâu, lòng người cũng chẳng biết sầu vì ai.",
        "Nắng lên hong ấm hiên nhà, bình yên đôi lúc chỉ là thế thôi.",
        "Mưa rơi từng giọt ngoài hiên, nghe trong ký ức một miền tuổi thơ.",
        "Sóng xô bờ cát mênh mang, lòng ta cũng có một ngàn nhớ thương.",
        "Ngày mai nắng sẽ lại vàng, hôm nay cứ sống nhẹ nhàng mà vui.",
        "Lá vàng rơi xuống sân nhà, thời gian lặng lẽ đi qua tháng ngày.",
        "Trăng nghiêng bên mái hiên nhà, lòng người nghiêng ngả vì vài nhớ thương.",
        "Một ngày bình dị trôi qua, mong cho cuộc sống chan hòa niềm vui.",
        "Đời người như một dòng sông, lúc trong lúc đục nhưng lòng vẫn an.",
        "Mây bay chẳng hỏi đường về, người đi chẳng biết ngày về nơi đâu.",
        "Hương hoa thoảng nhẹ đầu hè, đánh thức ký ức ngày xưa trong lòng.",
        "Hoàng hôn phủ kín chân trời, một ngày khép lại, nụ cười vẫn đây.",
        "Gió lay cành trúc bên thềm, nghe như ai gọi tên mình giữa đêm.",
        "Mưa qua phố nhỏ chiều nay, để lại con phố những ngày nhớ mong.",
        "Nếu đời có lúc chông chênh, hãy tìm một góc bình yên cho mình.",
        "Đêm nay sao sáng trên trời, mong người hạnh phúc, mong đời bình an.",
        "Xuân về hoa nở trước sân, lòng người cũng thấy mùa xuân trong lòng.",
        "Thu sang lá rụng đầy đường, người đi để lại vấn vương một thời.",
        "Bình minh thức giấc bên thềm, mang theo hy vọng dịu êm mỗi ngày.",
        "Biển xanh vẫn hát ngoài khơi, lòng ta vẫn giữ một đời niềm tin.",
        "Chậm thôi giữa những bộn bề, đôi khi hạnh phúc chỉ là bình yên.",
        "Đời vui khi biết mỉm cười, khó khăn rồi cũng sẽ vơi tháng ngày.",
        "Có những ngày chẳng cần gì, chỉ cần một chút bình yên bên mình.",
        "Gió chiều khẽ chạm hàng cây, nhắc ta hãy sống từng ngày thật vui.",
        "Đường đời dù có xa xôi, cứ đi rồi sẽ đến nơi mình cần.",
        "Ngày mới mở cửa bình minh, chúc cho mọi chuyện hành trình hanh thông."
    ];

    const BOT_START_TIME =
        Date.now();

    /*
     * =========================================================
     * MP3
     * =========================================================
     */

    function getMP3List() {

        let extraMP3 = [];

        try {

            if (fs.existsSync(MP3_FILE)) {

                const raw =
                    fs.readFileSync(
                        MP3_FILE,
                        "utf8"
                    );

                if (raw && raw.trim()) {

                    const data =
                        JSON.parse(raw);

                    if (Array.isArray(data)) {
                        extraMP3 = data;
                    }
                }
            }

        } catch (error) {

            console.error(
                "[MP3 JSON ERROR]",
                error
            );
        }

        const allMP3 = [
            ...INVALID_COMMAND_MP3,
            ...extraMP3
        ];

        const validMP3 =
            allMP3.filter(
                url =>
                    typeof url === "string" &&
                    /^https?:\/\/.+\.mp3(?:\?.*)?$/i.test(
                        url.trim()
                    )
            );

        return [
            ...new Set(
                validMP3.map(
                    url => url.trim()
                )
            )
        ];
    }

    function getRandomMP3() {

        const mp3List =
            getMP3List();

        if (!mp3List.length) {
            return null;
        }

        const randomIndex =
            Math.floor(
                Math.random() *
                mp3List.length
            );

        return {
            number: randomIndex + 1,
            total: mp3List.length,
            url: mp3List[randomIndex]
        };
    }

    function formatUptime() {

        let seconds =
            Math.floor(
                (
                    Date.now() -
                    BOT_START_TIME
                ) / 1000
            );

        const days =
            Math.floor(
                seconds / 86400
            );

        seconds %= 86400;

        const hours =
            Math.floor(
                seconds / 3600
            );

        seconds %= 3600;

        const minutes =
            Math.floor(
                seconds / 60
            );

        seconds %= 60;

        const result = [];

        if (days > 0) {
            result.push(
                `${days} ngày`
            );
        }

        if (hours > 0) {
            result.push(
                `${hours} giờ`
            );
        }

        if (minutes > 0) {
            result.push(
                `${minutes} phút`
            );
        }

        result.push(
            `${seconds} giây`
        );

        return result.join(" ");
    }

    /*
     * =========================================================
     * USER NAME
     * =========================================================
     */

    async function getUserName(userID) {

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

                if (
                    name &&
                    typeof name === "string"
                ) {

                    return name;
                }
            }

        } catch {}

        try {

            const info =
                await api.getUserInfo(
                    String(userID)
                );

            const user =
                info &&
                info[String(userID)];

            if (
                user &&
                user.name
            ) {

                return user.name;
            }

        } catch {}

        return "bạn";
    }

    /*
     * =========================================================
     * DOWNLOAD MP3
     * =========================================================
     */

    async function downloadMP3(
        url,
        filePath
    ) {

        const response =
            await axios({
                method: "GET",
                url,
                responseType: "stream",
                timeout: 60000,
                maxContentLength:
                    100 * 1024 * 1024,
                maxBodyLength:
                    100 * 1024 * 1024,

                headers: {
                    "User-Agent":
                        "Mozilla/5.0",
                    "Accept":
                        "audio/mpeg,audio/*,*/*;q=0.8"
                }
            });

        await new Promise(
            (
                resolve,
                reject
            ) => {

                const writer =
                    fs.createWriteStream(
                        filePath
                    );

                response.data.pipe(writer);

                writer.on(
                    "finish",
                    resolve
                );

                writer.on(
                    "error",
                    reject
                );

                response.data.on(
                    "error",
                    reject
                );
            }
        );

        const stat =
            await fs.stat(
                filePath
            );

        if (
            !stat ||
            stat.size <= 0
        ) {

            throw new Error(
                "MP3 tải về bị rỗng"
            );
        }

        return filePath;
    }

    /*
     * =========================================================
     * SEND MP3
     * =========================================================
     */

    async function sendRandomMP3(
        event,
        selectedMP3
    ) {

        if (!selectedMP3) {
            return null;
        }

        const tempDir =
            path.join(
                os.tmpdir(),
                "invalid-command-mp3"
            );

        await fs.ensureDir(tempDir);

        const filePath =
            path.join(
                tempDir,
                `mp3_${Date.now()}_${Math.random()
                    .toString(36)
                    .slice(2)}.mp3`
            );

        try {

            await downloadMP3(
                selectedMP3.url,
                filePath
            );

            await new Promise(
                (
                    resolve,
                    reject
                ) => {

                    api.sendMessage(
                        {
                            attachment:
                                fs.createReadStream(
                                    filePath
                                )
                        },

                        event.threadID,

                        async (
                            err,
                            info
                        ) => {

                            await fs.remove(
                                filePath
                            ).catch(
                                () => {}
                            );

                            if (err) {
                                reject(err);
                                return;
                            }

                            resolve(info);
                        }
                    );

                }
            );

            return selectedMP3;

        } catch (error) {

            console.error(
                "[MP3 ERROR]",
                error
            );

            await fs.remove(
                filePath
            ).catch(
                () => {}
            );

            return null;
        }
    }

    /*
     * =========================================================
     * PREVIEW
     * =========================================================
     */

    async function sendPreview(
        event,
        selectedMP3
    ) {

        const userName =
            await getUserName(
                event.senderID
            );

        const now =
            moment.tz(
                "Asia/Ho_Chi_Minh"
            );

        const days = [
            "Chủ Nhật",
            "Thứ Hai",
            "Thứ Ba",
            "Thứ Tư",
            "Thứ Năm",
            "Thứ Sáu",
            "Thứ Bảy"
        ];

        const today =
            days[now.day()];

        const date =
            now.format(
                "DD/MM/YYYY"
            );

        const poem =
            RANDOM_POEMS[
                Math.floor(
                    Math.random() *
                    RANDOM_POEMS.length
                )
            ];

        const mp3Text =
            selectedMP3
                ? `#${selectedMP3.number}/${selectedMP3.total}`
                : "#0/0";

        const text =
            `👋 Xin chào @${userName}
⚡ Lệnh: .
📅 Hôm nay là ${today}, ngày ${date}
🌸 Thơ: 「${poem}」
⏱️ Bot đã hoạt động được: ${formatUptime()}
🎵 MP3 random: ${mp3Text}`;

        return new Promise(
            (
                resolve,
                reject
            ) => {

                api.sendMessage(
                    {
                        body: text,

                        mentions: [
                            {
                                tag:
                                    `@${userName}`,

                                id:
                                    String(
                                        event.senderID
                                    )
                            }
                        ]
                    },

                    event.threadID,

                    (
                        err,
                        info
                    ) => {

                        if (err) {
                            reject(err);
                            return;
                        }

                        resolve(info);
                    }
                );

            }
        );
    }

    /*
     * =========================================================
     * MAIN
     * =========================================================
     */

    return async function ({
        event
    }) {

        try {

            if (!event) {
                return;
            }

            /*
             * -------------------------------------------------
             * CHỈ XỬ LÝ MESSAGE
             * -------------------------------------------------
             *
             * handleReply.js sẽ xử lý message_reply.
             */

            if (
                event.type &&
                event.type !== "message"
            ) {

                return;
            }

            /*
             * -------------------------------------------------
             * ID
             * -------------------------------------------------
             */

            const senderID =
                String(
                    event.senderID || ""
                );

            const threadID =
                String(
                    event.threadID || ""
                );

            const messageID =
                event.messageID;

            const body =
                String(
                    event.body || ""
                );

            if (!senderID || !threadID) {
                return;
            }

            /*
             * -------------------------------------------------
             * CONFIG AN TOÀN
             * -------------------------------------------------
             */

            const allowInbox =
                global.config.allowInbox !== false;

            const ADMINBOT =
                Array.isArray(
                    global.config.ADMINBOT
                )
                    ? global.config.ADMINBOT.map(
                        String
                    )
                    : [];

            const NDH =
                Array.isArray(
                    global.config.NDH
                )
                    ? global.config.NDH.map(
                        String
                    )
                    : [];

            const DeveloperMode =
                global.config.DeveloperMode === true;

            /*
             * -------------------------------------------------
             * DATA
             * -------------------------------------------------
             */

            const userBanned =
                global.data.userBanned ||
                new Map();

            const threadBanned =
                global.data.threadBanned ||
                new Map();

            const threadInfo =
                global.data.threadInfo ||
                new Map();

            const commandBanned =
                global.data.commandBanned ||
                new Map();

            /*
             * -------------------------------------------------
             * COMMANDS
             * -------------------------------------------------
             */

            const commands =
                global.client &&
                global.client.commands;

            const cooldowns =
                global.client &&
                global.client.cooldowns;

            if (
                !commands ||
                !cooldowns
            ) {

                console.error(
                    "[HANDLE COMMAND] Không tìm thấy commands/cooldowns"
                );

                return;
            }

            /*
             * -------------------------------------------------
             * XÁC ĐỊNH INBOX
             * -------------------------------------------------
             *
             * Cách chính:
             *
             * threadID === senderID
             *
             * Đây là dạng Inbox thường gặp
             * trong listener Facebook.
             */

            const isInbox =
                threadID === senderID;

            /*
             * -------------------------------------------------
             * PREFIX
             * -------------------------------------------------
             */

            const prefixRegex =
                new RegExp(
                    `^(<@!?${escapeRegex(
                        senderID
                    )}>|${escapeRegex(
                        PREFIX_ONLY
                    )})\\s*`
                );

            if (
                !prefixRegex.test(body)
            ) {

                return;
            }

            /*
             * -------------------------------------------------
             * ADMIN CONFIG
             * -------------------------------------------------
             */

            let adminbot = {};

            try {

                const configPath =
                    path.join(
                        __dirname,
                        "../../config.json"
                    );

                if (
                    fs.existsSync(
                        configPath
                    )
                ) {

                    adminbot =
                        require(
                            configPath
                        );
                }

            } catch {

                adminbot = {};
            }

            /*
             * -------------------------------------------------
             * INBOX
             * -------------------------------------------------
             */

            if (
                isInbox &&
                allowInbox === false &&
                !ADMINBOT.includes(senderID) &&
                !NDH.includes(senderID)
            ) {

                return api.sendMessage(
                    "❌ Bot hiện không hỗ trợ sử dụng trong inbox riêng.",
                    threadID,
                    messageID
                );
            }

            /*
             * -------------------------------------------------
             * ADMIN PRIVATE ONLY
             * -------------------------------------------------
             */

            if (
                isInbox &&
                adminbot.adminPaseOnly === true &&
                !ADMINBOT.includes(senderID) &&
                !NDH.includes(senderID)
            ) {

                return api.sendMessage(
                    "❌ Chỉ Admin Bot mới được sử dụng bot trong inbox riêng.",
                    threadID,
                    messageID
                );
            }

            /*
             * -------------------------------------------------
             * ADMIN ONLY
             * -------------------------------------------------
             */

            if (
                adminbot.adminOnly === true &&
                !ADMINBOT.includes(senderID)
            ) {

                return api.sendMessage(
                    "❌ Chỉ Admin Bot mới sử dụng được bot!",
                    threadID,
                    messageID
                );
            }

            /*
             * -------------------------------------------------
             * NDH ONLY
             * -------------------------------------------------
             */

            if (
                adminbot.ndhOnly === true &&
                !NDH.includes(senderID) &&
                !ADMINBOT.includes(senderID)
            ) {

                return api.sendMessage(
                    "❌ NDH mới có thể sử dụng bot!",
                    threadID,
                    messageID
                );
            }

            /*
             * -------------------------------------------------
             * BAN USER
             * -------------------------------------------------
             */

            if (
                userBanned.has(senderID)
            ) {

                if (
                    !ADMINBOT.includes(senderID) &&
                    !NDH.includes(senderID)
                ) {

                    const {
                        reason,
                        dateAdded
                    } =
                        userBanned.get(
                            senderID
                        ) || {};

                    return api.sendMessage(
                        global.getText(
                            "handleCommand",
                            "userBanned",
                            reason || "",
                            dateAdded || ""
                        ),
                        threadID,
                        messageID
                    );
                }
            }

            /*
             * -------------------------------------------------
             * BAN THREAD
             * -------------------------------------------------
             *
             * Chỉ kiểm tra nếu đây là group.
             */

            if (
                !isInbox &&
                threadBanned.has(threadID)
            ) {

                if (
                    !ADMINBOT.includes(senderID) &&
                    !NDH.includes(senderID)
                ) {

                    const {
                        reason,
                        dateAdded
                    } =
                        threadBanned.get(
                            threadID
                        ) || {};

                    return api.sendMessage(
                        global.getText(
                            "handleCommand",
                            "threadBanned",
                            reason || "",
                            dateAdded || ""
                        ),
                        threadID,
                        messageID
                    );
                }
            }

            /*
             * -------------------------------------------------
             * CONTENT
             * -------------------------------------------------
             */

            const matched =
                body.match(
                    prefixRegex
                );

            if (!matched) {
                return;
            }

            const matchedPrefix =
                matched[0];

            const content =
                body
                    .slice(
                        matchedPrefix.length
                    )
                    .trim();

            /*
             * -------------------------------------------------
             * CHỈ GÕ "."
             * -------------------------------------------------
             */

            if (
                content.length === 0
            ) {

                const selectedMP3 =
                    getRandomMP3();

                await sendPreview(
                    event,
                    selectedMP3
                );

                await sendRandomMP3(
                    event,
                    selectedMP3
                );

                return;
            }

            /*
             * -------------------------------------------------
             * PARSE
             * -------------------------------------------------
             */

            const args =
                content
                    .split(/\s+/)
                    .filter(Boolean);

            const commandName =
                String(
                    args.shift() || ""
                ).toLowerCase();

            if (!commandName) {
                return;
            }

            /*
             * -------------------------------------------------
             * FIND COMMAND
             * -------------------------------------------------
             */

            const command =
                commands.get(
                    commandName
                );

            /*
             * -------------------------------------------------
             * INVALID COMMAND
             * -------------------------------------------------
             */

            if (!command) {

                const userName =
                    await getUserName(
                        senderID
                    );

                const errorMessage =
                    `👋 @${userName}
❌ Bạn đã dùng sai lệnh
💡 .help .menu để xem chi tiết`;

                await new Promise(
                    (
                        resolve,
                        reject
                    ) => {

                        api.sendMessage(
                            {
                                body:
                                    errorMessage,

                                mentions: [
                                    {
                                        tag:
                                            `@${userName}`,

                                        id:
                                            senderID
                                    }
                                ]
                            },

                            threadID,

                            err => {

                                if (err) {
                                    reject(err);
                                    return;
                                }

                                resolve();
                            }
                        );

                    }
                );

                const selectedMP3 =
                    getRandomMP3();

                await sendRandomMP3(
                    event,
                    selectedMP3
                );

                return;
            }

            /*
             * -------------------------------------------------
             * COMMAND BANNED
             * -------------------------------------------------
             */

            const bannedThreadCommands =
                commandBanned.get(
                    threadID
                ) || [];

            const bannedUserCommands =
                commandBanned.get(
                    senderID
                ) || [];

            if (
                !ADMINBOT.includes(senderID)
            ) {

                if (
                    bannedThreadCommands.includes(
                        command.config.name
                    )
                ) {

                    return api.sendMessage(
                        global.getText(
                            "handleCommand",
                            "commandThreadBanned",
                            command.config.name
                        ),
                        threadID,
                        messageID
                    );
                }

                if (
                    bannedUserCommands.includes(
                        command.config.name
                    )
                ) {

                    return api.sendMessage(
                        global.getText(
                            "handleCommand",
                            "commandUserBanned",
                            command.config.name
                        ),
                        threadID,
                        messageID
                    );
                }
            }

            /*
             * -------------------------------------------------
             * NSFW
             * -------------------------------------------------
             */

            if (
                command.config.commandCategory &&
                String(
                    command.config.commandCategory
                ).toLowerCase() === "nsfw" &&
                !(
                    global.data.threadAllowNSFW &&
                    global.data.threadAllowNSFW.includes(
                        threadID
                    )
                ) &&
                !ADMINBOT.includes(senderID)
            ) {

                return api.sendMessage(
                    global.getText(
                        "handleCommand",
                        "threadNotAllowNSFW"
                    ),
                    threadID,
                    messageID
                );
            }

            /*
             * -------------------------------------------------
             * PERMISSION
             * -------------------------------------------------
             */

            let permssion = 0;

            /*
             * ADMINBOT
             */

            if (
                ADMINBOT.includes(senderID)
            ) {

                permssion = 3;

            }

            /*
             * NDH
             */

            else if (
                NDH.includes(senderID)
            ) {

                permssion = 2;

            }

            /*
             * GROUP ADMIN
             *
             * Inbox không có quyền admin nhóm.
             */

            else if (!isInbox) {

                let info = null;

                try {

                    info =
                        threadInfo.get(
                            threadID
                        ) ||
                        await Threads.getInfo(
                            threadID
                        );

                } catch {

                    info = null;
                }

                const adminIDs =
                    info &&
                    Array.isArray(
                        info.adminIDs
                    )
                        ? info.adminIDs
                        : [];

                const isThreadAdmin =
                    adminIDs.some(
                        item =>
                            String(
                                item.id
                            ) === senderID
                    );

                if (
                    isThreadAdmin
                ) {

                    permssion = 1;
                }
            }

            /*
             * -------------------------------------------------
             * COMMAND PERMISSION NAME
             * -------------------------------------------------
             */

            let quyenhan = "";

            if (
                command.config.hasPermssion === 1
            ) {

                quyenhan =
                    "Quản Trị Viên";

            } else if (
                command.config.hasPermssion === 2
            ) {

                quyenhan =
                    "SUPPORTBOT";

            } else if (
                command.config.hasPermssion === 3
            ) {

                quyenhan =
                    "ADMINBOT";
            }

            /*
             * -------------------------------------------------
             * CHECK PERMISSION
             * -------------------------------------------------
             */

            if (
                command.config.hasPermssion >
                permssion
            ) {

                return api.sendMessage(
                    `❌ Quyền hạn của lệnh ${command.config.name} là: ${quyenhan}`,
                    threadID,
                    messageID
                );
            }

            /*
             * -------------------------------------------------
             * COOLDOWN
             * -------------------------------------------------
             */

            if (
                !cooldowns.has(
                    command.config.name
                )
            ) {

                cooldowns.set(
                    command.config.name,
                    new Map()
                );
            }

            const timestamps =
                cooldowns.get(
                    command.config.name
                );

            const expirationTime =
                (
                    command.config.cooldowns ||
                    1
                ) * 1000;

            const now =
                Date.now();

            if (
                timestamps.has(senderID) &&
                now <
                    timestamps.get(senderID) +
                    expirationTime
            ) {

                try {

                    return api.setMessageReaction(
                        "😼",
                        messageID,
                        err => {

                            if (err) {

                                logger(
                                    "Đã có lỗi xảy ra khi thực thi setMessageReaction",
                                    2
                                );
                            }

                        },
                        true
                    );

                } catch {

                    return;
                }
            }

            /*
             * -------------------------------------------------
             * LANGUAGE
             * -------------------------------------------------
             */

            let getText2 =
                () => {};

            if (
                command.languages &&
                typeof command.languages ===
                    "object" &&
                Object.prototype.hasOwnProperty.call(
                    command.languages,
                    global.config.language
                )
            ) {

                getText2 =
                    (...values) => {

                        let lang =
                            command.languages[
                                global.config.language
                            ][
                                values[0]
                            ] || "";

                        for (
                            let i =
                                values.length;
                            i > 0;
                            i--
                        ) {

                            lang =
                                lang.replace(
                                    new RegExp(
                                        "%" +
                                        i,
                                        "g"
                                    ),
                                    values[i]
                                );
                        }

                        return lang;
                    };
            }

            /*
             * -------------------------------------------------
             * MENTION
             * -------------------------------------------------
             */

            if (
                !event.mentions ||
                typeof event.mentions !==
                    "object"
            ) {

                event.mentions = {};
            }

            if (
                Array.isArray(
                    event.mentions
                )
            ) {

                const converted = {};

                for (
                    const item
                    of event.mentions
                ) {

                    if (
                        typeof item ===
                        "string"
                    ) {

                        converted[
                            String(item)
                        ] = "";

                    } else if (
                        item &&
                        item.id
                    ) {

                        converted[
                            String(item.id)
                        ] =
                            item.name ||
                            item.tag ||
                            "";

                    } else if (
                        item &&
                        item.userID
                    ) {

                        converted[
                            String(item.userID)
                        ] =
                            item.name ||
                            item.tag ||
                            "";
                    }
                }

                event.mentions =
                    converted;
            }

            /*
             * -------------------------------------------------
             * EVENT MENTIONED
             * -------------------------------------------------
             */

            if (
                event.mentioned &&
                typeof event.mentioned ===
                    "object"
            ) {

                if (
                    Array.isArray(
                        event.mentioned
                    )
                ) {

                    for (
                        const item
                        of event.mentioned
                    ) {

                        if (
                            typeof item ===
                            "string"
                        ) {

                            event.mentions[
                                String(item)
                            ] = "";

                        } else if (
                            item &&
                            item.id
                        ) {

                            event.mentions[
                                String(item.id)
                            ] =
                                item.name ||
                                item.tag ||
                                "";

                        } else if (
                            item &&
                            item.userID
                        ) {

                            event.mentions[
                                String(item.userID)
                            ] =
                                item.name ||
                                item.tag ||
                                "";
                        }
                    }

                } else {

                    for (
                        const uid
                        of Object.keys(
                            event.mentioned
                        )
                    ) {

                        if (
                            !event.mentions[
                                String(uid)
                            ]
                        ) {

                            event.mentions[
                                String(uid)
                            ] =
                                event.mentioned[
                                    uid
                                ];
                        }
                    }
                }
            }

            /*
             * -------------------------------------------------
             * COMMAND OBJECT
             * -------------------------------------------------
             */

            const Obj = {

                api,

                event,

                args,

                models,

                Users,

                Threads,

                Currencies,

                permssion,

                getText:
                    getText2
            };

            /*
             * -------------------------------------------------
             * RUN COMMAND
             * -------------------------------------------------
             */

            await command.run(
                Obj
            );

            /*
             * -------------------------------------------------
             * SAVE COOLDOWN
             * -------------------------------------------------
             */

            timestamps.set(
                senderID,
                Date.now()
            );

            /*
             * -------------------------------------------------
             * DEVELOPER MODE
             * -------------------------------------------------
             */

            if (
                DeveloperMode
            ) {

                const time =
                    moment
                        .tz(
                            "Asia/Ho_Chi_Minh"
                        )
                        .format(
                            "HH:mm:ss DD/MM/YYYY"
                        );

                logger(
                    global.getText(
                        "handleCommand",
                        "executeCommand",
                        time,
                        commandName,
                        senderID,
                        threadID,
                        args.join(" "),
                        Date.now() - now
                    ),
                    "MODE"
                );
            }

            return;

        } catch (error) {

            console.error(
                "[HANDLE COMMAND ERROR]",
                error
            );

            try {

                return api.sendMessage(
                    global.getText(
                        "handleCommand",
                        "commandError",
                        event.body,
                        error
                    ),
                    event.threadID
                );

            } catch (sendError) {

                console.error(
                    "[HANDLE COMMAND SEND ERROR]",
                    sendError
                );
            }
        }
    };
};

/*
 * =========================================================
 * ESCAPE REGEX
 * =========================================================
 */

function escapeRegex(str) {

    return String(
        str || ""
    ).replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );
}